import { DEFAULT_BOARD_CHAINS } from '@/utils/chain'
import { formatAmount, formatPrice } from '@/utils/format'
import { ageLabel } from '@/utils/scan'

/** Chains the H5 board already supports. Resonance starts on Solana; smart money on Anubis (Flutter). */
export const SIGNAL_CHAINS = DEFAULT_BOARD_CHAINS
export const RESONANCE_DEFAULT_CHAIN = 'solana'
export const SMART_MONEY_DEFAULT_CHAIN = 'anubis'

export const US_STOCK_CATEGORIES = ['all', 'm7', 'crypto', 'etf']

const MAGNIFICENT_SEVEN = new Set(['AAPL', 'MSFT', 'GOOGL', 'GOOG', 'AMZN', 'NVDA', 'META', 'TSLA'])
const CRYPTO_STOCKS = new Set([
  'COIN', 'MSTR', 'CRCL', 'HOOD', 'BMNR', 'IREN', 'GLXY', 'MARA', 'RIOT', 'CLSK',
  'HUT', 'CORZ', 'CIFR', 'WULF', 'BTDR', 'BTBT', 'SBET', 'EXOD', 'BLSH', 'GEMI'
])
const ETFS = new Set([
  'SPY', 'QQQ', 'TQQQ', 'SQQQ', 'IWM', 'DIA', 'VOO', 'VTI', 'GLD', 'SLV', 'TLT', 'SMH', 'SOXL', 'SOXS', 'ARKK'
])

const num = (v) => {
  const n = Number(v)
  return isFinite(n) ? n : NaN
}

export const asList = (data) => {
  if (Array.isArray(data)) return data
  if (data && Array.isArray(data.list)) return data.list
  return []
}

/** `has_more` when the API sends it; otherwise `total`, then a full page. */
export function pageHasMore(data, pageItems, loaded, pageSize) {
  if (data && typeof data.has_more === 'boolean') return data.has_more
  const total = Number(data && data.total)
  if (isFinite(total) && total > 0) return loaded < total
  return Array.isArray(pageItems) && pageItems.length >= pageSize
}

export function apiAddress(address) {
  const value = String(address || '').trim()
  if (value.startsWith('0x') || value.startsWith('0X')) return value.toLowerCase()
  return value
}

export function sameTrader(a, b) {
  if (!a || !b) return false
  if (String(a.chain || '').toLowerCase() !== String(b.chain || '').toLowerCase()) return false
  return apiAddress(a.address) === apiAddress(b.address)
}

export function maskedAddress(address) {
  const value = String(address || '').trim()
  if (!value) return ''
  if (value.length <= 13) return value
  return `${value.slice(0, 6)}***${value.slice(-4)}`
}

export function tokenPath(chain, address) {
  if (!chain || !address) return ''
  return `/token/${encodeURIComponent(chain)}/${encodeURIComponent(address)}`
}

/** Zero / empty money renders as --, matching the signal cards. */
export function dashAmount(value, options) {
  const n = num(value)
  if (!isFinite(n) || n === 0) return '--'
  return formatAmount(value, options)
}

export function dashPrice(value) {
  const n = num(value)
  if (!isFinite(n) || n === 0) return '--'
  return formatPrice(value)
}

export function plainAmount(value) {
  const n = num(value)
  if (!isFinite(n) || n === 0) return '--'
  return formatAmount(value, { prefix: '' })
}

export function signedCompactUsd(value) {
  const n = num(value)
  if (!isFinite(n)) return '--'
  if (n === 0) return '$0'
  const text = formatAmount(Math.abs(n))
  return n < 0 ? `-${text}` : `+${text}`
}

export function holderLabel(value) {
  if (value === null || value === undefined || value === '') return '--'
  const n = num(value)
  if (!isFinite(n)) return '--'
  return Math.round(n).toLocaleString('en-US')
}

/** (to - from) / from * 100. Null when the base is missing. */
export function percentDelta(from, to) {
  const a = num(from)
  const b = num(to)
  if (!isFinite(a) || !isFinite(b) || a === 0) return null
  return ((b - a) / a) * 100
}

/**
 * Bell multiple: highest / first push price.
 * >= 2 → "16X", otherwise "+12.5%". Empty when either side is missing.
 */
