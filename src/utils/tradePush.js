import { showToast } from 'vant'
import { i18nState } from '@/i18n'
import { getToken } from '@/utils/request'
import { onAccountEvent, onStateChange } from '@/utils/ws'
import { formatPrice } from '@/utils/format'

/**
 * Logged-in FusionX connection pushes `order_updated` without a subscribe.
 * Mirrors Flutter TradePushController + trade_notify: toast on-chain / fill / failure,
 * then refresh orders and holdings.
 */

const ORDER_UPDATED = 'order_updated'
const FALLBACK_MS = 10000
const RESYNC_MS = 5000

const KNOWN_EXECUTED = new Set(['order_executed', 'fee_settled', 'fill_confirmed', 'position_updated'])

const STAGE = { pending: 0, onChain: 1, filled: 2, closed: 3 }

const TEXT = {
  zh: {
    onChain: '交易已上链，等待确认',
    submitted: '订单已提交',
    failed: '下单失败',
    canceled: '委托已取消',
    limitCanceled: '限价单交易已取消',
    failPrefix: '交易失败：',
    buySuccess: (a, p, b, r) => `以 ${a} ${p} 买入 ${b} ${r} 成功`,
    sellSuccess: (a, p, b, r) => `以 ${a} ${p} 卖出为 ${b} ${r} 成功`,
    buyFailed: (p, r) => `以 ${p} 买入 ${r} 交易失败`,
    sellFailed: (p, r) => `以 ${p} 卖出为 ${r} 交易失败`,
    slippage: '当前滑点不足，请适当增加滑点后再试',
    slippageRevert: '价格波动过大，已超出您设置的滑点范围，交易已自动撤销。',
    insufficient: '余额不足，请检查可用余额后重试',
    gas: 'Gas费不足或过低，请调高Gas费后重试',
    buildTx: '交易构建失败，请稍后重试',
    timeout: '网络超时，请稍后重试',
    execution: '交易执行失败，请稍后重试',
    expired: '订单已过期',
    route: '当前无法找到可用的交易路径或不支持该交易对，请尝试调整数量或稍后再试。',
    dropped: '该交易已过期、已被处理或不存在，请勿重复提交。',
    pending: '暂时读不到链上交易序号，请稍后重试。',
    rejected: '代币转账被拒绝',
    notAllowed: '该交易对暂时无法交易',
    unknown: '交易失败，请稍后重试',
    tooMany: '请求过于频繁，请稍后重试'
  },
  en: {
    onChain: 'On-chain, confirming',
    submitted: 'Order submitted',
    failed: 'Order failed',
    canceled: 'Order canceled',
    limitCanceled: 'Limit order canceled',
    failPrefix: 'Trade failed: ',
    buySuccess: (a, p, b, r) => `Bought ${b} ${r} with ${a} ${p}`,
    sellSuccess: (a, p, b, r) => `Sold ${a} ${p} for ${b} ${r}`,
    buyFailed: (p, r) => `Failed to buy ${r} with ${p}`,
    sellFailed: (p, r) => `Failed to sell ${p} for ${r}`,
    slippage: 'Slippage is too low. Increase slippage and try again.',
    slippageRevert: 'Price moved beyond your slippage. The trade was canceled.',
    insufficient: 'Insufficient balance. Check your available balance and try again.',
    gas: 'Gas fee is insufficient or too low. Increase the gas fee and try again.',
    buildTx: 'Failed to build the transaction. Please try again later.',
    timeout: 'Network timeout. Please try again later.',
    execution: 'Transaction execution failed. Please try again later.',
    expired: 'Order expired',
    route: 'No trade route is available for this pair. Adjust the amount or try again later.',
    dropped: 'This transaction expired, was already processed, or does not exist.',
    pending: 'Unable to read the on-chain transaction nonce. Please try again later.',
    rejected: 'Token transfer was rejected',
    notAllowed: 'Trading is not available for this pair',
    unknown: 'Trade failed. Please try again later.',
    tooMany: 'Too many requests. Please try again later.'
  }
}

