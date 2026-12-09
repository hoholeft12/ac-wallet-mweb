<template>
  <section class="token-info">
    <div class="token-info__card">
      <header class="token-info__card-head">
        <span class="token-info__card-title">{{ $t('trade.securityTitle') }}</span>
        <button class="token-info__refresh" :disabled="refreshing" @click="refreshSecurity">
          <van-loading v-if="refreshing" size="14" color="#03C376" />
          <template v-else>{{ $t('trade.securityRefresh') }}</template>
        </button>
      </header>
      <div class="token-info__grid">
        <div v-for="item in auditItems" :key="item.key" class="token-info__audit-item">
          <span class="token-info__audit-label">{{ item.label }}</span>
          <span class="token-info__badge" :class="`is-${item.status}`">{{ item.value }}</span>
        </div>
      </div>
    </div>

    <div class="token-info__card">
      <header class="token-info__card-head">
        <span class="token-info__card-title">{{ $t('trade.tokenInfoTitle') }}</span>
      </header>
      <div class="token-info__rows">
        <div class="token-info__row" @click="copyAddr">
          <span class="token-info__label">{{ $t('trade.contractAddress') }}</span>
          <span class="token-info__val token-info__val--copy">
            {{ shortAddr }}
            <img class="token-info__copy-icon" :src="copyIcon" alt="" />
          </span>
        </div>
        <div class="token-info__row">
          <span class="token-info__label">{{ $t('trade.totalSupply') }}</span>
          <span class="token-info__val">{{ totalSupplyText }}</span>
        </div>
        <div class="token-info__row">
          <span class="token-info__label">{{ $t('trade.fdv') }}</span>
          <span class="token-info__val">{{ fdvText }}</span>
        </div>
        <div class="token-info__row">
          <span class="token-info__label">{{ $t('trade.liquidity') }}</span>
          <span class="token-info__val">{{ liquidityText }}</span>
        </div>
        <div class="token-info__row">
          <span class="token-info__label">{{ isEn ? 'Chain / Launchpad' : '所属链 / 发射台' }}</span>
          <span class="token-info__val">{{ launchpadText }}</span>
        </div>
      </div>

      <div v-if="socialLinks.length" class="token-info__socials">
        <div class="token-info__socials-label">{{ $t('trade.socials') }}</div>
        <div class="token-info__chips">
          <a
            v-for="s in socialLinks"
            :key="s.key"
            class="token-info__chip"
            :href="s.url"
            target="_blank"
            rel="noopener noreferrer"
          >
            {{ s.label }}
          </a>
        </div>
      </div>
    </div>
  </section>
</template>

<script>
import { showToast } from 'vant'
import copyIcon from '@/assets/images/home/copy.svg'
import { forceUpdateTokenSecurity } from '@/api/token'
import { chainLabel } from '@/utils/chain'
import { copyText } from '@/utils/clipboard'
import { formatAmount, shortAddress } from '@/utils/format'

const has = (v) => v !== null && v !== undefined && v !== ''

