/**
 * Cloudflare Turnstile（注册人机验证）。
 * POST /user/register/quick、/user/register/wallet 带请求头 X-Turnstile-Token。
 * 进入页面就加载脚本并 render（appearance: interaction-only，正常用户看不到任何东西，
 * 可疑时才在容器里出现勾选框）；发请求前最多等 TOKEN_WAIT_MS 拿令牌，
 * 拿不到（脚本加载失败 / 网络不通 / 超时 / 出错）就返回 ''，调用方不带头照常发请求。
 * 令牌一次性、5 分钟有效：每次请求前取新令牌，用完 reset()。
 */

export const TURNSTILE_SITEKEY = '0x4AAAAAAHAMl-1F8rPvDZxq'
export const TURNSTILE_HEADER = 'X-Turnstile-Token'
const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
const TOKEN_WAIT_MS = 8000

let scriptPromise = null

export function loadTurnstile() {
  if (typeof window === 'undefined') return Promise.reject(new Error('turnstile unavailable'))
  if (window.turnstile) return Promise.resolve(window.turnstile)
  if (scriptPromise) return scriptPromise
  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_SRC
    script.async = true
    script.defer = true
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('turnstile missing')))
    script.onerror = () => {
      scriptPromise = null
      script.remove()
      reject(new Error('turnstile load failed'))
    }
    document.head.appendChild(script)
  })
  return scriptPromise
}

/**
 * getEl: 返回容器元素的函数（模板里按钮附近的一个小 div）。
 * 返回 { prepare, getToken, reset, destroy }，所有方法都不会抛错。
 */
export function createTurnstile(getEl) {
  let widgetId = null
  let widgetEl = null
  let token = ''
  let failed = false
  let destroyed = false
  let waiters = []

  const flush = (value) => {
    const list = waiters
    waiters = []
    list.forEach((fn) => fn(value))
  }

  const removeWidget = () => {
    if (widgetId != null && window.turnstile) {
      try {
        window.turnstile.remove(widgetId)
      } catch (e) {
        /* ignore */
      }
    }
    widgetId = null
    widgetEl = null
    token = ''
  }

  const render = (ts) => {
    if (destroyed) return
    const el = typeof getEl === 'function' ? getEl() : null
    if (!el || !el.isConnected) return
    if (widgetId != null && widgetEl === el && el.isConnected) return
    removeWidget()
    failed = false
    try {
      widgetEl = el
      widgetId = ts.render(el, {
        sitekey: TURNSTILE_SITEKEY,
        action: 'register',
        appearance: 'interaction-only',
        callback: (t) => {
          token = t || ''
          if (token) flush(token)
        },
        'error-callback': () => {
          token = ''
          flush('')
        },
        'expired-callback': () => {
          token = ''
        }
      })
    } catch (e) {
      widgetId = null
      widgetEl = null
      failed = true
      flush('')
    }
  }

  /** 预加载脚本并 render；页面 mounted / 容器重新出现时调用 */
  const prepare = () =>
    loadTurnstile().then(
      (ts) => render(ts),
      () => {
        failed = true
        flush('')
      }
    )

  /** 拿一个令牌，最多等 timeoutMs；拿不到返回 '' */
  const getToken = (timeoutMs = TOKEN_WAIT_MS) =>
    new Promise((resolve) => {
      let done = false
      const finish = (v) => {
        if (done) return
        done = true
        clearTimeout(timer)
        resolve(v || '')
      }
      const timer = setTimeout(() => finish(''), timeoutMs)
      prepare().then(() => {
        if (done) return
        if (token) return finish(token)
        if (failed || widgetId == null) return finish('')
        waiters.push(finish)
      })
    })

  /** 令牌用过后调用：清掉旧令牌，让 widget 后台生成下一个 */
  const reset = () => {
    token = ''
    if (widgetId != null && window.turnstile) {
      try {
        window.turnstile.reset(widgetId)
      } catch (e) {
        /* ignore */
      }
    }
  }

  const destroy = () => {
    destroyed = true
    flush('')
    removeWidget()
  }

  return { prepare, getToken, reset, destroy }
}

/** 有令牌时返回 { 'X-Turnstile-Token': token }，否则 undefined */
export function turnstileHeaders(token) {
  return token ? { [TURNSTILE_HEADER]: token } : undefined
}