const live = new Map()
const fallbacks = new Map()
const shown = new Set()
let started = false
let stopEvents = null
let stopState = null
let dropped = false

function localeText() {
  return TEXT[i18nState.locale] || TEXT.zh
}

function str(v) {
  return v === null || v === undefined ? '' : String(v).trim()
}

function tokenSymbol(token) {
  if (!token || typeof token !== 'object') return ''
  return str(token.symbol)
}

function parseOrder(raw) {
  if (!raw || typeof raw !== 'object') return null
  const tokenIn = raw.token_in || {}
  const tokenOut = raw.token_out || {}
  const typeRaw = str(raw.type).toUpperCase()
  const typeNames = { 0: 'BUY_LIMIT', 1: 'SELL_LIMIT', 2: 'BUY_MARKET', 3: 'SELL_MARKET' }
  const type = typeNames[typeRaw] || typeRaw
  const reasons = raw.reasons && typeof raw.reasons === 'object' ? raw.reasons : null
  const failed = reasons ? reasons.FAILED ?? reasons.failed : raw.failed
  let failReason = ''
  if (failed && typeof failed === 'object') {
    failReason = str(failed.type || failed.reason || failed.message || failed.error)
  } else if (failed) {
    failReason = str(failed)
  }
  if (!failReason) failReason = str(raw.fail_reason)
  return {
    id: str(raw.id),
    type,
    status: str(raw.status).toUpperCase(),
    chain: str(raw.chain),
    isBuy: type.startsWith('BUY'),
    isLimit: type.includes('LIMIT'),
    isCanceled: str(raw.status).toUpperCase() === 'CANCELED' || str(raw.status).toUpperCase() === 'CANCELLED',
    isFailed: str(raw.status).toUpperCase() === 'FAILED',
    isExpired: str(raw.status).toUpperCase() === 'EXPIRED',
    inputAmount: str(raw.input_amount || raw.amount_in),
    actualAmountOut: str(raw.actual_amount_out || raw.executed_amount_out),
    inputSymbol: tokenSymbol(tokenIn),
    outputSymbol: tokenSymbol(tokenOut) || tokenSymbol(raw.trade_token),
    failReason,
    updatedAt: str(raw.updated_at)
  }
}

export function parseTradeOrderPush(msg) {
  if (!msg || str(msg.topic) !== ORDER_UPDATED) return null
  const payload = msg.payload
  if (!payload || typeof payload !== 'object') return null
  const raw = payload.raw && typeof payload.raw === 'object' ? payload.raw : null
  const order = parseOrder(raw)
  const orderId = str(payload.id) || (order && order.id) || ''
  if (!orderId) return null
  const metadata = {}
  if (payload.metadata && typeof payload.metadata === 'object') {
    Object.keys(payload.metadata).forEach((key) => {
      if (payload.metadata[key] != null) metadata[key] = String(payload.metadata[key])
    })
  }
  return {
    orderId,
    status: str(payload.status || (raw && raw.status)).toUpperCase(),
    reason: str(payload.reason),
    metadata,
    order
  }
}

function isClosed(push) {
  return ['FAILED', 'CANCELED', 'CANCELLED', 'EXPIRED'].includes(push.status)
}

function stageOf(push) {
  if (isClosed(push)) return 'closed'
  if (push.status !== 'EXECUTED') return 'pending'
  if (push.reason === 'order_executed' || push.reason === 'fee_settled') return 'onChain'
  return 'filled'
}

function isNewer(current, incoming) {
  const a = Date.parse(current || '')
  const b = Date.parse(incoming || '')
  if (Number.isNaN(a) || Number.isNaN(b)) return false
  return a > b
}

