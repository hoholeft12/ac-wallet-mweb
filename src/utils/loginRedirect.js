const KEY = 'ac_login_redirect'

const safePath = (path) => typeof path === 'string' && path.startsWith('/') && !path.startsWith('/login')

export function saveLoginRedirect(path) {
  try {
    if (safePath(path)) sessionStorage.setItem(KEY, path)
  } catch (e) {
    // ignore
  }
}

export function peekLoginRedirect() {
  try {
    const v = sessionStorage.getItem(KEY) || ''
    return safePath(v) ? v : ''
  } catch (e) {
    return ''
  }
}

export function takeLoginRedirect(fallback = '/assets') {
  const v = peekLoginRedirect()
  try {
    sessionStorage.removeItem(KEY)
  } catch (e) {
    // ignore
  }
  return v || fallback
}

export function goLogin(router, redirect) {
  if (redirect) saveLoginRedirect(redirect)
  router.push({ path: '/login', query: redirect ? { redirect } : {} })
}
