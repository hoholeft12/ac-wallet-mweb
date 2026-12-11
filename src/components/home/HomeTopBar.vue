<template>
  <header class="home-top-bar">
    <div class="home-top-bar__inner">
      <div class="home-top-bar__avatar" @click="$emit('avatar')">
        <img v-if="showAvatar" class="home-top-bar__avatar-img" :src="avatarUrl" alt="" @error="avatarBroken = true" />
        <img v-else class="home-top-bar__avatar-mark" :src="defaultAvatar" alt="" />
      </div>

      <div class="home-top-bar__search" @click="$emit('search')">
        <img class="home-top-bar__search-icon" :src="searchIcon" alt="" />
        <span class="home-top-bar__search-text">{{ $t('home.searchPlaceholder') }}</span>
      </div>

      <div class="home-top-bar__lang" :aria-label="$t('common.language')" @click="$toggleLocale()">
        <svg class="home-top-bar__lang-icon" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8" />
          <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" />
        </svg>
        <span>{{ langLabel }}</span>
      </div>

      <div class="home-top-bar__wallet" @click="$emit('wallet')">
        <svg viewBox="0 0 24 24" fill="none">
          <path
            d="M4 7.5A2.5 2.5 0 0 1 6.5 5H17a1 1 0 0 1 1 1v2"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <path
            d="M4 7.5v10A2.5 2.5 0 0 0 6.5 20h12a1.5 1.5 0 0 0 1.5-1.5v-9A1.5 1.5 0 0 0 18.5 8h-12A2.5 2.5 0 0 1 4 5.5"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <circle cx="16" cy="14" r="1.4" fill="currentColor" />
        </svg>
      </div>
    </div>
  </header>
</template>

<script>
import defaultAvatar from '@/assets/images/home/avatar_ac_dark.svg'
import searchIcon from '@/assets/images/home/search.svg'

export default {
  name: 'HomeTopBar',
  props: {
    avatarUrl: { type: String, default: '' }
  },
  emits: ['avatar', 'search', 'wallet'],
  data() {
    return { defaultAvatar, searchIcon, avatarBroken: false }
  },
  computed: {
    showAvatar() {
      return !!this.avatarUrl && !this.avatarBroken
    },
    langLabel() {
      return this.$i18n.locale === 'en' ? 'EN' : '中'
    }
  },
  watch: {
    avatarUrl() {
      this.avatarBroken = false
    }
  }
}
</script>

<style lang="scss" scoped>
.home-top-bar {
  position: sticky;
  top: 0;
  z-index: 20;
  padding-top: var(--safe-top);
  background: var(--bg);

  &__inner {
    display: flex;
    align-items: center;
    gap: 16px;
    height: 110px;
    padding: 0 32px;
  }

  &__avatar {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 64px;
    height: 64px;
    border-radius: 50%;
    background: var(--bg-card);
    overflow: hidden;
  }
  &__avatar-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  &__avatar-mark {
    width: 40px;
  }

  &__search {
    display: flex;
    flex: 1;
    min-width: 0;
    align-items: center;
    height: 68px;
    padding: 0 24px;
    border-radius: 999px;
    background: var(--bg-card);
  }
  &__search-icon {
    flex-shrink: 0;
    width: 36px;
    height: 36px;
    margin-right: 12px;
  }
  &__search-text {
    overflow: hidden;
    font-size: 26px;
    line-height: 36px;
    color: var(--text-tertiary);
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__lang {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-width: 96px;
    height: 56px;
    padding: 0 14px;
    border-radius: 999px;
    background: var(--bg-card);
    font-size: 24px;
    font-weight: 600;
    line-height: 1;
    color: var(--text-primary);
  }
  &__lang-icon {
    width: 28px;
    height: 28px;
    color: var(--text-secondary);
  }

  &__wallet {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 56px;
    height: 56px;
    margin-right: -8px;
    color: var(--text-primary);
    svg {
      width: 44px;
      height: 44px;
    }
  }
}
</style>
