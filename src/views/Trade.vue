<template>
  <div class="page-trade">
    <header class="page-trade__nav">
      <div class="page-trade__avatar" @click="tokenSheet = true">
        <img class="page-trade__logo" :src="logo || placeholder" alt="" @error="onLogoError" />
        <img v-if="chainLogo" class="page-trade__chain" :src="chainLogo" alt="" />
      </div>
      <div class="page-trade__title">
        <div class="page-trade__symbol" @click="tokenSheet = true">
          <span class="page-trade__symbol-text">{{ (detail && detail.symbol) || '--' }}</span>
          <span class="page-trade__chain-tag">{{ chainText }}</span>
          <svg class="page-trade__chevron" viewBox="0 0 12 12" fill="none">
            <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </div>
        <div class="page-trade__addr" @click="copyAddress">
          <span v-if="bonding !== null" class="page-trade__bonding">{{ $t('trade.innerPool') }} {{ bonding }}%</span>
          {{ addressText }}
          <img class="page-trade__copy" :src="copyIcon" alt="" />
        </div>
      </div>
      <span class="page-trade__icon" :class="{ 'is-fav': favorite }" @click="toggleFavorite">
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
      <span class="page-trade__icon" @click="share">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 15V3.5M7.5 8L12 3.5 16.5 8" />
          <path d="M5 12.5v6.5a1.5 1.5 0 001.5 1.5h11a1.5 1.5 0 001.5-1.5v-6.5" />
        </svg>
      </span>
    </header>

    <div v-if="loading && !detail" class="page-trade__state">
      <van-loading size="28" color="#8C8C8C" />
    </div>
    <div v-else-if="!detail" class="page-trade__state">
      <p>{{ $t('trade.loadFailed') }}</p>
      <span class="page-trade__retry" @click="loadDetail">{{ $t('common.retry') }}</span>
    </div>

    <template v-else>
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

      <section class="windows">
        <div class="windows__chips">
          <div
            v-for="w in windowChips"
            :key="w.key"
            class="windows__chip"
            :class="{ 'is-active': w.key === activeWindow }"
            @click="activeWindow = w.key"
          >
            <span class="windows__chip-label">{{ w.label }}</span>
            <span class="windows__chip-value" :class="w.trend">{{ w.change }}</span>
          </div>
        </div>
        <div class="windows__detail">
          <div class="windows__row">
            <span>{{ $t('trade.totalVol') }} <b>{{ windowInfo.volume }}</b></span>
            <span v-if="windowInfo.hasSplit"><b>{{ windowInfo.txCount }}</b> {{ $t('trade.txCount') }}</span>
          </div>
          <template v-if="windowInfo.hasSplit">
            <div class="windows__bar">
              <i class="windows__bar-buy" :style="{ width: windowInfo.buyRatio + '%' }" />
              <i class="windows__bar-sell" />
            </div>
            <div class="windows__row windows__row--sub">
              <span class="up">{{ $t('trade.buy') }} {{ windowInfo.buyVolume }} / {{ windowInfo.buyCount }} {{ $t('trade.txCount') }}</span>
              <span class="down">{{ $t('trade.sell') }} {{ windowInfo.sellVolume }} / {{ windowInfo.sellCount }} {{ $t('trade.txCount') }}</span>
            </div>
          </template>
        </div>
      </section>

      <token-kline-chart
        :key="`k-${address}`"
        :chain="chain"
        :address="address"
        :pools="klinePools"
        @tick="onTick"
        @bars="sparkline = $event"
      />

      <nav class="tabs">
        <span
          v-for="t in tabs"
          :key="t.key"
          class="tabs__item"
          :class="{ 'is-active': t.key === activeTab }"
          @click="switchTab(t.key)"
        >
          {{ t.label }}
        </span>
      </nav>
      <div class="page-trade__panels">
        <token-trades-panel v-if="visited.trades" v-show="activeTab === 'trades'" :key="`t-${address}`" :chain="chain" :address="address" />
        <token-holders-panel
          v-if="visited.holders"
          v-show="activeTab === 'holders'"
          :key="`h-${address}`"
          :chain="chain"
          :address="address"
          @total="holderTotal = $event"
        />
        <token-pools-panel
          v-if="visited.pools"
          v-show="activeTab === 'pools'"
          :key="`p-${address}`"
          :chain="chain"
          :address="address"
          :liquidity="detail.liquidity"
        />
        <div v-if="visited.orders" v-show="activeTab === 'orders'">
          <div v-if="!loggedIn" class="page-trade__guest">
            <p class="page-trade__guest-text">{{ $t('common.loginFirst') }}</p>
            <button class="page-trade__guest-btn" @click="goLogin">{{ $t('common.login') }}</button>
          </div>
          <trade-order-list v-else :key="`o-${address}`" :token="address" />
        </div>
        <token-info-panel
          v-if="visited.info"
          v-show="activeTab === 'info'"
          :key="`i-${address}`"
          :token="detail"
          :chain="chain"
          :address="address"
          @refreshed="onSecurityRefreshed"
        />
      </div>
    </template>

    <footer class="action-bar">
      <button class="action-bar__btn is-buy" :disabled="!detail" @click="openQuick('buy')">{{ $t('trade.buy') }}</button>
      <button class="action-bar__btn is-sell" :disabled="!detail" @click="openQuick('sell')">{{ $t('trade.sell') }}</button>
    </footer>

    <trade-token-sheet v-model:show="tokenSheet" @select="switchToken" />
    <trade-quick-sheet
      v-if="detail"
      v-model:show="quickShow"
      :chain="chain"
      :address="address"
      :detail="detail"
      :price="price"
      :side="quickSide"
    />

    <token-share-sheet
      v-if="detail"
      v-model:show="shareShow"
      :detail="detail"
      :chain="chain"
      :address="address"
      :live-price="price"
      :change24h="change24h"
      :holder-count="holderCount"
      :sparkline="sparkline"
      :share-url="shareUrl()"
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
import TokenShareSheet from '@/components/token/TokenShareSheet.vue'
import TradeOrderList from '@/components/trade/TradeOrderList.vue'
import TradeTokenSheet from '@/components/trade/TradeTokenSheet.vue'
import TradeQuickSheet from '@/components/trade/TradeQuickSheet.vue'
import { getTokenDetail, getTokenFavorite, addTokenFavorite, removeTokenFavorite } from '@/api/token'
import { getToken } from '@/utils/request'
import { formatAmount, formatPrice, formatSignedPercent, formatNumber, trendOf, shortAddress } from '@/utils/format'
import { chainIcon, chainLabel } from '@/utils/chain'
import { copyText } from '@/utils/clipboard'
import { DEFAULT_PAIR } from '@/utils/trade'
import ws from '@/utils/ws'

