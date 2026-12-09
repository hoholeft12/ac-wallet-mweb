import request from '@/utils/request'

/**
 * Order type. Spec: 0 限价买 BUY_LIMIT / 1 限价卖 SELL_LIMIT / 2 市价买 BUY_MARKET / 3 市价卖 SELL_MARKET
 * (not "0 = market buy"). Requests accept number or name; responses return names.
 */
export const ORDER_TYPE = { BUY_LIMIT: 0, SELL_LIMIT: 1, BUY_MARKET: 2, SELL_MARKET: 3 }

/** Order status numbers for GET /trade/order `status` filter */
export const ORDER_STATUS = {
  PENDING: 0,
  TRIGGERED: 1,
  EXECUTED: 2,
  CANCELED: 3,
  FAILED: 4,
  EXPIRED: 5,
  EXECUTING: 6
}

/**
 * 交易预设（需登录）
 * params: { address?, offset, limit }
 * data: { total, list: [{ id, name, chain, address, trade_type, slippage_bps, auto_slippage_bps, mev, priority_fee, slots }] }
 */
export const getTradeSettings = (params, config = {}) =>
  request({ url: '/trade/setting', method: 'GET', params, ...config })

/**
 * 更新交易预设（需登录）
 * PUT /trade/setting/:chain/:address
 */
export const updateTradeSetting = (chain, address, data, config = {}) =>
  request({ url: `/trade/setting/${chain}/${address}`, method: 'PUT', data, ...config })

/**
 * 按 ID 更新交易预设（需登录）
 * PATCH /trade/setting/:id
 */
export const patchTradeSetting = (id, data, config = {}) =>
  request({ url: `/trade/setting/${id}`, method: 'PATCH', data, ...config })

/**
 * 询价（需登录）
 * params: { chain, type(0~3), payer, token_in, token_out, amount_in(最小单位), slippage_bps?, priority_fee? }
 * data: { id, token_in_decimals, token_out_decimals, amount_in, estimated_amount_out, amount_out_min,
 *         slippage_bps, usd_amount, token_in_price, token_out_price, platform_fee_str, routes, deadline }
 * Amount fields are smallest-unit integers.
 */
export const getTradeQuote = (params, config = {}) =>
  request({ url: '/trade/quote/order', method: 'GET', params, ...config })

/**
 * 下单（需登录）
 * body: { chain, type, from, input_mint, output_mint, input_amount(可读单位), trigger_price,
 *         condition?(限价必填), preset?, sell_all?, security_password? | security_ticket?, follow_up_orders? }
 * Market orders must not send `condition`.
 */
export const createTradeOrder = (data, config = {}) =>
  request({ url: '/v2/trade/order', method: 'POST', data, ...config })

/**
 * 订单列表（需登录）
 * params: { chain?, type?("2,3"), status?("0,6"), token?, begin?, end?, offset, limit }
 * data: { total, list: Order[] } — Order.type / status are names (BUY_MARKET / EXECUTED …)
 */
export const getTradeOrders = (params, config = {}) =>
  request({ url: '/trade/order', method: 'GET', params, ...config })

/** 取消订单（需登录），仅 PENDING / TRIGGERED 可取消 */
export const cancelTradeOrder = (id, config = {}) =>
  request({ url: `/trade/order/${id}`, method: 'DELETE', ...config })

/**
 * Gas 估价（无需登录）。type: solana | bsc | base | monad | xone | xlayer | anubis | robinhood | jito
 * data: { low, medium, high, very_high, recommended: { value, min_wait_time_estimate, max_wait_time_estimate } }
 * EVM value is Wei per gas; solana is micro-lamports per CU; jito is lamports.
 */
export const getGasPrice = (type, config = {}) =>
  request({ url: `/trade/gas/${type}`, method: 'GET', ...config })

/**
 * 原生币 / 稳定币（无需登录）
 * data: [{ chain, coin_address(EVM 为 wrapped 地址), coin_symbol, coin_logo, coin_price, type: native | stable }]
 */
export const getNativeCoinInfo = (config = {}) =>
  request({ url: '/native-coin-info', method: 'GET', ...config })

/**
 * 原生币价格（无需登录）。chain 为单链或 all。
 * price_change=false: 单链 data 为价格字符串；all 为 { [chain]: price }
 */
export const getNativePrice = (chain, params = { price_change: false }, config = {}) =>
  request({ url: `/token/${chain}/native`, method: 'GET', params, ...config })

/** 托管钱包列表（需登录），data: [{ id, group_id, name, chain, address }] */
export const getWallets = (config = {}) => request({ url: '/wallet', method: 'GET', ...config })

/**
 * 余额（需登录），data: { [group_id]: [{ chain, address, assets: [{ address, symbol, decimals, amount, usd_amount }] }] }
 */
export const getUserBalances = (params, config = {}) =>
  request({ url: '/user/balances', method: 'GET', params, ...config })
