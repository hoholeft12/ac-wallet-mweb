import request from '@/utils/request'

/**
 * 闪兑支持的链（无需登录）
 * data: { chains: [{ chain_name, whitelist, tokens: [{ symbol, address, decimals, price_usd }] }] }
 * Native coins use the zero address.
 */
export const getSwapChains = (config = {}) => request({ url: '/swap/chains', method: 'GET', ...config })

/**
 * 闪兑预览（需登录），缓存 30 秒，执行时带 preview_id。
 * params: { from_chain, to_chain, from_token, to_token, amount(最小单位), from_decimals, to_decimals }
 * data: { preview_id, swap_type, expires_at, quote: { amount_out, amount_out_min, formatted_amount_out,
 *         price_impact, fee_rate, formatted_fee, exchange_rate }, route, gas_estimate, total_cost }
 * On failure read error.reason (swap.amount_out_of_range / swap.no_route_available / swap.token_unsupported).
 */
export const getSwapPreview = (params, config = {}) =>
  request({ url: '/swap/preview', method: 'GET', params, ...config })

/**
 * 闪兑执行（需登录）。交易场景开着时需 security_password 或 security_ticket。
 * body: { preview_id, bridge_selection?, max_slippage?, security_password?, security_ticket? }
 * data: { swap_id, status, tx_hash, estimated_completion, tracking_url }
 */
export const executeSwap = (data, config = {}) =>
  request({ url: '/swap/execute', method: 'POST', data, ...config })

/** 闪兑记录（需登录），分页用 page（从 1 起） */
export const getSwapRecords = (params, config = {}) =>
  request({ url: '/swap/records', method: 'GET', params, ...config })