export function multipleLabel(from, to) {
  const a = num(from)
  const b = num(to)
  if (!isFinite(a) || !isFinite(b) || a === 0 || b <= 0) return ''
  const m = b / a
  if (!isFinite(m) || m <= 0) return ''
  if (m >= 2) {
    const rounded = Number(m.toFixed(1))
    const text = Number.isInteger(rounded) ? String(rounded) : String(rounded)
    return `${text}X`
  }
  const pct = Math.max(0, (m - 1) * 100)
  const rounded = Number(pct.toFixed(1))
  if (!rounded) return ''
  return `+${rounded}%`
}

export function resonanceBase(row) {
  const metrics = (row && row.metrics) || {}
  const price = num(metrics.price)
  if (isFinite(price) && price !== 0) return metrics.price
  return metrics.market_cap
}

export function resonanceTop(row) {
  const highest = num(row && row.highest_price)
  if (isFinite(highest) && highest !== 0) return row.highest_price
  const newly = (row && row.metrics_newly) || {}
  const price = num(newly.price)
  if (isFinite(price) && price !== 0) return newly.price
  return newly.market_cap
}

export function mapResonance(row) {
  const newly = (row && row.metrics_newly) || {}
  const metrics = (row && row.metrics) || {}
  return {
    id: row.id || '',
    rid: row.rid || '',
    chain: row.chain || '',
    address: row.address || '',
    symbol: row.symbol || '--',
    logo: row.logo_url || '',
    protocolLogo: row.protocol_logo_url || '',
    multiple: multipleLabel(resonanceBase(row), resonanceTop(row)),
    marketCap: newly.market_cap,
    capChange: percentDelta(metrics.market_cap, newly.market_cap),
    holders: newly.holders,
    avgBuy: row.avg_buy,
    count: Array.isArray(row.addresses) ? row.addresses.length : 0,
    createdAt: row.created_at,
    firstAt: row.rt_created_at || row.created_at,
    sequence: Number(row.sequence) || 0,
    closes: Array.isArray(row.closes) ? row.closes : []
  }
}

export function resonanceKey(row) {
  if (row && row.rid) return `rid:${row.rid}`
  if (row && row.id) return `id:${row.id}`
  return ''
}

export function mapRank(row, index) {
  return {
    rank: index + 1,
    chain: row.chain || '',
    address: row.address || '',
    symbol: row.symbol || '--',
    logo: row.logo_url || '',
    multiple: multipleLabel(resonanceBase(row), row.highest_price)
  }
}

/** Update an existing resonance card when the next page repeats its rid. */
export function mergeByKey(current, next, keyFn) {
  const index = new Map()
  const out = current.slice()
  out.forEach((item, i) => {
    const key = keyFn(item)
    if (key) index.set(key, i)
  })
  next.forEach((item) => {
    const key = keyFn(item)
    if (!key) {
      out.push(item)
      return
    }
    if (index.has(key)) out[index.get(key)] = item
    else {
      index.set(key, out.length)
      out.push(item)
    }
  })
  return out
}

export function appendUnique(current, next, keyFn) {
  const seen = new Set(current.map(keyFn).filter(Boolean))
  const out = current.slice()
  next.forEach((item) => {
    const key = keyFn(item)
    if (key && seen.has(key)) return
    if (key) seen.add(key)
    out.push(item)
  })
  return out
}

export function mapSmartTrade(row, fallbackChain) {
  const base = (row && row.base_token) || {}
  const quote = (row && row.quote_token) || {}
  const meta = row && row.metadata && !Array.isArray(row.metadata) ? row.metadata : {}
  const buy = String(row.tx_type || '').toLowerCase() === 'buy'
  const balance = row.trader_base_token_balance ?? row.trader_token_balance ?? row.trader_balance ?? row.remaining_amount
  let action = 'buy'
  if (!buy) {
    const n = num(balance)
    const knownZero = balance !== undefined && balance !== null && balance !== '' && (!isFinite(n) || n === 0)
    action = knownZero ? 'close' : 'reduce'
  }
  const chain = row.chain || base.chain || fallbackChain || ''
  const address = base.address || row.base_token_address || ''
  return {
    txHash: row.tx_hash || '',
    chain,
    address,
    symbol: base.symbol || row.symbol || '--',
    logo: base.logo_url || row.logo_url || '',
    quoteSymbol: quote.symbol || '',
    baseAmount: row.base_token_amount,
    quoteAmount: row.quote_token_amount,
    price: row.base_token_usd_price,
    marketCap: row.market_cap,
    currentMarketCap: row.current_market_cap,
    unrealized: row.unrealized_pnl,
    buy,
    action,
    createdAt: row.created_at,
    traderAddress: row.trader_address || '',
    traderName: meta.name || '',
    traderAvatar: row.trader_avatar || ''
  }
}

