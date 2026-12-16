<template>
  <div class="page-token">
    <!-- Top bar (Flutter _TokenDetailAppBar) -->
    <header class="page-token__nav">
      <span class="page-token__back" @click="goBack">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M14.5 5.5L7.5 12l7 6.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </span>
      <div class="page-token__avatar">
        <img class="page-token__logo" :src="logo || placeholder" alt="" @error="onLogoError" />
        <img v-if="chainLogo" class="page-token__chain" :src="chainLogo" alt="" />
      </div>
      <div class="page-token__title">
        <div class="page-token__symbol">
          <span class="page-token__symbol-text">{{ (detail && detail.symbol) || '--' }}</span>
          <span class="page-token__chain-tag">{{ chainText }}</span>
        </div>
        <div class="page-token__addr" @click="copyAddress">
          <span v-if="bonding !== null" class="page-token__bonding">{{ $t('trade.innerPool') }} {{ bonding }}%</span>
          {{ addressText }}
          <img class="page-token__copy" :src="copyIcon" alt="" />
        </div>
      </div>
      <span class="page-token__icon" :class="{ 'is-fav': favorite }" @click="toggleFavorite">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 3.6l1.85 4.55 4.95.42-3.76 3.22 1.14 4.85L12 14.3l-4.18 2.34 1.14-4.85L5.2 8.57l4.95-.42L12 3.6z"
            :fill="favorite ? 'currentColor' : 'none'"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linejoin="round"
          />
        </svg>
      </span>
      <span class="page-token__icon" @click="share">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="7" cy="12" r="2.1" stroke="currentColor" stroke-width="1.8" />
          <circle cx="17" cy="7" r="2.1" stroke="currentColor" stroke-width="1.8" />
          <circle cx="17" cy="17" r="2.1" stroke="currentColor" stroke-width="1.8" />
          <path d="M9 11.2l6-3.1M9 12.8l6 3.1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
        </svg>
      </span>
    </header>

    <!-- Parent 3 tabs (Flutter _ParentTabs: 行情 | 信息 | 安全检测) -->
    <nav class="parent-tabs">
      <span
        v-for="t in parentTabs"
        :key="t.key"
        class="parent-tabs__item"
        :class="{ 'is-active': parentTab === t.key }"
        @click="parentTab = t.key"
      >
        {{ t.label }}
      </span>
    </nav>

    <div v-if="loading && !detail" class="page-token__state">
      <van-loading size="28" color="#8C8C8C" />
    </div>
    <div v-else-if="!detail" class="page-token__state">
      <p>{{ $t('trade.loadFailed') }}</p>
      <span class="page-token__retry" @click="loadDetail">{{ $t('common.retry') }}</span>
    </div>

    <template v-else>
      <!-- Parent Tab 0: 行情 -->
      <div v-show="parentTab === 'market'" class="page-token__market">
        <section class="price">
          <div class="price__row">
            <div class="price__main">
              <button type="button" class="price__toggle" @click="showPrice = !showPrice">
                <span>{{ showPrice ? $t('trade.price') : $t('trade.mcap') }}</span>
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M7 8h10l-2.2-2.2M17 16H7l2.2 2.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </button>
              <div class="price__value">{{ headlineText }}</div>
              <div class="price__change" :class="changeTrend">{{ changeText }}</div>
              <div v-if="socialLinks.length || securityChip" class="price__chips">
                <span v-if="socialLinks.length" class="social-chip">
                  <a
                    v-for="link in socialLinks"
                    :key="link.name"
                    class="social-chip__link"
                    :href="link.url"
                    target="_blank"
                    rel="noopener noreferrer"
                    :aria-label="link.name"
                  >
                    <svg viewBox="0 0 12 12" fill="none" aria-hidden="true">
                      <template v-if="link.name === 'x'">
                        <path d="M2.2 2.2l7.6 7.6M9.8 2.2L2.2 9.8" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" />
                      </template>
                      <template v-else-if="link.name === 'telegram'">
                        <path d="M10.4 1.8L1.6 5.2l2.6 1 1 3 1.5-1.9 2.5 1.8z" stroke="currentColor" stroke-width="1" stroke-linejoin="round" />
                      </template>
                      <template v-else>
                        <circle cx="6" cy="6" r="4.2" stroke="currentColor" stroke-width="1" />
                        <path d="M1.8 6h8.4M6 1.8c1.5 1.3 1.5 7.1 0 8.4M6 1.8c-1.5 1.3-1.5 7.1 0 8.4" stroke="currentColor" stroke-width="1" />
                      </template>
                    </svg>
                  </a>
                </span>
                <button
                  v-if="securityChip"
                  type="button"
                  class="sec-chip"
                  :class="securityChip.tone"
                  @click="parentTab = 'security'"
                >
                  {{ securityChip.label }}
                </button>
              </div>
            </div>
            <div class="price__stats">
              <div v-for="s in stats" :key="s.key" class="price__stat">
                <span class="price__stat-label">{{ s.label }}</span>
                <span class="price__stat-value">{{ s.value }}</span>
              </div>
            </div>
          </div>
          <div class="capsules">
            <span
              v-for="c in capsules"
              :key="c.key"
              class="capsule"
              :class="c.tone"
              :title="c.title"
            >
              <i class="capsule__icon" v-html="capsuleIcon(c.icon)" />
              <em class="capsule__title">{{ c.title }}</em>
              <span class="capsule__value">{{ c.label }}</span>
            </span>
          </div>
        </section>

        <token-kline-chart
          :key="`k-${chain}-${address}`"
          :chain="chain"
          :address="address"
          :pools="klinePools"
          :topics="detailTopics"
          @tick="onTick"
          @bars="sparkline = $event"
        />

        <!-- Sub tabs: 持币地址 / 交易活动 / 流动性 / 我的持仓 (Flutter _SubTabBar) -->
        <nav class="sub-tabs">
          <span
            v-for="t in subTabs"
            :key="t.key"
            class="sub-tabs__item"
            :class="{ 'is-active': subTab === t.key }"
            @click="switchSubTab(t.key)"
          >
            {{ t.label }}
          </span>
        </nav>

        <div class="page-token__panels">
          <token-holders-panel
            v-if="visited.holders"
            v-show="subTab === 'holders'"
            :key="`h-${chain}-${address}`"
            :chain="chain"
            :address="address"
            @total="onHolderTotal"
          />
          <token-trades-panel
            v-if="visited.trades"
            v-show="subTab === 'trades'"
            :key="`t-${chain}-${address}`"
            :chain="chain"
            :address="address"
            :tx-topic="txTopic"
          />
          <token-pools-panel
            v-if="visited.pools"
            v-show="subTab === 'pools'"
            :key="`p-${chain}-${address}`"
            :chain="chain"
            :address="address"
            :liquidity="detail.liquidity"
          />
          <token-holdings-panel
            v-if="visited.holdings"
            v-show="subTab === 'holdings'"
            :key="`hold-${chain}-${address}`"
            :chain="chain"
            :address="address"
          />
        </div>
      </div>

      <!-- Parent Tab 1: 信息 -->
      <token-info-panel
        v-if="parentTab === 'info'"
        :key="`info-${chain}-${address}`"
        :token="detail"
        :chain="chain"
        :address="address"
      />

      <!-- Parent Tab 2: 安全检测 -->
      <token-security-panel
        v-if="parentTab === 'security'"
        :key="`sec-${chain}-${address}`"
        :token="detail"
        :chain="chain"
        :address="address"
        @refreshed="loadDetail"
      />
    </template>

    <!-- Bottom fixed trade bar (Flutter _TradeBar: 交易 | 快捷交易) -->
    <footer class="trade-bar">
      <button class="trade-bar__btn is-trade" @click="goTrade">
        {{ isEn ? 'Trade' : '交易' }}
      </button>
      <button class="trade-bar__btn is-quick" @click="openQuick('buy')">
        {{ $t('trade.quickTrade') }}
      </button>
    </footer>

    <trade-quick-sheet
      v-model:show="quickOpen"
      :chain="chain"
      :address="address"
      :detail="detail || {}"
      :side="quickSide"
      :price="livePrice"
    />

    <token-share-sheet
      v-model:show="shareOpen"
      :chain="chain"
      :address="address"
      :token="detail || {}"
      :live-price="livePrice"
      :sparkline="sparkline"
    />
  </div>
