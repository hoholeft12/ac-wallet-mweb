import request from '@/utils/request'

/** 闪兑代币目录。params: { chain?, q?, offset, limit } */
export const getSwapTokens = (params, config = {}) =>
  request({ url: '/swap/tokens', method: 'GET', params, ...config })

/**
 * 闪兑报价（需登录）
 * params: { from_chain, to_chain, from_token, to_token, amount(raw), from_decimals, to_decimals }
 */
export const previewSwap = (params, config = {}) =>
  request({ url: '/swap/preview', method: 'GET', params, ...config })

/** 提交闪兑。body: { preview_id, max_slippage?, bridge_selection? } */
export const executeSwap = (data, config = {}) =>
  request({ url: '/swap/execute', method: 'POST', data, ...config })

/** 闪兑记录列表。params: { page, page_size, status?, ... } */
export const getSwapRecords = (params, config = {}) =>
  request({ url: '/swap/records', method: 'GET', params, ...config })

/** 闪兑详情 */
export const getSwapDetail = (swapId, config = {}) =>
  request({ url: `/swap/${swapId}`, method: 'GET', ...config })
