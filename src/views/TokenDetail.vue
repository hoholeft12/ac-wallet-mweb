<template>
  <div class="page-token">
    <!-- Top bar (Flutter _TokenDetailAppBar) -->
    <header class="page-token__nav">
      <span class="page-token__back" @click="goBack">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M15 18l-6-6 6-6" />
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
        <svg viewBox="0 0 24 24">
          <path
            d="M12 3.2l2.6 5.5 6 .8-4.4 4.1 1.1 5.9L12 16.6l-5.3 2.9 1.1-5.9-4.4-4.1 6-.8z"
            :fill="favorite ? '#FA9D3B' : 'none'"
            :stroke="favorite ? '#FA9D3B' : 'currentColor'"
            stroke-width="1.6"
            stroke-linejoin="round"
          />
        </svg>
      </span>
      <span class="page-token__icon" @click="share">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 15V3.5M7.5 8L12 3.5 16.5 8" />
          <path d="M5 12.5v6.5a1.5 1.5 0 001.5 1.5h11a1.5 1.5 0 001.5-1.5v-6.5" />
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
          <div class="price__main">
            <div class="price__label">{{ $t('trade.price') }}</div>
            <div class="price__value">{{ priceText }}</div>
            <div class="price__change" :class="changeTrend">{{ changeText }}</div>
          </div>
          <div class="price__stats">
            <div v-for="s in stats" :key="s.key" class="price__stat">
              <span class="price__stat-label">{{ s.label }}</span>
              <span class="price__stat-value">{{ s.value }}</span>
            </div>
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
import { formatAmount, formatPrice, formatSignedPercent, shortAddress, trendOf } from '@/utils/format'
import { klinePoolsOf, priceTopicOf, transactionTopicOf, windowSlot } from '@/utils/tokenRealtime'
import wsClient from '@/utils/ws'

const has = (v) => v !== null && v !== undefined && v !== ''
const formatCount = (v) => (has(v) ? formatAmount(v, { prefix: '' }) : '--')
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
      holderTotal: null,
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
      const holders = this.holderTotal ?? d.holder_count
      const supply = Number(d.circulating_supply || d.total_supply)
      const marketCap =
        has(this.livePrice) && supply > 0 ? String(supply * Number(this.livePrice)) : d.market_cap
      return [
        { key: 'mc', label: this.$t('trade.mcap'), value: formatAmount(marketCap) },
        { key: 'liq', label: this.$t('trade.liquidity'), value: formatAmount(d.liquidity) },
        { key: 'vol', label: this.$t('trade.vol24h'), value: formatAmount(has(d.volume_24h) ? d.volume_24h : w24.volume) },
        { key: 'holders', label: this.$t('trade.holders'), value: formatCount(holders) }
      ]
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
      this.holderTotal = null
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
          showToast((res && res.message) || this.$t('common.networkError'))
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
      if (!getToken()) {
        goLogin(this.$router, this.$route.fullPath)
        return
      }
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
      width: 40px;
      height: 40px;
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
      width: 40px;
      height: 40px;
      display: block;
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
  display: flex;
  justify-content: space-between;
  gap: 20px;
  padding: 24px 32px 16px;
  &__main {
    min-width: 0;
  }
  &__label {
    font-size: 22px;
    color: var(--text-tertiary);
  }
  &__value {
    margin-top: 6px;
    font-size: 46px;
    font-weight: 700;
    color: var(--text-primary);
    line-height: 54px;
    font-variant-numeric: tabular-nums;
  }
  &__change {
    margin-top: 8px;
    font-size: 26px;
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
  &__stats {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px 28px;
    align-content: center;
    flex-shrink: 0;
  }
  &__stat {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    &-label {
      font-size: 20px;
      color: var(--text-tertiary);
    }
    &-value {
      margin-top: 4px;
      font-size: 24px;
      font-weight: 500;
      color: var(--text-primary);
      font-variant-numeric: tabular-nums;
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
