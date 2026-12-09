import request from '@/utils/request'

export { getMemeSummary } from '@/api/home'

/**
 * 全局配置（扫链 Tab）。无需登录；**裸 JSON，没有 { ok, data, error } 外壳**。
 * 扫链只用 `support_networks`（链 Tab 顺序）与 `meme_protocols`（按链分组的启用协议）。
 */
export const getGlobalConfig = (config = {}) => request({ url: '/global.json', method: 'GET', ...config })

/**
 * 内盘进度桶，对应三个子 Tab（与 Flutter MemeBoardTab 一致）。
 * newly 新代币 0–50 / aboutFilled 即将发行 50–99.99 / filled 已迁移 100。
 */
export const MEME_TABS = [
  { key: 'newly', label: '新代币', begin: 0, end: 50 },
  { key: 'aboutFilled', label: '即将发行', begin: 50, end: 99.99 },
  { key: 'filled', label: '已迁移', begin: 100, end: 100 }
]

/**
 * 扫链列表（无需登录，服务端缓存约 15s）。
 * params: { protocol(必填，同链多个用逗号), chain, begin_bounding_curve, end_bounding_curve, offset(条数偏移), limit(1~100), trench:1 }
 * trench=1 为扫链卡片多返回 `trench` 扩展字段（窗口涨跌 / Dev 状态 / 狙击 / 捆绑 / 安全项），Flutter 一直带。
 */
export const getMemeBoard = (params, config = {}) =>
  request({ url: '/board/meme', method: 'GET', params, ...config })
