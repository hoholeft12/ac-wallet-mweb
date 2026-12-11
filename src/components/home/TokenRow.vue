<template>
  <div class="token-row" @click="$emit('select', token)">
    <div class="token-row__avatar">
      <img class="token-row__logo" :src="logo || placeholder" alt="" loading="lazy" @error="onLogoError" />
      <img v-if="chainLogo" class="token-row__chain" :src="chainLogo" alt="" />
    </div>
    <div class="token-row__main">
      <div class="token-row__symbol">{{ token.symbol || '--' }}</div>
      <div class="token-row__sub">
        <span class="token-row__sub-item">{{ marketCap }}</span>
        <span class="token-row__sub-sep">&nbsp;&nbsp;·&nbsp;&nbsp;</span>
        <span class="token-row__sub-item">{{ volume }}</span>
      </div>
    </div>
    <div class="token-row__price" :class="priceFlashClass">{{ price }}</div>
    <div class="token-row__change" :class="changeClass">
      <span :style="changeFontStyle">{{ changeText }}</span>
    </div>
  </div>
</template>

<script>
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import { formatAmount, formatPrice, formatSignedPercent } from '@/utils/format'
import { chainIcon } from '@/utils/chain'

export default {
  name: 'TokenRow',
  props: {
    token: { type: Object, required: true },
    period: { type: String, default: '24h' }
  },
  emits: ['select'],
  data() {
    return { placeholder }
  },
  computed: {
    logo() {
      return this.token.logo_thumb || this.token.logo_url || ''
    },
    chainLogo() {
      return chainIcon(this.token.chain)
    },
    marketCap() {
      return formatAmount(this.token.market_cap)
    },
    volume() {
      return formatAmount(this.token[`volume_${this.period}`])
    },
    price() {
      return formatPrice(this.token.last_price_usd, { prefix: '' })
    },
    priceFlashClass() {
      if (this.token._flash === 'up') return 'is-flash-up'
      if (this.token._flash === 'down') return 'is-flash-down'
      return ''
    },
    change() {
      const v = this.token[`price_change_${this.period}`]
      return v === null || v === undefined || v === '' ? null : String(v)
    },
    changeText() {
      return this.change === null ? '-' : formatSignedPercent(this.change)
    },
    changeClass() {
      if (this.change === null) return 'is-empty'
      return this.change.trim().startsWith('-') ? 'is-down' : 'is-up'
    },
    changeFontStyle() {
      // Approximates Flutter FittedBox(scaleDown) inside the 60-wide block.
      const len = this.changeText.length
      return len > 8 ? { fontSize: `${(24 * 8) / len / 75}rem` } : null
    }
  },
  methods: {
    onLogoError(e) {
      if (e.target.src !== placeholder) e.target.src = placeholder
    }
  }
}
</script>

<style lang="scss" scoped>
.token-row {
  display: flex;
  align-items: center;
  padding: 20px 32px;

  &:active {
    background: rgba(255, 255, 255, 0.03);
  }

  &__avatar {
    position: relative;
    flex-shrink: 0;
    width: 60px;
    height: 56px;
    margin-right: 20px;
  }
  &__logo {
    display: block;
    width: 56px;
    height: 56px;
    border-radius: 50%;
    background: var(--bg-card);
    object-fit: cover;
  }
  &__chain {
    position: absolute;
    left: 34px;
    top: 32px;
    width: 24px;
    height: 24px;
    border: 1px solid var(--bg);
    border-radius: 50%;
    background: var(--bg);
  }

  &__main {
    flex: 1;
    min-width: 0;
  }
  &__symbol {
    overflow: hidden;
    font-size: 28px;
    font-weight: 600;
    line-height: 40px;
    color: var(--text-primary);
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  &__sub {
    display: flex;
    margin-top: 4px;
    font-size: 22px;
    line-height: 32px;
    color: var(--text-tertiary);
    white-space: nowrap;
  }
  &__sub-item {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  &__sub-sep {
    flex-shrink: 0;
  }

  &__price {
    flex-shrink: 0;
    max-width: 240px;
    margin-left: 16px;
    overflow: hidden;
    font-size: 28px;
    font-weight: 600;
    line-height: 40px;
    color: var(--text-primary);
    text-align: right;
    white-space: nowrap;
    text-overflow: ellipsis;
    transition: color 0.25s ease;

    &.is-flash-up {
      color: var(--up);
    }
    &.is-flash-down {
      color: var(--down);
    }
  }

  &__change {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 120px;
    height: 48px;
    margin-left: 32px;
    padding: 0 4px;
    border-radius: 8px;
    font-size: 24px;
    font-weight: 500;
    color: #fff;
    white-space: nowrap;

    &.is-up {
      background: var(--up);
    }
    &.is-down {
      background: var(--down);
    }
    &.is-empty {
      background: var(--bg-disable);
      color: var(--text-tertiary);
    }
  }
}
</style>