function merge(before, push) {
  const stage = stageOf(push)
  const previous = (before && before.stage) || 'pending'
  let nextStage = previous
  if (stage === 'closed') nextStage = 'closed'
  else if (previous !== 'closed' && STAGE[stage] > STAGE[previous]) nextStage = stage

  let order = before && before.order
  if (push.order) {
    const keep = order && stage !== 'closed' && isNewer(order.updatedAt, push.order.updatedAt)
    if (!keep) order = push.order
  }
  const reasons = new Set(before && before.reasons)
  if (push.reason) reasons.add(push.reason)
  return {
    orderId: push.orderId,
    stage: nextStage,
    order,
    reasons,
    positionSynced:
      reasons.has('position_updated') && str(push.metadata.synced).toLowerCase() !== 'false'
        ? true
        : !!(before && before.positionSynced && push.reason !== 'position_updated')
  }
}

function decide(before, push) {
  const after = merge(before, push)
  const previous = before && before.stage
  if (isClosed(push)) {
    return {
      toast: previous === 'closed' ? null : 'closed',
      refreshOrders: true,
      reloadHoldings: previous === 'filled' || previous === 'onChain'
    }
  }
  if (push.status !== 'EXECUTED' || previous === 'closed') {
    return { toast: null, refreshOrders: push.status === 'EXECUTED', reloadHoldings: false }
  }
  const legacy = !KNOWN_EXECUTED.has(push.reason)
  let toast = null
  if (push.reason === 'order_executed') {
    if (!previous || previous === 'pending') toast = 'onChain'
  } else if (push.reason === 'fill_confirmed' || push.reason === 'position_updated' || legacy) {
    if (!(before && before.reasons.has('fill_confirmed')) && previous !== 'filled') toast = 'filled'
  }
  const positionPush = push.reason === 'position_updated'
  return {
    toast,
    refreshOrders: true,
    reloadHoldings: positionPush || legacy,
    reloadHoldingsLater: positionPush && str(push.metadata.synced).toLowerCase() === 'false',
    after
  }
}

function failReasonText(reason, text) {
  const key = str(reason).toLowerCase().replace(/^trade\./, '')
  if (!key) return ''
  if (key === 'compute_slippage_revert') return text.slippageRevert
  if (key.includes('slippage')) return text.slippage
  if (key.includes('insufficient') || key === 'not_rent_exempt') return text.insufficient
  if (key.includes('gas')) return text.gas
  if (key === 'no_trade_route' || key === 'lookup_route_not_found') return text.route
  if (key === 'token_transfer_rejected' || key.includes('transfer_failed')) return text.rejected
  if (key === 'trade_unsupported' || key === 'trade_not_allowed') return text.notAllowed
  if (key === 'build_transaction') return text.buildTx
  if (key === 'too_many_pending') return text.pending
  if (key === 'general.too_many_request' || key === 'too_many_request') return text.tooMany
  if (['timeout', 'rpc_error', 'rate_limited', 'get_receipt_error', 'get_receipt_errror'].includes(key)) return text.timeout
  if (
    ['blockhash_expired', 'already_processed', 'transaction_dropped', 'already_in_mempool_conflict'].includes(key)
  ) {
    return text.dropped
  }
  if (key === 'deadline_passed') return text.expired
  return text.unknown
}

function fmtAmount(raw) {
  const text = str(raw)
  if (!text || text === '0') return ''
  return formatPrice(text, { prefix: '' })
}

