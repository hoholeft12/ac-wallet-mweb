<template>
  <div class="page-invite">
    <header class="page-invite__bar">
      <button class="page-invite__back" type="button" :aria-label="$t('common.back')" @click="goBack">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M15 18l-6-6 6-6" />
        </svg>
      </button>
      <h1 class="page-invite__title">{{ $t('profile.inviteTitle') }}</h1>
      <span class="page-invite__spacer" />
    </header>

    <div v-if="loading" class="page-invite__state">
      <van-loading size="24" color="#8C8C8C">{{ $t('common.loading') }}</van-loading>
    </div>

    <div v-else class="page-invite__body">
      <section class="page-invite__card">
        <div class="page-invite__label">{{ $t('profile.inviteCode') }}</div>
        <div class="page-invite__code">{{ inviteCode || $t('profile.noInviteCode') }}</div>
        <button class="page-invite__btn" type="button" :disabled="!inviteCode" @click="copyCode">
          {{ $t('profile.copyCode') }}
        </button>
      </section>

      <section v-if="inviteLink" class="page-invite__card">
        <div class="page-invite__label">{{ $t('profile.inviteLink') }}</div>
        <div class="page-invite__link">{{ inviteLink }}</div>
        <button class="page-invite__btn is-ghost" type="button" @click="copyLink">{{ $t('profile.copyLink') }}</button>
      </section>

      <section class="page-invite__stats">
        <div
          v-for="item in stats"
          :key="item.key"
          class="page-invite__stat"
          :class="{ 'is-action': item.key === 'claim' }"
          @click="item.key === 'claim' && onClaim()"
        >
          <div class="page-invite__stat-val">{{ item.value }}</div>
          <div class="page-invite__stat-label">{{ item.label }}</div>
        </div>
      </section>

      <p v-if="rebateError" class="page-invite__hint">{{ $t('profile.rebatePlaceholder') }}</p>
      <p v-else class="page-invite__hint">{{ $t('profile.claimInApp') }}</p>
    </div>
  </div>
</template>

<script>
import { showToast } from 'vant'
import { getRebate } from '@/api/invite'
import { copyText } from '@/utils/clipboard'
import { formatNumber } from '@/utils/format'
import { openAstraCoreApp } from '@/utils/openApp'
import { ensureLogin } from '@/utils/profileHub'
import { getToken } from '@/utils/request'
import { loadUserProfile, userProfileState } from '@/utils/userProfile'

export default {
  name: 'Invite',
  data() {
    return {
      loading: true,
      rebate: null,
      rebateError: false
    }
  },
  computed: {
    profile() {
      return userProfileState.profile
    },
    inviteCode() {
      if (this.rebate && this.rebate.inviteCode) return String(this.rebate.inviteCode)
      const profile = this.profile || {}
      if (profile.invite_code) return String(profile.invite_code)
      const codes = profile.invite_codes || []
      const hit = codes.find((item) => item && item.code)
      return hit ? String(hit.code) : ''
    },
    inviteLink() {
      if (this.rebate && this.rebate.inviteUrl) return String(this.rebate.inviteUrl)
      const codes = (this.profile && this.profile.invite_codes) || []
      const hit = codes.find((item) => item && item.invite_url)
      return hit ? String(hit.invite_url) : ''
    },
    stats() {
      const data = this.rebate || {}
      const bound = data.stats && data.stats.bound
      return [
        { key: 'today', label: this.$t('profile.todayRebate'), value: this.usd(data.todayUsd) },
        { key: 'total', label: this.$t('profile.totalRebate'), value: this.usd(data.totalUsd) },
        { key: 'claim', label: this.$t('profile.claimable'), value: this.usd(data.claimableUsd) },
        { key: 'friends', label: this.$t('profile.friends'), value: bound === 0 || bound ? String(bound) : '--' }
      ]
    }
  },
  created() {
    if (!ensureLogin(this.$router, '/profile/invite', true)) {
      this.loading = false
      return
    }
    this.load()
  },
  methods: {
    usd(value) {
      if (value === null || value === undefined || value === '') return '--'
      const text = formatNumber(value, 2)
      return text === '--' ? '--' : `$${text}`
    },
    goBack() {
      if (window.history.length > 1) this.$router.back()
      else this.$router.replace('/')
    },
    async load() {
      if (!getToken()) return
      this.loading = true
      this.rebateError = false
      try {
        await loadUserProfile()
        const res = await getRebate({ silent: true })
        if (res && res.ok && res.data) this.rebate = res.data
        else this.rebateError = true
      } catch (e) {
        this.rebateError = true
      } finally {
        this.loading = false
      }
    },
    async copyCode() {
      showToast((await copyText(this.inviteCode)) ? this.$t('common.copySuccess') : this.$t('common.copyFailed'))
    },
    async copyLink() {
      showToast((await copyText(this.inviteLink)) ? this.$t('common.copySuccess') : this.$t('common.copyFailed'))
    },
    onClaim() {
      showToast(this.$t('profile.claimInApp'))
      openAstraCoreApp()
    }
  }
}
</script>

<style lang="scss" scoped>
.page-invite {
  min-height: 100vh;
  background: var(--bg);
  color: var(--text-primary);

  &__bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 96px;
    padding: 0 24px;
    padding-top: var(--safe-top);
    box-sizing: content-box;
  }
  &__back {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 64px;
    height: 64px;
    border-radius: 50%;
    color: var(--text-primary);
    svg {
      width: 44px;
      height: 44px;
    }
    &:active {
      background: var(--bg-card);
    }
  }
  &__title {
    font-size: 32px;
    font-weight: 600;
    line-height: 44px;
  }
  &__spacer {
    width: 64px;
  }

  &__state {
    padding: 160px 32px;
    text-align: center;
  }
  &__body {
    padding: 8px 32px 48px;
  }
  &__card {
    margin-bottom: 20px;
    padding: 28px 28px 24px;
    border-radius: 24px;
    background: var(--bg-card);
  }
  &__label {
    font-size: 24px;
    line-height: 34px;
    color: var(--text-tertiary);
  }
  &__code {
    margin-top: 12px;
    font-size: 40px;
    font-weight: 600;
    line-height: 52px;
    letter-spacing: 1px;
    word-break: break-all;
  }
  &__link {
    margin-top: 12px;
    font-size: 26px;
    line-height: 38px;
    color: var(--text-secondary);
    word-break: break-all;
  }
  &__btn {
    display: block;
    width: 100%;
    height: 80px;
    margin-top: 24px;
    border-radius: 40px;
    background: var(--accent);
    font-size: 28px;
    font-weight: 600;
    color: #111;
    &:active {
      background: var(--accent-pressed);
    }
    &:disabled {
      background: var(--bg-disable);
      color: var(--text-tertiary);
    }
    &.is-ghost {
      background: var(--bg-elevated);
      color: var(--text-primary);
    }
  }

  &__stats {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
  }
  &__stat {
    padding: 28px 24px;
    border-radius: 24px;
    background: var(--bg-card);
    &.is-action {
      cursor: pointer;
      &:active {
        opacity: 0.85;
      }
    }
  }
  &__stat-val {
    font-size: 32px;
    font-weight: 600;
    line-height: 44px;
  }
  &__stat-label {
    margin-top: 8px;
    font-size: 24px;
    line-height: 34px;
    color: var(--text-tertiary);
  }
  &__hint {
    margin-top: 24px;
    font-size: 24px;
    line-height: 36px;
    color: var(--text-tertiary);
  }
}
</style>
