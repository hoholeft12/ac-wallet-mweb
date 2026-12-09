<template>
  <div class="asset-row" @click="$emit('select', token)">
    <div class="asset-row__avatar">
      <img class="asset-row__logo" :src="token.logo_url || placeholder" alt="" loading="lazy" @error="onLogoError" />
      <img v-if="chainLogo" class="asset-row__chain" :src="chainLogo" alt="" />
    </div>

    <div class="asset-row__main">
      <div class="asset-row__symbol">
        <span class="asset-row__symbol-text">{{ token.symbol || '--' }}</span>
        <span v-if="token.is_hidden" class="asset-row__risk">高风险</span>
      </div>
      <div class="asset-row__sub">
        <template v-if="mode === 'position'">
          <span>均价 {{ avgCost }}</span>
        </template>
        <template v-else>
          <span>{{ price }}</span>
          <span v-if="change !== null" class="asset-row__chg" :class="trend">&nbsp;{{ changeText }}</span>
        </template>
      </div>
    </div>

    <div class="asset-row__side">
      <template v-if="hidden">
        <div class="asset-row__primary">****</div>
        <div class="asset-row__secondary">****</div>
      </template>
      <template v-else-if="mode === 'position'">
        <div class="asset-row__primary">{{ usd }}</div>
        <div class="asset-row__secondary" :class="pnlTrend">{{ pnlText }}</div>
      </template>
      <template v-else>
        <div class="asset-row__primary">{{ amount }}</div>
        <div class="asset-row__secondary">{{ usd }}</div>
      </template>
    </div>
  </div>
</template>

<script>
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import { chainIcon } from '@/utils/chain'
import { formatAssetUsd, formatPrice, formatSignedPercent, formatSignedUsd, trendOf } from '@/utils/format'

export default {
  name: 'AssetRow',
  props: {
    token: { type: Object, required: true },
    /** 'token' = 代币余额行；'position' = 仓位行（展示成本 / 盈亏） */
    mode: { type: String, default: 'token' },
    hidden: { type: Boolean, default: false }
  },
  emits: ['select'],
  data() {
    return { placeholder }
  },
  computed: {
    chainLogo() {
      return chainIcon(this.token.chain)
    },
    price() {
      return formatPrice(this.token.last_price_usd)
    },
    change() {
      const v = this.token.price_change_24h
      return v === null || v === undefined || v === '' ? null : v
    },
    changeText() {
      return formatSignedPercent(this.change)
    },
    trend() {
      return trendOf(this.change)
    },
    amount() {
      return formatPrice(this.token.amount, { prefix: '' })
    },
    usd() {
      const p = this.token.position
      const v = this.mode === 'position' && p && p.holding_amount_usd ? p.holding_amount_usd : this.token.usd_amount
      return formatAssetUsd(v)
    },
    avgCost() {
      const p = this.token.position
      return formatPrice(this.token.avg_buy_cost || (p && p.average_cost))
    },
    pnlText() {
      const usd = this.token.unrealized_pnl
      if (usd === null || usd === undefined || usd === '') return '--'
      const pct = this.token.unrealized_pnl_percent
      return `${formatSignedUsd(usd)}${pct === null || pct === undefined || pct === '' ? '' : ` (${formatSignedPercent(pct)})`}`
    },
    pnlTrend() {
      return trendOf(this.token.unrealized_pnl)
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
.asset-row {
  display: flex;
  align-items: center;
  padding: 24px 32px;

  &:active {
    background: rgba(255, 255, 255, 0.03);
  }

  &__avatar {
    position: relative;
    flex-shrink: 0;
    width: 68px;
    height: 56px;
    margin-right: 24px;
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
    left: 38px;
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
    display: flex;
    align-items: center;
    font-size: 28px;
    font-weight: 600;
    line-height: 40px;
    color: var(--text-primary);
  }
  &__symbol-text {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  &__risk {
    flex-shrink: 0;
    margin-left: 8px;
    padding: 0 8px;
    border-radius: 4px;
    background: rgba(250, 81, 81, 0.12);
    font-size: 20px;
    font-weight: 400;
    line-height: 32px;
    color: var(--down);
  }
  &__sub {
    margin-top: 4px;
    overflow: hidden;
    font-size: 22px;
    line-height: 30px;
    color: var(--text-tertiary);
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__side {
    flex-shrink: 0;
    max-width: 320px;
    margin-left: 16px;
    text-align: right;
  }
  &__primary {
    font-size: 28px;
    font-weight: 600;
    line-height: 40px;
    color: var(--text-primary);
  }
  &__secondary {
    margin-top: 4px;
    font-size: 22px;
    line-height: 30px;
    color: var(--text-tertiary);
  }

  .up {
    color: var(--up);
  }
  .down {
    color: var(--down);
  }
  .flat {
    color: var(--text-tertiary);
  }
}
</style>
