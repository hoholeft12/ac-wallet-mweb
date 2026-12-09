<template>
  <div class="search-row" @click="$emit('select', token)">
    <div class="search-row__avatar">
      <img class="search-row__logo" :src="logo || placeholder" alt="" loading="lazy" @error="onLogoError" />
      <img v-if="chainLogo" class="search-row__chain" :src="chainLogo" alt="" />
    </div>
    <div class="search-row__main">
      <div class="search-row__title">
        <span class="search-row__symbol">{{ token.symbol || '--' }}</span>
        <span class="search-row__name">{{ token.name }}</span>
      </div>
      <div class="search-row__sub">
        <span class="search-row__tag">{{ chainText }}</span>
        <span class="search-row__sub-item">{{ marketCap }}</span>
      </div>
    </div>
    <div class="search-row__price">{{ price }}</div>
    <div class="search-row__change" :class="changeClass">{{ changeText }}</div>
  </div>
</template>

<script>
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import { formatAmount, formatPrice, formatSignedPercent } from '@/utils/format'
import { chainIcon, chainLabel } from '@/utils/chain'

export default {
  name: 'SearchResultRow',
  props: {
    /** /search entries[] item */
    token: { type: Object, required: true }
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
    chainText() {
      return chainLabel(this.token.chain)
    },
    marketCap() {
      const v = this.token.market_cap
      return v === null || v === undefined || v === '' ? '' : `市值 ${formatAmount(v)}`
    },
    price() {
      return formatPrice(this.token.price, { prefix: '$' })
    },
    change() {
      const v = this.token.price_change_24h
      return v === null || v === undefined || v === '' ? null : String(v)
    },
    changeText() {
      return this.change === null ? '-' : formatSignedPercent(this.change)
    },
    changeClass() {
      if (this.change === null) return 'is-empty'
      const n = Number(this.change)
      if (n === 0) return 'is-empty'
      return n < 0 ? 'is-down' : 'is-up'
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
.search-row {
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
  &__title {
    display: flex;
    align-items: baseline;
    min-width: 0;
    line-height: 40px;
  }
  &__symbol {
    flex-shrink: 0;
    max-width: 200px;
    overflow: hidden;
    font-size: 28px;
    font-weight: 600;
    color: var(--text-primary);
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  &__name {
    min-width: 0;
    margin-left: 12px;
    overflow: hidden;
    font-size: 22px;
    color: var(--text-tertiary);
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  &__sub {
    display: flex;
    align-items: center;
    margin-top: 4px;
    font-size: 22px;
    line-height: 32px;
    color: var(--text-tertiary);
    white-space: nowrap;
  }
  &__tag {
    flex-shrink: 0;
    margin-right: 12px;
    padding: 0 10px;
    border-radius: 6px;
    background: var(--bg-elevated);
    font-size: 20px;
    line-height: 30px;
    color: var(--text-secondary);
  }
  &__sub-item {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &__price {
    flex-shrink: 0;
    max-width: 220px;
    margin-left: 16px;
    overflow: hidden;
    font-size: 28px;
    font-weight: 600;
    line-height: 40px;
    color: var(--text-primary);
    text-align: right;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__change {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 120px;
    height: 48px;
    margin-left: 24px;
    padding: 0 4px;
    border-radius: 8px;
    font-size: 22px;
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
