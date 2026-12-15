<template>
  <transition name="open-app-fade">
    <div v-if="visible" class="open-app" :class="positionClass">
      <a
        class="open-app__link"
        :href="downloadUrl"
        @click.prevent="openApp"
      >
        <span class="open-app__logo">AC</span>
        <span class="open-app__text">{{ $t('openApp.text') }}</span>
      </a>
      <button
        type="button"
        class="open-app__close"
        :aria-label="$t('common.close')"
        @click.stop="dismiss"
      >
        <svg viewBox="0 0 16 16" width="24" height="24" fill="none">
          <path
            d="M4.5 4.5l7 7M11.5 4.5l-7 7"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
          />
        </svg>
      </button>
    </div>
  </transition>
</template>

<script>
import { DOWNLOAD_URL, openAstraCoreApp } from '@/utils/openApp'

const DISMISS_KEY = 'astracore_open_app_dismissed'

export default {
  name: 'OpenInAppPill',
  data() {
    let dismissed = false
    try {
      dismissed = sessionStorage.getItem(DISMISS_KEY) === '1'
    } catch (e) {
      dismissed = false
    }
    return {
      dismissed,
      downloadUrl: DOWNLOAD_URL
    }
  },
  computed: {
    visible() {
      if (this.dismissed) return false
      const name = this.$route && this.$route.name
      if (name === 'Login' || name === 'Search') return false
      return true
    },
    positionClass() {
      const name = this.$route && this.$route.name
      if (name === 'Trade') return 'is-above-tradebar'
      if (name === 'TokenDetail') return 'is-above-tokenbar'
      if (this.$route && this.$route.meta && this.$route.meta.hideTabBar) return 'is-bottom'
      return 'is-above-tabbar'
    }
  },
  methods: {
    openApp() {
      openAstraCoreApp()
    },
    dismiss() {
      this.dismissed = true
      try {
        sessionStorage.setItem(DISMISS_KEY, '1')
      } catch (e) {
        // ignore storage errors
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.open-app {
  position: fixed;
  left: 50%;
  z-index: 95;
  display: inline-flex;
  align-items: center;
  height: 72px;
  padding: 0 12px 0 16px;
  border-radius: 999px;
  background: rgba(24, 30, 36, 0.92);
  border: 1px solid rgba(3, 195, 118, 0.45);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  transform: translateX(-50%);
  white-space: nowrap;

  &.is-above-tabbar {
    bottom: calc(var(--tabbar-height) + var(--safe-bottom) + 48px);
  }

  &.is-above-tradebar {
    bottom: calc(var(--tabbar-height) + var(--safe-bottom) + 152px);
  }

  &.is-above-tokenbar {
    bottom: calc(var(--safe-bottom) + 140px);
  }

  &.is-bottom {
    bottom: calc(var(--safe-bottom) + 28px);
  }

  &__link {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    padding-right: 12px;
    color: var(--text-primary);
    text-decoration: none;
  }

  &__logo {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background: var(--accent);
    color: #0b0f14;
    font-size: 22px;
    font-weight: 700;
    letter-spacing: -0.5px;
  }

  &__text {
    font-size: 26px;
    font-weight: 600;
    color: #ffffff;
  }

  &__close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    padding: 0;
    border: 0;
    border-left: 1px solid rgba(255, 255, 255, 0.12);
    background: transparent;
    color: var(--text-secondary);
    cursor: pointer;

    svg {
      width: 24px;
      height: 24px;
    }
  }
}

.open-app-fade-enter-active,
.open-app-fade-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.open-app-fade-enter-from,
.open-app-fade-leave-to {
  opacity: 0;
  transform: translate(-50%, 16px);
}
</style>
