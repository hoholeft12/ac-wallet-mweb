import request, { clearToken, getToken, setToken } from '@/utils/request'
import { resetHomePopupSessions } from '@/utils/homePopups'
import { clearPendingMnemonic } from '@/utils/mnemonicStore'

/**
 * 登录。邮箱 / UID 登录在密码通过后必须再带 2FA：
 * 未带码时服务端返回 HTTP 428 + error.reason = account.2fa_required（见 isTwoFactorRequired）。
 * 成功 data: { token, expired_at }；本函数会把 token 写入 localStorage `token`。
 * params: { method: 'password' | 'uid', credential, password?, two_factor_method?: 'otp' | 'totp', two_factor? }
 */
export const login = async (params, config = {}) => {
  const res = await request({ url: '/user/login', method: 'POST', data: params, ...config })
  if (res && res.ok && res.data && res.data.token) setToken(res.data.token)
  return res
}

/** 登录前校验账号是否存在（不发 token） */
export const loginExists = (params, config = {}) =>
  request({ url: '/user/login/exists', method: 'POST', data: params, ...config })

/** 发邮箱验证码，source: login | register | forget_password | two_factor ... */
export const sendVerifyCode = (email, source = 'login', config = {}) =>
  request({ url: '/common/send_verify', method: 'POST', data: { email, source, language: 'zh-CN' }, ...config })

/** 校验邮箱验证码（不消耗验证码），data: { email, source, verify_code } */
export const checkVerifyCode = (data, config = {}) =>
  request({ url: '/common/check_verify', method: 'POST', data, ...config })

/** 邮箱注册，成功后写入 token；data: { email, password, verify_code, wallet_name?, referral_code?, challenge?, access_code?, envelop_no? } */
export const registerEmail = async (data, config = {}) => {
  const res = await request({ url: '/user/register', method: 'POST', data, ...config })
  if (res && res.ok && res.data && res.data.token) setToken(res.data.token)
  return res
}

/** 忘记密码重置登录密码；data: { email, password, verify_code?, google_code?, challenge? } */
export const forgetPassword = (data, config = {}) =>
  request({ url: '/user/forget_password', method: 'POST', data, ...config })

/** 验证 6 位安全密码或生物识别票据；data: { password?, security_ticket? } */
export const verifySecurityPassword = (data, config = {}) =>
  request({ url: '/user/security-password/verify', method: 'POST', data, ...config })

/** 快速创建 UID + 托管钱包（不绑邮箱、无密码），成功后写入 token */
export const quickRegister = async (data = {}, config = {}) => {
  const res = await request({ url: '/user/register/quick', method: 'POST', data, ...config })
  if (res && res.ok && res.data && res.data.token) setToken(res.data.token)
  return res
}

/** 引导信息：profile / 2FA / 未读数。登录后首屏调用 */
export const bootstrap = (config = {}) => request({ url: '/user/bootstrap', method: 'GET', ...config })

/** 登出：请求失败也清本地 token */
export const logout = async (config = {}) => {
  try {
    return await request({ url: '/user/logout', method: 'DELETE', silent: true, ...config })
  } finally {
    clearToken()
    clearPendingMnemonic()
    resetHomePopupSessions()
    try {
      sessionStorage.removeItem('ac_user_avatar')
    } catch (e) {
      // ignore
    }
  }
}

export const isLoggedIn = () => !!getToken()

/** axios 428 错误 → 是否需要 2FA；返回 { otp, totp, force_otp } 或 null */
export const isTwoFactorRequired = (err) => {
  const body = err && err.response && err.response.data
  const e = body && body.error
  if (err && err.response && err.response.status === 428) {
    return (e && e.metadata) || { otp: true, totp: false, force_otp: false }
  }
  if (e && e.reason === 'account.2fa_required') return e.metadata || { otp: true, totp: false, force_otp: false }
  return null
}

export const errorMessage = (err, fallback = '请求失败') => {
  const body = err && err.response && err.response.data
  return (body && body.error && body.error.message) || fallback
}
