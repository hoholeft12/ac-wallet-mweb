<template>
  <div class="page-token">
    <header class="page-token__nav">
      <span class="page-token__icon" @click="goBack">
        <svg viewBox="0 0 12 12" width="48" height="48" fill="none">
          <path d="M7.75 9L4.75 6L7.75 3" stroke="currentColor" stroke-width="1.17" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </span>
      <div class="page-token__avatar">
        <img class="page-token__logo" :src="logo || placeholder" alt="" @error="onLogoError" />
        <img v-if="chainLogo" class="page-token__chain" :src="chainLogo" alt="" />
      </div>
      <div class="page-token__title">
        <div class="page-token__symbol">
          {{ (detail && detail.symbol) || '--' }}
          <span class="page-token__chain-tag">{{ chainText }}</span>
        </div>
        <div class="page-token__addr" @click="copyAddress">
          <span v-if="bonding !== null" class="page-token__bonding">内盘 {{ bonding }}%</span>
          {{ addressText }}
          <img class="page-token__copy" :src="copyIcon" alt="" />
        </div>
      </div>
      <span class="page-token__icon" :class="{ 'is-fav': favorite }" @click="toggleFavorite">
        <svg viewBox="0 0 24 24" width="40" height="40">
          <path
            d="M12 3.2l2.6 5.5 6 .8-4.4 4.1 1.1 5.9L12 16.6l-5.3 2.9 1.1-5.9-4.4-4.1 6-.8z"
            :fill="favorite ? '#FA9D3B' : 'none'"
            :stroke="favorite ? '#FA9D3B' : 'currentColor'"
            stroke-width="1.5"
            stroke-linejoin="round"
          />
        </svg>
      </span>
      <span class="page-token__icon" @click="share">
        <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 15V3.5M7.5 8L12 3.5 16.5 8" />
          <path d="M5 12.5v6.5a1.5 1.5 0 001.5 1.5h11a1.5 1.5 0 001.5-1.5v-6.5" />
        </svg>
      </span>
    </header>

    <div v-if="loading && !detail" class="page-token__state">
      <van-loading size="28" color="#8C8C8C" />
    </div>
    <div v-else-if="!detail" class="page-token__state">
      <p>代币详情加载失败</p>
      <span class="page-token__retry" @click="loadDetail">重试</span>
    </div>

    <template v-else>
      <section class="price">
        <div class="price__main">
          <div class="price__label">价格</div>
          <div class="price__value">{{ priceText }}</div>
          <div class="price__change" :class="changeTrend">{{ changeText }}</div>
        </div>
        <div class="price__stats">
          <div v-for="s in stats" :key="s.label" class="price__stat">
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
            <span>成交额 <b>{{ windowInfo.volume }}</b></span>
            <span v-if="windowInfo.hasSplit">笔数 <b>{{ windowInfo.txCount }}</b></span>
          </div>
          <template v-if="windowInfo.hasSplit">
            <div class="windows__bar">
              <i class="windows__bar-buy" :style="{ width: windowInfo.buyRatio + '%' }" />
              <i class="windows__bar-sell" />
            </div>
            <div class="windows__row windows__row--sub">
              <span class="up">买 {{ windowInfo.buyVolume }} / {{ windowInfo.buyCount }}笔</span>
              <span class="down">卖 {{ windowInfo.sellVolume }} / {{ windowInfo.sellCount }}笔</span>
            </div>
          </template>
        </div>
      </section>

      <token-kline-chart :key="`k-${address}`" :chain="chain" :address="address" :pools="klinePools" @tick="onTick" />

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
      <div class="page-token__panels">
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
      </div>
    </template>

    <footer class="trade-bar">
      <button class="trade-bar__btn is-buy" @click="trade('buy')">买入</button>
      <button class="trade-bar__btn is-sell" @click="trade('sell')">卖出</button>
    </footer>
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
import { getTokenDetail, getTokenFavorite, addTokenFavorite, removeTokenFavorite } from '@/api/token'
import { getToken } from '@/utils/request'
import { formatAmount, formatPrice, formatSignedPercent, formatNumber, trendOf, shortAddress } from '@/utils/format'
import { chainIcon, chainLabel } from '@/utils/chain'
import { copyText } from '@/utils/clipboard'

