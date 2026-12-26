// 浏览器环境的最小替身 + 假后端：请求走真的 request.js / axios，只在最后一步换成 backend(config)。
import './hooks.mjs'
import axios from 'axios'
import { createRenderer } from 'vue'

// 静态 import 早于钩子生效，vant 替身只能动态取
export const { toasts } = await import('vant')

const store = new Map([['token', 'test-token']])
const local = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k)
}
const noop = () => {}
const el = () => ({ style: {}, setAttribute: noop, appendChild: noop, addEventListener: noop, removeEventListener: noop })
Object.assign(globalThis, {
  localStorage: local,
  sessionStorage: local,
  window: globalThis,
  addEventListener: noop,
  removeEventListener: noop,
  dispatchEvent: noop,
  location: { protocol: 'https:', host: 'test.invalid', hash: '', href: 'https://test.invalid/' },
  document: { ...el(), documentElement: el(), body: el(), createElement: el, hidden: false, visibilityState: 'visible', cookie: '' },
  WebSocket: class { close() {} send() {} }
})

export const calls = []
let backend = () => ({ status: 404 })
/** fn(config, body) 返回 { status, data }；status 为 0 表示超时（没有响应） */
export const setBackend = (fn) => {
  backend = fn
  calls.length = 0
}
axios.defaults.adapter = async (config) => {
  const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data
  calls.push({ url: config.url, method: String(config.method).toUpperCase(), params: config.params, body, timeout: config.timeout })
  const r = await backend(config, body)
  if (!r.status) throw new axios.AxiosError('timeout of 15000ms exceeded', 'ECONNABORTED', config)
  const response = { status: r.status, data: r.data, headers: {}, config }
  if (r.status >= 300) throw new axios.AxiosError(`Request failed with status code ${r.status}`, 'ERR', config, null, response)
  return response
}
export const ok = (data) => ({ status: 200, data: { ok: true, data } })
export const fail = (status, reason, extra = {}) => ({ status, data: { ok: false, error: { reason, ...extra } } })
export const sent = (url) => calls.filter((c) => c.url === url)

const renderer = createRenderer({
  insert: noop, remove: noop, patchProp: noop, setText: noop, setElementText: noop,
  createElement: () => ({}), createText: () => ({}), createComment: () => ({}),
  parentNode: () => null, nextSibling: () => null
})
/** 真的 Vue 实例（data / computed / watch 都在跑），不渲染模板、不跑进出页面的钩子 */
export function mount(component, props = {}, events = {}) {
  const pushed = []
  const comp = { ...component, render: () => null, created: undefined, mounted: undefined, activated: undefined, deactivated: undefined, beforeUnmount: undefined, unmounted: undefined }
  const app = renderer.createApp(comp, { ...props, ...events })
  app.config.warnHandler = noop
  Object.assign(app.config.globalProperties, {
    $t: (k) => k,
    $i18n: { locale: 'zh' },
    $route: { path: '/trade', query: {}, params: {}, fullPath: '/trade' },
    $router: { push: (to) => pushed.push(to), replace: noop, back: noop }
  })
  const vm = app.mount({})
  return { vm, pushed }
}
export const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms))
