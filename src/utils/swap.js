/** Flash-swap helpers aligned with Flutter swap_models.dart */

const SOL_NATIVE = '11111111111111111111111111111111'
const SOL_WRAPPED = 'So11111111111111111111111111111111111111112'

export function toRawAmount(amount, decimals) {
  const text = String(amount || '').trim()
  if (!text || !/^\d+(\.\d+)?$/.test(text)) return '0'
  const d = Math.max(0, Number(decimals) || 0)
  const [i, f = ''] = text.split('.')
  const frac = (f + '0'.repeat(d)).slice(0, d)
  const raw = `${i}${frac}`.replace(/^0+(?=\d)/, '')
  return raw || '0'
}

export function fromRawAmount(raw, decimals) {
  const d = Math.max(0, Number(decimals) || 0)
  let s = String(raw || '0').replace(/[^\d]/g, '') || '0'
  if (d === 0) return s.replace(/^0+(?=\d)/, '') || '0'
  s = s.padStart(d + 1, '0')
  const i = s.slice(0, -d).replace(/^0+(?=\d)/, '') || '0'
  const f = s.slice(-d).replace(/0+$/, '')
  return f ? `${i}.${f}` : i
}

/** Preview request must send wrapped SOL for native SOL mint. */
export function previewTokenAddress(chain, address) {
  const c = String(chain || '').toLowerCase()
  const a = String(address || '')
  if (c === 'solana' && a === SOL_NATIVE) return SOL_WRAPPED
  return a
}

/** 余额查找：swap 目录里的 SOL 是 So111…112，余额里原生 SOL 是 1111…1，两者按同一个币算（同 Flutter），原生优先 */
export function isWrappedSol(chain, address) {
  return String(chain || '').toLowerCase() === 'solana' && String(address || '') === SOL_WRAPPED
}

export function balanceKey(chain, address) {
  if (isWrappedSol(chain, address)) return tokenKey(chain, SOL_NATIVE)
  return tokenKey(chain, address)
}

export function tokenKey(chain, address) {
  return `${String(chain || '').toLowerCase()}|${String(address || '').toLowerCase()}`
}

export function normalizeSwapStatus(raw) {
  const s = String(raw || '').toLowerCase()
  if (['success', 'completed', 'done'].includes(s)) return 'success'
  if (['failed', 'fail', 'error'].includes(s)) return 'failed'
  if (['timeout'].includes(s)) return 'timeout'
  if (['pending', 'submitted', 'bridging', 'confirming'].includes(s)) return 'pending'
  return s || 'pending'
}

export function swapStatusLabel(status, isEn) {
  const s = normalizeSwapStatus(status)
  if (isEn) {
    return (
      {
        success: 'Success',
        failed: 'Failed',
        timeout: 'Timeout',
        pending: 'Processing'
      }[s] || s
    )
  }
  return (
    {
      success: '兑换成功',
      failed: '兑换失败',
      timeout: '超时',
      pending: '兑换中'
    }[s] || s
  )
}

export function isTerminalSwapStatus(status) {
  return ['success', 'failed', 'timeout'].includes(normalizeSwapStatus(status))
}

/** Map list/detail API row into a flat UI record. */
/** /swap/records 的 amount 已是可读数量（如 "0.01"，不带 decimals）；只有给了 decimals 且是整数时才按最小单位换算 */
function recordAmount(amount, decimals) {
  const s = String(amount == null ? '' : amount)
  if (!s) return '0'
  if (decimals === undefined || decimals === null || decimals === '' || !/^\d+$/.test(s)) return s
  return fromRawAmount(s, decimals)
}

export function mapSwapRecord(raw) {
  if (!raw || typeof raw !== 'object') return null
  const fromToken = raw.from_token || {}
  const toToken = raw.to_token || {}
  const fromChain = raw.from_chain || {}
  const toChain = raw.to_chain || {}
  const id = raw.swap_id || raw.id || ''
  const fromSymbol = fromToken.symbol || fromChain.token_symbol || raw.from_symbol || '--'
  const toSymbol = toToken.symbol || toChain.token_symbol || raw.to_symbol || '--'
  const fromAmount =
    fromChain.formatted_amount ||
    fromToken.formatted_amount ||
    raw.from_amount ||
    recordAmount(fromToken.amount || fromChain.amount, fromToken.decimals || fromChain.decimals)
  const toAmount =
    toChain.formatted_amount ||
    toToken.formatted_amount ||
    raw.to_amount ||
    recordAmount(toToken.amount || toChain.amount, toToken.decimals || toChain.decimals)
  return {
    id,
    status: normalizeSwapStatus(raw.status),
    statusRaw: raw.status,
    fromSymbol: fromSymbol === 'Unknown' ? '--' : fromSymbol,
    toSymbol: toSymbol === 'Unknown' ? '--' : toSymbol,
    fromAmount,
    toAmount,
    fromChain: fromChain.name || raw.from_chain_name || raw.from_chain_id || '',
    toChain: toChain.name || raw.to_chain_name || raw.to_chain_id || '',
    fromLogo: fromToken.logo_url || '',
    toLogo: toToken.logo_url || '',
    fromUsd: fromToken.amount_usd || '',
    toUsd: toToken.amount_usd || '',
    feeUsd: (raw.fees && raw.fees.swap_fee && raw.fees.swap_fee.usd) || raw.fee_total_usd || '',
    gasUsd: (raw.fees && raw.fees.gas_fee && raw.fees.gas_fee.usd) || '',
    errorCode: raw.error_code || '',
    errorMessage: raw.error_message || '',
    txHash: raw.tx_hash || raw.hash || (raw.transactions && raw.transactions.swap_tx && raw.transactions.swap_tx.tx_hash) || '',
    toAddress: raw.to || raw.to_address || raw.recipient || '',
    createdAt: raw.created_at || raw.createdAt || '',
    completedAt: raw.completed_at || '',
    stages: raw.stages || null,
    raw
  }
}

export async function loadAllSwapTokens(fetcher) {
  const all = []
  let offset = 0
  const limit = 100
  for (let i = 0; i < 20; i += 1) {
    const res = await fetcher({ offset, limit })
    if (!res || !res.ok) break
    const data = res.data || {}
    const list = Array.isArray(data.list) ? data.list : []
    all.push(...list)
    const total = Number(data.total) || 0
    offset += list.length
    if (!list.length || (total > 0 && offset >= total) || list.length < limit) break
  }
  return all
}