export function tradeNotifyMessage(stage, order, reason) {
  const text = localeText()
  if (!order) return ''
  const pay = order.inputSymbol
  const recv = order.outputSymbol
  if (stage === 'closed' || order.isCanceled || order.isFailed || order.isExpired) {
    if (order.isCanceled || order.status === 'CANCELED' || order.status === 'CANCELLED') {
      return order.isLimit ? text.limitCanceled : text.canceled
    }
    const mapped = failReasonText(reason || order.failReason, text)
    if (mapped) return `${text.failPrefix}${mapped}`
    if (pay && recv) return order.isBuy ? text.buyFailed(pay, recv) : text.sellFailed(pay, recv)
    return text.failed
  }
  if (stage === 'onChain') return text.onChain
  if (stage !== 'filled') return ''
  const inAmount = fmtAmount(order.inputAmount)
  const outAmount = fmtAmount(order.actualAmountOut)
  if (inAmount && outAmount && pay && recv) {
    return order.isBuy
      ? text.buySuccess(inAmount, pay, outAmount, recv)
      : text.sellSuccess(inAmount, pay, outAmount, recv)
  }
  return text.submitted
}

function emitRefresh(detail) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent('astracore:trade-updated', { detail }))
}

function clearFallback(orderId) {
  const timer = fallbacks.get(orderId)
  if (timer) clearTimeout(timer)
  fallbacks.delete(orderId)
}

function toastFor(stage, order, reason, orderId) {
  if (!order || !getToken()) return
  const key = `${orderId}:${stage}`
  if (shown.has(key)) return
  const message = tradeNotifyMessage(stage, order, reason)
  if (!message) return
  shown.add(key)
  const type = stage === 'closed' ? (order.isCanceled ? 'text' : 'fail') : 'success'
  showToast({ message, type: type === 'text' ? 'text' : type, duration: 2500 })
}

function onMessage(msg) {
  if (!getToken()) return
  const push = parseTradeOrderPush(msg)
  if (!push) return
  const before = live.get(push.orderId) || null
  const effects = decide(before, push)
  const after = merge(before, push)
  live.set(push.orderId, after)

  if (push.reason === 'position_updated' || isClosed(push)) clearFallback(push.orderId)

  if (effects.toast) {
    toastFor(
    effects.toast,
    after.order,
    isClosed(push) ? push.reason || (after.order && after.order.failReason) : '',
    push.orderId
  )
  }
  if (effects.refreshOrders || effects.reloadHoldings) {
    emitRefresh({ orderId: push.orderId, refreshOrders: effects.refreshOrders, reloadHoldings: effects.reloadHoldings })
  }
  if (effects.reloadHoldingsLater) {
    setTimeout(() => emitRefresh({ orderId: push.orderId, reloadHoldings: true }), RESYNC_MS)
  }
}

/** After a market order is accepted, refresh once if no position/failure push arrives within 10s. */
export function expectOrder(orderId) {
  ensureTradePush()
  const id = str(orderId)
  if (!id) {
    setTimeout(() => emitRefresh({ refreshOrders: true, reloadHoldings: true }), FALLBACK_MS)
    return
  }
  const current = live.get(id)
  if (current && current.positionSynced) return
  clearFallback(id)
  fallbacks.set(
    id,
    setTimeout(() => {
      fallbacks.delete(id)
      if (!getToken()) return
      emitRefresh({ orderId: id, refreshOrders: true, reloadHoldings: true })
    }, FALLBACK_MS)
  )
}

export function orderIdFromResponse(data) {
  if (!data || typeof data !== 'object') return ''
  return str(data.id || data.order_id || (data.order && data.order.id))
}

export function ensureTradePush() {
  if (started || typeof window === 'undefined') return
  started = true
  stopEvents = onAccountEvent(onMessage)
  stopState = onStateChange((connected) => {
    if (!connected) {
      dropped = true
      return
    }
    if (dropped) {
      dropped = false
      if (getToken()) emitRefresh({ refreshOrders: true, reloadHoldings: true, resync: true })
    }
  })
  window.addEventListener('astracore:auth-change', () => {
    if (!getToken()) {
      live.clear()
      shown.clear()
      fallbacks.forEach((timer) => clearTimeout(timer))
      fallbacks.clear()
    }
  })
}

export function stopTradePush() {
  if (stopEvents) stopEvents()
  if (stopState) stopState()
  stopEvents = null
  stopState = null
  started = false
}
