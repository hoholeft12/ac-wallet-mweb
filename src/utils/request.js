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
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token)
export const clearToken = () => localStorage.removeItem(TOKEN_KEY)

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
 * AstraCore envelope: { ok: boolean, data: any, error: { code, message } | null }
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
      if (res.error && (res.error.code === 401 || res.error.code === 'UNAUTHORIZED')) {
        clearToken()
      }
    }
    return res
  },
  (error) => {
    const config = error.config || {}
    const body = error.response && error.response.data
    const message =
      (body && body.error && body.error.message) ||
      (error.code === 'ECONNABORTED' ? '请求超时' : '网络异常，请稍后重试')
    if (error.response && error.response.status === 401) {
      clearToken()
    }
    if (!config.silent) {
      showToast(message)
    }
    return Promise.reject(error)
  }
)

/**
 * request({ url, method, params, data, headers, silent })
 */
export default ({ url, method = 'GET', params, data, headers, silent, plain }) => {
  return service({ url, method, params, data, headers, silent, plain })
}
