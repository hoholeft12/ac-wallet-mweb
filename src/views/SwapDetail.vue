<template>
  <div class="page-swap-detail">
    <header class="page-swap-detail__bar">
      <button type="button" class="page-swap-detail__back" :aria-label="$t('common.back')" @click="goBack">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M15 18l-6-6 6-6" />
        </svg>
      </button>
      <h1>{{ isEn ? 'Swap detail' : '兑换详情' }}</h1>
      <span class="page-swap-detail__spacer" />
    </header>

    <div v-if="loading && !record" class="page-swap-detail__state">
      <van-loading size="24" color="#8C8C8C" />
    </div>
    <div v-else-if="!record" class="page-swap-detail__state">
      <p>{{ $t('common.noData') }}</p>
      <button type="button" @click="load">{{ $t('common.retry') }}</button>
    </div>
    <div v-else class="page-swap-detail__body">
      <div class="page-swap-detail__status" :class="`is-${record.status}`">{{ statusText }}</div>
      <div class="page-swap-detail__pair">
        <div class="is-pay">-{{ record.fromAmount }} {{ record.fromSymbol }}</div>
        <div class="is-recv">+{{ record.toAmount }} {{ record.toSymbol }}</div>
      </div>

      <div class="page-swap-detail__row">
        <span>{{ isEn ? 'From' : '支付链' }}</span>
        <span>{{ record.fromChain || '--' }}</span>
      </div>
      <div class="page-swap-detail__row">
        <span>{{ isEn ? 'To' : '接收链' }}</span>
        <span>{{ record.toChain || '--' }}</span>
      </div>
      <div class="page-swap-detail__row">
        <span>{{ isEn ? 'Receive address' : '收款地址' }}</span>
        <span>{{ shortAddress(record.toAddress) || '--' }}</span>
      </div>
      <div class="page-swap-detail__row">
        <span>{{ isEn ? 'Fee' : '手续费' }}</span>
        <span>{{ record.feeUsd ? formatAmount(record.feeUsd) : '--' }}</span>
      </div>
      <div class="page-swap-detail__row">
        <span>Tx</span>
        <button v-if="record.txHash" type="button" @click="copyHash">{{ shortAddress(record.txHash, 6, 6) }}</button>
        <span v-else>--</span>
      </div>
      <div v-if="record.errorMessage" class="page-swap-detail__err">{{ record.errorMessage }}</div>
    </div>
  </div>
</template>

<script>
import { showToast } from 'vant'
import { getSwapDetail } from '@/api/swap'
import { copyText } from '@/utils/clipboard'
import { formatAmount, shortAddress } from '@/utils/format'
import { ensureLogin } from '@/utils/profileHub'
import { getToken } from '@/utils/request'
import { isTerminalSwapStatus, mapSwapRecord, swapStatusLabel } from '@/utils/swap'

export default {
  name: 'SwapDetail',
  data() {
    return {
      loading: true,
      record: null,
      pollTimer: null
    }
  },
  computed: {
    isEn() {
      return this.$i18n.locale === 'en'
    },
    swapId() {
      return this.$route.params.id
    },
    statusText() {
      return this.record ? swapStatusLabel(this.record.status, this.isEn) : ''
    }
  },
  created() {
    if (!ensureLogin(this.$router, this.$route.fullPath, true)) {
      this.loading = false
      return
    }
    this.load()
  },
  beforeUnmount() {
    this.stopPoll()
  },
  methods: {
    formatAmount,
    shortAddress,
    goBack() {
      if (window.history.length > 1) this.$router.back()
      else this.$router.replace({ path: '/history', query: { type: 'swap' } })
    },
    stopPoll() {
      if (this.pollTimer) clearInterval(this.pollTimer)
      this.pollTimer = null
    },
    async load() {
      if (!getToken() || !this.swapId) return
      this.loading = true
      try {
        const res = await getSwapDetail(this.swapId, { silent: true })
        if (res && res.ok) this.record = mapSwapRecord(res.data)
        else this.record = null
        this.startPoll()
      } catch (e) {
        this.record = null
      } finally {
        this.loading = false
      }
    },
    startPoll() {
      this.stopPoll()
      if (!this.record || isTerminalSwapStatus(this.record.status)) return
      this.pollTimer = setInterval(() => this.refresh(), 3000)
    },
    async refresh() {
      if (!this.swapId) return
      try {
        const res = await getSwapDetail(this.swapId, { silent: true })
        if (res && res.ok) {
          this.record = mapSwapRecord(res.data)
          if (isTerminalSwapStatus(this.record.status)) this.stopPoll()
        }
      } catch (e) {
        // keep polling
      }
    },
    async copyHash() {
      if (!this.record || !this.record.txHash) return
      showToast((await copyText(this.record.txHash)) ? this.$t('common.copied') : this.$t('common.copyFailed'))
    }
  }
}
</script>

<style lang="scss" scoped>
.page-swap-detail {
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
    h1 {
      font-size: 32px;
      font-weight: 600;
    }
  }
  &__back {
    width: 64px;
    height: 64px;
    display: flex;
    align-items: center;
    justify-content: center;
    svg {
      width: 44px;
      height: 44px;
    }
  }
  &__spacer {
    width: 64px;
  }
  &__state {
    padding: 160px 32px;
    text-align: center;
    color: var(--text-tertiary);
    button {
      margin-top: 16px;
      padding: 12px 28px;
      border-radius: 999px;
      background: var(--bg-elevated);
    }
  }
  &__body {
    padding: 16px 32px 48px;
  }
  &__status {
    font-size: 36px;
    font-weight: 700;
    margin-bottom: 24px;
    &.is-success {
      color: var(--up, #03c376);
    }
    &.is-failed,
    &.is-timeout {
      color: var(--down, #ff5a5a);
    }
  }
  &__pair {
    padding: 28px;
    border-radius: 20px;
    background: var(--bg-card);
    margin-bottom: 24px;
    font-size: 32px;
    font-weight: 600;
    .is-pay {
      color: var(--down, #ff5a5a);
    }
    .is-recv {
      margin-top: 12px;
      color: var(--up, #03c376);
    }
  }
  &__row {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    padding: 18px 0;
    font-size: 26px;
    color: var(--text-secondary);
    border-bottom: 1px solid var(--border-gutter);
    span:last-child,
    button {
      color: var(--text-primary);
      text-align: right;
      word-break: break-all;
    }
  }
  &__err {
    margin-top: 24px;
    font-size: 24px;
    color: var(--down, #ff5a5a);
  }
}
</style>
