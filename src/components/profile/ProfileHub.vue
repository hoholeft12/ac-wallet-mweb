<template>
  <van-popup
    :show="visible"
    position="left"
    teleport="body"
    class="profile-hub"
    :overlay-style="{ background: 'var(--mask)' }"
    @update:show="visible = $event"
    @open="onOpen"
  >
    <div class="profile-hub__body">
      <header class="profile-hub__head">
        <div class="profile-hub__avatar" :class="{ 'is-online': loggedIn }">
          <img v-if="showAvatar" class="profile-hub__avatar-img" :src="avatarUrl" alt="" @error="avatarBroken = true" />
          <img v-else class="profile-hub__avatar-mark" :src="defaultAvatar" alt="" />
        </div>
        <div class="profile-hub__who">
          <div class="profile-hub__name">{{ displayName }}</div>
          <div class="profile-hub__sub">{{ displaySub }}</div>
        </div>
        <button class="profile-hub__close" type="button" :aria-label="$t('common.close')" @click="visible = false">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </header>

      <nav class="profile-hub__menu">
        <button
          v-for="item in items"
          :key="item.key"
          type="button"
          class="profile-hub__item"
          :class="{ 'is-danger': item.danger, 'is-split': item.split }"
          @click="onItem(item)"
        >
          <span class="profile-hub__icon" v-html="icons[item.icon]" />
          <span class="profile-hub__label">{{ item.label }}</span>
          <span v-if="item.trailing" class="profile-hub__trail">{{ item.trailing }}</span>
          <svg v-else-if="!item.plain" class="profile-hub__chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </button>
      </nav>
    </div>
  </van-popup>
</template>

<script>
import { showConfirmDialog, showToast } from 'vant'
import { logout } from '@/api/auth'
import defaultAvatar from '@/assets/images/home/avatar_ac_dark.svg'
import { goLogin } from '@/utils/loginRedirect'
import { closeProfileHub, ensureLogin, profileHubState } from '@/utils/profileHub'
import { getToken } from '@/utils/request'
import { clearUserProfile, loadUserProfile, userProfileState } from '@/utils/userProfile'

const CONTACT_URL = 'https://t.me/AstraCore_Dex'
const DOWNLOAD_URL = 'https://api.astracorewallet.app/website/download'
const ABOUT_URL = {
  zh: 'https://astracore-dex.gitbook.io/astracore-dex-docs/',
  en: 'https://astracore-dex.gitbook.io/astracore-dex-docs-english/'
}

