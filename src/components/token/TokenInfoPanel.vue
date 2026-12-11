<template>
  <section class="info-tab">
    <!-- Token header (Flutter TokenDetailInfoTab) -->
    <div class="info-head">
      <div class="info-head__avatar">
        <img class="info-head__logo" :src="logo || placeholder" alt="" @error="onLogoError" />
        <img v-if="chainLogo" class="info-head__chain" :src="chainLogo" alt="" />
      </div>
      <div class="info-head__meta">
        <div class="info-head__symbol">{{ (token && token.symbol) || '--' }}</div>
        <div class="info-head__name">{{ (token && token.name) || '--' }}</div>
        <span v-if="protocolText" class="info-head__protocol">{{ protocolText }}</span>
      </div>
    </div>

    <!-- Contract address & chain -->
    <div class="info-meta-grid">
      <div class="info-meta-item" @click="copyAddr(address)">
        <span class="info-meta-item__label">{{ isEn ? 'Contract Address' : '合约地址' }}</span>
        <span class="info-meta-item__val is-copy">
          {{ shortAddr }}
          <img class="info-meta-item__copy" :src="copyIcon" alt="" />
        </span>
      </div>
      <div class="info-meta-item">
        <span class="info-meta-item__label">{{ isEn ? 'Network' : '所属链' }}</span>
        <span class="info-meta-item__val">{{ chainText }}</span>
      </div>
    </div>

    <!-- 4-window trade analytics (Flutter _TradeWindowRow + _TradeBarsBlock) -->
    <div class="info-section">
      <h3 class="info-section__title">{{ isEn ? 'Trading Data' : '交易数据' }}</h3>
      <div class="win-chips">
        <div
          v-for="w in windowChips"
          :key="w.key"
          class="win-chip"
          :class="{ 'is-active': w.key === activeWindow }"
          @click="activeWindow = w.key"
        >
          <span class="win-chip__label">{{ w.label }}</span>
          <span class="win-chip__val" :class="w.trend">{{ w.change }}</span>
        </div>
      </div>

      <div class="ratio-card">
        <div class="ratio-block">
          <div class="ratio-block__head">
            <span>{{ isEn ? 'Volume' : '成交额' }}</span>
            <b>{{ windowInfo.volume }}</b>
          </div>
          <div class="ratio-bar">
            <i v-if="windowInfo.hasSplit" class="ratio-bar__buy" :style="{ width: windowInfo.buyVolRatio + '%' }" />
            <i v-if="windowInfo.hasSplit" class="ratio-bar__sell" />
            <i v-else class="ratio-bar__empty" />
          </div>
          <div class="ratio-block__foot">
            <span class="up">{{ isEn ? 'Buy' : '买入' }} {{ windowInfo.hasSplit ? windowInfo.buyVolume : '--' }}</span>
            <span class="down">{{ isEn ? 'Sell' : '卖出' }} {{ windowInfo.hasSplit ? windowInfo.sellVolume : '--' }}</span>
          </div>
        </div>

        <div class="ratio-block">
          <div class="ratio-block__head">
            <span>{{ isEn ? 'Transactions' : '交易笔数' }}</span>
            <b>{{ windowInfo.txCount }}</b>
          </div>
          <div class="ratio-bar">
            <i v-if="windowInfo.hasCountSplit" class="ratio-bar__buy" :style="{ width: windowInfo.buyCountRatio + '%' }" />
            <i v-if="windowInfo.hasCountSplit" class="ratio-bar__sell" />
            <i v-else class="ratio-bar__empty" />
          </div>
          <div class="ratio-block__foot">
            <span class="up">{{ isEn ? 'Buy' : '买入' }} {{ windowInfo.hasCountSplit ? windowInfo.buyCount : '--' }}</span>
            <span class="down">{{ isEn ? 'Sell' : '卖出' }} {{ windowInfo.hasCountSplit ? windowInfo.sellCount : '--' }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Market metrics (Flutter _MarketRow list) -->
    <div class="info-section">
      <h3 class="info-section__title">{{ isEn ? 'Market Info' : '基础信息' }}</h3>
      <div class="info-card">
        <div v-for="row in marketRows" :key="row.label" class="info-row" @click="row.copy && copyAddr(row.copy)">
          <span class="info-row__label">{{ row.label }}</span>
          <span class="info-row__val" :class="{ 'is-copy': !!row.copy }">
            {{ row.value }}
            <img v-if="row.copy" class="info-meta-item__copy" :src="copyIcon" alt="" />
          </span>
        </div>
      </div>
    </div>

    <!-- Description / AI narrative -->
    <div v-if="descriptionText" class="info-section">
      <h3 class="info-section__title">{{ isEn ? 'About' : '项目简介' }}</h3>
      <div class="info-card info-desc">
        <p class="info-desc__text" :class="{ 'is-clamped': !descExpanded }">{{ descriptionText }}</p>
        <span v-if="descriptionText.length > 96" class="info-desc__toggle" @click="descExpanded = !descExpanded">
          {{ descExpanded ? (isEn ? 'Collapse' : '收起') : (isEn ? 'Expand' : '展开') }}
        </span>
      </div>
    </div>

    <!-- Social links -->
    <div v-if="socialLinks.length" class="info-section">
      <h3 class="info-section__title">{{ $t('trade.socials') }}</h3>
      <div class="info-socials">
        <a
          v-for="s in socialLinks"
          :key="s.key"
          class="info-socials__chip"
          :href="s.url"
          target="_blank"
          rel="noopener noreferrer"
        >
          {{ s.label }}
        </a>
      </div>
    </div>
  </section>
</template>

<script>
import { showToast } from 'vant'
import copyIcon from '@/assets/images/home/copy.svg'
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import { chainIcon, chainLabel } from '@/utils/chain'
import { copyText } from '@/utils/clipboard'
import { formatAmount, formatSignedPercent, shortAddress, trendOf } from '@/utils/format'
import { windowSlot } from '@/utils/tokenRealtime'

const has = (v) => v !== null && v !== undefined && v !== ''
const formatCount = (v) => (has(v) ? formatAmount(v, { prefix: '' }) : '--')
const WINDOWS = [
  { key: '5m', label: '5M' },
  { key: '1h', label: '1H' },
  { key: '4h', label: '4H' },
  { key: '24h', label: '24H' }
]

function formatCreatedAt(raw) {
  if (!has(raw)) return '--'
  const n = Number(raw)
  const d = !Number.isNaN(n) && n > 0 ? new Date(n > 1e12 ? n : n * 1000) : new Date(raw)
  if (Number.isNaN(d.getTime())) return String(raw)
  const p = (x) => String(x).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

export default {
  name: 'TokenInfoPanel',
  props: {
    token: { type: Object, default: () => ({}) },
    chain: { type: String, required: true },
    address: { type: String, required: true }
  },
  data() {
    return {
      copyIcon,
      placeholder,
      logoBroken: false,
      activeWindow: '24h',
      descExpanded: false
    }
  },
  computed: {
    isEn() {
      return this.$i18n.locale === 'en'
    },
    logo() {
      return this.logoBroken ? '' : this.token && (this.token.logo || this.token.logo_url)
    },
    chainLogo() {
      return chainIcon(this.chain)
    },
    chainText() {
      return chainLabel(this.chain)
    },
    protocolText() {
      return String((this.token && this.token.protocol) || '').trim()
    },
    shortAddr() {
      return shortAddress(this.address, 6, 4)
    },
    windowChips() {
      const windows = (this.token && this.token.windows) || {}
      return WINDOWS.map((item) => {
        const slot = windowSlot(windows, item.key)
        const raw =
          slot.price_change ?? (item.key === '24h' ? this.token && this.token.price_change_24h : undefined)
        return {
          key: item.key,
          label: item.label,
          change: formatSignedPercent(raw),
          trend: trendOf(raw)
        }
      })
    },
    windowInfo() {
      const windows = (this.token && this.token.windows) || {}
      const k = this.activeWindow
      const w = windowSlot(windows, k)
      const bv = Number(w.buy_volume || 0)
      const sv = Number(w.sell_volume || 0)
      const tv = has(w.volume) ? w.volume : k === '24h' ? this.token && this.token.volume_24h : undefined
      const hasSplit = bv > 0 || sv > 0
      const buyVolRatio = hasSplit ? Math.max(4, Math.min(96, (bv / (bv + sv)) * 100)) : 50

      const bc = Number(w.buy_count || 0)
      const sc = Number(w.sell_count || 0)
      const tc = Number(w.tx_count || 0) || bc + sc
      const hasCountSplit = bc > 0 || sc > 0
      const buyCountRatio = hasCountSplit ? Math.max(4, Math.min(96, (bc / (bc + sc)) * 100)) : 50

      return {
        volume: has(tv) ? formatAmount(tv) : '--',
        buyVolume: formatAmount(bv),
        sellVolume: formatAmount(sv),
        hasSplit,
        buyVolRatio,
        txCount: tc > 0 ? formatCount(tc) : '--',
        buyCount: formatCount(bc),
        sellCount: formatCount(sc),
        hasCountSplit,
        buyCountRatio
      }
    },
    marketRows() {
      const t = this.token || {}
      const rows = [
        { label: this.isEn ? 'Market Cap' : '市值', value: has(t.market_cap) ? formatAmount(t.market_cap) : '--' },
        { label: this.$t('trade.fdv'), value: has(t.fdv ?? t.market_cap) ? formatAmount(t.fdv ?? t.market_cap) : '--' },
        { label: this.$t('trade.liquidity'), value: has(t.liquidity) ? formatAmount(t.liquidity) : '--' },
        { label: this.isEn ? '24h Volume' : '24H 成交额', value: has(t.volume_24h) ? formatAmount(t.volume_24h) : '--' },
        { label: this.isEn ? 'Holders' : '持有人', value: has(t.holder_count) ? formatCount(t.holder_count) : '--' },
        {
          label: this.isEn ? 'Circulating Supply' : '流通供应量',
          value: has(t.circulating_supply ?? t.total_supply) ? formatAmount(t.circulating_supply ?? t.total_supply, { prefix: '' }) : '--'
        },
        {
          label: this.$t('trade.totalSupply'),
          value: has(t.total_supply) ? formatAmount(t.total_supply, { prefix: '' }) : '--'
        },
        {
          label: this.isEn ? 'Created At' : '创建时间',
          value: formatCreatedAt(t.created_at || t.open_timestamp)
        }
      ]
      if (t.creator_address) {
        rows.push({
          label: this.isEn ? 'Creator' : '创建者地址',
          value: shortAddress(t.creator_address, 6, 4),
          copy: t.creator_address
        })
      }
      return rows
    },
    descriptionText() {
      const t = this.token || {}
      return String(t.ai_description || t.description || '').trim()
    },
    socialLinks() {
      const t = this.token || {}
      return [
        { key: 'website', label: this.isEn ? 'Website' : '官网', url: t.website_url },
        { key: 'twitter', label: 'Twitter / X', url: t.twitter_url },
        { key: 'telegram', label: 'Telegram', url: t.telegram_url },
        { key: 'discord', label: 'Discord', url: t.discord_url }
      ].filter((item) => item.url && /^https?:\/\//i.test(item.url))
    }
  },
  watch: {
    address() {
      this.logoBroken = false
      this.descExpanded = false
    }
  },
  methods: {
    onLogoError() {
      this.logoBroken = true
    },
    async copyAddr(val) {
      if (!val) return
      const ok = await copyText(val)
      if (ok) showToast(this.$t('common.copied'))
    }
  }
}
</script>

<style lang="scss" scoped>
.info-tab {
  padding: 28px 32px 40px;
}

.info-head {
  display: flex;
  align-items: center;
  gap: 24px;
  margin-bottom: 28px;
  &__avatar {
    position: relative;
    width: 96px;
    height: 96px;
    flex-shrink: 0;
  }
  &__logo {
    width: 96px;
    height: 96px;
    border-radius: 50%;
    object-fit: cover;
    background: var(--bg-card);
  }
  &__chain {
    position: absolute;
    right: -2px;
    bottom: -2px;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    border: 3px solid var(--bg-page);
    background: var(--bg-page);
  }
  &__meta {
    min-width: 0;
    flex: 1;
  }
  &__symbol {
    font-size: 32px;
    font-weight: 600;
    color: var(--text-primary);
    line-height: 42px;
  }
  &__name {
    font-size: 24px;
    color: var(--text-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    margin-top: 4px;
  }
  &__protocol {
    display: inline-block;
    margin-top: 10px;
    padding: 4px 12px;
    border-radius: 8px;
    background: rgba(3, 195, 118, 0.12);
    color: var(--accent);
    font-size: 20px;
    font-weight: 500;
  }
}

.info-meta-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
  padding: 24px;
  border-radius: 20px;
  background: var(--bg-card);
  margin-bottom: 28px;
}

.info-meta-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
  &__label {
    font-size: 22px;
    color: var(--text-muted);
  }
  &__val {
    font-size: 24px;
    color: var(--text-primary);
    font-weight: 500;
    &.is-copy {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
    }
  }
  &__copy {
    width: 24px;
    height: 24px;
    opacity: 0.72;
  }
}

.info-section {
  margin-bottom: 28px;
  &__title {
    font-size: 28px;
    font-weight: 600;
    color: var(--text-primary);
    margin: 0 0 18px;
  }
}

.win-chips {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 14px;
  margin-bottom: 20px;
}

.win-chip {
  padding: 18px 8px;
  border-radius: 20px;
  background: var(--bg-card);
  border: 2px solid transparent;
  text-align: center;
  cursor: pointer;
  &.is-active {
    border-color: var(--text-primary);
  }
  &__label {
    display: block;
    font-size: 22px;
    color: var(--text-primary);
  }
  &__val {
    display: block;
    margin-top: 6px;
    font-size: 22px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    &.up {
      color: var(--up);
    }
    &.down {
      color: var(--down);
    }
    &.flat {
      color: var(--text-muted);
    }
  }
}

.ratio-card {
  padding: 24px;
  border-radius: 20px;
  background: var(--bg-card);
  display: flex;
  flex-direction: column;
  gap: 28px;
}

.ratio-block {
  &__head {
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 24px;
    color: var(--text-secondary);
    b {
      color: var(--text-primary);
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }
  }
  &__foot {
    display: flex;
    justify-content: space-between;
    font-size: 22px;
    margin-top: 12px;
    font-variant-numeric: tabular-nums;
    .up {
      color: var(--up);
    }
    .down {
      color: var(--down);
    }
  }
}

.ratio-bar {
  display: flex;
  height: 12px;
  gap: 4px;
  margin-top: 14px;
  border-radius: 6px;
  overflow: hidden;
  &__buy {
    background: var(--up);
    border-radius: 6px 0 0 6px;
  }
  &__sell {
    flex: 1;
    background: var(--down);
    border-radius: 0 6px 6px 0;
  }
  &__empty {
    flex: 1;
    background: var(--bg-surface);
  }
}

.info-card {
  padding: 8px 24px;
  border-radius: 20px;
  background: var(--bg-card);
}

.info-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 0;
  border-bottom: 1px solid var(--border-subtle);
  font-size: 24px;
  &:last-child {
    border-bottom: none;
  }
  &__label {
    color: var(--text-muted);
  }
  &__val {
    color: var(--text-primary);
    font-variant-numeric: tabular-nums;
    &.is-copy {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
    }
  }
}

.info-desc {
  padding: 24px;
  &__text {
    margin: 0;
    font-size: 24px;
    line-height: 38px;
    color: var(--text-secondary);
    &.is-clamped {
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
  }
  &__toggle {
    display: inline-block;
    margin-top: 12px;
    font-size: 24px;
    color: var(--accent);
    cursor: pointer;
  }
}

.info-socials {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  &__chip {
    padding: 14px 24px;
    border-radius: 999px;
    background: var(--bg-card);
    color: var(--text-primary);
    font-size: 24px;
    text-decoration: none;
  }
}
</style>