</template>

<script>
import { showToast } from 'vant'
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import copyIcon from '@/assets/images/home/copy.svg'
import TokenKlineChart from '@/components/token/TokenKlineChart.vue'
import TokenTradesPanel from '@/components/token/TokenTradesPanel.vue'
import TokenHoldersPanel from '@/components/token/TokenHoldersPanel.vue'
import TokenPoolsPanel from '@/components/token/TokenPoolsPanel.vue'
import TokenInfoPanel from '@/components/token/TokenInfoPanel.vue'
import TokenSecurityPanel from '@/components/token/TokenSecurityPanel.vue'
import TokenShareSheet from '@/components/token/TokenShareSheet.vue'
import TokenHoldingsPanel from '@/components/token/TokenHoldingsPanel.vue'
import TradeQuickSheet from '@/components/trade/TradeQuickSheet.vue'
import { addTokenFavorite, getTokenDetail, getTokenFavorite, getTokenHolders, removeTokenFavorite } from '@/api/token'
import { goLogin } from '@/utils/loginRedirect'
import { getToken } from '@/utils/request'
import { copyText } from '@/utils/clipboard'
import { chainIcon, chainLabel } from '@/utils/chain'
import { formatAmount, formatPercent, formatPrice, formatSignedPercent, shortAddress, trendOf } from '@/utils/format'
import { klinePoolsOf, priceTopicOf, transactionTopicOf, windowSlot } from '@/utils/tokenRealtime'
import wsClient from '@/utils/ws'

