<template>
  <article class="sm-card">
    <div class="sm-card__top">
      <span class="sm-card__time">{{ timeText }}</span>
      <button v-if="showTrader" type="button" class="sm-card__trader" @click="$emit('trader', trade)">
        <img v-if="trade.traderAvatar" class="sm-card__avatar" :src="trade.traderAvatar" alt="" @error="hideAvatar" />
        <i v-else class="sm-card__letter">{{ letter }}</i>
        <span>{{ traderLabel }}</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9 6l6 6-6 6" />
        </svg>
      </button>
    </div>

    <div class="sm-card__action">
      <span class="sm-card__tag" :class="trade.buy ? 'is-buy' : 'is-sell'">{{ actionLabel }}</span>
      <p class="sm-card__sentence">
        <span>{{ trade.buy ? $t('trade.buy') : $t('trade.sell') }}</span>
        <b>{{ plainAmount(trade.baseAmount) }}</b>
        <span>{{ trade.symbol }}</span>
        <span>{{ trade.buy ? $t('signal.pay') : $t('signal.receive') }}</span>
        <b>{{ plainAmount(trade.quoteAmount) }}</b>
        <span>{{ trade.quoteSymbol }}</span>
      </p>
    </div>

    <button type="button" class="sm-card__token" @click="openToken">
      <span class="sm-card__logo-wrap">
        <img class="sm-card__logo" :src="trade.logo || placeholder" alt="" @error="onLogoError" />
        <img v-if="chainLogo" class="sm-card__chain" :src="chainLogo" alt="" />
      </span>
      <b>{{ trade.symbol }}</b>
    </button>

    <div class="sm-card__metrics">
      <div v-if="!trade.buy" class="sm-card__metric">
        <span>{{ $t('signal.unrealized') }}</span>
        <b :class="pnlClass(trade.unrealized)">{{ pnlText(trade.unrealized) }}</b>
      </div>
      <div class="sm-card__metric">
        <span>{{ trade.buy ? $t('signal.buyPrice') : $t('signal.sellPrice') }}</span>
        <b>{{ dashPrice(trade.price) }}</b>
      </div>
      <div class="sm-card__metric">
        <span>{{ trade.buy ? $t('signal.buyMcap') : $t('signal.sellMcap') }}</span>
        <b>{{ dashAmount(trade.marketCap) }}</b>
      </div>
      <div class="sm-card__metric">
        <span>{{ $t('signal.currentMcap') }}</span>
        <b>{{ dashAmount(trade.currentMarketCap) }}</b>
      </div>
    </div>
  </article>
</template>

<script>
import { showToast } from 'vant'
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import { chainIcon } from '@/utils/chain'
import { dashAmount, dashPrice, maskedAddress, plainAmount, signedCompactUsd, tokenPath } from '@/utils/signal'
import { ageLabel } from '@/utils/scan'

export default {
  name: 'SmartMoneyTradeCard',
  props: {
    trade: { type: Object, required: true },
    showTrader: { type: Boolean, default: true },
    now: { type: Number, default: 0 }
  },
  emits: ['trader'],
  data() {
    return { placeholder }
  },
  computed: {
    letter() {
      const addr = (this.trade.traderAddress || '').trim()
      return addr ? addr[0] : '?'
    },
    traderLabel() {
      return this.trade.traderName || maskedAddress(this.trade.traderAddress) || '--'
    },
    chainLogo() {
      return chainIcon(this.trade.chain)
    },
    actionLabel() {
      if (this.trade.action === 'close') return this.$t('signal.closePosition')
      if (this.trade.action === 'reduce') return this.$t('signal.reducePosition')
      return this.$t('signal.addPosition')
    },
    timeText() {
      const label = ageLabel(this.trade.createdAt, this.now || Date.now())
      if (!label) return '--'
      return this.$t('signal.ago').replace('{t}', label)
    }
  },
  methods: {
    dashAmount,
    dashPrice,
    plainAmount,
    pnlText(value) {
      if (value === null || value === undefined || value === '') return '--'
      return signedCompactUsd(value)
    },
    pnlClass(value) {
      const n = Number(value)
      if (!isFinite(n) || n === 0) return ''
      return n < 0 ? 'is-down' : 'is-up'
    },
    openToken() {
      const path = tokenPath(this.trade.chain, this.trade.address)
      if (!path) {
        showToast(this.$t('home.missingToken'))
        return
      }
      this.$router.push(path)
    },
    hideAvatar(e) {
      e.target.style.display = 'none'
    },
    onLogoError(e) {
      if (e.target.src !== placeholder) e.target.src = placeholder
    }
  }
}
</script>

