import request from '@/utils/request'

/**
 * 共振信号卡片（无需登录）。
 * params: { chain, offset, limit, order_by(holder|highest|created_at . asc|desc), text }
 * data: { total, list }
 */
export const getResonance = (params, config = {}) =>
  request({ url: '/tools/resonance', method: 'GET', params, ...config })

/**
 * 聪明钱信号成交（无需登录）。
 * params: { chain, trader_address?, offset, limit }
 * data: { total, has_more, list }
 */
export const getSmartSignal = (params, config = {}) =>
  request({ url: '/tools/signal', method: 'GET', params, ...config })

/**
 * 美股榜（无需登录）。
 * params: { chain(all|solana|bsc), period(1m|5m|1h|6h|24h), sort_field, sort_order, offset, limit }
 * data: { total, list }
 */
export const getUsStocksBoard = (params, config = {}) =>
  request({ url: '/board/us-stocks', method: 'GET', params, ...config })

/** 共振排行横条。params: { chain }。data 为数组，最多 20 条。 */
export const getResonanceRank = (params, config = {}) =>
  request({ url: '/tools/resonance/rank', method: 'GET', params, ...config })

/** 交易员概览。params: { chain, trader_address }。 */
export const getTraderSummary = (params, config = {}) =>
  request({ url: '/trader/summary', method: 'GET', params, ...config })

/** 已关注的聪明钱。需登录。data: { list }。 */
export const getSmartMoneyFollows = (config = {}) =>
  request({ url: '/user/smart-money/follows', method: 'GET', ...config })

/** 关注。body: { chain, address, note? }。需登录。 */
export const followSmartMoney = (data, config = {}) =>
  request({ url: '/user/smart-money/follows', method: 'POST', data, ...config })

/** 取消关注。body: { chain, address }。需登录。 */
export const unfollowSmartMoney = (data, config = {}) =>
  request({ url: '/user/smart-money/follows', method: 'DELETE', data, ...config })