export default {
  name: 'TokenInfoPanel',
  props: {
    token: { type: Object, default: () => ({}) },
    chain: { type: String, required: true },
    address: { type: String, required: true }
  },
  emits: ['refreshed'],
  data() {
    return {
      copyIcon,
      refreshing: false,
      securityOverride: null
    }
  },
  computed: {
    isEn() {
      return this.$i18n.locale === 'en'
    },
    sec() {
      return this.securityOverride || (this.token && this.token.security) || {}
    },
    shortAddr() {
      return shortAddress(this.address, 6, 6)
    },
    totalSupplyText() {
      const v = this.token && this.token.total_supply
      return has(v) ? formatAmount(v, { prefix: '' }) : '--'
    },
    fdvText() {
      const v = this.token && this.token.fdv
      return has(v) ? formatAmount(v) : '--'
    },
    liquidityText() {
      const v = this.token && this.token.liquidity
      return has(v) ? formatAmount(v) : '--'
    },
    launchpadText() {
      const parts = [chainLabel(this.chain)]
      if (this.token && this.token.protocol) parts.push(this.token.protocol)
      return parts.filter(Boolean).join(' · ')
    },
    socialLinks() {
      const t = this.token || {}
      return [
        { key: 'website', label: this.isEn ? 'Website' : '官网', url: t.website_url },
        { key: 'twitter', label: 'Twitter / X', url: t.twitter_url },
        { key: 'telegram', label: 'Telegram', url: t.telegram_url },
        { key: 'discord', label: 'Discord', url: t.discord_url }
      ].filter((item) => item.url && /^https?:\/\//i.test(item.url))
    },
    auditItems() {
      const s = this.sec
      const pass = this.$t('trade.securityPassed')
      const warn = this.$t('trade.securityWarning')
      const unk = this.$t('trade.securityUnknown')

      const boolItem = (key, label, val, safeWhenTrue) => {
        if (typeof val !== 'boolean') return { key, label, status: 'unknown', value: unk }
        const ok = safeWhenTrue ? val : !val
        return { key, label, status: ok ? 'pass' : 'warn', value: ok ? pass : warn }
      }

      const buyTax = s.buy_tax_str || (has(s.buy_tax) ? `${s.buy_tax}%` : '')
      const sellTax = s.sell_tax_str || (has(s.sell_tax) ? `${s.sell_tax}%` : '')
      const taxStatus = (raw) => {
        if (!has(raw)) return 'unknown'
        const n = parseFloat(String(raw).replace('%', ''))
        if (Number.isNaN(n)) return 'unknown'
        return n > 10 ? 'warn' : 'pass'
      }

      const top10 = this.token && this.token.top10_holder_percent
      const top10Val = has(top10) ? `${Number(top10).toFixed(2)}%` : unk
      const top10Status = has(top10) ? (Number(top10) > 50 ? 'warn' : 'pass') : 'unknown'

      return [
        boolItem('honeypot', this.isEn ? 'Honeypot' : '蜜罐检测', s.is_honeypot, false),
        boolItem('openSource', this.isEn ? 'Open Source' : '合约开源', s.is_open_source, true),
        boolItem('mintable', this.isEn ? 'Mintable' : '可增发', s.is_mintable, false),
        boolItem('freeze', this.isEn ? 'Freeze / Blacklist' : '冻结 / 黑名单', s.freezable || s.is_black_listed, false),
        { key: 'buyTax', label: this.isEn ? 'Buy Tax' : '买入税', status: taxStatus(buyTax), value: buyTax || unk },
        { key: 'sellTax', label: this.isEn ? 'Sell Tax' : '卖出税', status: taxStatus(sellTax), value: sellTax || unk },
        boolItem('lpLock', this.isEn ? 'LP Locked' : '流动性锁定', s.liquidity_lock, true),
        { key: 'top10', label: this.isEn ? 'Top 10 Holders' : '前十持仓', status: top10Status, value: top10Val }
      ]
    }
  },
  watch: {
    address() {
      this.securityOverride = null
    }
  },
  methods: {
    async refreshSecurity() {
      if (this.refreshing) return
      this.refreshing = true
      try {
        const res = await forceUpdateTokenSecurity(this.chain, this.address, { silent: true })
        if (res && res.ok && res.data) {
          this.securityOverride = res.data
          this.$emit('refreshed', res.data)
        } else {
          showToast((res && res.error && res.error.message) || this.$t('common.retry'))
        }
      } catch (e) {
        showToast(this.$t('common.retry'))
      } finally {
        this.refreshing = false
      }
    },
    async copyAddr() {
      showToast((await copyText(this.address)) ? this.$t('common.copySuccess') : this.$t('common.copyFailed'))
    }
  }
}
</script>

<style lang="scss" scoped>
.token-info {
  padding: 24px 32px 48px;

  &__card {
    padding: 24px;
    border-radius: 20px;
    background: var(--bg-card);
    & + & {
      margin-top: 24px;
    }
  }
  &__card-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 20px;
  }
  &__card-title {
    font-size: 28px;
    font-weight: 600;
    color: var(--text-primary);
  }
  &__refresh {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 120px;
    height: 52px;
    padding: 0 20px;
    border: 1px solid rgba(3, 195, 118, 0.35);
    border-radius: 999px;
    background: rgba(3, 195, 118, 0.1);
    font-size: 22px;
    color: var(--accent);
    &:disabled {
      opacity: 0.6;
    }
  }
  &__grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 16px;
  }
  &__audit-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 16px 18px;
    border-radius: 12px;
    background: var(--bg-elevated);
  }
  &__audit-label {
    font-size: 22px;
    color: var(--text-secondary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  &__badge {
    flex-shrink: 0;
    padding: 4px 12px;
    border-radius: 8px;
    font-size: 20px;
    font-weight: 500;
    &.is-pass {
      background: rgba(3, 195, 118, 0.14);
      color: var(--up);
    }
    &.is-warn {
      background: rgba(250, 81, 81, 0.14);
      color: var(--down);
    }
    &.is-unknown {
      background: rgba(140, 140, 140, 0.14);
      color: var(--text-tertiary);
    }
  }
  &__rows {
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  &__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    font-size: 24px;
  }
  &__label {
    color: var(--text-tertiary);
  }
  &__val {
    font-weight: 500;
    color: var(--text-primary);
    text-align: right;
    &--copy {
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }
  }
  &__copy-icon {
    width: 24px;
    height: 24px;
    opacity: 0.75;
  }
  &__socials {
    margin-top: 24px;
    padding-top: 20px;
    border-top: 1px solid var(--border-gutter);
  }
  &__socials-label {
    margin-bottom: 16px;
    font-size: 24px;
    color: var(--text-tertiary);
  }
  &__chips {
    display: flex;
    flex-wrap: wrap;
    gap: 14px;
  }
  &__chip {
    display: inline-flex;
    align-items: center;
    height: 56px;
    padding: 0 24px;
    border-radius: 999px;
    background: var(--bg-elevated);
    font-size: 22px;
    color: var(--text-primary);
    text-decoration: none;
    &:active {
      opacity: 0.8;
    }
  }
}
</style>
