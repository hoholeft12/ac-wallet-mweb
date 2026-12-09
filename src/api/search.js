import request from '@/utils/request'

/**
 * 搜索代币（关键字或合约地址，text 最长 256）。
 * params: { text, chain? }  chain 可空 = 全链
 * data: { exact: boolean, entries: SearchToken[] }
 */
export const searchTokens = (params, config = {}) =>
  request({ url: '/search', method: 'GET', params, ...config })

/** 热搜，data: { list: [{ keyword, chain, target_type, target_value }] } */
export const getSearchHot = (params, config = {}) =>
  request({ url: '/search/hot', method: 'GET', params, ...config })

/**
 * 搜索历史（需登录），data: { list: [{ keyword, chain, searched_at }] }
 * 未登录时后端返回 400/401；调用方应先判断 token，并用 silent 屏蔽 toast。
 */
export const getSearchHistory = (params, config = {}) =>
  request({ url: '/user/search-history', method: 'GET', params, silent: true, ...config })

/** 清空搜索历史（需登录） */
export const clearSearchHistory = (config = {}) =>
  request({ url: '/user/search-history', method: 'DELETE', ...config })
