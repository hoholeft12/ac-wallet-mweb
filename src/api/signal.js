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