const WINDOWS = [
  { key: '5m', label: '5分钟' },
  { key: '1h', label: '1小时' },
  { key: '4h', label: '4小时' },
  { key: '24h', label: '24小时' }
]

const has = (v) => v !== null && v !== undefined && v !== ''

export default {
  name: 'TokenDetail',
  components: { TokenKlineChart, TokenTradesPanel, TokenHoldersPanel, TokenPoolsPanel },
  data() {
    return {
      placeholder,
      copyIcon,
      detail: null,
      loading: false,
      livePrice: null,
      activeWindow: '24h',
      activeTab: 'trades',
      visited: { trades: true, holders: false, pools: false },
      holderTotal: null,
      favorite: false,
      favoriteBusy: false
    }
  },
  computed: {
    chain() {
      return String(this.$route.params.chain || '').toLowerCase()
    },
    address() {
      return String(this.$route.params.address || '')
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
      return this.livePrice || (this.detail && this.detail.last_price_usd)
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
    stats() {
      const d = this.detail
      const w24 = this.windows['24h'] || {}
      const txCount = has(d.tx_count) ? d.tx_count : w24.tx_count
      return [
        { label: '市值', value: formatAmount(this.marketCap) },
        { label: '24h成交额', value: formatAmount(has(d.volume_24h) ? d.volume_24h : w24.volume) },
        { label: '流动性', value: formatAmount(d.liquidity) },
        { label: '24h交易数', value: has(txCount) ? formatNumber(txCount, 0) : '--' }
      ]
    },
    windowChips() {
      return WINDOWS.map((w) => {
        const v = (this.windows[w.key] || {}).price_change
        return {
          ...w,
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
      const holders = has(this.holderTotal) ? this.holderTotal : this.detail && this.detail.holder_count
      return [
        { key: 'trades', label: '成交' },
        { key: 'holders', label: has(holders) ? `持有人(${formatAmount(holders, { prefix: '' })})` : '持有人' },
        { key: 'pools', label: '池子' }
      ]
    }
  },
  watch: {
    address: {
      immediate: true,
      handler(addr) {
        if (!addr) return
        this.reset()
        this.loadDetail()
        this.loadFavorite()
      }
    }
  },
  methods: {
    reset() {
      this.detail = null
      this.livePrice = null
      this.activeWindow = '24h'
      this.activeTab = 'trades'
      this.visited = { trades: true, holders: false, pools: false }
      this.holderTotal = null
      this.favorite = false
    },
    async loadDetail() {
      const addr = this.address
      this.loading = true
      try {
        const res = await getTokenDetail(this.chain, addr, { silent: true })
        if (addr !== this.address) return
        if (res && res.ok && res.data) {
          this.detail = res.data
          document.title = `${res.data.symbol || '代币'} ${formatPrice(res.data.last_price_usd)}`
        } else {
          showToast((res && res.error && res.error.message) || '代币详情加载失败')
        }
      } catch (e) {
        // error state is rendered by the template
      } finally {
        if (addr === this.address) this.loading = false
      }
    },
    async loadFavorite() {
      if (!getToken()) return
      try {
        const res = await getTokenFavorite(this.chain, this.address)
        if (res && res.ok) this.favorite = res.data === true
      } catch (e) {
        // not logged in / expired: keep unfavorited
      }
    },
    async toggleFavorite() {
      if (!getToken()) {
        showToast('请先登录后收藏')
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
          showToast(next ? '已收藏' : '已取消收藏')
        }
      } catch (e) {
        // request.js already toasts
      } finally {
        this.favoriteBusy = false
      }
    },
    async share() {
      const url = window.location.href
      const title = this.detail ? `${this.detail.symbol} ${this.priceText}` : document.title
      if (navigator.share) {
        try {
          await navigator.share({ title, url })
          return
        } catch (e) {
          if (e && e.name === 'AbortError') return
        }
      }
      showToast((await copyText(url)) ? '链接已复制' : '复制失败')
    },
    async copyAddress() {
      showToast((await copyText(this.address)) ? '合约地址已复制' : '复制失败')
    },
    switchTab(key) {
      this.activeTab = key
      this.visited[key] = true
    },
    onTick(close) {
      if (close > 0) this.livePrice = String(close)
    },
    trade(side) {
      this.$router.push({ path: '/trade', query: { tab: 'spot', chain: this.chain, address: this.address, side } })
    },
    goBack() {
      if (window.history.state && window.history.state.back) this.$router.back()
      else this.$router.replace('/')
    },
    onLogoError(e) {
      if (e.target.src !== placeholder) e.target.src = placeholder
    }
  }
}
</script>

<style lang="scss" scoped>
$nav-h: 96px;
$bar-h: 128px;

.page-token {
  min-height: 100vh;
  padding-bottom: calc(#{$bar-h} + var(--safe-bottom));
  background: var(--bg);

  &__nav {
    position: sticky;
    top: 0;
    z-index: 20;
    display: flex;
    align-items: center;
    height: calc(#{$nav-h} + var(--safe-top));
    padding: var(--safe-top) 16px 0;
    background: var(--bg);
  }
  &__icon {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 64px;
    height: 64px;
    color: var(--text-primary);
    & + & {
      margin-left: 8px;
    }
  }
  &__avatar {
    position: relative;
    flex-shrink: 0;
    width: 68px;
    height: 64px;
    margin: 0 16px 0 4px;
  }
  &__logo {
    display: block;
    width: 64px;
    height: 64px;
    border-radius: 50%;
    background: var(--bg-card);
    object-fit: cover;
  }
  &__chain {
    position: absolute;
    left: 40px;
    top: 38px;
    width: 28px;
    height: 28px;
    border: 2px solid var(--bg);
    border-radius: 50%;
    background: var(--bg);
  }
  &__title {
    flex: 1;
    min-width: 0;
  }
  &__symbol {
    display: flex;
    align-items: center;
    overflow: hidden;
    font-size: 28px;
    font-weight: 600;
    line-height: 36px;
    color: var(--text-primary);
    white-space: nowrap;
  }
  &__chain-tag {
    margin-left: 12px;
    padding: 0 10px;
    border-radius: 6px;
    background: var(--bg-elevated);
    font-size: 18px;
    font-weight: 400;
    line-height: 28px;
    color: var(--text-secondary);
  }
  &__addr {
    display: flex;
    align-items: center;
    margin-top: 4px;
    font-size: 22px;
    line-height: 30px;
    color: var(--text-tertiary);
    white-space: nowrap;
  }
  &__bonding {
    margin-right: 12px;
    padding: 0 8px;
    border-radius: 6px;
    background: rgba(3, 195, 118, 0.14);
    font-size: 18px;
    line-height: 28px;
    color: var(--up);
  }
  &__copy {
    width: 24px;
    height: 24px;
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
    width: 280px;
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
      margin-left: 8px;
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

.trade-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 30;
  display: flex;
  gap: 32px;
  padding: 24px 32px calc(24px + var(--safe-bottom));
  border-top: 1px solid var(--border-gutter);
  background: var(--bg);

  &__btn {
    flex: 1;
    height: 80px;
    border: none;
    border-radius: 999px;
    font-size: 28px;
    font-weight: 600;
    color: #fff;
    &.is-buy {
      background: var(--up);
    }
    &.is-sell {
      background: var(--down);
    }
    &:active {
      opacity: 0.85;
    }
  }
}
</style>
