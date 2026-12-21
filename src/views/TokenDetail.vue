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
          <span class="page-token__symbol-text">{{ (detail && detail.symbol) || addressText }}</span>
        </div>
        <div class="page-token__addr" @click="copyAddress">
          <span v-if="bonding !== null" class="page-token__bonding">
            <span v-if="tokenAge" class="page-token__age">{{ tokenAge }}</span>
            <span class="page-token__progress">
              <em>{{ bonding }}%</em>
              <i><b :style="{ width: `${bonding}%` }" /></i>
            </span>
            <span class="page-token__sep" />
          </span>
          {{ addressText }}
          <img class="page-token__copy" :src="copyIcon" alt="" />
        </div>
      </div>
      <span class="page-token__icon" @click="toggleFavorite">
        <img :src="favorite ? starFilledIcon : starIcon" alt="" />
      </span>
      <span class="page-token__icon page-token__icon--share" @click="share">
        <img :src="shareIcon" alt="" />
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
      <van-pull-refresh
        v-show="parentTab === 'market'"
        v-model="refreshing"
        class="page-token__market"
        pulling-text=" "
        loosing-text=" "
        loading-text=" "
        @refresh="onRefresh"
      >
        <section class="price">
          <div class="price__row">
            <div class="price__main">
              <button type="button" class="price__toggle" @click="showPrice = !showPrice">
                <span>{{ showPrice ? $t('trade.price') : $t('trade.mcap') }}</span>
                <img :src="priceConvertIcon" alt="" />
              </button>
              <div class="price__value">{{ headlineText }}</div>
              <div class="price__change" :class="changeTrend">{{ changeText }}</div>
              <div class="price__chips">
                <button type="button" class="social-chip" @click="sheetKind = 'social'">
                  <img class="social-chip__ai" :src="aiIcon" alt="" />
                  <img v-for="link in socialLinks" :key="link.name" class="social-chip__link" :src="link.small" alt="" />
                  <i class="social-chip__sep" />
                  <img class="social-chip__link" :src="searchIcon" alt="" />
                </button>
                <button
                  v-if="securityItems.length"
                  type="button"
                  class="sec-chip"
                  @click="sheetKind = 'security'"
                >
                  <span v-for="item in chipSecurityItems" :key="item.key" :class="item.safe ? 'up' : 'down'">
                    <img :src="item.icon" :class="{ renounce: item.key === 'renounce' }" alt="" />
                    {{ item.yes ? (isEn ? 'Yes' : '是') : (isEn ? 'No' : '否') }}
                  </span>
                </button>
                <span v-else-if="securityPending" class="sec-chip is-muted">{{ isEn ? 'Checking' : '检测中' }}</span>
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
            <button
              v-for="c in capsules"
              :key="c.key"
              type="button"
              class="capsule"
              :class="[c.tone, { 'is-high': c.key === 'highTax' }]"
              @click="onCapsule(c)"
            >
              <template v-if="c.key === 'fee'">
                <span class="capsule__f">F</span>
                <img v-if="chainLogo" class="capsule__chain" :src="chainLogo" alt="" />
              </template>
              <img v-else-if="c.iconSrc" class="capsule__img" :src="c.iconSrc" alt="" />
              <span class="capsule__value">{{ c.label }}</span>
            </button>
          </div>
        </section>

        <token-kline-chart
          :key="`k-${chain}-${address}`"
          :chain="chain"
          :address="address"
          :pools="klinePools"
          :topics="detailTopics"
          :price-mode="showPrice"
          :supply="chartSupply"
          @price-mode="showPrice = $event"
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
            :deployer="(detail && (detail.deployer_address || detail.creator_address)) || ''"
          />
          <token-pools-panel
            v-if="visited.pools"
            v-show="subTab === 'pools'"
            :key="`p-${chain}-${address}`"
            :chain="chain"
            :address="address"
            :liquidity="detail.liquidity"
            :symbol="detail.symbol || ''"
          />
          <token-holdings-panel
            v-if="visited.holdings"
            v-show="subTab === 'holdings'"
            :key="`hold-${chain}-${address}`"
            :chain="chain"
            :address="address"
          />
        </div>
      </van-pull-refresh>

      <!-- Parent Tab 1: 信息 -->
      <token-info-panel
        v-if="parentTab === 'info'"
        :key="`info-${chain}-${address}`"
        :token="detail"
        :chain="chain"
        :address="address"
        @refresh="refreshInfo"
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

    <token-detail-sheets
      v-model:kind="sheetKind"
      :detail="detail || {}"
      :chain="chain"
      :address="address"
      :tag="activeTag"
      :fee-text="feeText"
      :native-symbol="nativeSymbol"
      :tax-info="taxInfo"
      :security-items="securityItems"
    />

    <token-share-sheet
      v-model:show="shareOpen"
      :chain="chain"
      :address="address"
      :detail="detail || {}"
      :live-price="livePrice"
      :change24h="change24h"
      :holder-count="holdersTabCount"
      :sparkline="sparkline"
    />
  </div>
