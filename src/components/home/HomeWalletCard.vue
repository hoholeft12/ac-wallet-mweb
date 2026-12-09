<template>
  <section class="home-wallet">
    <div class="home-wallet__head">
      <div class="home-wallet__name" @click="$emit('switch')">
        <span class="home-wallet__name-text">{{ walletName }}</span>
        <img class="home-wallet__chevron" :src="chevronIcon" alt="" />
      </div>
      <img class="home-wallet__copy" :src="copyIcon" alt="" @click="$emit('copy')" />
    </div>

    <div class="home-wallet__body">
      <div class="home-wallet__total-row">
        <div class="home-wallet__total">
          <span class="home-wallet__int">{{ totalParts.int }}</span>
          <span v-if="totalParts.frac" class="home-wallet__frac">{{ totalParts.frac }}</span>
        </div>
        <button class="home-wallet__receive" type="button" @click="$emit('receive')">接收</button>
      </div>
      <div class="home-wallet__today">
        <span class="home-wallet__today-label">今日</span>
        <span class="home-wallet__today-value" :class="changeUp ? 'up' : 'down'">{{ changeText }}</span>
      </div>
    </div>
  </section>
</template>

<script>
import chevronIcon from '@/assets/images/home/chevron_left.svg'
import copyIcon from '@/assets/images/home/copy.svg'
import { formatNumber } from '@/utils/format'

export default {
  name: 'HomeWalletCard',
  props: {
    walletName: { type: String, default: '钱包' },
    totalUsd: { type: [String, Number], default: 0 },
    changeUsd: { type: [String, Number], default: 0 },
    changePercent: { type: [String, Number], default: 0 }
  },
  emits: ['switch', 'copy', 'receive'],
  data() {
    return { chevronIcon, copyIcon }
  },
  computed: {
    totalParts() {
      const text = `$${formatNumber(this.totalUsd || 0, 2)}`
      const dot = text.indexOf('.')
      return dot < 0 ? { int: text, frac: '' } : { int: text.slice(0, dot), frac: text.slice(dot) }
    },
    changeUp() {
      return !String(this.changeUsd || this.changePercent || 0).startsWith('-')
    },
    changeText() {
      const usd = Number(this.changeUsd) || 0
      const pct = Number(this.changePercent) || 0
      const sign = this.changeUp ? '+' : '-'
      return `${sign}$${formatNumber(Math.abs(usd), 2)} (${sign}${Math.abs(pct).toFixed(2)}%)`
    }
  }
}
</script>

<style lang="scss" scoped>
.home-wallet {
  padding: 0 32px;

  &__head {
    display: flex;
    align-items: center;
    height: 40px;
  }
  &__name {
    display: flex;
    align-items: center;
    min-width: 0;
  }
  &__name-text {
    overflow: hidden;
    font-size: 24px;
    line-height: 32px;
    color: var(--text-secondary);
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  &__chevron {
    width: 24px;
    height: 24px;
    margin-left: 16px;
    transform: rotate(270deg);
  }
  &__copy {
    width: 32px;
    height: 32px;
    margin-left: auto; // Flutter: wallet name ... Spacer ... copy icon pinned right
    padding: 8px 0 8px 8px; // hitSlop 8
    box-sizing: content-box;
  }

  &__body {
    height: 130px;
    margin-top: 8px;
  }
  &__total-row {
    display: flex;
    align-items: center;
  }
  &__total {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    color: var(--text-primary);
    font-weight: 600;
    line-height: 80px;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  &__int {
    font-size: 64px;
  }
  &__frac {
    font-size: 40px;
  }
  &__receive {
    min-width: 144px;
    height: 64px;
    padding: 0 24px;
    border: 0;
    border-radius: 999px;
    background: var(--accent);
    font-size: 24px;
    font-weight: 500;
    color: #fff;
    &:active {
      background: var(--accent-pressed);
    }
  }
  &__today {
    display: flex;
    align-items: center;
    margin-top: 8px;
    font-size: 24px;
    line-height: 32px;
  }
  &__today-label {
    margin-right: 8px;
    color: var(--text-secondary);
  }
  &__today-value {
    font-weight: 500;
  }
}
</style>
