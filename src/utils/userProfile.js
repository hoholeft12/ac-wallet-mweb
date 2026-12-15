import { reactive } from 'vue'
import { bootstrap } from '@/api/auth'
import { getToken } from '@/utils/request'

const CACHE_KEY = 'ac_user_avatar'

function readCachedAvatar() {
  try {
    return getToken() ? sessionStorage.getItem(CACHE_KEY) || '' : ''
  } catch (e) {
    return ''
  }
}

export const userProfileState = reactive({
  profile: null,
  avatar: readCachedAvatar(),
  loadedToken: '',
  /** Bumped whenever the cached profile is cleared (logout / guest). */
  revision: 0
})

let inflight = null

export function clearUserProfile() {
  userProfileState.profile = null
  userProfileState.avatar = ''
  userProfileState.loadedToken = ''
  userProfileState.revision += 1
  try {
    sessionStorage.removeItem(CACHE_KEY)
  } catch (e) {
    // ignore
  }
}

/**
 * Fetch user profile via GET /user/bootstrap and cache avatar reactively.
 * Safe to call from both Home and Assets (deduplicates concurrent calls).
 */
export async function loadUserProfile(force = false) {
  const token = getToken()
  if (!token) {
    clearUserProfile()
    return null
  }
  if (!force && userProfileState.loadedToken === token && userProfileState.profile) {
    return userProfileState.profile
  }
  if (inflight) return inflight

  inflight = (async () => {
    try {
      const res = await bootstrap({ silent: true })
      if (getToken() !== token) return null
      if (res && res.ok && res.data && res.data.profile) {
        const profile = res.data.profile
        const avatar = String(profile.avatar || '').trim()
        userProfileState.profile = profile
        userProfileState.avatar = avatar
        userProfileState.loadedToken = token
        try {
          if (avatar) sessionStorage.setItem(CACHE_KEY, avatar)
          else sessionStorage.removeItem(CACHE_KEY)
        } catch (e) {
          // ignore
        }
        return profile
      }
      return null
    } catch (e) {
      return null
    } finally {
      inflight = null
    }
  })()

  return inflight
}
