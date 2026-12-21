import request from '@/utils/request'

const tokenPath = (chain, address) => `/token/${chain}/${address}`

/** 代币详情（无需登录），含 windows: { 5m, 1h, 4h, 24h } 交易信息 */
export const getTokenDetail = (chain, address, config = {}) =>
  request({ url: tokenPath(chain, address), method: 'GET', ...config })

/**
 * K 线，data 按开盘时间从新到旧：[{ datetime, open, high, low, close, vol }]
 * params: { token_address, chain_name, end_time(Unix 秒), limit, interval, pools? }
 * interval: 1s | 30s | 1m | 5m | 15m | 30m | 1h | 2h | 4h | 6h | 8h | 1d | 3d | 1w
 * pools 传详情里的 inner_pool,outer_pool，后端会合并内外盘 K 线。
 */
export const getKline = (params, config = {}) =>
  request({ url: '/k-line', method: 'GET', params, plain: true, ...config })

/**
 * 持有人，按余额从高到低。
 * params: { offset(页码), limit(1~100), tag: all | follow | smart | deployer | bot | sniper | insider }
 * data: { total, counts, top10_holder_percent, top100_holder_percent, list: [{ user_address, balance, holding_percent, total_pnl, total_pnl_percent, tags }] }
 */
export const getTokenHolders = (chain, address, params, config = {}) =>
  request({ url: `${tokenPath(chain, address)}/holders`, method: 'GET', params, ...config })

/**
 * 成交列表，method 必填（token | pool）。
 * params: { method, offset(页码), limit(1~100), type?, trader? }
 * data.total 不是精确总数：满页时为已跳过条数 + 本页条数 + 1。
 */
export const getTokenTransactions = (chain, address, params, config = {}) =>
  request({
    url: `${tokenPath(chain, address)}/transactions`,
    method: 'GET',
    params: { method: 'token', ...params },
    ...config
  })

/** 池子列表，data 为池子对象数组 */
export const getTokenPools = (chain, address, config = {}) =>
  request({ url: `${tokenPath(chain, address)}/pools`, method: 'GET', ...config })

/**
 * 自选列表（需登录）。
 * params: { type: dex|perp, chain, sort_field(price|price_change), sort_order, offset, limit }
 * data: { total, list } — 与榜单行字段对齐；涨跌可能在 statistic.price_change / price_change 嵌套里。
 */
export const getTokenFavorites = (params, config = {}) =>
  request({ url: '/user/token-favorite', method: 'GET', params, ...config })

/** 是否已收藏（需登录），data: boolean */
export const getTokenFavorite = (chain, address, config = {}) =>
  request({ url: `/user/token-favorite/${chain}/${address}`, method: 'GET', silent: true, ...config })

/** 收藏代币（需登录） */
export const addTokenFavorite = (chain, address, config = {}) =>
  request({ url: `/user/token-favorite/${chain}/${address}`, method: 'POST', ...config })

/** 取消收藏（需登录） */
export const removeTokenFavorite = (chain, address, config = {}) =>
  request({ url: `/user/token-favorite/${chain}/${address}`, method: 'DELETE', ...config })

/** 聪明钱交易详情 GET /token/:chain/:address/smart-transactions */
export const getTokenSmartTransactions = (chain, address, params = { offset: 0, limit: 20 }, config = {}) =>
  request({ url: `${tokenPath(chain, address)}/smart-transactions`, method: 'GET', params, ...config })

/** 税币分红信息 GET /trade/dividend/:chain/:address */
export const getTaxDividend = (chain, address, config = {}) =>
  request({ url: `/trade/dividend/${chain}/${address}`, method: 'GET', silent: true, ...config })

/** 领取分红 POST /trade/dividend/claim */
export const claimTaxDividend = (chain, token, config = {}) =>
  request({ url: '/trade/dividend/claim', method: 'POST', data: { chain, token }, silent: true, ...config })

/** 分红记录 GET /trade/dividend/records */
export const getDividendRecords = (params = { offset: 0, limit: 20 }, config = {}) =>
  request({ url: '/trade/dividend/records', method: 'GET', params, silent: true, ...config })

/** 强制刷新安全检测（无需登录），不缓存，返回 security 对象 */
export const forceUpdateTokenSecurity = (chain, address, config = {}) =>
  request({ url: `${tokenPath(chain, address)}/security/force-update`, method: 'GET', ...config })

/** 当前用户在该代币上的持仓分析（需登录）。params: { chain, trader_address, token_address } */
export const getTraderPosition = (params, config = {}) =>
  request({ url: '/trader', method: 'GET', params, ...config })