const svg = (body) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`

const ICONS = {
  wallet: svg('<path d="M3.5 8.2V17a2 2 0 002 2h13a2 2 0 002-2v-7a2 2 0 00-2-2H5.5a2 2 0 01-2-2V6a2 2 0 012-2h12"/><circle cx="16.2" cy="13.2" r="1" fill="currentColor" stroke="none"/>'),
  invite: svg('<path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="3"/><path d="M19 8v6M22 11h-6"/>'),
  presets: svg('<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2.2"/><circle cx="15" cy="12" r="2.2"/><circle cx="8" cy="18" r="2.2"/>'),
  language: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>'),
  contact: svg('<path d="M21 5L3 11.2l6.6 2.2L12 21l2.4-6.4L21 5z"/>'),
  about: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 8h.01"/>'),
  download: svg('<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>'),
  login: svg('<path d="M15 4h4v16h-4"/><path d="M4 12h11M11 8l4 4-4 4"/>'),
  logout: svg('<path d="M10 4h8v16h-8"/><path d="M14 12H3M6 8L2 12l4 4"/>')
}

export default {
  name: 'ProfileHub',
  data() {
    return {
      defaultAvatar,
      icons: ICONS,
      avatarBroken: false
    }
  },
  computed: {
    visible: {
      get() {
        return profileHubState.show
      },
      set(value) {
        profileHubState.show = !!value
      }
    },
    loggedIn() {
      const stamp = `${profileHubState.show}:${userProfileState.revision}:${userProfileState.profile ? 1 : 0}`
      return !!getToken() && stamp.length > 0
    },
    profile() {
      return this.loggedIn ? userProfileState.profile : null
    },
    avatarUrl() {
      return this.loggedIn ? userProfileState.avatar : ''
    },
    showAvatar() {
      return !!this.avatarUrl && !this.avatarBroken
    },
    displayName() {
      if (!this.loggedIn) return this.$t('profile.guest')
      const p = this.profile || {}
      return p.nickname || p.email || this.$t('profile.user')
    },
    displaySub() {
      if (!this.loggedIn) return this.$t('profile.guestHint')
      const p = this.profile || {}
      if (p.nickname && p.email) return p.email
      if (p.id) return `UID ${p.id}`
      return ''
    },
    items() {
      const lang = this.$i18n.locale === 'en' ? this.$t('common.enLabel') : this.$t('common.zhLabel')
      const authed = this.loggedIn
      return [
        { key: 'wallet', icon: 'wallet', label: this.$t('profile.wallet'), needLogin: true, to: '/profile/wallet' },
        { key: 'invite', icon: 'invite', label: this.$t('profile.invite'), needLogin: true, to: '/profile/invite' },
        { key: 'presets', icon: 'presets', label: this.$t('profile.presets'), needLogin: true, to: '/profile/trade-presets' },
        { key: 'language', icon: 'language', label: this.$t('profile.language'), trailing: lang },
        { key: 'contact', icon: 'contact', label: this.$t('profile.contact'), href: CONTACT_URL },
        { key: 'about', icon: 'about', label: this.$t('profile.about'), href: ABOUT_URL[this.$i18n.locale] || ABOUT_URL.zh },
        { key: 'download', icon: 'download', label: this.$t('profile.download'), href: DOWNLOAD_URL },
        {
          key: 'auth',
          icon: authed ? 'logout' : 'login',
          label: authed ? this.$t('profile.logout') : this.$t('profile.login'),
          danger: authed,
          split: true,
          plain: true
        }
      ]
    }
  },
  watch: {
    avatarUrl() {
      this.avatarBroken = false
    }
  },
  methods: {
    onOpen() {
      this.avatarBroken = false
      if (getToken()) loadUserProfile()
    },
    openExternal(url) {
      closeProfileHub()
      window.open(url, '_blank', 'noopener')
    },
    onItem(item) {
      if (item.key === 'language') {
        this.$toggleLocale()
        return
      }
      if (item.href) {
        this.openExternal(item.href)
        return
      }
      if (item.key === 'auth') {
        if (this.loggedIn) this.onLogout()
        else {
          closeProfileHub()
          goLogin(this.$router, this.$route.fullPath)
        }
        return
      }
      if (item.needLogin && !ensureLogin(this.$router, item.to)) return
      closeProfileHub()
      if (item.to) this.$router.push(item.to)
    },
    async onLogout() {
      try {
        await showConfirmDialog({
          message: this.$t('profile.logoutConfirm'),
          confirmButtonText: this.$t('profile.logout'),
          cancelButtonText: this.$t('common.cancel')
        })
      } catch (e) {
        return
      }
      try {
        await logout()
      } catch (e) {
        // logout() still clears the local token in finally
      }
      clearUserProfile()
      closeProfileHub()
      showToast(this.$t('profile.loggedOut'))
      if (String(this.$route.path || '').indexOf('/profile/') === 0) {
        this.$router.replace('/')
      }
    }
  }
}
</script>

<style lang="scss">
.profile-hub.van-popup {
  width: 620px;
  max-width: 86%;
  height: 100%;
  background: var(--bg);
}
</style>

<style lang="scss" scoped>
.profile-hub__body {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding-top: var(--safe-top);
  padding-bottom: var(--safe-bottom);
  background: var(--bg);
  color: var(--text-primary);
}

.profile-hub__head {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 36px 28px 28px;
}

.profile-hub__avatar {
  position: relative;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 96px;
  height: 96px;
  border-radius: 50%;
  background: var(--bg-card);
  overflow: hidden;

  &.is-online::after {
    content: '';
    position: absolute;
    right: 4px;
    bottom: 4px;
    width: 18px;
    height: 18px;
    border: 3px solid var(--bg);
    border-radius: 50%;
    background: var(--accent);
  }
}

.profile-hub__avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.profile-hub__avatar-mark {
  width: 48px;
  height: 48px;
}

.profile-hub__who {
  flex: 1;
  min-width: 0;
}

.profile-hub__name {
  overflow: hidden;
  font-size: 34px;
  font-weight: 600;
  line-height: 46px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.profile-hub__sub {
  margin-top: 4px;
  overflow: hidden;
  font-size: 24px;
  line-height: 34px;
  color: var(--text-tertiary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.profile-hub__close {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  border-radius: 50%;
  color: var(--text-secondary);

  svg {
    width: 36px;
    height: 36px;
  }

  &:active {
    background: var(--bg-card);
  }
}

.profile-hub__menu {
  flex: 1;
  overflow-y: auto;
  padding: 8px 16px 24px;
  -webkit-overflow-scrolling: touch;
}

.profile-hub__item {
  display: flex;
  align-items: center;
  width: 100%;
  height: 96px;
  padding: 0 16px;
  border-radius: 20px;
  text-align: left;
  color: var(--text-primary);

  &:active {
    background: var(--bg-card);
  }

  &.is-split {
    margin-top: 12px;
    border-top: 1px solid var(--border-gutter);
    border-radius: 0 0 20px 20px;
  }

  &.is-danger {
    color: var(--down);
  }
}

.profile-hub__icon {
  flex: none;
  display: flex;
  width: 40px;
  height: 40px;

  :deep(svg) {
    width: 40px;
    height: 40px;
  }
}

.profile-hub__label {
  flex: 1;
  min-width: 0;
  margin-left: 20px;
  overflow: hidden;
  font-size: 28px;
  line-height: 40px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.profile-hub__trail {
  flex: none;
  margin-left: 12px;
  font-size: 24px;
  color: var(--text-tertiary);
}

.profile-hub__chevron {
  flex: none;
  width: 28px;
  height: 28px;
  margin-left: 8px;
  color: var(--text-tertiary);
}

.profile-hub__item.is-danger .profile-hub__chevron,
.profile-hub__item.is-danger .profile-hub__icon {
  color: var(--down);
}
</style>