<style lang="scss" scoped>
.sm-card {
  padding: 28px 24px;
  background: var(--bg-card);
  border-radius: 32px;

  &__top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }
  &__time {
    font-size: 22px;
    color: var(--text-tertiary);
  }
  &__trader {
    display: inline-flex;
    align-items: center;
    max-width: 70%;
    min-width: 0;
    font-size: 22px;
    font-weight: 500;
    color: var(--text-primary);
    span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    svg {
      flex-shrink: 0;
      width: 24px;
      height: 24px;
      margin-left: 2px;
      color: var(--text-tertiary);
    }
  }
  &__avatar,
  &__letter {
    flex-shrink: 0;
    width: 32px;
    height: 32px;
    margin-right: 8px;
    border-radius: 50%;
  }
  &__avatar {
    object-fit: cover;
    background: var(--bg-elevated);
  }
  &__letter {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 16px;
    font-style: normal;
    color: var(--text-primary);
    background: var(--bg-elevated);
  }

  &__action {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
    margin-top: 20px;
    padding: 8px;
    background: var(--bg);
    border-radius: 8px;
  }
  &__tag {
    flex-shrink: 0;
    padding: 4px 8px;
    font-size: 22px;
    border-radius: 4px;
    &.is-buy {
      color: var(--up);
      background: rgba(3, 195, 118, 0.12);
    }
    &.is-sell {
      color: var(--down);
      background: rgba(250, 81, 81, 0.12);
    }
  }
  &__sentence {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    font-size: 22px;
    color: var(--text-tertiary);
    text-overflow: ellipsis;
    white-space: nowrap;
    b {
      font-weight: 500;
      color: var(--text-primary);
    }
    span + b,
    b + span,
    span + span {
      margin-left: 6px;
    }
  }

  &__token {
    display: flex;
    align-items: center;
    width: 100%;
    margin-top: 20px;
    text-align: left;
    b {
      min-width: 0;
      overflow: hidden;
      font-size: 28px;
      font-weight: 600;
      color: var(--text-primary);
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
  &__logo-wrap {
    position: relative;
    flex-shrink: 0;
    width: 64px;
    height: 64px;
    margin-right: 16px;
  }
  &__logo {
    width: 64px;
    height: 64px;
    object-fit: cover;
    background: var(--bg-elevated);
    border-radius: 50%;
  }
  &__chain {
    position: absolute;
    right: -2px;
    bottom: -2px;
    width: 24px;
    height: 24px;
    background: var(--bg-card);
    border: 2px solid var(--bg-card);
    border-radius: 50%;
    object-fit: cover;
  }

  &__metrics {
    display: flex;
    gap: 8px;
    margin-top: 20px;
  }
  &__metric {
    flex: 1;
    min-width: 0;
    span {
      display: block;
      overflow: hidden;
      font-size: 20px;
      color: var(--text-tertiary);
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    b {
      display: block;
      margin-top: 8px;
      overflow: hidden;
      font-size: 22px;
      font-weight: 500;
      color: var(--text-primary);
      text-overflow: ellipsis;
      white-space: nowrap;
      &.is-up {
        color: var(--up);
      }
      &.is-down {
        color: var(--down);
      }
    }
  }
}
</style>
