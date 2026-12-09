import request from '@/utils/request'

/** 首页金刚区 */
export const getHomeNavs = (params, config = {}) =>
  request({ url: '/content/home-navs', method: 'GET', params, ...config })

/**
 * 首页 Banner。
 * 不带筛选拉全量，由页面按主题（category: dark | light）与语言（cn | en）取图。
 */
export const getBanners = (params, config = {}) =>
  request({ url: '/content/banners', method: 'GET', params, ...config })

/** 首页扫链统计 + 合约账户 USDC */
export const getMemeSummary = (params, config = {}) =>
  request({ url: '/board/meme/summary', method: 'GET', params, ...config })

/** 榜单 Tab，chain 必填（全链传 all） */
export const getBoardTabs = (params = { chain: 'all' }, config = {}) =>
  request({ url: '/v2/board/tabs', method: 'GET', params, ...config })

/**
 * 热门 / 涨跌榜
 * params: { chain(all|bsc|solana…), name, period(1m|5m|1h|6h|24h), sort_field, sort_order, honeypot, offset, limit }
 * chain / period / sort_order 必填。
 */
export const getBoard = (params, config = {}) =>
  request({ url: '/board', method: 'GET', params, ...config })

/** 公告列表（无需登录，只返回 published）。data: { list: [{ id, title, title_en, body, body_en, popup: on|off, published_at… }] } */
export const getAnnouncements = (params, config = {}) =>
  request({ url: '/content/announcements', method: 'GET', params, ...config })

/**
 * 活动列表（无需登录，只返回 published）。
 * data: { list: [{ id, popup_style: card|irregular|multi, display_position, jump_type, display_cycle, start_at, end_at, pop_type… }] }
 */
export const getActivities = (params, config = {}) =>
  request({ url: '/content/activities', method: 'GET', params, ...config })
