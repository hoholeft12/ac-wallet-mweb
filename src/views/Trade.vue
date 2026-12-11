<template>
  <div class="page-trade">
    <!-- Token bar (Flutter _TokenBar — no perp/swap top switcher) -->
    <header class="spot__bar">
      <div class="spot__pair" @click="sheet = true">
        <div class="spot__avatar">
          <img class="spot__logo" :src="tokenLogo || placeholder" alt="" @error="onLogoError" />
          <img v-if="chainLogo" class="spot__chain" :src="chainLogo" alt="" />
        </div>
        <div class="spot__meta">
          <span class="spot__symbol">{{ token.symbol || (isEn ? 'Select Token' : '选择代币') }}</span>
        </div>
        <i class="spot__caret" />
      </div>
      <div class="spot__actions">
        <span class="spot__icon" :title="isEn ? 'K-line' : 'K线详情'" @click="openDetail">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 19h16" />
            <path d="M7 15V9M12 15V5M17 15v-4" />
          </svg>
        </span>
        <span class="spot__icon" :title="isEn ? 'Trade Presets' : '交易预设'" @click="presetOpen = true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09a1.65 1.65 0 001.51-1 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33h.01a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82v.01a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z" />
          </svg>
        </span>
      </div>
    </header>

    <!-- Main 2-column body (Flutter _SpotForm flex:11 + _MarketSide flex:9) -->
    <div class="spot__body">
      <!-- Left: order form -->
      <div ref="formCol" class="spot__form">
        <div class="side">
          <span class="side__chip" :class="{ 'is-buy': isBuy }" @click="setSide(true)">{{ $t('trade.buy') }}</span>
          <span class="side__chip" :class="{ 'is-sell': !isBuy }" @click="setSide(false)">{{ $t('trade.sell') }}</span>
        </div>

        <div class="field field--select" @click="modeSheet = true">
          <span>{{ orderMode === 'limit' ? (isEn ? 'Limit Order' : '限价单') : (isEn ? 'Market Order' : '市价单') }}</span>
          <i class="field__caret" />
        </div>

        <div v-if="orderMode === 'limit'" class="field">
          <input
            :value="limitPrice"
            class="field__input"
            type="text"
            inputmode="decimal"
            :placeholder="isEn ? 'Target Price (USD)' : '目标价格 (USD)'"
            @input="onLimitPrice"
          />
          <span class="field__suffix">USD</span>
        </div>

        <div class="field field--select" @click="paySheet = true">
          <span>{{ isBuy ? (isEn ? `Pay with ${paySymbol}` : `使用 ${paySymbol} 支付`) : (isEn ? `Receive ${paySymbol}` : `兑换为 ${paySymbol}`) }}</span>
          <i class="field__caret" />
        </div>

        <div class="field">
          <input
            :value="amount"
            class="field__input"
            type="text"
            inputmode="decimal"
            :placeholder="isBuy ? (isEn ? 'Pay Amount' : '支付数量') : (isEn ? 'Sell Amount' : '卖出数量')"
            @input="onAmount"
          />
          <span class="field__suffix">{{ inSymbol }}</span>
        </div>

        <div class="pct">
          <span
            v-for="p in percents"
            :key="p"
            class="pct__chip"
            :class="{ 'is-active': percent === p }"
            @click="applyPercent(p)"
          >
            {{ p === 100 ? (isEn ? 'All' : '全部') : `${p}%` }}
          </span>
        </div>

        <div class="kv">
          <span class="kv__label">{{ isEn ? 'Available' : '可用' }}</span>
          <span class="kv__value">{{ availableText }}</span>
        </div>
        <div class="kv">
          <span class="kv__label">{{ isBuy ? (isEn ? 'Est. Receive' : '预计得到') : (isEn ? 'Est. Receive' : '预计收到') }}</span>
          <span class="kv__value">{{ estimateText }}</span>
        </div>

        <button
          class="spot__submit"
          :class="isBuy ? 'is-buy' : 'is-sell'"
          :disabled="submitting"
          @click="submit()"
        >
          <van-loading v-if="submitting" size="18" color="#fff" />
          <template v-else>{{ isBuy ? $t('trade.buy') : $t('trade.sell') }} {{ token.symbol || '' }}</template>
        </button>

        <div class="preset" @click="presetOpen = true">
          <span class="preset__chip">{{ isEn ? 'Slippage' : '滑点' }} {{ slippageText }}</span>
          <span class="preset__chip">{{ isEn ? 'Fee' : '费率' }} {{ feeText }}</span>
          <span v-if="gasText" class="preset__chip">Gas {{ gasText }}</span>
        </div>
      </div>

      <!-- Right: market side (Flutter _MarketSide) — height capped to left form -->
      <div ref="marketCol" class="spot__market">
        <div class="spot__market-head">
          <div v-for="s in stats" :key="s.label" class="mini">
            <span class="mini__label">{{ s.label }}</span>
            <span class="mini__value">{{ s.value }}</span>
          </div>
          <div class="spot__price" :class="changeTrend">{{ priceText }}</div>
          <div class="spot__change" :class="changeTrend">{{ changeText }}</div>
          <div class="tape__head">
            <span>{{ isEn ? 'Price(USD)' : '价格(USD)' }}</span>
            <span>{{ isEn ? 'Amount' : '金额' }}</span>
          </div>
        </div>
        <div class="tape__list">
          <div v-if="tapeLoading && !visibleTape.length">
            <div v-for="i in tapeRows" :key="i" class="tape__row tape__row--skeleton"><i /><i /></div>
          </div>
          <div v-for="t in visibleTape" :key="t.key" class="tape__row">
            <span :class="t.buy ? 'up' : 'down'">{{ t.price }}</span>
            <span>{{ t.usd }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Quote preview -->
    <section class="quote">
      <div class="quote__head">
        <span class="quote__title">{{ isEn ? 'Quote' : '报价' }}</span>
        <span v-if="quoting" class="quote__tag"><van-loading size="12" color="#8C8C8C" /> {{ isEn ? 'Quoting...' : '询价中' }}</span>
        <span v-else-if="quote" class="quote__tag is-live">{{ isEn ? 'Live Quote' : '实时报价' }}</span>
        <span v-else class="quote__tag">{{ referenceHint }}</span>
      </div>
      <div v-for="r in quoteRows" :key="r.label" class="kv kv--quote">
        <span class="kv__label">{{ r.label }}</span>
        <span class="kv__value">{{ r.value }}</span>
      </div>
    </section>

    <div class="spot__divider" />
    <trade-order-list ref="orders" :token="address" />

    <trade-token-sheet v-model:show="sheet" @select="onPairSelect" />

    <van-action-sheet
      v-model:show="modeSheet"
      :actions="modeActions"
      :cancel-text="$t('common.cancel')"
      teleport="body"
      :title="isEn ? 'Order Type' : '委托类型'"
      @select="onModeSelect"
    />

    <van-action-sheet
      v-model:show="paySheet"
      :actions="payActions"
      :cancel-text="$t('common.cancel')"
      teleport="body"
      :title="isBuy ? (isEn ? 'Pay With' : '支付币种') : (isEn ? 'Receive Currency' : '兑换币种')"
      @select="onPaySelect"
    />

    <trade-preset-sheet
      v-model:show="presetOpen"
      :chain="chain"
      @saved="onPresetSaved"
    />

    <security-password-sheet
      v-model:show="secOpen"
      @confirm="onSecurityConfirm"
    />
  </div>
</template>

<script>
import { ActionSheet, showConfirmDialog, showToast } from 'vant'
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import TradeTokenSheet from '@/components/trade/TradeTokenSheet.vue'
import TradeOrderList from '@/components/trade/TradeOrderList.vue'
import TradePresetSheet from '@/components/trade/TradePresetSheet.vue'
import SecurityPasswordSheet from '@/components/common/SecurityPasswordSheet.vue'
import { getTokenDetail, getTokenTransactions } from '@/api/token'
import { createTradeOrder, getBalances, getGasPrice, getNativeCoinInfo, getTradeQuote, ORDER_TYPE } from '@/api/trade'
import { getToken } from '@/utils/request'
import { chainIcon } from '@/utils/chain'
import { formatAmount, formatPrice, formatSignedPercent, trendOf } from '@/utils/format'
import { priceTopicOf, transactionTopicOf, windowSlot } from '@/utils/tokenRealtime'
import wsClient from '@/utils/ws'
import {
  DEFAULT_PAIR,
  DEFAULT_SLIPPAGE_BPS,
  displayAmount,
  fromBaseUnits,
  loadWallets,
  plainDecimal,
  platformFeeBps,
  quoteAssetsFor,
  sanitizeAmount,
  toBaseUnits,
  walletFor
} from '@/utils/trade'

const PERCENTS = [25, 50, 75, 100]
const TAPE_ROWS_MAX = 12
const TAPE_ROWS_DEFAULT = 6
const TAPE_ROW_PX = 40
const POLL_MS = 10000
const QUOTE_DEBOUNCE_MS = 500
const GAS_CHAINS = ['bsc', 'base', 'monad', 'xone', 'xlayer', 'anubis', 'robinhood']
const PAIR_KEY = 'trade_pair'
// Limit order trigger (business types.OrderCondition): buy when price <= target, sell when price >= target
const LIMIT_CONDITION = { BUY: 4 /* LTE */, SELL: 3 /* GTE */ }

const has = (v) => v !== null && v !== undefined && v !== ''
const formatCount = (v) => (has(v) ? formatAmount(v, { prefix: '' }) : '--')
// one row per fill: (tx_hash, log_index) — same key shape as TokenTradesPanel
const tradeKey = (hash, logIndex, trader) => `${hash || ''}-${logIndex || ''}-${trader || ''}`

function readSavedPair() {
  try {
    const raw = localStorage.getItem(PAIR_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed && parsed.chain && parsed.address) return parsed
  } catch (e) {
    // ignore
  }
  return null
}

function savePair(chain, address) {
  try {
    localStorage.setItem(PAIR_KEY, JSON.stringify({ chain, address }))
  } catch (e) {
    // ignore
  }
}

export default {
  name: 'Trade',
  components: {
    TradeTokenSheet,
    TradeOrderList,
    TradePresetSheet,
    SecurityPasswordSheet,
    [ActionSheet.name]: ActionSheet
  },
  data() {
    const saved = readSavedPair()
    return {
      placeholder,
      percents: PERCENTS,
      tapeRows: TAPE_ROWS_DEFAULT,
      chain: (saved && saved.chain) || DEFAULT_PAIR.chain,
      address: (saved && saved.address) || DEFAULT_PAIR.address,
      detail: null,
      livePrice: null,
      natives: [],
      payIndex: 0,
      isBuy: true,
      orderMode: 'market',
      limitPrice: '',
      amount: '',
      percent: null,
      sellAll: false,
      quote: null,
      quoting: false,
      quoteError: '',
      wallets: [],
      balances: null,
      tape: [],
      tapeLoading: false,
      gasGwei: '',
      // quote gas_reserve (business QuoteReport.GasReserve, readable native amount): kept back by「全部」when paying native
      gasReserve: '',
      customSlippageBps: null,
      sheet: false,
      modeSheet: false,
      paySheet: false,
      presetOpen: false,
      secOpen: false,
      pendingPayload: null,
      submitting: false,
      quoteSeq: 0,
      quoteTimer: null,
      pollTimer: null
    }
  },
  computed: {
    isEn() {
      return this.$i18n.locale === 'en'
    },
    currentPrice() {
      return has(this.livePrice) ? this.livePrice : this.detail && this.detail.last_price_usd
    },
    token() {
      const d = this.detail || {}
      return {
        symbol: d.symbol || '',
        decimals: has(d.decimals) ? Number(d.decimals) : 18,
        price: this.currentPrice,
        address: this.address
      }
    },
    tokenLogo() {
      return (this.detail && (this.detail.logo_thumb || this.detail.logo || this.detail.logo_url)) || ''
    },
    chainLogo() {
      return chainIcon(this.chain)
    },
    payAssets() {
      return quoteAssetsFor(this.chain, this.natives, this.address)
    },
    payAsset() {
      return this.payAssets[this.payIndex] || this.payAssets[0] || null
    },
    paySymbol() {
      return (this.payAsset && this.payAsset.symbol) || '--'
    },
    modeActions() {
      return [
        { name: this.isEn ? 'Market Order' : '市价单', value: 'market', color: this.orderMode === 'market' ? '#03C376' : undefined },
        { name: this.isEn ? 'Limit Order' : '限价单', value: 'limit', color: this.orderMode === 'limit' ? '#03C376' : undefined }
      ]
    },
    payActions() {
      return this.payAssets.map((a, i) => ({ name: a.symbol, color: i === this.payIndex ? '#03C376' : undefined }))
    },
    inAsset() {
      const t = { ...this.token }
      return this.isBuy ? this.payAsset : t
    },
    outAsset() {
      const t = { ...this.token }
      return this.isBuy ? t : this.payAsset
    },
    inSymbol() {
      return (this.inAsset && this.inAsset.symbol) || ''
    },
    outSymbol() {
      return (this.outAsset && this.outAsset.symbol) || ''
    },
    inDecimals() {
      return this.inAsset ? this.inAsset.decimals : 18
    },
    amountNum() {
      return Number(this.amount) || 0
    },
    feeBps() {
      return this.quote && has(this.quote.platform_fee_bps) ? Number(this.quote.platform_fee_bps) : platformFeeBps(this.chain)
    },
    slippageBps() {
      if (this.customSlippageBps) return this.customSlippageBps
      return this.quote && has(this.quote.slippage_bps) ? Number(this.quote.slippage_bps) : DEFAULT_SLIPPAGE_BPS
    },
    slippageText() {
      return `${this.slippageBps / 100}%`
    },
    feeText() {
      return (this.quote && this.quote.platform_fee_str) || `${this.feeBps / 100}%`
    },
    gasText() {
      return this.gasGwei ? `${this.gasGwei} Gwei` : ''
    },
    effectiveTokenPrice() {
      if (this.orderMode === 'limit' && Number(this.limitPrice) > 0) return Number(this.limitPrice)
      return Number(this.token.price)
    },
    localEstimate() {
      const inPrice = this.isBuy ? Number(this.payAsset && this.payAsset.price) : this.effectiveTokenPrice
      const outPrice = this.isBuy ? this.effectiveTokenPrice : Number(this.payAsset && this.payAsset.price)
      if (!(this.amountNum > 0) || !(inPrice > 0) || !(outPrice > 0)) return null
      const out = ((this.amountNum * inPrice) / outPrice) * (1 - this.feeBps / 10000)
      return { out, min: out * (1 - this.slippageBps / 10000), usd: this.amountNum * inPrice }
    },
    estimate() {
      if (this.orderMode === 'limit') return this.localEstimate
      const q = this.quote
      if (q) {
        const out = fromBaseUnits(q.estimated_amount_out, Number(q.token_out_decimals))
        const min = fromBaseUnits(q.amount_out_min, Number(q.token_out_decimals))
        return { out: Number(out), min: Number(min), usd: Number(q.usd_amount) }
      }
      return this.localEstimate
    },
    estimateText() {
      return this.estimate ? `${displayAmount(this.estimate.out)} ${this.outSymbol}` : `-- ${this.outSymbol}`
    },
    referenceHint() {
      if (this.orderMode === 'limit') return this.isEn ? 'Limit Estimate' : '限价估算'
      if (!getToken()) return this.isEn ? 'Est. · Login for live quote' : '参考估算 · 登录后实时询价'
      return this.quoteError ? (this.isEn ? 'Est. · Quote failed' : '参考估算 · 询价失败') : (this.isEn ? 'Estimate' : '参考估算')
    },
    quoteRows() {
      const e = this.estimate
      const tokenPrice = this.effectiveTokenPrice
      const payPrice = Number(this.payAsset && this.payAsset.price)
      const rate = tokenPrice > 0 && payPrice > 0 ? tokenPrice / payPrice : NaN
      return [
        {
          label: this.isBuy ? (this.isEn ? 'Est. Receive' : '预计得到') : (this.isEn ? 'Est. Receive' : '预计收到'),
          value: e ? `${displayAmount(e.out)} ${this.outSymbol}` : '--'
        },
        { label: this.isEn ? 'Min Received' : '最少得到', value: e ? `${displayAmount(e.min)} ${this.outSymbol}` : '--' },
        { label: this.isEn ? 'Pay Value' : '支付价值', value: e && e.usd > 0 ? formatAmount(e.usd) : '--' },
        {
          label: this.isEn ? 'Ref. Price' : '参考价格',
          value: isFinite(rate) ? `1 ${this.token.symbol || '--'} ≈ ${displayAmount(rate)} ${this.paySymbol}` : '--'
        },
        { label: this.isEn ? 'Fee' : '手续费', value: this.feeText }
      ]
    },
    availableRaw() {
      if (!this.balances || !this.inAsset) return null
      const a = this.inAsset
      const key = String(a.address || '').toLowerCase()
      if (has(this.balances.byAddress[key])) return this.balances.byAddress[key]
      if (a.native && has(this.balances.bySymbol[a.symbol])) return this.balances.bySymbol[a.symbol]
      return '0'
    },
    availableText() {
      if (!getToken()) return `-- ${this.inSymbol}`
      return this.availableRaw !== null ? `${displayAmount(this.availableRaw)} ${this.inSymbol}` : `-- ${this.inSymbol}`
    },
    stats() {
      const d = this.detail || {}
      return [
        { label: this.$t('trade.marketCap'), value: formatAmount(d.market_cap) },
        { label: this.$t('trade.vol24h'), value: formatAmount(d.volume_24h) },
        { label: this.$t('trade.liquidity'), value: formatAmount(d.liquidity) },
        { label: this.$t('trade.holders'), value: formatCount(d.holder_count) }
      ]
    },
    change24h() {
      const slot = windowSlot(this.detail && this.detail.windows, '24h')
      return has(slot.price_change) ? slot.price_change : this.detail && this.detail.price_change_24h
    },
    priceText() {
      return formatPrice(this.currentPrice)
    },
    changeText() {
      return formatSignedPercent(this.change24h)
    },
    changeTrend() {
      return trendOf(this.change24h)
    },
    visibleTape() {
      return this.tape.slice(0, this.tapeRows)
    }
  },
  watch: {
    '$route.query': {
      handler() {
        if (this.$route.path !== '/trade') return
        this.syncFromRoute()
      }
    },
    orderMode() {
      this.$nextTick(() => this.syncTapeHeight())
    },
    isBuy() {
      this.$nextTick(() => this.syncTapeHeight())
    }
  },
  created() {
    this.syncFromRoute(true)
    this.loadNatives()
  },
  mounted() {
    this.bindTapeObserver()
    this.$nextTick(() => this.syncTapeHeight())
  },
  activated() {
    // keep-alive: refresh account / restart poll + WS when returning to Trade tab
    this.offPage = false
    this.syncFromRoute()
    this.loadAccount()
    this.startPoll()
    this.subWs()
    this.bindTapeObserver()
    this.$nextTick(() => this.syncTapeHeight())
    if (this.$refs.orders) this.$refs.orders.load()
  },
  deactivated() {
    this.offPage = true
    this.stopPoll()
    this.unsubWs()
    this.unbindTapeObserver()
  },
  beforeUnmount() {
    this.offPage = true
    this.stopPoll()
    this.unsubWs()
    this.unbindTapeObserver()
    clearTimeout(this.quoteTimer)
  },
  methods: {
    syncFromRoute(initial = false) {
      const q = this.$route.query || {}
      const nextChain = q.chain ? String(q.chain).toLowerCase() : this.chain
      const nextAddr = q.address ? String(q.address) : this.address
      if (q.side === 'buy') this.isBuy = true
      else if (q.side === 'sell') this.isBuy = false

      const changed = nextChain !== this.chain || nextAddr !== this.address
      if (changed || initial) {
        this.chain = nextChain
        this.address = nextAddr
        savePair(this.chain, this.address)
        this.resetPair()
      }
    },
    resetPair() {
      this.unsubWs()
      this.detail = null
      this.livePrice = null
      this.payIndex = 0
      this.amount = ''
      this.limitPrice = ''
      this.percent = null
      this.sellAll = false
      this.quote = null
      this.quoteError = ''
      this.tape = []
      this.gasGwei = ''
      this.gasReserve = ''
      this.loadDetail()
      this.loadTape()
      this.loadGas()
      this.loadAccount()
      this.startPoll()
      this.subWs()
    },
    onPairSelect(t) {
      if (!t || !t.chain || !t.address) return
      this.$router.replace({ path: '/trade', query: { chain: t.chain, address: t.address } })
    },
    bindTapeObserver() {
      this.unbindTapeObserver()
      if (typeof ResizeObserver === 'undefined') return
      const el = this.$refs.formCol
      if (!el) return
      this._tapeObserver = new ResizeObserver(() => this.syncTapeHeight())
      this._tapeObserver.observe(el)
    },
    unbindTapeObserver() {
      if (this._tapeObserver) {
        this._tapeObserver.disconnect()
        this._tapeObserver = null
      }
    },
    syncTapeHeight() {
      const form = this.$refs.formCol
      const head = this.$refs.marketCol && this.$refs.marketCol.querySelector('.spot__market-head')
      if (!form || !head) return
      const room = form.offsetHeight - head.offsetHeight
      if (!(room > 0)) return
      const rows = Math.max(3, Math.min(TAPE_ROWS_MAX, Math.floor(room / TAPE_ROW_PX)))
      if (rows !== this.tapeRows) this.tapeRows = rows
    },
    subWs() {
      const priceTopic = priceTopicOf(this.detail, this.chain, this.address)
      const txTopic = transactionTopicOf(this.detail, this.address)
      // loadDetail polls every POLL_MS: keep the live subscriptions when the topics didn't change
      const wsKey = `${priceTopic || ''}|${txTopic || ''}`
      if (wsKey === this._wsKey && (this._wsPriceOff || this._wsTxOff)) return
      this.unsubWs()
      this._wsKey = wsKey
      if (priceTopic) {
        this._wsPriceOff = wsClient.subscribe(priceTopic, (data) => {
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
      }
      if (txTopic) {
        this._wsTxOff = wsClient.subscribe(txTopic, (payload) => {
          if (!payload || !(payload.id || payload.tx_hash)) return
          // websocketx.OnTransaction: (id, log_index) is unique — same key shape as TokenTradesPanel / loadTape
          const row = {
            key: tradeKey(payload.id || payload.tx_hash, payload.log_index, payload.trader_address),
            buy: String(payload.type || '').toLowerCase() === 'buy',
            price: formatPrice(payload.base_token_usd_price || payload.price),
            usd: formatAmount(payload.usd_amount)
          }
          this.tape = [row, ...this.tape.filter((t) => t.key !== row.key)].slice(0, TAPE_ROWS_MAX)
        })
      }
    },
    unsubWs() {
      this._wsKey = ''
      if (this._wsPriceOff) {
        this._wsPriceOff()
        this._wsPriceOff = null
      }
      if (this._wsTxOff) {
        this._wsTxOff()
        this._wsTxOff = null
      }
    },
    startPoll() {
      this.stopPoll()
      this.pollTimer = setInterval(() => {
        this.loadDetail(true)
        this.loadTape(true)
      }, POLL_MS)
    },
    stopPoll() {
      clearInterval(this.pollTimer)
      this.pollTimer = null
    },
    async loadNatives() {
      try {
        const res = await getNativeCoinInfo({ silent: true })
        if (res && res.ok && Array.isArray(res.data)) this.natives = res.data
      } catch (e) {
        // fallback defaults
      }
    },
    async loadDetail(quiet = false) {
      try {
        const res = await getTokenDetail(this.chain, this.address, { silent: true })
        if (res && res.ok && res.data) {
          this.detail = res.data
          // left the page while loading: subscribing now would leak the topics (and keep the WS open)
          if (this.offPage) return
          // Rebind price/transaction topics once REST topics are available
          this.subWs()
        }
      } catch (e) {
        if (!quiet) this.detail = null
      }
    },
    async loadTape(quiet = false) {
      if (!quiet) this.tapeLoading = true
      try {
        const res = await getTokenTransactions(
          this.chain,
          this.address,
          { method: 'token', limit: TAPE_ROWS_MAX },
          { silent: true }
        )
        const list = (res && res.ok && ((res.data && res.data.list) || (Array.isArray(res.data) ? res.data : []))) || []
        // models.UniversalTransaction: tx_hash + log_index unique, tx_type Buy/Sell, base_token_usd_price, usd_amount
        this.tape = list.slice(0, TAPE_ROWS_MAX).map((tx) => ({
          key: tradeKey(tx.tx_hash || tx.hash, tx.log_index, tx.trader_address),
          buy: String(tx.tx_type || tx.type || '').toLowerCase() === 'buy',
          price: formatPrice(tx.base_token_usd_price),
          usd: formatAmount(tx.usd_amount)
        }))
        this.$nextTick(() => this.syncTapeHeight())
      } catch (e) {
        if (!quiet) this.tape = []
      } finally {
        this.tapeLoading = false
      }
    },
    async loadGas() {
      if (!GAS_CHAINS.includes(this.chain)) return
      try {
        const res = await getGasPrice(this.chain, { silent: true })
        // models.EstimateGas: { recommended: { value } } in wei (same read as TradeQuickSheet)
        const chain = this.chain
        const wei = Number(res && res.ok && res.data && (res.data.recommended || res.data.medium || {}).value)
        if (chain === this.chain && wei > 0) this.gasGwei = displayAmount(wei / 1e9, 3)
      } catch (e) {
        // optional
      }
    },
    async loadAccount() {
      if (!getToken()) {
        this.wallets = []
        this.balances = null
        return
      }
      try {
        const chain = this.chain
        const [wallets, res] = await Promise.all([loadWallets(), getBalances({ silent: true })])
        this.wallets = wallets
        if (chain !== this.chain) return
        if (res && res.ok && res.data) {
          // GET /user/balances: { [group_id]: [{ chain, address, assets: [{ address, symbol, amount }] }] }
          const byAddress = {}
          const bySymbol = {}
          Object.values(res.data)
            .flatMap((group) => (Array.isArray(group) ? group : [group]))
            .filter((w) => w && String(w.chain || '').toLowerCase() === chain)
            .flatMap((w) => w.assets || [])
            .forEach((a) => {
              const addr = String(a.address || '').toLowerCase()
              if (addr) byAddress[addr] = a.amount || '0'
              if (a.symbol) bySymbol[a.symbol] = a.amount || '0'
            })
          this.balances = { byAddress, bySymbol }
        }
      } catch (e) {
        // ignore
      }
    },
    setSide(buy) {
      if (this.isBuy === buy) return
      this.isBuy = buy
      this.amount = ''
      this.percent = null
      this.sellAll = false
      this.quote = null
      this.quoteError = ''
    },
    onModeSelect(item) {
      this.orderMode = item.value
      this.modeSheet = false
      if (this.orderMode === 'limit' && !this.limitPrice && Number(this.currentPrice) > 0) {
        this.limitPrice = plainDecimal(this.currentPrice)
      }
      if (this.orderMode === 'market') this.scheduleQuote()
      else this.quote = null
    },
    onPaySelect(item, index) {
      this.payIndex = index
      this.paySheet = false
      this.percent = null
      this.quote = null
      this.scheduleQuote()
    },
    onLimitPrice(e) {
      this.limitPrice = sanitizeAmount(e.target.value, 12)
      e.target.value = this.limitPrice
    },
    onAmount(e) {
      this.amount = sanitizeAmount(e.target.value, Math.min(this.inDecimals, 8))
      e.target.value = this.amount
      this.percent = null
      this.sellAll = false
      this.scheduleQuote()
    },
    applyPercent(p) {
      if (!getToken()) {
        showToast(this.$t('common.loginFirst'))
        return
      }
      const avail = Number(this.availableRaw)
      if (!(avail > 0)) {
        showToast(this.isEn ? 'Insufficient balance' : '可用余额不足')
        return
      }
      this.percent = p
      this.sellAll = !this.isBuy && p === 100
      // paying with the native coin: keep the quoted gas_reserve back (falls back to the full balance if nothing is left)
      const spendable = this.nativeSpendable()
      const base = spendable !== null ? spendable : this.availableRaw
      const val = p === 100 ? base : plainDecimal((Number(base) * p) / 100, Math.min(this.inDecimals, 6))
      this.amount = sanitizeAmount(String(val), Math.min(this.inDecimals, 8))
      this.scheduleQuote()
    },
    nativeSpendable() {
      if (!this.inAsset || !this.inAsset.native || !has(this.gasReserve) || this.availableRaw === null) return null
      // floor to 8 decimals so float error never goes above balance − reserve
      const left = Math.floor((Number(this.availableRaw) - Number(this.gasReserve)) * 1e8) / 1e8
      return left > 0 ? plainDecimal(left, 8) : null
    },
    scheduleQuote() {
      clearTimeout(this.quoteTimer)
      this.quote = null
      this.quoteError = ''
      if (this.orderMode === 'limit') return
      if (!getToken() || !(this.amountNum > 0) || !this.inAsset || !this.outAsset) return
      this.quoteTimer = setTimeout(() => this.fetchQuote(), QUOTE_DEBOUNCE_MS)
    },
    async fetchQuote() {
      const seq = ++this.quoteSeq
      const amountIn = toBaseUnits(this.amount, this.inDecimals)
      if (!amountIn || amountIn === '0') return
      const payer = walletFor(this.wallets.length ? this.wallets : await loadWallets(), this.chain)
      if (seq !== this.quoteSeq || !payer || !this.inAsset || !this.outAsset) return
      this.quoting = true
      try {
        const res = await getTradeQuote(
          {
            chain: this.chain,
            type: this.isBuy ? ORDER_TYPE.BUY_MARKET : ORDER_TYPE.SELL_MARKET,
            payer,
            token_in: this.inAsset.address,
            token_out: this.outAsset.address,
            amount_in: amountIn,
            slippage_bps: this.slippageBps
          },
          { silent: true }
        )
        if (seq !== this.quoteSeq) return
        if (res && res.ok && res.data) {
          if (this.inAsset && this.inAsset.native && has(res.data.gas_reserve)) {
            this.gasReserve = res.data.gas_reserve
            // first「全部」before any reserve was known: shrink to balance − gas_reserve and quote again
            const spendable = this.nativeSpendable()
            if (this.percent === 100 && spendable !== null && this.amountNum > Number(spendable)) {
              this.amount = sanitizeAmount(spendable, Math.min(this.inDecimals, 8))
              this.scheduleQuote()
              return
            }
          }
          this.quote = res.data
          this.quoteError = ''
        } else {
          this.quoteError = (res && res.error && res.error.message) || 'quote failed'
        }
      } catch (e) {
        const bodyErr = e && e.response && e.response.data && e.response.data.error
        if (seq === this.quoteSeq) this.quoteError = (bodyErr && bodyErr.message) || 'quote failed'
      } finally {
        if (seq === this.quoteSeq) this.quoting = false
      }
    },
    onPresetSaved(preset) {
      // TradePresetSheet emits { slippage (percent, e.g. 1 = 1%), mev, priorityFee }
      if (preset && Number(preset.slippage) > 0) this.customSlippageBps = Math.round(Number(preset.slippage) * 100)
      this.scheduleQuote()
    },
    async submit(secAuth = null) {
      if (!getToken()) {
        showToast(this.$t('common.loginFirst'))
        this.$router.push({ path: '/login', query: { redirect: this.$route.fullPath } })
        return
      }
      if (!(this.amountNum > 0)) {
        showToast(this.isEn ? 'Please enter amount' : '请输入数量')
        return
      }
      if (this.orderMode === 'limit' && !(Number(this.limitPrice) > 0)) {
        showToast(this.isEn ? 'Please enter target price' : '请输入目标价格')
        return
      }
      if (this.availableRaw !== null && this.amountNum > Number(this.availableRaw)) {
        showToast(this.isEn ? 'Insufficient balance' : '可用余额不足')
        return
      }
      const from = walletFor(this.wallets.length ? this.wallets : await loadWallets(), this.chain)
      if (!from) {
        showToast(this.isEn ? 'Wallet not found for this chain' : '未找到当前链钱包')
        return
      }

      if (!secAuth) {
        const sideText = this.isBuy ? this.$t('trade.buy') : this.$t('trade.sell')
        const modeText = this.orderMode === 'limit' ? (this.isEn ? 'Limit' : '限价') : (this.isEn ? 'Market' : '市价')
        try {
          await showConfirmDialog({
            title: `${modeText}${sideText} ${this.token.symbol}`,
            message: `${this.isEn ? 'Pay' : '支付'} ${this.amount} ${this.inSymbol}\n${this.isEn ? 'Est. Receive' : '预计得到'} ${this.estimateText}`,
            confirmButtonText: this.$t('common.confirm'),
            cancelButtonText: this.$t('common.cancel')
          })
        } catch (e) {
          return
        }
      }

      const type =
        this.orderMode === 'limit'
          ? this.isBuy
            ? ORDER_TYPE.BUY_LIMIT
            : ORDER_TYPE.SELL_LIMIT
          : this.isBuy
            ? ORDER_TYPE.BUY_MARKET
            : ORDER_TYPE.SELL_MARKET

      // POST /v2/trade/order (business entries.CreateOrderV2): readable input_amount; no slippage_bps so the preset /
      // auto slippage applies (same as TradeQuickSheet); limit orders need `condition`, market orders must not send it
      const payload = {
        chain: this.chain,
        type,
        from,
        input_mint: this.inAsset.address,
        output_mint: this.outAsset.address,
        input_amount: this.amount,
        trigger_price: String(this.orderMode === 'limit' ? this.limitPrice : this.currentPrice || '0'),
        sell_all: this.sellAll
      }
      if (this.orderMode === 'limit') payload.condition = this.isBuy ? LIMIT_CONDITION.BUY : LIMIT_CONDITION.SELL
      if (secAuth && secAuth.security_password) payload.security_password = secAuth.security_password
      if (secAuth && secAuth.security_ticket) payload.security_ticket = secAuth.security_ticket

      this.submitting = true
      try {
        const res = await createTradeOrder(payload, { silent: true })
        if (res && res.ok) {
          showToast(this.isEn ? 'Order submitted' : '下单成功')
          this.amount = ''
          this.percent = null
          this.sellAll = false
          this.quote = null
          this.loadAccount()
          if (this.$refs.orders) this.$refs.orders.load()
        } else {
          this.onOrderError(res && res.error, secAuth)
        }
      } catch (e) {
        // 4xx/5xx: the interceptor rejects with the axios error, body is { ok:false, error:{ reason, message } }
        const bodyErr = e && e.response && e.response.data && e.response.data.error
        if (bodyErr) this.onOrderError(bodyErr, secAuth)
        else showToast(this.$t('common.networkError'))
      } finally {
        this.submitting = false
      }
    },
    onOrderError(err, secAuth) {
      // trade step-up on and no password sent (business requireSceneStepUp → account.security_password_required)
      if (!secAuth && err && err.reason === 'account.security_password_required') {
        this.pendingPayload = true
        this.secOpen = true
        return
      }
      showToast((err && (err.message || err.reason)) || this.$t('common.networkError'))
    },
    onSecurityConfirm(password) {
      // SecurityPasswordSheet emits the 6-digit password string
      this.secOpen = false
      if (this.pendingPayload) {
        this.pendingPayload = false
        this.submit({ security_password: password })
      }
    },
    openDetail() {
      if (!this.chain || !this.address) return
      this.$router.push(`/token/${encodeURIComponent(this.chain)}/${encodeURIComponent(this.address)}`)
    },
    onLogoError(e) {
      if (e.target.src !== placeholder) e.target.src = placeholder
    }
  }
}
</script>

<style lang="scss" scoped>
.page-trade {
  min-height: 100vh;
  background: var(--bg);
  padding-bottom: calc(120px + env(safe-area-inset-bottom));
}

.spot {
  &__bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 24px 32px;
  }
  &__pair {
    display: flex;
    align-items: center;
    min-width: 0;
    flex: 1;
    cursor: pointer;
  }
  &__avatar {
    position: relative;
    flex: none;
    width: 64px;
    height: 56px;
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
  &__meta {
    flex: 1;
    min-width: 0;
    margin-left: 16px;
    display: flex;
    align-items: center;
  }
  &__symbol {
    font-size: 32px;
    font-weight: 600;
    line-height: 40px;
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  &__caret {
    flex: none;
    margin-left: 12px;
    width: 0;
    height: 0;
    border-left: 8px solid transparent;
    border-right: 8px solid transparent;
    border-top: 10px solid var(--text-primary);
  }
  &__actions {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-shrink: 0;
  }
  &__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 56px;
    height: 56px;
    color: var(--text-primary);
    cursor: pointer;
    svg {
      width: 40px;
      height: 40px;
      display: block;
    }
  }
  &__body {
    display: flex;
    align-items: flex-start;
    gap: 20px;
    padding: 8px 32px 0;
  }
  &__form {
    flex: 11;
    min-width: 0;
  }
  &__market {
    flex: 9;
    min-width: 0;
    overflow: hidden;
  }
  &__market-head {
    min-width: 0;
  }
  &__submit {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 76px;
    margin-top: 28px;
    border: 0;
    border-radius: 999px;
    font-size: 28px;
    font-weight: 600;
    color: #fff;
    cursor: pointer;
    &.is-buy {
      background: var(--accent);
      color: #0b0e11;
    }
    &.is-sell {
      background: var(--down);
    }
    &:active {
      opacity: 0.85;
    }
    &:disabled {
      opacity: 0.6;
    }
  }
  &__price {
    margin-top: 18px;
    font-size: 28px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    &.up {
      color: var(--up);
    }
    &.down {
      color: var(--down);
    }
    &.flat {
      color: var(--text-primary);
    }
  }
  &__change {
    font-size: 22px;
    line-height: 32px;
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
  &__divider {
    height: 16px;
    margin-top: 24px;
    background: var(--bg-card);
  }
}

.side {
  display: flex;
  height: 60px;
  padding: 4px;
  border-radius: 999px;
  background: var(--bg-card);
  box-sizing: border-box;
  &__chip {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 999px;
    font-size: 26px;
    font-weight: 500;
    color: var(--text-tertiary);
    cursor: pointer;
    &.is-buy {
      background: var(--accent);
      color: #0b0e11;
      font-weight: 600;
    }
    &.is-sell {
      background: var(--down);
      color: #fff;
      font-weight: 600;
    }
  }
}

.field {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 72px;
  margin-top: 16px;
  padding: 0 22px;
  border-radius: 16px;
  background: var(--bg-card);
  font-size: 24px;
  color: var(--text-primary);
  &--select {
    cursor: pointer;
  }
  &__caret {
    flex: none;
    border: 7px solid transparent;
    border-top: 9px solid var(--text-tertiary);
    border-bottom: 0;
  }
  &__input {
    flex: 1;
    min-width: 0;
    border: 0;
    background: transparent;
    color: var(--text-primary);
    font-size: 26px;
    outline: none;
    font-variant-numeric: tabular-nums;
    &::placeholder {
      color: var(--text-tertiary);
    }
  }
  &__suffix {
    margin-left: 10px;
    font-size: 22px;
    color: var(--text-tertiary);
    flex-shrink: 0;
  }
}

.pct {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  margin-top: 16px;
  &__chip {
    height: 48px;
    line-height: 48px;
    text-align: center;
    border-radius: 12px;
    background: var(--bg-card);
    color: var(--text-secondary);
    font-size: 22px;
    cursor: pointer;
    &.is-active {
      background: rgba(3, 195, 118, 0.16);
      color: var(--accent);
      font-weight: 600;
    }
  }
}

.kv {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 14px;
  font-size: 22px;
  &__label {
    color: var(--text-tertiary);
  }
  &__value {
    color: var(--text-primary);
    font-variant-numeric: tabular-nums;
    text-align: right;
  }
  &--quote {
    margin-top: 12px;
  }
}

.preset {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 16px;
  cursor: pointer;
  &__chip {
    padding: 6px 14px;
    border-radius: 999px;
    background: var(--bg-card);
    color: var(--text-tertiary);
    font-size: 20px;
  }
}

.mini {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 38px;
  font-size: 22px;
  &__label {
    color: var(--text-tertiary);
  }
  &__value {
    color: var(--text-primary);
    font-variant-numeric: tabular-nums;
  }
}

.tape {
  &__head {
    display: flex;
    justify-content: space-between;
    margin-top: 14px;
    padding-bottom: 8px;
    font-size: 20px;
    color: var(--text-tertiary);
    border-bottom: 1px solid var(--border);
  }
  &__list {
    overflow: hidden;
  }
  &__row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    height: 40px;
    font-size: 22px;
    color: var(--text-secondary);
    font-variant-numeric: tabular-nums;
    .up {
      color: var(--up);
    }
    .down {
      color: var(--down);
    }
    &--skeleton {
      i {
        display: block;
        width: 42%;
        height: 20px;
        border-radius: 6px;
        background: var(--bg-card);
      }
    }
  }
}

.quote {
  margin: 28px 32px 0;
  padding: 24px;
  border-radius: 20px;
  background: var(--bg-card);
  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 12px;
    border-bottom: 1px solid var(--border);
  }
  &__title {
    font-size: 26px;
    font-weight: 600;
    color: var(--text-primary);
  }
  &__tag {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 20px;
    color: var(--text-tertiary);
    &.is-live {
      color: var(--accent);
    }
  }
}
</style>