const LAST_TOKEN_KEY = 'astracore_last_trade_token'
const WINDOWS = ['5m', '1h', '4h', '24h']

const has = (v) => v !== null && v !== undefined && v !== ''

const readLastToken = () => {
  try {
    const t = JSON.parse(localStorage.getItem(LAST_TOKEN_KEY) || 'null')
    return t && t.chain && t.address ? { chain: String(t.chain).toLowerCase(), address: String(t.address) } : null
  } catch (e) {
    return null
  }
}

const saveLastToken = (t) => {
  try {
    localStorage.setItem(LAST_TOKEN_KEY, JSON.stringify({ chain: t.chain, address: t.address }))
  } catch (e) {
    // ignore (private mode)
  }
}

export default {
  name: 'Trade',
  components: {
    TokenKlineChart,
    TokenTradesPanel,
    TokenHoldersPanel,
    TokenPoolsPanel,
    TokenInfoPanel,
    TokenShareSheet,
    TradeOrderList,
    TradeTokenSheet,
    TradeQuickSheet
  },
  data() {
    return {
      placeholder,
      copyIcon,
      chain: '',
      address: '',
      detail: null,
      loading: false,
      livePrice: null,
      activeWindow: '24h',
      activeTab: 'trades',
      visited: { trades: true, holders: false, pools: false, orders: false, info: false },
      loggedIn: !!getToken(),
      holderTotal: null,
      favorite: false,
      favoriteBusy: false,
      tokenSheet: false,
      quickShow: false,
      quickSide: 'buy',
      shareShow: false,
      sparkline: [],
      /** ?side=buy|sell deep link: open the quick sheet once the detail is loaded */
      pendingSide: ''
    }
  },
  computed: {
    routeKey() {
      const q = this.$route.query
      return [q.chain || '', q.address || '', q.side || ''].join('|')
    },
    logo() {
      return (this.detail && (this.detail.logo_thumb || this.detail.logo_url)) || ''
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
      const v = this.detail && Number(this.detail.bonding_curve)
      return v > 0 && v < 100 ? Math.floor(v) : null
    },
    windows() {
      return (this.detail && this.detail.windows) || {}
    },
    price() {
      return this.livePrice || (this.detail && this.detail.last_price_usd) || ''
    },
    priceText() {
      return formatPrice(this.price)
    },
    change24h() {
      const w = this.windows['24h']
      return w && has(w.price_change) ? w.price_change : this.detail && this.detail.price_change_24h
    },
    changeText() {
      return has(this.change24h) ? formatSignedPercent(this.change24h) : '--'
    },
    changeTrend() {
      return trendOf(this.change24h)
    },
    marketCap() {
      const d = this.detail
      const supply = Number(d.circulating_supply)
      if (this.livePrice && supply > 0) return supply * Number(this.livePrice)
      return d.market_cap
    },
    holderCount() {
      return has(this.holderTotal) ? this.holderTotal : this.detail && this.detail.holder_count
    },
    stats() {
      const d = this.detail
      const w24 = this.windows['24h'] || {}
      const txCount = has(d.tx_count) ? d.tx_count : w24.tx_count
      const last = has(this.holderCount)
        ? { key: 'holders', label: this.$t('trade.holders'), value: formatAmount(this.holderCount, { prefix: '' }) }
        : { key: 'txs', label: this.$t('trade.tx24h'), value: has(txCount) ? formatNumber(txCount, 0) : '--' }
      return [
        { key: 'mcap', label: this.$t('trade.mcap'), value: formatAmount(this.marketCap) },
        { key: 'vol', label: this.$t('trade.vol24h'), value: formatAmount(has(d.volume_24h) ? d.volume_24h : w24.volume) },
        { key: 'liq', label: this.$t('trade.liquidity'), value: formatAmount(d.liquidity) },
        last
      ]
    },
    windowChips() {
      return WINDOWS.map((key) => {
        const v = (this.windows[key] || {}).price_change
        return {
          key,
          label: key,
          change: has(v) ? formatSignedPercent(v) : '--',
          trend: trendOf(v)
        }
      })
    },
    windowInfo() {
      const w = this.windows[this.activeWindow] || {}
      const buy = Number(w.buy_volume) || 0
      const sell = Number(w.sell_volume) || 0
      return {
        volume: formatAmount(w.volume),
        // 4h window has no buy/sell split (API returns zeros)
        hasSplit: buy + sell > 0 || Number(w.tx_count) > 0,
        txCount: has(w.tx_count) ? formatNumber(w.tx_count, 0) : '--',
        buyVolume: formatAmount(buy),
        sellVolume: formatAmount(sell),
        buyCount: has(w.buy_count) ? formatNumber(w.buy_count, 0) : '--',
        sellCount: has(w.sell_count) ? formatNumber(w.sell_count, 0) : '--',
        buyRatio: buy + sell > 0 ? (buy / (buy + sell)) * 100 : 50
      }
    },
    klinePools() {
      if (!this.detail) return ''
      return [this.detail.inner_pool, this.detail.outer_pool].filter(Boolean).join(',')
    },
    tabs() {
      const holders = this.holderCount
      return [
        { key: 'trades', label: this.$t('trade.tabTrades') },
        {
          key: 'holders',
          label: has(holders) ? `${this.$t('trade.tabHolders')}(${formatAmount(holders, { prefix: '' })})` : this.$t('trade.tabHolders')
        },
        { key: 'pools', label: this.$t('trade.tabPools') },
        { key: 'orders', label: this.$t('trade.tabOrders') },
        { key: 'info', label: this.$t('trade.tabInfo') }
      ]
    }
  },
  watch: {
    routeKey: {
      immediate: true,
      handler() {
        // the watcher can still fire while navigating away from the tab
        if (this.$route.path !== '/trade') return
        this.resolveToken()
      }
    }
  },
  beforeUnmount() {
    this.unsubPrice()
  },
  methods: {
    unsubPrice() {
      if (this._unsubPrice) {
        this._unsubPrice()
        this._unsubPrice = null
      }
    },
    subscribePrice(detail) {
      this.unsubPrice()
      const topic = detail && detail.topics && detail.topics.price_info
      if (!topic) return
      const addr = this.address
      this._unsubPrice = ws.subscribe(topic, (payload) => {
        if (addr !== this.address || !payload) return
        const p = payload.price != null ? payload.price : payload.last_price_usd
        if (Number(p) > 0) this.livePrice = String(p)
      })
    },
    /** ?chain=&address= wins (and is remembered), then the last viewed token, then WBNB on BSC */
    resolveToken() {
      const q = this.$route.query
      let next
      if (q.chain && q.address) {
        next = { chain: String(q.chain).toLowerCase(), address: String(q.address) }
        saveLastToken(next)
      } else {
        next = readLastToken() || DEFAULT_PAIR
      }
      if (q.side === 'buy' || q.side === 'sell') {
        this.pendingSide = q.side
        this.$router.replace({ path: '/trade', query: { chain: next.chain, address: next.address } })
      }
      if (next.chain !== this.chain || next.address !== this.address) {
        this.chain = next.chain
        this.address = next.address
        this.reset()
        this.loadDetail()
        this.loadFavorite()
      } else {
        this.flushPendingSide()
      }
    },
    reset() {
      this.unsubPrice()
      this.detail = null
      this.livePrice = null
      this.activeWindow = '24h'
      this.activeTab = 'trades'
      this.visited = { trades: true, holders: false, pools: false, orders: false, info: false }
      this.loggedIn = !!getToken()
      this.holderTotal = null
      this.favorite = false
      this.quickShow = false
      this.shareShow = false
      this.sparkline = []
    },
    async loadDetail() {
      const addr = this.address
      this.loading = true
      try {
        const res = await getTokenDetail(this.chain, addr, { silent: true })
        if (addr !== this.address) return
        if (res && res.ok && res.data) {
          this.detail = res.data
          this.subscribePrice(res.data)
          this.flushPendingSide()
        } else {
          showToast((res && res.error && res.error.message) || this.$t('trade.loadFailed'))
        }
      } catch (e) {
        // error state is rendered by the template
      } finally {
        if (addr === this.address) this.loading = false
      }
    },
    async loadFavorite() {
      if (!getToken()) return
      const addr = this.address
      try {
        const res = await getTokenFavorite(this.chain, addr)
        if (addr === this.address && res && res.ok) this.favorite = res.data === true
      } catch (e) {
        // not logged in / expired: keep unfavorited
      }
    },
    async toggleFavorite() {
      if (!getToken()) {
        showToast(this.$t('trade.favLoginHint'))
        return
      }
      if (this.favoriteBusy) return
      this.favoriteBusy = true
      const next = !this.favorite
      try {
        const api = next ? addTokenFavorite : removeTokenFavorite
        const res = await api(this.chain, this.address)
        if (res && res.ok) {
          this.favorite = next
          showToast(next ? this.$t('trade.favAdded') : this.$t('trade.favRemoved'))
        }
      } catch (e) {
        // request.js already toasts
      } finally {
        this.favoriteBusy = false
      }
    },
    shareUrl() {
      const { href } = this.$router.resolve({ path: '/trade', query: { chain: this.chain, address: this.address } })
      return `${window.location.origin}${window.location.pathname}${href}`
    },
    share() {
      if (!this.detail) return
      this.shareShow = true
    },
    async copyAddress() {
      showToast((await copyText(this.address)) ? this.$t('common.copySuccess') : this.$t('common.copyFailed'))
    },
    switchTab(key) {
      this.activeTab = key
      this.visited[key] = true
      if (key === 'orders') this.loggedIn = !!getToken()
    },
    goLogin() {
      this.$router.push({ path: '/login', query: { redirect: this.$route.fullPath } })
    },
    onSecurityRefreshed(security) {
      if (this.detail && security) {
        this.detail = { ...this.detail, security }
      }
    },
    switchToken(t) {
      if (!t || !t.chain || !t.address) return
      this.$router.replace({ path: '/trade', query: { chain: t.chain, address: t.address } })
    },
    onTick(close) {
      if (close > 0) this.livePrice = String(close)
    },
    openQuick(side) {
      if (!this.detail) return
      this.quickSide = side
      this.quickShow = true
    },
    flushPendingSide() {
      if (!this.pendingSide || !this.detail) return
      const side = this.pendingSide
      this.pendingSide = ''
      this.$nextTick(() => this.openQuick(side))
    },
    onLogoError(e) {
      if (e.target.src !== placeholder) e.target.src = placeholder
    }
  }
}
</script>

