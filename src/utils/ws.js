import { getToken } from '@/utils/request'

const DEFAULT_WS_URL = 'wss://ws.ququ.bid/ws/'
const BASE_RECONNECT_MS = 1000
const MAX_RECONNECT_MS = 15000
const IDLE_CLOSE_MS = 5000

const READY_CONNECTING = 0
const READY_OPEN = 1

let seqCounter = 0

/** Generate a UUID v7-shaped identifier (timestamp ms + random hex) for WS messages. */
function nextId() {
  const now = Date.now()
  const tsHex = now.toString(16).padStart(12, '0')
  seqCounter = (seqCounter + 1) & 0xfff
  const seqHex = seqCounter.toString(16).padStart(3, '0')
  let randHex = ''
  try {
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const bytes = new Uint8Array(8)
      crypto.getRandomValues(bytes)
      bytes[0] = (bytes[0] & 0x3f) | 0x80
      randHex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
    }
  } catch (e) {
    // fall through to Math.random
  }
  if (!randHex) {
    randHex =
      ((8 + Math.floor(Math.random() * 4)).toString(16)) +
      Array.from({ length: 15 }, () => Math.floor(Math.random() * 16).toString(16)).join('')
  }
  return `${tsHex.slice(0, 8)}-${tsHex.slice(8, 12)}-7${seqHex}-${randHex.slice(0, 4)}-${randHex.slice(4, 16)}`
}

function buildWsUrl() {
  const base = (typeof process !== 'undefined' && process.env && process.env.VUE_APP_WS_URL) || DEFAULT_WS_URL
  try {
    const url = new URL(base)
    if (!url.searchParams.has('source')) url.searchParams.set('source', 'web')
    const token = getToken()
    if (token) url.searchParams.set('auth', token)
    return url.toString()
  } catch (e) {
    const sep = base.includes('?') ? '&' : '?'
    const token = getToken()
    return `${base}${sep}source=web${token ? `&auth=${encodeURIComponent(token)}` : ''}`
  }
}

class AstraWsClient {
  constructor() {
    this.socket = null
    this.topics = new Map()
    this.accountListeners = new Set()
    this.connectedAuth = ''
    this.stateListeners = new Set()
    this.reconnectAttempt = 0
    this.reconnectTimer = null
    this.idleTimer = null
    this.manualClose = false
    this.connected = false
    this.wakeBound = false
  }

  /**
   * Mobile browsers drop sockets in the background and the backoff can sit at 15s;
   * reconnect right away when the page is visible / back online and topics are still wanted.
   */
  wantsConnection() {
    return this.topics.size > 0 || this.accountListeners.size > 0
  }

  bindWake() {
    if (this.wakeBound || !this.isSupported()) return
    this.wakeBound = true
    const wake = () => {
      if (document.hidden || !this.wantsConnection() || this.isConnected()) return
      if (this.socket && this.socket.readyState === READY_CONNECTING) return
      this.reconnectAttempt = 0
      this.connect()
    }
    document.addEventListener('visibilitychange', wake)
    window.addEventListener('online', wake)
    window.addEventListener('astracore:auth-change', () => this.syncAuth())
  }

  /** Login/logout changes the `auth` query; reopen so account pushes belong to the current session. */
  syncAuth() {
    const token = getToken() || ''
    if (!this.accountListeners.size) return
    if (this.connectedAuth === token && (this.isConnected() || (this.socket && this.socket.readyState === READY_CONNECTING))) return
    const previous = this.socket
    this.socket = null
    if (previous) {
      try {
        previous.onopen = null
        previous.onmessage = null
        previous.onerror = null
        previous.onclose = null
        previous.close()
      } catch (e) {
        // ignore
      }
    }
    this.setConnected(false)
    this.reconnectAttempt = 0
    if (this.wantsConnection()) this.connect()
  }

  /** Receive every event on the authenticated connection, including pushes the server sends without a subscription (`order_updated`). */
  onAccountEvent(handler) {
    if (typeof handler !== 'function') return () => {}
    this.bindWake()
    this.clearIdleTimer()
    this.accountListeners.add(handler)
    const token = getToken() || ''
    if (this.socket && this.connectedAuth !== token) this.syncAuth()
    else if (this.wantsConnection()) this.connect()
    let active = true
    return () => {
      if (!active) return
      active = false
      this.accountListeners.delete(handler)
      if (!this.wantsConnection()) {
        this.clearReconnectTimer()
        this.scheduleIdleClose()
      }
    }
  }

  isSupported() {
    return typeof window !== 'undefined' && typeof WebSocket !== 'undefined'
  }

  isConnected() {
    return this.connected && !!this.socket && this.socket.readyState === READY_OPEN
  }

  setConnected(next) {
    if (this.connected === next) return
    this.connected = next
    this.stateListeners.forEach((fn) => {
      try {
        fn(next)
      } catch (e) {
        // isolate listener errors
      }
    })
  }

  onStateChange(listener) {
    if (typeof listener !== 'function') return () => {}
    this.stateListeners.add(listener)
    return () => {
      this.stateListeners.delete(listener)
    }
  }