</template>

<script>
import { showToast, PullRefresh } from 'vant'
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import copyIcon from '@/assets/images/token-detail/copy_dark.svg'
import starIcon from '@/assets/images/token-detail/star_dark.svg'
import starFilledIcon from '@/assets/images/token-detail/star_filled.svg'
import shareIcon from '@/assets/images/token-detail/share_dark.svg'
import priceConvertIcon from '@/assets/images/token-detail/price_convert.svg'
import aiIcon from '@/assets/images/token-detail/row_ai.svg'
import searchIcon from '@/assets/images/token-detail/row_search.svg'
import metricTop10Icon from '@/assets/images/token-detail/metric_top10.svg'
import metricDevBuyIcon from '@/assets/images/token-detail/metric_dev_buy.svg'
import metricDevSellIcon from '@/assets/images/token-detail/metric_dev_sell.svg'
import metricDevClearIcon from '@/assets/images/token-detail/metric_dev_clear.svg'
import metricWalletIcon from '@/assets/images/token-detail/metric_wallet.svg'
import metricSmartIcon from '@/assets/images/token-detail/metric_smart_money.svg'
import metricInsiderIcon from '@/assets/images/token-detail/metric_insider.svg'
import metricSniperIcon from '@/assets/images/token-detail/metric_sniper.svg'
import metricMutationIcon from '@/assets/images/token-detail/metric_mutation.svg'
import tagPixiuIcon from '@/assets/images/token-detail/tag_pixiu.svg'
import tagOpenSourceIcon from '@/assets/images/token-detail/tag_open_source.svg'
import tagBlacklistIcon from '@/assets/images/token-detail/tag_blacklist.svg'
import tagRenounceIcon from '@/assets/images/token-detail/tag_renounce.svg'
import socialXIcon from '@/assets/images/token-detail/social_x.svg'
import socialWebIcon from '@/assets/images/token-detail/social_web.svg'
import socialTgIcon from '@/assets/images/token-detail/social_tg.svg'
import socialTiktokIcon from '@/assets/images/token-detail/social_tiktok.svg'
import socialIgIcon from '@/assets/images/token-detail/social_ig.svg'
import socialYtIcon from '@/assets/images/token-detail/social_yt.svg'
import socialDiscordIcon from '@/assets/images/token-detail/social_discord.svg'
import TokenDetailSheets, { socialLinksOf } from '@/components/token/TokenDetailSheets.vue'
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
import { formatAmount, formatPercent, formatPrice, formatSignedPercent, trendOf } from '@/utils/format'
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
    TradeQuickSheet,
    TokenDetailSheets,
    [PullRefresh.name]: PullRefresh
  },
  data() {
    return {
      placeholder,
      copyIcon,
      starIcon,
      starFilledIcon,
      shareIcon,
      priceConvertIcon,
      aiIcon,
      searchIcon,
      sheetKind: '',
      activeTag: {},
      refreshing: false,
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
      const a = this.address
      if (a.length <= 10) return a
      return `${a.slice(0, 4)}***${a.slice(-4)}`
    },
    tokenAge() {
      const raw = this.detail && this.detail.created_at
      if (!raw) return ''
      const text = String(raw).trim()
      let ms
      if (/^\d+$/.test(text)) ms = Number(text) > 20000000000 ? Number(text) : Number(text) * 1000
      else ms = new Date(text).getTime()
      if (!Number.isFinite(ms)) return ''
      const diff = Math.max(0, Date.now() - ms)
      const s = Math.floor(diff / 1000)
      if (s < 60) return `${Math.max(1, s)}s`
      if (s < 3600) return `${Math.floor(s / 60)}m`
      if (s < 86400) return `${Math.floor(s / 3600)}h`
      return `${Math.floor(s / 86400)}d`
    },
    bonding() {
      const d = this.detail || {}
      const curve = Number(String(d.bonding_curve ?? '').replace('%', ''))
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
    chartSupply() {
      const d = this.detail || {}
      const supply = Number(d.total_supply || d.circulating_supply)
      if (supply > 0) return supply
      const cap = Number(d.market_cap)
      const price = Number(d.last_price_usd)
      return cap > 0 && price > 0 ? cap / price : 0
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
      const icons = {
        x: socialXIcon,
        web: socialWebIcon,
        telegram: socialTgIcon,
        tiktok: socialTiktokIcon,
        instagram: socialIgIcon,
        youtube: socialYtIcon,
        discord: socialDiscordIcon
      }
      return socialLinksOf(this.detail).map((link) => ({ ...link, small: icons[link.name] }))
    },
    isSolana() {
      return this.chain === 'solana' || this.chain === 'sol'
    },
    securityPending() {
      const d = this.detail || {}
      const security = d.security
      return d.security_status === 'pending' && !(security && Object.keys(security).length)
    },
    securityItems() {
      const s = this.detail && this.detail.security
      if (!s || typeof s !== 'object' || !Object.keys(s).length) return []
      const honeypot = { key: 'honeypot', label: this.isEn ? 'Honeypot' : '貔貅', icon: tagPixiuIcon, yes: !!s.is_honeypot, safe: !s.is_honeypot }
      const blacklistFlag = !!(s.is_black_listed || s.is_blacklisted || s.is_blacklist)
      const blacklist = { key: 'blacklist', label: this.isEn ? 'Blacklist' : '黑名单', icon: tagBlacklistIcon, yes: blacklistFlag, safe: !blacklistFlag }
      const renounceFlag = !(s.can_take_back_ownership || s.can_take_back_owner)
      const renounce = { key: 'renounce', label: this.isEn ? 'Renounced' : '弃权', icon: tagRenounceIcon, yes: renounceFlag, safe: renounceFlag }
      const openSource = { key: 'open', label: this.isEn ? 'Open source' : '开源', icon: tagOpenSourceIcon, yes: !!s.is_open_source, safe: !!s.is_open_source }
      const freeze = { key: 'freeze', label: this.isEn ? 'Not freezable' : '不可冻结', icon: tagOpenSourceIcon, yes: !s.freezable, safe: !s.freezable }
      return [honeypot, this.isSolana ? freeze : openSource, blacklist, renounce]
    },
    chipSecurityItems() {
      const items = this.securityItems
      if (!this.isSolana) return items
      const byKey = Object.fromEntries(items.map((i) => [i.key, i]))
      return [byKey.renounce, byKey.blacklist, byKey.honeypot].filter(Boolean)
    },
    securityChip() {
      return this.securityItems.length ? {} : null
    },
    taxInfo() {
      const d = this.detail || {}
      const s = d.security || {}
      const tax = d.tax || {}
      return {
        buy: s.buy_tax_str || tax.buy_tax_str || '',
        sell: s.sell_tax_str || tax.sell_tax_str || '',
        tokenBuy: s.token_buy_tax_str || tax.token_buy_tax_str || '',
        tokenSell: s.token_sell_tax_str || tax.token_sell_tax_str || '',
        platformName: s.platform_name || tax.platform_name || '',
        platformFee: s.platform_fee_str || tax.platform_fee_str || ''
      }
    },
    highTax() {
      const d = this.detail || {}
      const s = d.security || {}
      const tax = d.tax || {}
      if (typeof s.swap_fee_high === 'boolean') return s.swap_fee_high
      if (typeof tax.swap_fee_high === 'boolean') return tax.swap_fee_high
      return parseFloat(String(this.taxInfo.buy).replace('%', '')) >= 10 || parseFloat(String(this.taxInfo.sell).replace('%', '')) >= 10
    },
    feeText() {
      const raw = String((this.detail && this.detail.total_fee) ?? '').trim()
      if (!raw) return '0'
      const n = Number(raw)
      if (!Number.isFinite(n)) return raw
      return String(n)
    },
    nativeSymbol() {
      return { bsc: 'BNB', solana: 'SOL', sol: 'SOL', base: 'ETH', ethereum: 'ETH', arbitrum: 'ETH', polygon: 'POL', anubis: 'DAI', robinhood: 'ETH' }[this.chain] || ''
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
      const tokenBuy = this.taxInfo.tokenBuy || '--'
      const tokenSell = this.taxInfo.tokenSell || '--'
      const list = [
        { key: 'tax', iconSrc: metricMutationIcon, label: `${tokenBuy} / ${tokenSell}`, tone: this.highTax ? 'is-danger' : '' }
      ]
      if (this.highTax) list.push({ key: 'highTax', label: this.isEn ? 'High tax' : '高税' })
      list.push({ key: 'fee', label: this.feeText })
      list.push({
        key: 'top10',
        iconSrc: metricTop10Icon,
        label: top || '--',
        tone: top ? 'is-ok' : '',
        title: this.isEn ? 'Top 10 holdings' : 'Top10 持仓',
        description: this.isEn ? 'Share of tokens held by the top 10 addresses' : '持仓前 10 地址合计持有的代币占比'
      })
      const devStatus = creatorStatus(pick(this.detail, ['creator_status', 'dev_status']))
      if (devStatus) {
        const devIcons = { buy: metricDevBuyIcon, sell: metricDevSellIcon, clear: metricDevClearIcon }
        const devDefs = {
          buy: [this.isEn ? 'Developer added' : '开发者加仓', this.isEn ? 'The developer is buying the token' : '开发者正在买入代币'],
          sell: [this.isEn ? 'Developer reduced' : '开发者减仓', this.isEn ? 'The developer is selling the token' : '开发者正在卖出代币'],
          clear: [this.isEn ? 'Developer exited' : '开发者清仓', this.isEn ? 'The developer sold all tokens' : '开发者已卖出全部代币']
        }
        list.push({ key: 'dev', iconSrc: devIcons[devStatus], label: dev.label, tone: dev.tone, title: devDefs[devStatus][0], description: devDefs[devStatus][1] })
      }
      list.push({
        key: 'holders',
        iconSrc: metricWalletIcon,
        label: holders,
        title: this.isEn ? 'Holder addresses' : '持币地址数',
        description: this.isEn ? 'Number of addresses currently holding this token' : '当前持有该代币的地址数量'
      })
      list.push({
        key: 'smart',
        iconSrc: metricSmartIcon,
        label: smart.label,
        tone: smart.success ? 'is-ok' : '',
        title: this.isEn ? 'Smart money holdings' : '聪明钱持仓',
        description: this.isEn ? 'Share held by addresses marked as smart money' : '被标记为聪明钱的地址合计持有的代币占比'
      })
      list.push({
        key: 'insider',
        iconSrc: metricInsiderIcon,
        label: insider.label,
        tone: insider.success ? 'is-ok' : '',
        title: this.isEn ? 'Insiders' : '老鼠仓',
        description: this.isEn ? 'Share held by suspected insider addresses' : '疑似老鼠仓地址合计持有的代币占比'
      })
      list.push({
        key: 'sniper',
        iconSrc: metricSniperIcon,
        label: sniper.label,
        tone: sniper.success ? 'is-ok' : '',
        title: this.isEn ? 'Snipers' : '狙击者',
        description: this.isEn ? 'Share held by sniper addresses' : '狙击者地址合计持有的代币占比'
      })
      return list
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
      this.parentTab = this.$route.query.tab === 'security' ? 'security' : this.$route.query.tab === 'info' ? 'info' : 'market'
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
    onCapsule(c) {
      if (c.key === 'tax') this.sheetKind = 'tax'
      else if (c.key === 'highTax') this.sheetKind = 'highTax'
      else if (c.key === 'fee') this.sheetKind = 'fee'
      else if (c.key === 'smart') this.sheetKind = 'smart'
      else {
        this.activeTag = { icon: c.iconSrc, title: c.title, description: c.description }
        this.sheetKind = 'tag'
      }
    },
    async refreshInfo(done) {
      try {
        await this.loadDetail()
      } finally {
        if (typeof done === 'function') done()
      }
    },
    async onRefresh() {
      try {
        await this.loadDetail()
      } finally {
        this.refreshing = false
      }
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
  &__age {
    display: inline-flex;
    align-items: center;
    height: 36px;
    padding: 0 6px;
    border-radius: 8px;
    background: #1e1e1e;
    color: var(--text-primary);
    font-size: 20px;
  }
  &__progress {
    display: inline-flex;
    flex-direction: column;
    align-items: flex-start;
    em {
      font-style: normal;
      font-size: 20px;
      line-height: 28px;
      color: #03c376;
    }
    i {
      display: block;
      width: 40px;
      height: 4px;
      margin-top: 2px;
      border-radius: 20px;
      background: #1e1e1e;
      overflow: hidden;
      b {
        display: block;
        height: 100%;
        background: #03c376;
      }
    }
  }
  &__sep {
    width: 2px;
    height: 24px;
    background: var(--border);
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
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin-right: 8px;
    flex-shrink: 0;
  }
  &__copy {
    width: 24px;
    height: 24px;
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
    width: 40px;
    img {
      width: 40px;
      height: 40px;
      display: block;
    }
    &--share {
      margin-left: 12px;
      margin-right: 8px;
      img {
        opacity: 0.7;
      }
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
  gap: 0;
  height: 88px;
  padding: 0 16px;
  background: var(--bg);
  border-bottom: 2px solid var(--border);
  &__item {
    position: relative;
    height: 88px;
    line-height: 88px;
    padding: 0 16px;
    font-size: 32px;
    font-weight: 500;
    color: var(--text-tertiary);
    cursor: pointer;
    &.is-active {
      color: var(--text-primary);
      &::after {
        content: '';
        position: absolute;
        left: 16px;
        right: 16px;
        bottom: 0;
        height: 6px;
        border-radius: 2px;
        background: var(--text-primary);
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
    font-size: 24px;
    line-height: 32px;
    cursor: pointer;
    img {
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
  padding: 0 8px;
  border: 0;
  border-radius: 8px;
  background: #1e1e1e;
  &__ai,
  &__link {
    width: 24px;
    height: 24px;
    display: block;
  }
  &__sep {
    width: 2px;
    height: 24px;
    background: rgba(255, 255, 255, 0.08);
  }
}

.sec-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 44px;
  padding: 0 12px;
  border: 0;
  border-radius: 8px;
  background: #1e1e1e;
  font-size: 20px;
  line-height: 28px;
  color: var(--text-primary);
  cursor: pointer;
  > span {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    &.up {
      color: #03c376;
    }
    &.down {
      color: #fa5151;
    }
  }
  img {
    width: 24px;
    height: 24px;
    &.renounce {
      width: 22px;
      height: 22px;
    }
  }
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
  align-items: center;
  gap: 14px;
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
  gap: 4px;
  height: 44px;
  padding: 0 8px;
  border: 0;
  border-radius: 8px;
  background: #1e1e1e;
  color: var(--text-primary);
  font-size: 20px;
  line-height: 28px;
  white-space: nowrap;
  flex-shrink: 0;
  &.is-high {
    border-radius: 4px;
    background: #fa5151;
    color: #fff;
    font-weight: 500;
  }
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
    font-weight: 400;
  }
  &__img {
    width: 24px;
    height: 24px;
  }
  &__chain {
    width: 20px;
    height: 20px;
    border-radius: 50%;
  }
  &__f {
    font-size: 20px;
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
  gap: 32px;
  padding: 32px 32px calc(32px + env(safe-area-inset-bottom));
  background: var(--bg);
  border-top: 1px solid var(--border);
  &__btn {
    flex: 1;
    height: 80px;
    border-radius: 999px;
    border: none;
    font-size: 30px;
    font-weight: 500;
    cursor: pointer;
    &.is-trade {
      background: #272727;
      color: var(--text-primary);
    }
    &.is-quick {
      background: var(--accent);
      color: #fff;
    }
  }
}
</style>