<style lang="scss" scoped>
$nav-h: 96px;
$action-h: 88px;
$action-gap: 12px;

.page-trade {
  min-height: 100vh;
  // MainLayout already pads for the TabBar; leave room for the floating action bar on top of it
  padding-bottom: calc(#{$action-h} + #{$action-gap} * 2);
  background: var(--bg);

  &__nav {
    position: sticky;
    top: 0;
    z-index: 20;
    display: flex;
    align-items: center;
    height: calc(#{$nav-h} + var(--safe-top));
    padding: var(--safe-top) 32px 0 32px;
    box-sizing: border-box;
    background: var(--bg);
  }
  &__icon {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 64px;
    height: 64px;
    border-radius: 50%;
    background: var(--bg-card);
    color: var(--text-primary);
    svg {
      width: 30px;
      height: 30px;
    }
    &:active {
      background: var(--bg-elevated);
    }
    & + & {
      margin-left: 16px;
    }
  }
  &__avatar {
    position: relative;
    display: flex;
    align-items: center;
    flex-shrink: 0;
    width: 58px;
    height: 58px;
    margin-right: 16px;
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
    right: -2px;
    bottom: -2px;
    width: 22px;
    height: 22px;
    border: 2px solid var(--bg);
    border-radius: 50%;
    background: var(--bg);
  }
  &__title {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  &__symbol {
    display: inline-flex;
    align-items: center;
    max-width: 100%;
    font-size: 28px;
    font-weight: 600;
    line-height: 32px;
    color: var(--text-primary);
    white-space: nowrap;
  }
  &__symbol-text {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  &__chain-tag {
    flex-shrink: 0;
    margin-left: 10px;
    padding: 0 10px;
    border-radius: 6px;
    background: var(--bg-elevated);
    font-size: 18px;
    font-weight: 400;
    line-height: 26px;
    color: var(--text-secondary);
  }
  &__chevron {
    flex-shrink: 0;
    width: 20px;
    height: 20px;
    margin-left: 4px;
    color: var(--text-secondary);
  }
  &__addr {
    display: flex;
    align-items: center;
    margin-top: 2px;
    font-size: 20px;
    line-height: 24px;
    color: var(--text-tertiary);
    white-space: nowrap;
  }
  &__bonding {
    margin-right: 10px;
    padding: 0 8px;
    border-radius: 6px;
    background: rgba(3, 195, 118, 0.14);
    font-size: 18px;
    line-height: 26px;
    color: var(--up);
  }
  &__copy {
    width: 20px;
    height: 20px;
    margin-left: 6px;
    opacity: 0.7;
  }
  &__state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding-top: 320px;
    font-size: 26px;
    color: var(--text-tertiary);
  }
  &__retry {
    margin-top: 24px;
    padding: 12px 40px;
    border-radius: 999px;
    background: var(--bg-elevated);
    font-size: 26px;
    color: var(--text-primary);
  }
  &__panels {
    min-height: 600px;
  }
  &__guest {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 96px 32px;
  }
  &__guest-text {
    margin: 0 0 28px;
    font-size: 26px;
    color: var(--text-tertiary);
  }
  &__guest-btn {
    height: 76px;
    padding: 0 56px;
    border: 0;
    border-radius: 999px;
    background: var(--accent);
    font-size: 26px;
    font-weight: 600;
    color: #111;
    &:active {
      opacity: 0.85;
    }
  }
}

.price {
  display: flex;
  align-items: center;
  padding: 16px 32px 24px;

  &__main {
    flex: 1;
    min-width: 0;
  }
  &__label {
    font-size: 22px;
    line-height: 32px;
    color: var(--text-tertiary);
  }
  &__value {
    margin-top: 8px;
    overflow: hidden;
    font-size: 48px;
    font-weight: 600;
    line-height: 64px;
    color: var(--text-primary);
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  &__change {
    margin-top: 8px;
    font-size: 26px;
    font-weight: 500;
    line-height: 32px;
  }
  &__stats {
    flex-shrink: 0;
    width: 300px;
  }
  &__stat {
    display: flex;
    justify-content: space-between;
    font-size: 22px;
    line-height: 32px;
    & + & {
      margin-top: 8px;
    }
  }
  &__stat-label {
    color: var(--text-tertiary);
  }
  &__stat-value {
    font-weight: 500;
    color: var(--text-primary);
  }
}

.windows {
  padding: 0 32px 24px;

  &__chips {
    display: flex;
    gap: 12px;
  }
  &__chip {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    padding: 12px 0;
    border: 2px solid transparent;
    border-radius: 12px;
    background: var(--bg-card);
    &.is-active {
      border-color: var(--border);
      background: var(--bg-elevated);
    }
  }
  &__chip-label {
    font-size: 20px;
    line-height: 28px;
    color: var(--text-tertiary);
  }
  &__chip-value {
    margin-top: 4px;
    font-size: 24px;
    font-weight: 600;
    line-height: 32px;
    &.flat {
      color: var(--text-secondary);
    }
  }
  &__detail {
    margin-top: 16px;
  }
  &__row {
    display: flex;
    justify-content: space-between;
    font-size: 22px;
    line-height: 32px;
    color: var(--text-tertiary);
    b {
      margin: 0 4px;
      font-weight: 500;
      color: var(--text-primary);
    }
    &--sub {
      margin-top: 8px;
      font-size: 20px;
      line-height: 28px;
    }
  }
  &__bar {
    display: flex;
    gap: 4px;
    height: 8px;
    margin-top: 12px;
    i {
      display: block;
      height: 100%;
      border-radius: 4px;
    }
  }
  &__bar-buy {
    flex-shrink: 0;
    background: var(--up);
  }
  &__bar-sell {
    flex: 1;
    background: var(--down);
  }
}

.tabs {
  position: sticky;
  top: calc(#{$nav-h} + var(--safe-top));
  z-index: 10;
  display: flex;
  height: 84px;
  padding: 0 32px;
  border-bottom: 1px solid var(--border);
  background: var(--bg);

  &__item {
    position: relative;
    display: flex;
    align-items: center;
    margin-right: 40px;
    font-size: 28px;
    color: var(--text-tertiary);
    &.is-active {
      font-weight: 500;
      color: var(--text-primary);
      &::after {
        content: '';
        position: absolute;
        left: 50%;
        bottom: 0;
        width: 32px;
        height: 6px;
        margin-left: -16px;
        border-radius: 2px;
        background: var(--text-primary);
      }
    }
  }
}

.action-bar {
  position: fixed;
  left: 32px;
  right: 32px;
  bottom: calc(var(--tabbar-height) + var(--safe-bottom) + #{$action-gap});
  z-index: 90;
  display: flex;
  gap: 24px;

  &__btn {
    flex: 1;
    height: $action-h;
    border: none;
    border-radius: 999px;
    font-size: 30px;
    font-weight: 600;
    color: #fff;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
    &.is-buy {
      background: var(--up);
    }
    &.is-sell {
      background: var(--down);
    }
    &:active {
      opacity: 0.85;
    }
    &:disabled {
      opacity: 0.5;
    }
  }
}
</style>
