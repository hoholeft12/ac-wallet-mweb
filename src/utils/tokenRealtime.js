/**
 * Token realtime helpers.
 * Docs: channel names must come from GET /token/:chain/:address → topics (verbatim).
 * Board list may use the conventional price_{chain}_{address} form.
 */

export function priceTopicOf(detail, chain, address) {
  const topics = detail && detail.topics
  if (topics && topics.price_info) return String(topics.price_info)
  if (chain && address) return `price_${String(chain).toLowerCase()}_${address}`
  return ''
}

export function transactionTopicOf(detail, address) {
  const topics = detail && detail.topics
  if (topics && topics.transaction) return String(topics.transaction)
  if (address) return `transaction_${address}`
  return ''
}

export function klineTopicOf(detail, interval, address) {
  const topics = detail && detail.topics
  const map = topics && topics.kline
  if (map && typeof map === 'object' && map[interval]) return String(map[interval])
  if (interval && address) return `kline_${interval}_${address}`
  return ''
}

/** Nested windows.5m.price_change (token detail) with flat board-style fallback. */
export function windowSlot(windows, key) {
  if (!windows || typeof windows !== 'object') return {}
  const nested = windows[key]
  if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
    return {
      price_change: nested.price_change,
      volume: nested.volume,
      buy_volume: nested.buy_volume,
      sell_volume: nested.sell_volume,
      buy_count: nested.buy_count,
      sell_count: nested.sell_count,
      tx_count: nested.tx_count
    }
  }
  return {
    price_change: windows[`price_change_${key}`],
    volume: windows[`volume_${key}`],
    buy_volume: windows[`buy_volume_${key}`],
    sell_volume: windows[`sell_volume_${key}`],
    buy_count: windows[`buy_count_${key}`],
    sell_count: windows[`sell_count_${key}`],
    tx_count: windows[`tx_count_${key}`]
  }
}

export function klinePoolsOf(detail) {
  if (!detail) return ''
  const fromFields = [detail.inner_pool, detail.outer_pool].filter(Boolean)
  if (fromFields.length) return fromFields.join(',')
  const list = Array.isArray(detail.pools) ? detail.pools : []
  return list
    .map((p) => p && (p.pool_address || p.address))
    .filter(Boolean)
    .join(',')
}
