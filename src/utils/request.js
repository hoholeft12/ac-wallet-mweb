import axios from 'axios'
import { showToast } from 'vant'
import { getDeviceId } from './device'

export const TOKEN_KEY = 'token'

export const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY) || ''
  } catch (e) {
    return ''
  }
}
function notifyAuthChange() {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new Event('astracore:auth-change'))
}
export const setToken = (token) => {
  localStorage.setItem(TOKEN_KEY, token)
  notifyAuthChange()
}
export const clearToken = () => {
  localStorage.removeItem(TOKEN_KEY)
  notifyAuthChange()
}

const service = axios.create({
  baseURL: process.env.VUE_APP_BASE_API,
  timeout: 15000,
  responseType: 'json',
  headers: {
    'Content-Type': 'application/json'
  }
})

service.interceptors.request.use((config) => {
  config.headers = config.headers || {}
  // Public endpoints whose CORS allow-headers omit X-Source/X-Device-ID (e.g. /k-line)
  // use `plain: true` so the browser sends a CORS simple request without preflight.
  if (config.plain) {
    delete config.headers['Content-Type']
    return config
  }
  config.headers['X-Source'] = 'web'
  config.headers['X-Device-ID'] = getDeviceId()
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

/**
 * Session rejected by the auth middleware: HTTP 401 (`general.unauthorized`: expired / revoked / other device),
 * or HTTP 400 when the stored token can't even be parsed ("can not resolve header 'Authorization'").
 */
const isAuthFailure = (status, body) => {
  const err = (body && body.error) || {}
  if (status === 401 || err.reason === 'general.unauthorized') return true
  return status === 400 && /header 'Authorization'/.test(err.message || '')
}

/**
 * Clear the token this request was sent with; a newer token (signed in meanwhile) is kept.
 * Returns whether the request carried a token at all.
 */
const dropSession = (config) => {
  const sent = config && config.headers && config.headers.Authorization
  if (sent && sent === `Bearer ${getToken()}`) clearToken()
  return !!sent
}

/**
 * AstraCore envelope: { ok: boolean, data: any, error: { reason, message } | null }
 * The whole envelope is resolved; callers check `res.ok` and read `res.data`.
 * When `ok` is false, `error.message` is toasted (pass `silent: true` to skip).
 */
service.interceptors.response.use(
  (response) => {
    const res = response.data
    const silent = response.config.silent
    if (res && res.ok === false) {
      if (!silent) {
        showToast((res.error && res.error.message) || '请求失败')
      }
      if (isAuthFailure(response.status, res)) dropSession(response.config)
    }
    return res
  },
  (error) => {
    const config = error.config || {}
    const body = error.response && error.response.data
    const authFailed = !!error.response && isAuthFailure(error.response.status, body)
    // the raw auth messages are English internals ("session has expired", "can not resolve header ...")
    let message
    if (authFailed) message = dropSession(config) ? '登录已失效，请重新登录' : '请先登录'
    else {
      message =
        (body && body.error && body.error.message) ||
        (error.code === 'ECONNABORTED' ? '请求超时' : '网络异常，请稍后重试')
    }
    if (!config.silent) {
      showToast(message)
    }
    return Promise.reject(error)
  }
)

/** 从抛出的请求错误里取后端返回的 { reason, message, metadata }；没收到响应（超时、断网）或响应不是我们的格式时返回 null */
export const responseError = (e) => (e && e.response && e.response.data && e.response.data.error) || null

/**
 * request({ url, method, params, data, headers, silent, timeout })
 */
export default ({ url, method = 'GET', params, data, headers, silent, plain, timeout }) => {
  return service({ url, method, params, data, headers, silent, plain, timeout })
}
