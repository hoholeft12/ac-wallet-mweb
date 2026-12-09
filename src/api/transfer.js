import request from '@/utils/request'

/**
 * 划转接口（docs/api-raw/transfer.html），全部需登录。
 * 传 `silent: true` 可避免未登录 / 失败时弹 toast。
 */

/**
 * 划转列表
 * GET /trade/transfer
 * params: { chain?, type?(0 转入 / 1 转出), status?(0~3), from?, to?, token?, begin?, end?,
 *           include_invisible?, not_include_failed?, offset(0-based 页码), limit }
 * data: { total, list: Transfer[] }
 */
export const getTransferHistory = (params, config = {}) =>
  request({ url: '/trade/transfer', method: 'GET', params, ...config })

/**
 * 划转详情
 * GET /trade/transfer/:id
 * data: Transfer
 */
export const getTransferDetail = (id, config = {}) =>
  request({ url: `/trade/transfer/${id}`, method: 'GET', ...config })

/**
 * 发起划转
 * POST /trade/transfer
 * body: { chain, from, to, token?, amount, two_factor_method?, two_factor?, security_password?, security_ticket? }
 * data: Transfer
 */
export const createTransfer = (data, config = {}) =>
  request({ url: '/trade/transfer', method: 'POST', data, ...config })