export function tradeKey(row) {
  return (row && row.txHash) || ''
}

export function sparklineGeometry(closes, width = 280, height = 88) {
  const values = []
  for (const raw of closes || []) {
    const value = num(raw)
    if (isFinite(value) && value > 0) values.push(value)
  }
  if (values.length < 2) return null
  let min = values[0]
  let max = values[0]
  for (const value of values) {
    if (value < min) min = value
    if (value > max) max = value
  }
  const span = max - min
  const w = width * 0.87
  const points = values.map((value, i) => {
    const x = (w * i) / (values.length - 1)
    const y = span === 0 ? height * 0.5 : height * 0.85 - ((value - min) / span) * height * 0.7
    return { x, y }
  })
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
  const last = points[points.length - 1]
  return {
    line,
    fill: `${line} L${last.x.toFixed(1)} ${height} L0 ${height} Z`,
    tip: last,
    width,
    height
  }
}

export function agoText(iso, pattern, now = Date.now()) {
  const label = ageLabel(iso, now)
  if (!label || !pattern) return ''
  return pattern.replace('{t}', label)
}

/** BSC bStocks end in B, Solana xStocks end in x. */
export function usStockTicker(row) {
  const symbol = String((row && row.symbol) || '').trim().toUpperCase()
  const chain = String((row && row.chain) || '').toLowerCase()
  const suffix = chain === 'bsc' ? 'B' : chain === 'solana' ? 'X' : ''
  if (!suffix || symbol.length < 2 || !symbol.endsWith(suffix)) return symbol
  return symbol.slice(0, -1)
}

export function matchesUsStockCategory(row, category) {
  if (!category || category === 'all') return true
  const ticker = usStockTicker(row)
  if (category === 'm7') return MAGNIFICENT_SEVEN.has(ticker)
  if (category === 'crypto') return CRYPTO_STOCKS.has(ticker)
  if (category === 'etf') {
    return ETFS.has(ticker) || /\bETF\b/.test(String((row && row.name) || '').toUpperCase())
  }
  return true
}

export function periodMetric(row, base, period = '24h') {
  if (!row) return ''
  const flat = row[`${base}_${period}`]
  if (flat !== undefined && flat !== null && flat !== '') return flat
  const stat = row.statistic
  if (stat && typeof stat === 'object') {
    if (base === 'price_change' && stat.price_change && stat.price_change[`change_${period}`] != null && stat.price_change[`change_${period}`] !== '') {
      return stat.price_change[`change_${period}`]
    }
    const nested = stat[`${base}_${period}`]
    if (nested !== undefined && nested !== null && nested !== '') return nested
    if (base === 'volume') {
      const usd = stat[`volume_usd_${period}`]
      if (usd !== undefined && usd !== null && usd !== '') return usd
    }
  }
  return ''
}

function sortValue(row, field) {
  if (field === 'price') {
    const n = num(row.last_price_usd)
    return isFinite(n) ? n : 0
  }
  if (field === 'price_change') {
    const n = num(periodMetric(row, 'price_change'))
    return isFinite(n) ? n : 0
  }
  const n = num(periodMetric(row, 'volume'))
  return isFinite(n) ? n : 0
}

/** Client sort. Equal values keep the server order. */
export function sortUsStocks(items, field, descending) {
  const rows = items.map((item, index) => ({ item, index }))
  rows.sort((a, b) => {
    const av = sortValue(a.item, field)
    const bv = sortValue(b.item, field)
    if (av !== bv) return descending ? bv - av : av - bv
    return a.index - b.index
  })
  return rows.map((row) => row.item)
}