const has = (v) => v !== null && v !== undefined && v !== ''
const formatCount = (v) => (has(v) ? formatAmount(v, { prefix: '' }) : '--')
const pick = (obj, keys) => {
  if (!obj) return null
  for (const key of keys) {
    if (has(obj[key])) return obj[key]
  }
  return null
}
const pctLabel = (raw) => {
  if (!has(raw)) return ''
  let text = String(raw).trim()
  if (!text) return ''
  if (text.endsWith('%')) text = text.slice(0, -1).trim()
  const formatted = formatPercent(text, { sign: false })
  return formatted === '--' ? '' : formatted
}
const creatorStatus = (raw) => {
  const v = String(raw || '').trim().toLowerCase()
  if (!v) return ''
  if (v === 'buy' || v === 'add' || v === 'jc' || v === 'increase') return 'buy'
  if (v === 'sell' || v === 'reduce' || v === 'xc' || v === 'decrease') return 'sell'
  if (v === 'clear' || v === 'cc' || v === 'exit' || v === 'sold') return 'clear'
  return ''
}
const socialField = (detail, keys) => {
  const bags = [detail, detail && detail.links, detail && detail.socials, detail && detail.social]
  for (const bag of bags) {
    if (!bag || typeof bag !== 'object') continue
    for (const key of keys) {
      if (has(bag[key])) return String(bag[key]).trim()
    }
  }
  return ''
}
const externalUrl = (raw) => {
  const text = String(raw || '').trim()
  if (!text) return ''
  if (/^https?:\/\//i.test(text)) return text
  return `https://${text}`
}
const CAPSULE_ICONS = {
  top10:
    '<svg viewBox="0 0 12 12" fill="none"><circle cx="4.2" cy="4" r="1.5" stroke="currentColor" stroke-width="1"/><path d="M1.6 10c0-1.5 1.1-2.4 2.6-2.4s2.6.9 2.6 2.4" stroke="currentColor" stroke-width="1" stroke-linecap="round"/><circle cx="8.3" cy="4.5" r="1.15" stroke="currentColor" stroke-width="1"/><path d="M8 7.4c1.3 0 2.3.8 2.3 2.1" stroke="currentColor" stroke-width="1" stroke-linecap="round"/></svg>',
  dev:
    '<svg viewBox="0 0 12 12" fill="none"><path d="M2 9.2V4.2l2.2 1.7L6 2.4l1.8 3.5L10 4.2v5" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/></svg>',
  holders:
    '<svg viewBox="0 0 12 12" fill="none"><circle cx="6" cy="4" r="1.7" stroke="currentColor" stroke-width="1"/><path d="M2.2 10.2c.3-1.9 1.8-3 3.8-3s3.5 1.1 3.8 3" stroke="currentColor" stroke-width="1" stroke-linecap="round"/></svg>',
  smart:
    '<svg viewBox="0 0 12 12" fill="none"><path d="M6.6 1.2L2.6 6.6h2.8L5.2 10.8l4.2-5.6H6.6L6.6 1.2z" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/></svg>',
  insider:
    '<svg viewBox="0 0 12 12" fill="none"><path d="M1.2 6s1.7-3.2 4.8-3.2S10.8 6 10.8 6 9.1 9.2 6 9.2 1.2 6 1.2 6z" stroke="currentColor" stroke-width="1"/><circle cx="6" cy="6" r="1.2" stroke="currentColor" stroke-width="1"/></svg>',
  sniper:
    '<svg viewBox="0 0 12 12" fill="none"><circle cx="6" cy="6" r="3.2" stroke="currentColor" stroke-width="1"/><path d="M6 1.2v2M6 8.8v2M1.2 6h2M8.8 6h2" stroke="currentColor" stroke-width="1" stroke-linecap="round"/></svg>'
}
const formatHolderCount = (count) => {
  if (count >= 1000000) {
    const v = count / 1000000
    return `${v.toFixed(v >= 10 ? 0 : 2)}M`
  }
  if (count >= 1000) {
    const v = count / 1000
    return `${v.toFixed(v >= 10 ? 1 : 2)}K`
  }
  return String(count)
}

export default {
  name: 'TokenDetail',
  components: {
    TokenKlineChart,
    TokenTradesPanel,
    TokenHoldersPanel,
    TokenPoolsPanel,
    TokenInfoPanel,
    TokenSecurityPanel,
    TokenShareSheet,
    TokenHoldingsPanel,
    TradeQuickSheet
  },
  data() {
    return {
      placeholder,
      copyIcon,
      detail: null,
      loading: false,
      logoBroken: false,
      favorite: false,
      favBusy: false,
      livePrice: null,
      showPrice: true,
      holderTotal: null,
      holderCounts: null,
      holderTop10: null,
      holderListCount: 0,
      holderApiTotal: null,
      holderCountReady: false,
      parentTab: 'market',
      subTab: 'holders',
      visited: { trades: false, holders: true, pools: false, holdings: false },
      quickOpen: false,
      quickSide: 'buy',
      shareOpen: false,
      sparkline: []
    }
  },
  computed: {
    isEn() {
      return this.$i18n.locale === 'en'
    },
    chain() {
      return String(this.$route.params.chain || 'sol').toLowerCase()
    },
    address() {
      return String(this.$route.params.address || '')
    },
    logo() {
      return this.logoBroken ? '' : this.detail && (this.detail.logo || this.detail.logo_url)
    },
    chainLogo() {
      return chainIcon(this.chain)
    },
    chainText() {
      return chainLabel(this.chain)
    },
    addressText() {
      return shortAddress(this.address, 4, 4)
    },
    bonding() {
      const d = this.detail || {}
      const curve = Number(d.bonding_curve)
      if (curve > 0 && curve < 100) return Math.floor(curve)
      const p = Number(d.progress)
      if (!Number.isNaN(p) && p > 0 && p < 1) return Math.round(p * 100)
      return null
    },
    detailTopics() {
      return (this.detail && this.detail.topics) || null
    },
    txTopic() {
      return transactionTopicOf(this.detail, this.address)
    },
    priceText() {
      const p = has(this.livePrice) ? this.livePrice : this.detail && this.detail.last_price_usd
      return formatPrice(p)
    },
    marketCapValue() {
      const d = this.detail || {}
      const cap = d.market_cap
      const base = Number(d.last_price_usd)
      const price = Number(has(this.livePrice) ? this.livePrice : d.last_price_usd)
      if (has(cap) && base > 0 && price > 0 && price !== base) return String((Number(cap) * price) / base)
      if (has(cap)) return cap
      const supply = Number(d.circulating_supply || d.total_supply)
      if (price > 0 && supply > 0) return String(supply * price)
      return null
    },
    headlineText() {
      return this.showPrice ? this.priceText : formatAmount(this.marketCapValue)
    },
    change24h() {
      const slot = windowSlot(this.detail && this.detail.windows, '24h')
      return has(slot.price_change) ? slot.price_change : this.detail && this.detail.price_change_24h
    },
    changeText() {
      return formatSignedPercent(this.change24h)
    },
    changeTrend() {
      return trendOf(this.change24h)
    },
    stats() {
      const d = this.detail || {}
      const w24 = windowSlot(d.windows, '24h')
      const volume = has(d.volume_24h) ? d.volume_24h : w24.volume
      const lead = this.showPrice
        ? { key: 'mc', label: this.$t('trade.mcap'), value: formatAmount(this.marketCapValue) }
        : { key: 'px', label: this.$t('trade.price'), value: this.priceText }
      return [
        lead,
        { key: 'vol', label: this.$t('trade.vol24h'), value: formatAmount(volume) },
        { key: 'liq', label: this.$t('trade.liquidity'), value: formatAmount(d.liquidity) },
        { key: 'tx', label: this.$t('trade.tx24h'), value: this.txCountText }
      ]
    },
    txCountText() {
      const d = this.detail || {}
      const w24 = windowSlot(d.windows, '24h')
      const buy = w24.buy_count
      const sell = w24.sell_count
      if (has(buy) || has(sell)) return formatCount((Number(buy) || 0) + (Number(sell) || 0))
      if (has(w24.tx_count)) return formatCount(w24.tx_count)
      const root = pick(d, ['tx_count_24h', 'tx_count'])
      return formatCount(root)
    },
    socialLinks() {
      const d = this.detail || {}
      const links = [
        { name: 'x', url: externalUrl(socialField(d, ['twitter_url', 'twitter'])) },
        { name: 'telegram', url: externalUrl(socialField(d, ['telegram_url', 'telegram'])) },
        { name: 'web', url: externalUrl(socialField(d, ['website_url', 'website'])) }
      ]
      return links.filter((link) => link.url)
    },
    securityChip() {
      const d = this.detail || {}
      const security = d.security
      const hasSecurity = !!(security && typeof security === 'object' && Object.keys(security).length)
      if (d.security_status === 'pending' && !hasSecurity) {
        return { label: this.$t('trade.securityPending'), tone: 'is-muted' }
      }
      if (!hasSecurity) return null
      const risky = !!(
        security.is_honeypot ||
        security.cannot_buy ||
        security.cannot_sell_all ||
        security.non_transferable ||
        security.self_destruct
      )
      return risky
        ? { label: this.$t('trade.securityWarning'), tone: 'is-danger' }
        : { label: this.$t('trade.securityPassed'), tone: 'is-ok' }
    },
    capsules() {
      const d = this.detail || {}
      const top = pctLabel(
        pick(d, ['top10_holder_percent', 'top10_holder_rate', 'top10_holder_perc']) || this.holderTop10
      )
      const dev = this.devCapsule
      const holders = this.holderCapsuleLabel
      const smart = this.rateCapsule(
        ['smart_holdings_percentage', 'smart_money_hold_percent', 'smart_hold_percent', 'smart_money_rate'],
        'smart'
      )
      const insider = this.rateCapsule(
        ['insider_holdings_percentage', 'insider_hold_percent', 'insider_rate'],
        'insider'
      )
      const sniper = this.rateCapsule(
        ['sniper_holdings_percentage', 'sniper_hold_percent', 'sniper_rate'],
        'sniper'
      )
      return [
        { key: 'top10', icon: 'top10', title: this.$t('trade.metricTop10'), label: top || '--', tone: top ? 'is-ok' : 'is-muted' },
        { key: 'dev', icon: 'dev', title: this.$t('trade.metricDev'), label: dev.label, tone: dev.tone },
        { key: 'holders', icon: 'holders', title: this.$t('trade.holders'), label: holders, tone: holders === '--' ? 'is-muted' : '' },
        { key: 'smart', icon: 'smart', title: this.$t('trade.metricSmart'), label: smart.label, tone: smart.success ? 'is-ok' : 'is-muted' },
        { key: 'insider', icon: 'insider', title: this.$t('trade.metricInsider'), label: insider.label, tone: insider.success ? 'is-ok' : 'is-muted' },
        { key: 'sniper', icon: 'sniper', title: this.$t('trade.metricSniper'), label: sniper.label, tone: sniper.success ? 'is-ok' : 'is-muted' }
      ]
    },
    devCapsule() {
      const status = creatorStatus(pick(this.detail, ['creator_status', 'dev_status']))
      if (status === 'buy') return { label: this.$t('trade.devBuy'), tone: 'is-ok' }
      if (status === 'sell') return { label: this.$t('trade.devSell'), tone: 'is-danger' }
      if (status === 'clear') return { label: this.$t('trade.devClear'), tone: 'is-warn' }
      return { label: '--', tone: 'is-muted' }
    },
    holderCapsuleLabel() {
      const hc = this.holdersTabCount
      if (hc !== null && hc !== undefined && !Number.isNaN(Number(hc))) return formatHolderCount(Number(hc))
      if (has(this.holderTotal)) return formatHolderCount(Number(this.holderTotal))
      const detailCount = this.detail && this.detail.holder_count
      if (has(detailCount)) return formatHolderCount(Number(detailCount))
      const all = this.holderCounts && this.holderCounts.all
      if (has(all)) return formatHolderCount(Number(all))
      return '--'
    },
    klinePools() {
      return klinePoolsOf(this.detail)
    },
    parentTabs() {
      return [
        { key: 'market', label: this.isEn ? 'Market' : '行情' },
        { key: 'info', label: this.isEn ? 'Info' : '信息' },
        { key: 'security', label: this.isEn ? 'Security' : '安全检测' }
      ]
    },
    holdersTabCount() {
      if (!this.holderCountReady) {
        const d = this.detail && this.detail.holder_count
        return has(d) ? Number(d) : this.holderTotal
      }
      const itemCount = this.holderListCount
      if (itemCount <= 0) return 0
      if (itemCount < 50) return itemCount
      const total = Number(this.holderApiTotal) || 0
      return total > itemCount ? total : itemCount
    },
    subTabs() {
      const hc = this.holdersTabCount
      const holdersLabel =
        hc === null || hc === undefined || Number.isNaN(Number(hc))
          ? this.$t('trade.subHolders')
          : this.$t('trade.subHoldersWithCount').replace('{count}', formatHolderCount(Number(hc)))
      return [
        { key: 'holders', label: holdersLabel },
        { key: 'trades', label: this.$t('trade.subActivity') },
        { key: 'pools', label: this.$t('trade.subPools') },
        { key: 'holdings', label: this.$t('trade.subHoldings') }
      ]
    }
  },
  watch: {
    '$route.params': {
      handler() {
        this.resetAndLoad()
      }
    }
  },
  created() {
    this.resetAndLoad()
  },
  beforeUnmount() {
    // a detail response landing after leaving must not subscribe again
    this._detailSeq = (this._detailSeq || 0) + 1
    this.unsubWs()
  },
  methods: {
    capsuleIcon(name) {
      return CAPSULE_ICONS[name] || ''
    },
    rateCapsule(keys, countKey) {
      const percent = pctLabel(pick(this.detail, keys))
      if (percent) return { label: percent, success: true }
      const count = this.holderCounts && this.holderCounts[countKey]
      if (count === 0 || (has(count) && Number(count) > 0)) {
        return { label: String(count), success: Number(count) > 0 }
      }
      return { label: '--', success: false }
    },
    goBack() {
      if (window.history.length > 1) this.$router.back()
      else this.$router.replace('/')
    },
    resetAndLoad() {
      this.unsubWs()
      this.detail = null
      this.logoBroken = false
      this.favorite = false
      this.livePrice = null
      this.showPrice = true
      this.holderTotal = null
      this.holderCounts = null
      this.holderTop10 = null
      this.holderListCount = 0
      this.holderApiTotal = null
      this.holderCountReady = false
      this.sparkline = []
      this.parentTab = 'market'
      this.subTab = 'holders'
      this.visited = { trades: false, holders: true, pools: false, holdings: false }
      this.loadDetail()
    },
    subWs() {
      this.unsubWs()
      const topic = priceTopicOf(this.detail, this.chain, this.address)
      if (!topic) return
      this._wsOff = wsClient.subscribe(topic, (data) => {
        if (!data || typeof data !== 'object') return
        const price = data.price ?? data.last_price_usd ?? data.p
        if (has(price)) this.livePrice = price
        if (this.detail) {
          if (has(data.market_cap)) this.detail.market_cap = data.market_cap
          if (has(data.liquidity)) this.detail.liquidity = data.liquidity
          if (has(data.volume_24h)) this.detail.volume_24h = data.volume_24h
          if (has(data.price_change_24h)) this.detail.price_change_24h = data.price_change_24h
        }
      })
    },
    unsubWs() {
      if (this._wsOff) {
        this._wsOff()
        this._wsOff = null
      }
    },
    async loadDetail() {
      if (!this.chain || !this.address) return
      // route switches / refresh can overlap: only the latest request may write detail and subscribe
      const seq = (this._detailSeq = (this._detailSeq || 0) + 1)
      this.loading = true
      try {
        const res = await getTokenDetail(this.chain, this.address, { silent: true })
        if (seq !== this._detailSeq) return
        if (res && res.ok && res.data) {
          this.detail = res.data
          if (typeof res.data.favorited === 'boolean') this.favorite = res.data.favorited
          if (res.data.symbol) document.title = `${res.data.symbol} · AstraCore`
          this.subWs()
          this.loadHolderCount()
          if (getToken() && typeof res.data.favorited !== 'boolean') this.loadFavorite()
        }
      } catch (e) {
        // handled by empty state
      } finally {
        if (seq === this._detailSeq) this.loading = false
      }
    },
    onHolderTotal(n) {
      if (has(n)) this.holderTotal = Number(n)
    },
    async loadHolderCount() {
      try {
        const res = await getTokenHolders(
          this.chain,
          this.address,
          { offset: 0, limit: 50, tag: 'all' },
          { silent: true }
        )
        if (!res || !res.ok || !res.data) return
        const data = res.data
        const items = data.list || []
        const apiTotal =
          data.counts && data.counts.all > 0
            ? data.counts.all
            : data.total > 0
              ? data.total
              : this.detail && this.detail.holder_count
        this.holderListCount = items.length
        this.holderApiTotal = apiTotal
        this.holderCountReady = true
        this.holderTotal = apiTotal
        this.holderCounts = data.counts || null
        if (has(data.top10_holder_percent)) this.holderTop10 = data.top10_holder_percent
      } catch (e) {
        // tab label falls back to detail.holder_count
      }
    },
    async loadFavorite() {
      if (!getToken() || !this.address) return
      try {
        const res = await getTokenFavorite(this.chain, this.address, { silent: true })
        // Docs: response data is a boolean true/false
        if (res && res.ok) this.favorite = !!res.data
      } catch (e) {
        // ignore
      }
    },
    async toggleFavorite() {
      if (!getToken()) {
        goLogin(this.$router, this.$route.fullPath)
        return
      }
      if (this.favBusy) return
      this.favBusy = true
      const next = !this.favorite
      try {
        const res = next
          ? await addTokenFavorite(this.chain, this.address, { silent: true })
          : await removeTokenFavorite(this.chain, this.address, { silent: true })
        if (res && res.ok) {
          this.favorite = next
          showToast(next ? this.$t('trade.favAdded') : this.$t('trade.favRemoved'))
        } else {
          showToast((res && res.error && res.error.message) || this.$t('common.networkError'))
        }
      } catch (e) {
        showToast(this.$t('common.networkError'))
      } finally {
        this.favBusy = false
      }
    },
    async copyAddress() {
      if (!this.address) return
      const ok = await copyText(this.address)
      if (ok) showToast(this.$t('common.copied'))
    },
    share() {
      if (!this.detail) return
      this.shareOpen = true
    },
    onLogoError() {
      this.logoBroken = true
    },
    onTick(price) {
      if (has(price)) this.livePrice = price
    },
    switchSubTab(key) {
      this.subTab = key
      this.visited[key] = true
    },
    goTrade() {
      this.$router.push({ path: '/trade', query: { chain: this.chain, address: this.address } })
    },
    openQuick(side) {
      // Guest can preview the sheet; submit still redirects to login.
      this.quickSide = side
      this.quickOpen = true
    }
  }
}
</script>

<style lang="scss" scoped>
.page-token {
  min-height: 100vh;
  background: var(--bg);
  padding-bottom: calc(136px + env(safe-area-inset-bottom));

  &__nav {
    position: sticky;
    top: 0;
    z-index: 20;
    display: flex;
    align-items: center;
    gap: 12px;
    height: 96px;
    padding: 0 16px 0 8px;
    background: var(--bg);
  }
  &__back {
    width: 56px;
    height: 56px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--text-primary);
    cursor: pointer;
    flex-shrink: 0;
    svg {
      width: 36px;
      height: 36px;
      display: block;
    }
  }
  &__avatar {
    position: relative;
    width: 64px;
    height: 56px;
    flex-shrink: 0;
  }
  &__logo {
    display: block;
    width: 56px;
    height: 56px;
    border-radius: 50%;
    object-fit: cover;
    background: var(--bg-card);
  }
  &__chain {
    position: absolute;
    left: 36px;
    top: 34px;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: 2px solid var(--bg);
    background: var(--bg);
    object-fit: cover;
    display: block;
  }
  &__title {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 4px;
  }
  &__symbol {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
  &__symbol-text {
    font-size: 28px;
    font-weight: 600;
    color: var(--text-primary);
    line-height: 36px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__chain-tag {
    flex-shrink: 0;
    padding: 2px 10px;
    border-radius: 6px;
    background: var(--bg-card);
    color: var(--text-tertiary);
    font-size: 18px;
    line-height: 24px;
  }
  &__addr {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    max-width: 100%;
    font-size: 22px;
    line-height: 28px;
    color: var(--text-tertiary);
    cursor: pointer;
  }
  &__bonding {
    padding: 0 8px;
    border-radius: 6px;
    background: rgba(3, 195, 118, 0.14);
    color: var(--accent);
    font-size: 18px;
    line-height: 24px;
    flex-shrink: 0;
  }
  &__copy {
    width: 22px;
    height: 22px;
    opacity: 0.72;
    display: block;
    flex-shrink: 0;
  }
  &__icon {
    width: 56px;
    height: 56px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--text-secondary);
    cursor: pointer;
    flex-shrink: 0;
    svg {
      width: 36px;
      height: 36px;
      display: block;
    }
    &.is-fav {
      color: var(--warning);
    }
  }
  &__state {
    padding: 180px 32px;
    text-align: center;
    color: var(--text-tertiary);
    font-size: 26px;
  }
  &__retry {
    display: inline-block;
    margin-top: 20px;
    padding: 12px 36px;
    border-radius: 999px;
    background: var(--bg-card);
    color: var(--accent);
    font-size: 24px;
    cursor: pointer;
  }
  &__panels {
    min-height: 360px;
  }
}

.parent-tabs {
  position: sticky;
  top: 96px;
  z-index: 19;
  display: flex;
  align-items: center;
  gap: 44px;
  height: 76px;
  padding: 0 32px;
  background: var(--bg);
  border-bottom: 1px solid var(--border);
  &__item {
    position: relative;
    height: 76px;
    line-height: 76px;
    font-size: 28px;
    color: var(--text-tertiary);
    cursor: pointer;
    &.is-active {
      color: var(--text-primary);
      font-weight: 600;
      &::after {
        content: '';
        position: absolute;
        left: 50%;
        bottom: 0;
        transform: translateX(-50%);
        width: 44px;
        height: 6px;
        border-radius: 6px;
        background: var(--accent);
      }
    }
  }
}

.price {
  padding: 24px 32px 8px;
  &__row {
    display: flex;
    align-items: center;
    gap: 16px;
  }
  &__main {
    flex: 1;
    min-width: 0;
  }
  &__toggle {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--text-tertiary);
    font-size: 22px;
    line-height: 32px;
    cursor: pointer;
    svg {
      width: 28px;
      height: 28px;
      display: block;
    }
  }
  &__value {
    margin-top: 8px;
    font-size: 48px;
    font-weight: 600;
    color: var(--text-primary);
    line-height: 64px;
    font-variant-numeric: tabular-nums;
  }
  &__change {
    margin-top: 4px;
    font-size: 24px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    &.up {
      color: var(--up);
    }
    &.down {
      color: var(--down);
    }
    &.flat {
      color: var(--text-tertiary);
    }
  }
  &__chips {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-top: 16px;
  }
  &__stats {
    width: 276px;
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  &__stat {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    &-label {
      max-width: 132px;
      font-size: 22px;
      line-height: 28px;
      color: var(--text-tertiary);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    &-value {
      min-width: 0;
      font-size: 24px;
      font-weight: 500;
      line-height: 32px;
      color: var(--text-primary);
      text-align: right;
      font-variant-numeric: tabular-nums;
    }
  }
}

.social-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 44px;
  padding: 0 10px;
  border-radius: 8px;
  background: var(--bg-card);
  &__link {
    display: flex;
    color: var(--text-primary);
    svg {
      width: 24px;
      height: 24px;
      display: block;
    }
  }
}

.sec-chip {
  height: 44px;
  padding: 0 12px;
  border: 0;
  border-radius: 8px;
  background: var(--bg-card);
  font-size: 20px;
  line-height: 44px;
  color: var(--text-primary);
  cursor: pointer;
  &.is-ok {
    color: var(--up);
  }
  &.is-danger {
    color: var(--down);
  }
  &.is-muted {
    color: var(--text-tertiary);
  }
}

.capsules {
  display: flex;
  gap: 8px;
  margin-top: 24px;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  &::-webkit-scrollbar {
    display: none;
  }
}

.capsule {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 44px;
  padding: 0 12px;
  border-radius: 8px;
  background: var(--bg-card);
  color: var(--text-primary);
  font-size: 20px;
  line-height: 28px;
  white-space: nowrap;
  flex-shrink: 0;
  &.is-ok {
    color: var(--up);
  }
  &.is-danger {
    color: var(--down);
  }
  &.is-warn {
    color: var(--warning);
  }
  &.is-muted {
    color: var(--text-tertiary);
  }
  &__title {
    font-style: normal;
    font-size: 18px;
    color: var(--text-tertiary);
  }
  &__value {
    font-weight: 500;
  }
  &__icon {
    display: flex;
    width: 24px;
    height: 24px;
    :deep(svg) {
      width: 24px;
      height: 24px;
      display: block;
    }
  }
}

.sub-tabs {
  display: flex;
  align-items: center;
  gap: 40px;
  height: 80px;
  padding: 0 32px;
  overflow-x: auto;
  border-bottom: 1px solid var(--border);
  margin-top: 16px;
  -webkit-overflow-scrolling: touch;
  &::-webkit-scrollbar {
    display: none;
  }
  &__item {
    position: relative;
    flex-shrink: 0;
    height: 80px;
    line-height: 80px;
    font-size: 28px;
    color: var(--text-tertiary);
    cursor: pointer;
    white-space: nowrap;
    &.is-active {
      color: var(--text-primary);
      font-weight: 500;
      &::after {
        content: '';
        position: absolute;
        left: 50%;
        bottom: 0;
        transform: translateX(-50%);
        width: 32px;
        height: 6px;
        border-radius: 2px;
        background: var(--text-primary);
      }
    }
  }
}

.trade-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 30;
  display: flex;
  gap: 20px;
  padding: 16px 32px calc(16px + env(safe-area-inset-bottom));
  background: var(--bg);
  border-top: 1px solid var(--border);
  &__btn {
    flex: 1;
    height: 84px;
    border-radius: 999px;
    border: none;
    font-size: 28px;
    font-weight: 600;
    cursor: pointer;
    &.is-trade {
      background: var(--bg-card);
      color: var(--text-primary);
      border: 1px solid var(--border);
    }
    &.is-quick {
      background: var(--accent);
      color: #fff;
    }
  }
}
</style>
