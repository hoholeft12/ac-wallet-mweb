import request from '@/utils/request'

/**
 * 资产页接口（docs/api-raw/assets.html），全部需登录。
 * 传 `silent: true` 可避免未登录 / 失败时弹 toast。
 */

/** 托管钱包列表，data: [{ id, group_id, name, chain, address }]，同 group_id 多链共用 */
export const getWallets = (config = {}) => request({ url: '/wallet', method: 'GET', ...config })

/** 创建托管钱包（当前限制 1 组），body: { name } */
export const createWallet = (name = 'Wallet 1', config = {}) =>
  request({ url: '/wallet', method: 'POST', data: { name }, ...config })

/** 改钱包名，id 可为 group_id 或某条链的钱包 id */
export const renameWallet = (id, name, config = {}) =>
  request({ url: `/wallet/${id}`, method: 'PATCH', data: { name }, ...config })

/**
 * 余额，data: { [group_id]: [{ id, group_id, name, chain, address, total, hidden_count, hidden_usd_amount, assets: [...] }] }
 * assets[]: { address, symbol, name, decimals, logo_url, last_price_usd, price_change_24h, amount, usd_amount,
 *             avg_buy_cost, unrealized_pnl, unrealized_pnl_percent, total_buy_usd, total_sell_usd, is_hidden, risk_tags, position }
 */
export const getBalances = (config = {}) => request({ url: '/user/balances', method: 'GET', ...config })

/** 仓位，结构同余额；无仓位返回空对象 */
export const getPositions = (config = {}) => request({ url: '/user/positions', method: 'GET', ...config })

/**
 * 资产曲线（文档路径 /user/assets/curve/records），时间为毫秒。
 * params: { startTime, endTime, points?, interval? }；data: [{ time_bucket, amount }]，无记录时 data 可为 null。
 */
export const getCurveRecords = (params, config = {}) =>
  request({ url: '/user/assets/curve/records', method: 'GET', params, ...config })

/** 用户开关，data: { block_trade }；为 true 时前端应隐藏交易入口 */
export const getUserControls = (config = {}) => request({ url: '/biz/uc', method: 'GET', ...config })