  sendEnvelope(type, topic) {
    if (!this.socket || this.socket.readyState !== READY_OPEN) return false
    try {
      const frame = {
        id: nextId(),
        type,
        topic,
        timestamp: new Date().toISOString()
      }
      this.socket.send(JSON.stringify(frame))
      return true
    } catch (e) {
      return false
    }
  }

  clearReconnectTimer() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
  }

  clearIdleTimer() {
    if (this.idleTimer) {
      clearTimeout(this.idleTimer)
      this.idleTimer = null
    }
  }

  scheduleIdleClose() {
    this.clearIdleTimer()
    if (this.wantsConnection()) return
    this.idleTimer = setTimeout(() => {
      this.idleTimer = null
      if (!this.wantsConnection()) {
        this.close()
      }
    }, IDLE_CLOSE_MS)
  }

  scheduleReconnect() {
    if (this.manualClose || !this.wantsConnection() || !this.isSupported()) return
    this.clearReconnectTimer()
    const delay = Math.min(MAX_RECONNECT_MS, BASE_RECONNECT_MS * Math.pow(2, this.reconnectAttempt))
    this.reconnectAttempt += 1
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null
      if (!this.manualClose && this.wantsConnection()) {
        this.connect()
      }
    }, delay)
  }

  connect() {
    if (!this.isSupported()) return
    this.bindWake()
    if (this.socket && (this.socket.readyState === READY_OPEN || this.socket.readyState === READY_CONNECTING)) {
      return
    }
    this.manualClose = false
    this.clearReconnectTimer()
    this.clearIdleTimer()

    let ws
    try {
      ws = new WebSocket(buildWsUrl())
    } catch (e) {
      this.scheduleReconnect()
      return
    }

    this.socket = ws
    this.connectedAuth = getToken() || ''

    ws.onopen = () => {
      if (this.socket !== ws) return
      this.reconnectAttempt = 0
      this.setConnected(true)
      // Re-subscribe all active topics on connect/reconnect
      this.topics.forEach((_, topic) => {
        this.sendEnvelope('subscribe', topic)
      })
    }

    ws.onmessage = (event) => {
      if (this.socket !== ws) return
      let msg
      try {
        msg = JSON.parse(event.data)
      } catch (e) {
        return
      }
      if (!msg || msg.type !== 'event' || !msg.topic) return
      this.accountListeners.forEach((fn) => {
        try {
          fn(msg)
        } catch (e) {
          // never let a listener throw uncaught errors
        }
      })
      const handlers = this.topics.get(msg.topic)
      if (!handlers || !handlers.size) return
      handlers.forEach((fn) => {
        try {
          fn(msg.payload, msg)
        } catch (e) {
          // never let a subscriber throw uncaught errors
        }
      })
    }

    ws.onerror = () => {
      // onclose will handle cleanup and reconnect
    }

    ws.onclose = () => {
      if (this.socket !== ws) return
      this.socket = null
      this.setConnected(false)
      if (!this.manualClose && this.wantsConnection()) {
        this.scheduleReconnect()
      }
    }
  }

  /**
   * Subscribe to a WebSocket topic with reference counting.
   * Returns an idempotent unsubscribe() function.
   */
  subscribe(topic, handler) {
    if (!topic || typeof handler !== 'function') return () => {}
    this.clearIdleTimer()

    let set = this.topics.get(topic)
    const isFirst = !set
    if (!set) {
      set = new Set()
      this.topics.set(topic, set)
    }
    set.add(handler)

    if (isFirst) {
      if (this.isConnected()) {
        this.sendEnvelope('subscribe', topic)
      } else if (this.isSupported()) {
        this.connect()
      }
    }

    let active = true
    return () => {
      if (!active) return
      active = false
      const current = this.topics.get(topic)
      if (!current) return
      current.delete(handler)
      if (current.size === 0) {
        this.topics.delete(topic)
        if (this.isConnected()) {
          this.sendEnvelope('unsubscribe', topic)
        }
        if (this.topics.size === 0) {
          this.clearReconnectTimer()
          this.scheduleIdleClose()
        }
      }
    }
  }

  reconnect() {
    if (!this.isSupported()) return
    this.close()
    this.reconnectAttempt = 0
    if (this.wantsConnection()) {
      this.connect()
    }
  }

  close() {
    this.manualClose = true
    this.clearReconnectTimer()
    this.clearIdleTimer()
    const ws = this.socket
    this.socket = null
    this.setConnected(false)
    if (ws) {
      try {
        ws.onopen = null
        ws.onmessage = null
        ws.onerror = null
        ws.onclose = null
        if (ws.readyState === READY_OPEN || ws.readyState === READY_CONNECTING) {
          ws.close()
        }
      } catch (e) {
        // ignore close errors
      }
    }
  }
}

const wsClient = new AstraWsClient()

export const subscribe = (topic, handler) => wsClient.subscribe(topic, handler)
export const onAccountEvent = (handler) => wsClient.onAccountEvent(handler)
export const isConnected = () => wsClient.isConnected()
export const onStateChange = (listener) => wsClient.onStateChange(listener)
export const reconnect = () => wsClient.reconnect()
export const close = () => wsClient.close()

export default wsClient
