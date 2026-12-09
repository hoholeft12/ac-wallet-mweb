<template>
  <div class="scan-card" @click="$emit('select', token)">
    <div class="scan-card__main">
      <!-- avatar with bonding-curve frame -->
      <div class="scan-card__avatar">
        <div class="scan-card__frame">
          <svg class="scan-card__ring" viewBox="0 0 68 68" preserveAspectRatio="none">
            <rect x="1" y="1" width="66" height="66" rx="8" pathLength="100" class="scan-card__ring-track" />
            <rect
              v-if="progress > 0"
              x="1"
              y="1"
              width="66"
              height="66"
              rx="8"
              pathLength="100"
              class="scan-card__ring-bar"
              :stroke-dasharray="`${progress * 100} ${100 - progress * 100}`"
              stroke-dashoffset="-72"
            />
          </svg>
          <img class="scan-card__logo" :src="logo || placeholder" alt="" loading="lazy" @error="onLogoError" />
        </div>
        <span v-if="progress > 0" class="scan-card__progress">{{ progressText }}</span>
        <span v-if="token.protocol" class="scan-card__protocol">
          <img v-if="token.protocol_logo_url" :src="token.protocol_logo_url" alt="" @error="hideEl" />
          <b v-else>{{ (token.protocol || '?').charAt(0).toUpperCase() }}</b>
        </span>
      </div>

      <div class="scan-card__info">
        <!-- row 1: symbol name copy | MC -->
        <div class="scan-card__line">
          <div class="scan-card__left">
            <span class="scan-card__symbol">{{ token.symbol || '--' }}</span>
            <span v-if="token.name" class="scan-card__name">{{ token.name }}</span>
            <span class="scan-card__copy" @click.stop="$emit('copy', token)"><img :src="copyIcon" alt="" /></span>
          </div>
          <div class="scan-card__right">
            <span class="scan-card__label">MC&nbsp;</span><span class="scan-card__value">{{ usd(token.market_cap) }}</span>
          </div>
        </div>

        <!-- row 2: age | holders | TX bar | V -->
        <div class="scan-card__line">
          <div class="scan-card__left">
            <template v-if="createdAt">
              <scan-age class="scan-card__label" :at="createdAt" />
              <i class="scan-card__sep" />
            </template>
            <span class="scan-card__holders">
              <scan-icon name="holder" class="scan-card__holder-icon" />
              <span class="scan-card__sub-value">{{ compact(token.holder_count) }}</span>
              <template v-if="holderChange">
                <span class="scan-card__tri" :class="holderChange > 0 ? 'up' : 'down'">{{ holderChange > 0 ? '▲' : '▼' }}</span>
                <span :class="holderChange > 0 ? 'up' : 'down'">{{ compact(Math.abs(holderChange)) }}</span>
              </template>
            </span>
            <i class="scan-card__sep" />
            <span class="scan-card__tx">
              <span class="scan-card__label">TX&nbsp;</span><span class="scan-card__sub-value">{{ txText }}</span>
            </span>
            <span v-if="volumeBar" class="scan-card__vbar">
              <i class="is-buy" :style="{ flex: volumeBar.buy }" />
              <i v-if="volumeBar.sell" class="is-sell" :style="{ flex: volumeBar.sell }" />
            </span>
          </div>
          <div class="scan-card__right">
            <span class="scan-card__label">V&nbsp;</span><span class="scan-card__value">{{ usd(stats && stats.total_vol_usd) }}</span>
          </div>
        </div>

        <!-- row 3: dev | socials ... F price | window change -->
        <div class="scan-card__line">
          <div class="scan-card__left">
            <span v-if="showDev" class="scan-card__dev" :class="devMeta.cls">
              <scan-icon name="dev" class="scan-card__dev-icon" />
              <span v-if="devPercent">{{ devPercent }}</span>
              <span v-if="devMeta.label">{{ devMeta.label }}</span>
            </span>
            <template v-if="devCreated !== null">
              <i v-if="showDev" class="scan-card__sep" />
              <span class="scan-card__created" :class="{ 'is-hit': devCreatedHit(devCreated) }">{{ lt('devCreated') }}{{ devCreated }}</span>
            </template>
            <span v-if="socials.length" class="scan-card__socials">
              <span v-for="s in socials" :key="s.name" class="scan-card__social" @click.stop="openLink(s.url)">
                <scan-icon :name="s.name" />
              </span>
            </span>
          </div>
          <div class="scan-card__right">
            <span class="scan-card__label">F&nbsp;</span>
            <img v-if="chainLogo" class="scan-card__chain" :src="chainLogo" alt="" />
            <span class="scan-card__value">{{ price }}</span>
            <i class="scan-card__sep" />
            <span class="scan-card__label">{{ windowKey }}&nbsp;</span>
            <span class="scan-card__value" :class="changeClass">{{ changeText }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- bottom: risk chips + trade -->
    <div class="scan-card__bottom">
      <div class="scan-card__chips">
        <span v-if="token.swap_fee_high" class="scan-card__hightax">{{ lt('highTax') }}</span>
        <span v-if="token.swap_fee_high && taxChip" class="scan-card__chip" :class="{ 'is-hit': taxChip.hit }">
          <scan-icon name="tax" />{{ taxChip.label }}
        </span>
        <span class="scan-card__holding">
          <span v-for="c in holdingChips" :key="c.icon" class="scan-card__chip" :class="{ 'is-hit': c.hit }">
            <scan-icon :name="c.icon" />{{ c.label }}
          </span>
        </span>
        <span v-if="!token.swap_fee_high && taxChip" class="scan-card__chip" :class="{ 'is-hit': taxChip.hit }">
          <scan-icon name="tax" />{{ taxChip.label }}
        </span>
        <span v-for="label in secHits" :key="label" class="scan-card__chip is-hit">
          <scan-icon name="shield" />{{ label }}
        </span>
      </div>
      <button class="scan-card__trade" type="button" @click.stop="$emit('trade', token)">
        <scan-icon name="flash" class="scan-card__trade-icon" />{{ $t('signal.tradeBtn') }}
      </button>
    </div>
  </div>
</template>

<script>
import ScanIcon from './ScanIcon.vue'
import ScanAge from './ScanAge.vue'
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import copyIcon from '@/assets/images/home/copy.svg'
import { chainIcon } from '@/utils/chain'
import {
  DEV_STATUS,
  bondingFraction,
  changeSign,
  compactCount,
  devCreatedHit,
  holderChangeOf,
  holdersPercentLabel,
  holdingHit,
  holdingPercent,
  percentOrZero,
  scanPrice,
  scanUsd,
  securityHits,
  taxHit,
  windowChangeLabel
} from '@/utils/scan'

const LOCAL = {
  zh: { highTax: '高税', tax: '税率', devCreated: '发' },
  en: { highTax: 'High tax', tax: 'Tax', devCreated: 'Dev ' }
}

const num = (v) => {
  const n = Number(v)
  return isNaN(n) ? 0 : n
}

/** Normalise a social value (full url / bare handle) into an https url; '' when unusable. */
function socialUrl(raw, host) {
  const text = (raw || '').trim()
  if (!text) return ''
  if (/^https?:\/\//i.test(text)) return text
  if (host && /^@?[\w.]+$/.test(text) && !text.includes('.')) return `https://${host}/${text.replace(/^@/, '')}`
  return /^[\w-]+(\.[\w-]+)+/.test(text) ? `https://${text}` : ''
}

export default {
  name: 'ScanTokenCard',
  components: { ScanIcon, ScanAge },
  props: {
    token: { type: Object, required: true },
    /** newly | aboutFilled | filled */
    tab: { type: String, default: 'newly' }
  },
  emits: ['select', 'trade', 'copy'],
  data() {
    return { placeholder, copyIcon }
  },
  computed: {
    logo() {
      return this.token.logo_thumb || this.token.logo_url || ''
    },
    chainLogo() {
      return chainIcon(this.token.chain)
    },
    stats() {
      return this.token.statistics || null
    },
    trench() {
      return this.token.trench || null
    },
    advanced() {
      return this.token.advanced || {}
    },
    createdAt() {
      return this.token.block_created_at || this.token.created_at || ''
    },
    progress() {
      return bondingFraction(this.token.bonding_curve, this.tab)
    },
    progressText() {
      return this.tab === 'filled' ? '100%' : `${Math.max(1, Math.round(this.progress * 100))}%`
    },
    holderChange() {
      return holderChangeOf(this.trench)
    },
    txText() {
      const tx = this.stats && this.stats.tx_count
      return tx === undefined || tx === null || tx === '' ? '0' : compactCount(tx)
    },
    volumeBar() {
      if (!this.stats) return null
      const buy = num(this.stats.buy_vol_usd)
      const sell = num(this.stats.sell_vol_usd)
      if (buy + sell <= 0) return null
      return { buy: Math.round((buy / (buy + sell)) * 1000), sell: Math.round((sell / (buy + sell)) * 1000) }
    },
    devStatus() {
      return (this.trench && this.trench.dev_status) || ''
    },
    devMeta() {
      return DEV_STATUS[this.devStatus] || DEV_STATUS.hold
    },
    devPercent() {
      if (this.devStatus === 'close') return ''
      return holdingPercent(this.advanced.dev_holdings_percentage)
    },
    showDev() {
      return !!this.devStatus || (this.advanced.dev_holdings_percentage !== undefined && this.advanced.dev_holdings_percentage !== '')
    },
    devCreated() {
      const c = this.trench && this.trench.dev_created_count
      return c === undefined || c === null ? null : Number(c)
    },
    windowKey() {
      return this.tab === 'newly' ? '5m' : '1h'
    },
    windowChange() {
      const w = this.trench && this.trench.windows && this.trench.windows[this.windowKey]
      return w ? w.price_change : null
    },
    changeText() {
      return this.windowChange === null ? '--' : windowChangeLabel(this.windowChange)
    },
    changeClass() {
      if (this.windowChange === null) return 'flat'
      const s = changeSign(this.windowChange)
      return s > 0 ? 'up' : s < 0 ? 'down' : 'flat'
    },
    price() {
      return scanPrice(this.token.last_price_usd)
    },
    socials() {
      const t = this.token
      const tr = this.trench || {}
      return [
        { name: 'x', url: socialUrl(t.twitter_url || tr.twitter_url, 'x.com') },
        { name: 'web', url: socialUrl(t.website_url || tr.website_url) },
        { name: 'telegram', url: socialUrl(t.telegram_url || tr.telegram_url, 't.me') }
      ].filter((s) => s.url)
    },
    taxChip() {
      const tax = this.token.buy_tax
      if (tax === undefined || tax === null || String(tax).trim() === '') return null
      const hit = taxHit(tax) || !!this.token.swap_fee_high
      return { label: `${this.lt('tax')} ${percentOrZero(tax)}`, hit }
    },
    holdingChips() {
      const t = this.token
      const sn = this.trench && this.trench.snipers
      const bd = this.trench && this.trench.bundlers
      const chips = [{ icon: 'top10', label: percentOrZero(t.top10_holder_perc), hit: holdingHit(t.top10_holder_perc) }]
      const withCount = (icon, group) => ({
        icon,
        label: `${group.count > 0 ? group.count + '/' : ''}${holdersPercentLabel(group.holdings_percentage)}`,
        hit: holdingHit(group.holdings_percentage)
      })
      if (sn) chips.push(withCount('sniper', sn))
      if (bd) chips.push(withCount('bundle', bd))
      const insiderCount = num(this.advanced.insider_count)
      chips.push({
        icon: 'insider',
        label: `${insiderCount > 0 ? insiderCount + '/' : ''}${percentOrZero(this.advanced.insider_holdings_percentage)}`,
        hit: holdingHit(this.advanced.insider_holdings_percentage)
      })
      return chips
    },
    secHits() {
      return securityHits((this.trench && this.trench.security) || this.token.security)
    }
  },
  methods: {
    usd: scanUsd,
    compact: compactCount,
    devCreatedHit,
    lt(key) {
      return (LOCAL[this.$i18n.locale] || LOCAL.zh)[key]
    },
    onLogoError(e) {
      if (e.target.src !== placeholder) e.target.src = placeholder
    },
    hideEl(e) {
      e.target.style.display = 'none'
    },
    openLink(url) {
      window.open(url, '_blank', 'noopener')
    }
  }
}
</script>

<style lang="scss" scoped>
$lime: #c1ff00;

.scan-card {
  padding: 0 32px;
  margin-bottom: 40px;

  &__main {
    display: flex;
    gap: 24px;
  }

  // ---- avatar
  &__avatar {
    position: relative;
    flex-shrink: 0;
    width: 136px;
    height: 148px;
  }
  &__frame {
    position: relative;
    width: 136px;
    height: 136px;
  }
  &__ring {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
    fill: none;
    stroke-width: 1;
    stroke-linecap: round;
    &-track {
      stroke: rgba(193, 255, 0, 0.1);
    }
    &-bar {
      stroke: $lime;
    }
  }
  &__logo {
    position: absolute;
    top: 8px;
    left: 8px;
    width: 120px;
    height: 120px;
    object-fit: cover;
    background: var(--bg-elevated);
    border-radius: 8px;
  }
  &__progress {
    position: absolute;
    bottom: 0;
    left: 0;
    min-width: 83px;
    height: 32px;
    padding: 0 8px;
    font-size: 20px;
    font-weight: 600;
    line-height: 32px;
    color: #111;
    text-align: center;
    background: $lime;
    border-radius: 8px 8px 8px 8px;
    box-sizing: border-box;
  }
  &__protocol {
    position: absolute;
    right: -8px;
    bottom: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    overflow: hidden;
    background: #f9ffe6;
    border: 1px solid $lime;
    border-radius: 50%;
    box-sizing: border-box;
    img {
      width: 20px;
      height: 20px;
      object-fit: cover;
      border-radius: 50%;
    }
    b {
      font-size: 18px;
      color: #555;
    }
  }

  // ---- info rows
  &__info {
    flex: 1;
    min-width: 0;
  }
  &__line {
    display: flex;
    align-items: center;
    height: 48px;
    font-size: 24px;
    line-height: 1;
    white-space: nowrap;
  }
  &__left {
    display: flex;
    flex: 1;
    align-items: center;
    min-width: 0;
    overflow: hidden;
  }
  &__right {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    max-width: 64%;
    padding-left: 16px;
    overflow: hidden;
    justify-content: flex-end;
  }
  &__label {
    color: var(--text-tertiary);
  }
  &__value {
    font-weight: 500;
    color: var(--text-primary);
  }
  &__sub-value {
    color: var(--text-secondary);
  }
  &__sep {
    flex-shrink: 0;
    width: 2px;
    height: 20px;
    margin: 0 10px;
    background: #444;
  }
  &__symbol {
    flex-shrink: 1;
    min-width: 0;
    max-width: 70%;
    overflow: hidden;
    font-size: 28px;
    font-weight: 600;
    color: var(--text-primary);
    text-overflow: ellipsis;
  }
  &__name {
    flex-shrink: 1;
    min-width: 0;
    margin-left: 12px;
    overflow: hidden;
    color: var(--text-tertiary);
    text-overflow: ellipsis;
  }
  &__copy {
    display: flex;
    flex-shrink: 0;
    margin-left: 12px;
    img {
      display: block;
      width: 28px;
      height: 28px;
    }
  }
  &__holders {
    display: flex;
    align-items: center;
    flex-shrink: 1;
    min-width: 0;
    overflow: hidden;
  }
  &__holder-icon {
    width: 24px;
    height: 24px;
    margin-right: 4px;
    color: var(--text-tertiary);
  }
  &__tri {
    margin: 0 2px 0 8px;
    font-size: 18px;
  }
  &__tx {
    display: flex;
    flex-shrink: 1;
    min-width: 0;
    overflow: hidden;
  }
  &__vbar {
    display: flex;
    flex-shrink: 0;
    width: 40px;
    height: 6px;
    margin-left: 8px;
    overflow: hidden;
    border-radius: 999px;
    gap: 2px;
    i {
      display: block;
      height: 100%;
      &.is-buy {
        background: var(--accent);
      }
      &.is-sell {
        background: var(--down);
      }
    }
  }

  // dev / created / socials
  &__dev {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 6px;
    color: var(--text-tertiary);
    &.is-add {
      color: var(--up);
    }
    &.is-reduce {
      color: var(--warning);
    }
    &.is-close {
      color: var(--down);
    }
  }
  &__dev-icon {
    width: 24px;
    height: 24px;
    margin-right: -2px;
  }
  &__created {
    flex-shrink: 0;
    color: var(--text-tertiary);
    &.is-hit {
      color: var(--down);
    }
  }
  &__socials {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 10px;
    margin-left: 12px;
  }
  &__social {
    display: flex;
    padding: 6px 0;
    color: var(--text-secondary);
    :deep(.scan-icon) {
      width: 24px;
      height: 24px;
    }
  }
  &__chain {
    width: 24px;
    height: 24px;
    margin-right: 4px;
    border-radius: 50%;
  }

  // ---- bottom
  &__bottom {
    display: flex;
    align-items: center;
    height: 48px;
    margin-top: 12px;
    gap: 16px;
  }
  &__chips {
    display: flex;
    flex: 1;
    align-items: center;
    min-width: 0;
    gap: 16px;
    overflow-x: auto;
    white-space: nowrap;
    scrollbar-width: none;
    &::-webkit-scrollbar {
      display: none;
    }
  }
  &__holding {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 10px;
    padding: 4px 8px;
    background: var(--bg-elevated);
    border-radius: 8px;
  }
  &__chip {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    gap: 4px;
    font-size: 24px;
    line-height: 1.2;
    color: var(--text-secondary);
    :deep(.scan-icon) {
      width: 20px;
      height: 20px;
    }
    &.is-hit {
      color: var(--down);
    }
  }
  &__hightax {
    flex-shrink: 0;
    padding: 2px 10px;
    font-size: 20px;
    color: var(--down);
    background: rgba(250, 81, 81, 0.15);
    border-radius: 6px;
  }
  &__trade {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 4px;
    height: 48px;
    padding: 0 16px;
    font-size: 24px;
    font-weight: 500;
    color: #fff;
    background: var(--accent);
    border: 0;
    border-radius: 24px;
  }
  &__trade-icon {
    width: 24px;
    height: 24px;
  }
}
</style>
