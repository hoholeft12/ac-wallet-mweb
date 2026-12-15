import { reactive } from 'vue'
import { showToast } from 'vant'
import { t } from '@/i18n'
import { goLogin, saveLoginRedirect } from '@/utils/loginRedirect'
import { getToken } from '@/utils/request'

export const profileHubState = reactive({
  show: false
})

export function openProfileHub() {
  profileHubState.show = true
}

export function closeProfileHub() {
  profileHubState.show = false
}

/** Need-login entries: toast and send the guest to /login?redirect=... */
export function ensureLogin(router, redirect, replace = false) {
  if (getToken()) return true
  showToast(t('common.loginFirst'))
  closeProfileHub()
  if (!router) return false
  if (replace) {
    saveLoginRedirect(redirect)
    router.replace({ path: '/login', query: redirect ? { redirect } : {} })
  } else {
    goLogin(router, redirect)
  }
  return false
}
