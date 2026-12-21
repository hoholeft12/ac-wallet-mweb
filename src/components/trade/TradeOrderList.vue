<template>
  <section class="orders">
    <nav class="orders__tabs">
      <span
        v-for="t in tabs"
        :key="t.key"
        class="orders__tab"
        :class="{ 'is-active': t.key === tab }"
        @click="switchTab(t.key)"
      >
        {{ tabLabel(t) }}
      </span>
    </nav>
    <label class="orders__filter" @click.prevent="onlyCurrent = !onlyCurrent">
      <img class="orders__check" :src="onlyCurrent ? checkOn : checkOff" alt="" />
      {{ isEn ? 'Current token only' : '仅显示当前代币' }}
    </label>

    <template v-if="tab === 'holdings'">
      <div v-if="!loggedIn" class="orders__state empty">
        <span class="orders__empty-art"><img :src="emptyIcon" alt="" /><img class="badge" :src="emptyBadge" alt="" /></span>
        <span>{{ isEn ? 'No holdings' : '暂无持仓' }}</span>
      </div>
      <div v-else-if="loading && !holdings.length" class="orders__skeleton">
        <i v-for="i in 2" :key="i" :class="{ first: i === 1 }" />
      </div>
      <div v-else-if="!visibleHoldings.length" class="orders__state empty">
        <span class="orders__empty-art"><img :src="emptyIcon" alt="" /><img class="badge" :src="emptyBadge" alt="" /></span>
        <span>{{ isEn ? 'No holdings' : '暂无持仓' }}</span>
      </div>
      <template v-else>
        <div class="list-head">
          <span>{{ isEn ? 'Token/Balance' : '代币/余额' }}</span>
          <span>{{ isEn ? 'Position/Unrealized PnL' : '持仓/未实现收益' }}</span>
        </div>
        <article v-for="h in visibleHoldings" :key="h.key" class="card">
          <div class="card__top">
            <div class="card__avatar card__avatar--sm" @click="onSelectHolding(h)">
              <img :src="h.logo_url || placeholder" alt="" @error="onLogoError" />
              <img v-if="chainLogo(h.chain)" class="card__chain" :src="chainLogo(h.chain)" alt="" />
            </div>
            <div class="card__name" @click="onSelectHolding(h)">
              <div class="card__sym">{{ h.symbol || '--' }}</div>
              <div class="card__sub">{{ formatAmt(h.amount) }}</div>
            </div>
            <div class="card__right">
              <div class="card__value">
                {{ nativeAmount(h) }} {{ nativeSymbol(h.chain) }}
                <em>(≈{{ formatUsd(h) }})</em>
              </div>
              <div class="card__pnl" :class="pnlClass(h)">{{ pnlText(h) }}</div>
            </div>
            <button type="button" class="card__share" :aria-label="isEn ? 'Share' : '分享'" @click="shareHolding = h">
              <img :src="shareIcon" alt="" />
            </button>
          </div>
          <div class="card__rows card__rows--compact">
            <div class="card__row">
              <span>{{ isEn ? 'Avg buy price/MCap' : '平均买入价格/市值' }}</span>
              <b>{{ avgText(h) }} / {{ avgMcapText(h) }}</b>
            </div>
            <div class="card__row">
              <span>{{ isEn ? 'Bought' : '已买入' }}</span>
              <b>{{ boughtText(h) }}</b>
            </div>
            <div class="card__row">
              <span>{{ isEn ? 'Sold' : '已卖出' }}</span>
              <b>{{ soldText(h) }}</b>
            </div>
          </div>
          <div v-if="!h.is_base_token" class="card__actions">
            <button type="button" @click="openTpsl(h)">{{ isEn ? 'Limit TP/SL' : '限价止盈/止损' }}</button>
            <button type="button" :disabled="sellingKey === h.key" @click="sellAll(h)">
              <van-loading v-if="sellingKey === h.key" size="14" color="#fff" />
              <template v-else>{{ isEn ? 'Sell all' : '全部卖出' }}</template>
            </button>
          </div>
        </article>
      </template>
    </template>

    <template v-else>
      <div v-if="!loggedIn || (!loading && !orderCards.length)" class="orders__state empty">
        <span class="orders__empty-art"><img :src="emptyIcon" alt="" /><img class="badge" :src="emptyBadge" alt="" /></span>
        <span>{{ tab === 'open' ? (isEn ? 'No open orders' : '暂无委托') : (isEn ? 'No order history' : '暂无历史委托') }}</span>
      </div>
      <div v-else-if="loading && !list.length" class="orders__skeleton">
        <i v-for="i in 3" :key="i" :class="{ first: i === 1 }" />
      </div>
      <div v-for="o in orderCards" :key="o.id" class="order-block" @click="openOrder(o)">
        <div v-if="o.time" class="list-head"><span>{{ o.time }}</span></div>
        <article class="card">
          <div class="card__top">
            <div class="card__avatar">
              <img :src="o.logo || placeholder" alt="" @error="onLogoError" />
              <img v-if="chainLogo(o.chain)" class="card__chain" :src="chainLogo(o.chain)" alt="" />
            </div>
            <div class="card__name">
              <div class="card__sym">{{ o.symbol }}</div>
              <div class="card__tags">
                <i :class="o.buy ? 'buy' : 'sell'">{{ o.market ? (isEn ? 'Market' : '市价') : (isEn ? 'Limit' : '限价') }}</i>
                <i :class="o.buy ? 'buy' : 'sell'">{{ o.buy ? (isEn ? 'Buy' : '买入') : (isEn ? 'Sell' : '卖出') }}</i>
              </div>
            </div>
            <span class="card__status" :class="o.statusClass">{{ o.statusText }}</span>
          </div>
          <div class="card__rows">
            <div class="card__row">
              <span>{{ o.open ? (isEn ? 'Order price/MCap' : '委托价格/市值') : (isEn ? 'Fill price/MCap' : '成交价格/市值') }}</span>
              <b>{{ o.price }} / {{ o.mcap }}</b>
            </div>
            <div v-if="o.showTrigger" class="card__row">
              <span>{{ isEn ? 'Order price' : '委托价' }}</span>
              <b>{{ o.trigger }}</b>
            </div>
            <div class="card__row">
              <span>{{ o.buy ? (isEn ? 'Buy amount' : '买入数量') : (isEn ? 'Sell amount' : '卖出数量') }}</span>
              <b>{{ o.input }}<em v-if="o.inputUsd">{{ o.inputUsd }}</em></b>
            </div>
            <div class="card__row">
              <span>{{ !o.history && o.open ? (isEn ? 'Est. receive' : '预计获得') : (isEn ? 'Received' : '获得') }}</span>
              <b>{{ o.output }}</b>
            </div>
          </div>
          <div v-if="o.cancelable" class="card__actions" @click.stop>
            <button type="button" :disabled="cancelingId === o.id" @click="cancel(o)">
              <van-loading v-if="cancelingId === o.id" size="14" color="#fff" />
              <template v-else>{{ isEn ? 'Cancel' : '取消' }}</template>
            </button>
          </div>
        </article>
      </div>
    </template>

    <holding-share-sheet v-model:show="shareVisible" :holding="shareHolding" />

    <holding-tpsl-sheet
      v-model:show="tpslOpen"
      :holding="tpslHolding"
      :output-mint="tpslOutputMint"
      :preset="preset"
      @done="onHoldingActionDone"
    />
    <security-password-sheet v-model:show="secOpen" @confirm="onSecurityConfirm" />
  </section>
</template>

<script>
import { showConfirmDialog, showToast } from 'vant'
import { Popup } from 'vant'
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import emptyIcon from '@/assets/images/illustrations/kline_empty_doc_dark.svg'
import emptyBadge from '@/assets/images/illustrations/kline_empty_badge_dark.svg'
import checkOn from '@/assets/images/exchange/checkbox_checked_dark.svg'
import checkOff from '@/assets/images/exchange/checkbox_unchecked.svg'
import shareIcon from '@/assets/images/exchange/share_star_square.svg'
import { getNativeCoinInfo } from '@/api/trade'
import { copyText } from '@/utils/clipboard'
import HoldingTpslSheet from '@/components/trade/HoldingTpslSheet.vue'
import HoldingShareSheet from '@/components/trade/HoldingShareSheet.vue'
import SecurityPasswordSheet from '@/components/common/SecurityPasswordSheet.vue'
import { getPositions } from '@/api/assets'
import { cancelTradeOrder, createTradeOrder, getTradeOrders, ORDER_STATUS, ORDER_TYPE } from '@/api/trade'
import { chainIcon } from '@/utils/chain'
import {
  formatAmount,
  formatNumber,
  formatPrice,
  formatSignedPercent,
  formatTimeAgo
} from '@/utils/format'
import { filterHoldings, flattenPositions, holdingAvgBuy, holdingUsdValue } from '@/utils/holdings'
import { getToken } from '@/utils/request'
import { expectOrder, orderIdFromResponse } from '@/utils/tradePush'
import {
  displayAmount,
  isSecurityPasswordFailure,
  isSecurityStepUp,
  quoteAssetsFor,
  resolveOrderPreset
} from '@/utils/trade'

const ORDER_TABS = [
  { key: 'holdings', labelZh: '持仓', labelEn: 'Holdings' },
  {
    key: 'open',
    labelZh: '我的委托',
    labelEn: 'My orders',
    status: [ORDER_STATUS.PENDING, ORDER_STATUS.TRIGGERED, ORDER_STATUS.EXECUTING]
  },
  {
    key: 'history',
    labelZh: '历史委托',
    labelEn: 'History',
    status: [ORDER_STATUS.EXECUTED, ORDER_STATUS.CANCELED, ORDER_STATUS.FAILED, ORDER_STATUS.EXPIRED]
  }
]

const STATUS_BY_NUMBER = { 0: 'PENDING', 1: 'TRIGGERED', 2: 'EXECUTED', 3: 'CANCELED', 4: 'FAILED', 5: 'EXPIRED', 6: 'EXECUTING', 7: 'EXPIRED' }
const TYPE_BY_NUMBER = { 0: 'BUY_LIMIT', 1: 'SELL_LIMIT', 2: 'BUY_MARKET', 3: 'SELL_MARKET' }
function normalizeStatus(status) {
  const raw = String(status ?? '').toUpperCase()
  return STATUS_BY_NUMBER[raw] || raw
}
function normalizeType(type) {
  const raw = String(type ?? '').toUpperCase()
  return TYPE_BY_NUMBER[raw] || raw
}
function fullTime(raw) {
  if (raw === undefined || raw === null || raw === '') return ''
  const text = String(raw).trim()
  let d
  if (/^\d+$/.test(text)) {
    const n = Number(text)
    d = new Date(n > 20000000000 ? n : n * 1000)
  } else d = new Date(text)
  if (Number.isNaN(d.getTime())) return text
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}
const NATIVE_SYMBOLS = { bsc: 'BNB', solana: 'SOL', sol: 'SOL', base: 'ETH', ethereum: 'ETH', arbitrum: 'ETH', polygon: 'POL', pol: 'POL', anubis: 'DAI', robinhood: 'ETH' }
function priceText(v) {
  if (v === undefined || v === null || v === '' || Number(v) === 0) return '--'
  return formatPrice(v)
}
function moneyText(v) {
  if (v === undefined || v === null || v === '' || Number(v) === 0) return '--'
  return formatAmount(v)
}

const TYPE_TEXT = { BUY_LIMIT: '限价买', SELL_LIMIT: '限价卖', BUY_MARKET: '市价买', SELL_MARKET: '市价卖' }
const TYPE_TEXT_EN = { BUY_LIMIT: 'Limit Buy', SELL_LIMIT: 'Limit Sell', BUY_MARKET: 'Market Buy', SELL_MARKET: 'Market Sell' }
const STATUS_TEXT = {
  PENDING: '待处理',
  TRIGGERED: '已触发',
  EXECUTED: '已成交',
  CANCELED: '已取消',
  FAILED: '失败',
  EXPIRED: '已过期',
  EXECUTING: '执行中'
}
const STATUS_TEXT_EN = {
  PENDING: 'Pending',
  TRIGGERED: 'Triggered',
  EXECUTED: 'Filled',
  CANCELED: 'Canceled',
  FAILED: 'Failed',
  EXPIRED: 'Expired',
  EXECUTING: 'Executing'
}

export default {
  name: 'TradeOrderList',
  components: { HoldingTpslSheet, HoldingShareSheet, SecurityPasswordSheet, [Popup.name]: Popup },
  props: {
    token: { type: String, default: '' },
    chain: { type: String, default: '' },
    natives: { type: Array, default: () => [] },
    paySymbol: { type: String, default: '' },
    presetName: { type: String, default: 'P1' },
    tradeSetting: { type: Object, default: null }
  },
  emits: ['select-pair', 'changed'],
  data() {
    return {
      placeholder,
      emptyIcon,
      emptyBadge,
      checkOn,
      checkOff,
      shareIcon,
      nativePrices: {},
      cancelingId: '',
      shareHolding: null,
      tabs: ORDER_TABS,
      tab: 'holdings',
      onlyCurrent: false,
      list: [],
      holdings: [],
      loading: false,
      loggedIn: !!getToken(),
      seq: 0,
      sellingKey: '',
      tpslOpen: false,
      tpslHolding: null,
      tpslOutputMint: '',
      secOpen: false,
      pendingSell: null
    }
  },
  computed: {
    isEn() {
      return this.$i18n.locale === 'en'
    },
    preset() {
      return this.presetName || resolveOrderPreset(this.tradeSetting) || 'P1'
    },
    visibleHoldings() {
      return filterHoldings(this.holdings, {
        chain: this.chain,
        address: this.token,
        onlyCurrent: this.onlyCurrent
      })
    },
    rows() {
      const typeMap = this.isEn ? TYPE_TEXT_EN : TYPE_TEXT
      const statusMap = this.isEn ? STATUS_TEXT_EN : STATUS_TEXT
      return this.list.map((o) => {
        const buy = /^BUY/.test(o.type)
        const tokenIn = o.token_in || {}
        const tokenOut = o.token_out || {}
        const base = buy ? tokenOut : tokenIn
        const quote = buy ? tokenIn : tokenOut
        return {
          id: o.id,
          buy,
          typeText: typeMap[o.type] || o.type,
          pair: `${base.symbol || '--'}/${quote.symbol || '--'}`,
          statusText: statusMap[o.status] || o.status,
          amountIn: `${displayAmount(o.amount_in)} ${tokenIn.symbol || ''}`,
          value: Number(o.amount_in_value_usd) > 0 ? formatAmount(o.amount_in_value_usd) : '--',
          time: formatTimeAgo(o.created_at),
          cancelable: o.status === 'PENDING' || o.status === 'TRIGGERED'
        }
      })
    },
    shareVisible: {
      get() {
        return !!this.shareHolding
      },
      set(v) {
        if (!v) this.shareHolding = null
      }
    },
    orderCards() {
      const history = this.tab === 'history'
      return this.list
        .filter((o) => {
          const status = normalizeStatus(o.status)
          if (history && ['PENDING', 'TRIGGERED', 'EXECUTING'].includes(status)) return false
          if (!this.onlyCurrent || !this.token) return true
          const addrs = [o.input_mint, o.output_mint, o.token_in && o.token_in.address, o.token_out && o.token_out.address, o.trade_token && o.trade_token.address]
          return addrs.some((a) => String(a || '').toLowerCase() === String(this.token).toLowerCase())
        })
        .map((o) => this.toOrderCard(o, history))
    }
  },
  watch: {
    onlyCurrent() {
      if (this.tab !== 'holdings') this.load()
    },
    token() {
      if (this.onlyCurrent && this.tab !== 'holdings') this.load()
    }
  },
  mounted() {
    this.load()
    this.loadNativePrices()
    this._onTradeUpdated = () => this.load()
    window.addEventListener('astracore:trade-updated', this._onTradeUpdated)
  },
  beforeUnmount() {
    window.removeEventListener('astracore:trade-updated', this._onTradeUpdated)
  },
  methods: {
    chainLogo: chainIcon,
    formatPrice,
    formatSignedPercent,
    formatAmt(v) {
      return formatNumber(v, 6)
    },
    formatUsd(h) {
      return formatAmount(holdingUsdValue(h))
    },
    avgText(h) {
      const avg = holdingAvgBuy(h)
      return avg ? `$${formatPrice(avg, { prefix: '', sig: 6 })}` : '--'
    },
    boughtText(h) {
      const amt = formatNumber(h.total_buy || '0', 4)
      const usd = formatAmount(h.total_buy_usd || '0')
      return `${amt} ${h.symbol || ''} (≈${usd})`
    },
    soldText(h) {
      const amt = formatNumber(h.total_sell || '0', 4)
      const usd = formatAmount(h.total_sell_usd || '0')
      return `${amt} ${h.symbol || ''} (≈${usd})`
    },
    avgMcapText(h) {
      const avg = Number(holdingAvgBuy(h))
      const supply = Number(h.total_supply)
      if (!(avg > 0) || !(supply > 0)) return '--'
      return formatAmount(avg * supply)
    },
    nativeSymbol(chain) {
      const key = String(chain || '').toLowerCase()
      const hit = (this.natives || []).find((n) => String(n.chain || '').toLowerCase() === key && n.type === 'native')
      return (hit && hit.symbol) || NATIVE_SYMBOLS[key] || ''
    },
    nativeAmount(h) {
      const key = String(h.chain || '').toLowerCase()
      const price = Number(this.nativePrices[key])
      const usd = Number(holdingUsdValue(h))
      if (!(price > 0) || !Number.isFinite(usd)) {
        const nativeHolding = this.holdings.find((row) => String(row.chain).toLowerCase() === key && row.is_base_token && Number(row.last_price_usd) > 0)
        if (!nativeHolding || !Number.isFinite(usd)) return '--'
        return formatNumber(usd / Number(nativeHolding.last_price_usd), 6)
      }
      return formatNumber(usd / price, 6)
    },
    async loadNativePrices() {
      try {
        const res = await getNativeCoinInfo({ silent: true })
        const list = (res && res.ok && Array.isArray(res.data) && res.data) || []
        const prices = {}
        list.forEach((row) => {
          if (row && row.type === 'native' && Number(row.coin_price) > 0) prices[String(row.chain || '').toLowerCase()] = row.coin_price
        })
        this.nativePrices = prices
      } catch (e) {
        // native amount falls back to holdings price
      }
    },
    pnlText(h) {
      const raw = String(h.unrealized_pnl ?? '').trim()
      const n = Number(raw)
      let body = '--'
      if (Number.isFinite(n)) {
        const abs = formatNumber(Math.abs(n), 6)
        body = n > 0 ? `+${abs}` : n < 0 ? `-${abs}` : abs
      }
      const pct = h.unrealized_pnl_percent === '' || h.unrealized_pnl_percent == null ? '--' : `(${formatSignedPercent(h.unrealized_pnl_percent)})`
      return `${body} ${pct}`
    },
    toOrderCard(o, history) {
      const type = normalizeType(o.type)
      const status = normalizeStatus(o.status)
      const buy = type.startsWith('BUY')
      const market = type.includes('MARKET')
      const tokenIn = o.token_in || {}
      const tokenOut = o.token_out || {}
      const tradeToken = o.trade_token || (buy ? tokenOut : tokenIn)
      const open = ['PENDING', 'TRIGGERED', 'EXECUTING'].includes(status)
      const primary = open ? (Number(o.trigger_price) > 0 ? o.trigger_price : '') : (Number(o.executed_price) > 0 ? o.executed_price : '')
      let mcap = tradeToken.market_cap || o.market_cap || ''
      if ((!mcap || Number(mcap) === 0) && Number(primary) > 0 && Number(tradeToken.total_supply) > 0) {
        mcap = Number(primary) * Number(tradeToken.total_supply)
      }
      const inputAmount = o.input_amount ?? o.amount_in ?? ''
      const inputUsdRaw = open
        ? (o.amount_in_value_usd || (Number(inputAmount) > 0 && Number(tokenIn.last_price_usd || tokenIn.price_usd) > 0 ? Number(inputAmount) * Number(tokenIn.last_price_usd || tokenIn.price_usd) : ''))
        : (o.executed_value_usd || o.usd_total || o.amount_in_value_usd || '')
      const failed = ['FAILED', 'CANCELED', 'CANCELLED', 'EXPIRED'].includes(status)
      const outputAmount = history && failed ? '0.00' : (o.amount_out ?? '')
      let statusText
      let statusClass = ''
      if (!history) {
        statusText = status === 'EXECUTING' ? (this.isEn ? 'Trading' : '交易中') : (this.isEn ? 'Waiting to trigger' : '等待触发')
        if (status === 'EXECUTING') statusClass = 'warning'
      } else if (status === 'CANCELED' || status === 'CANCELLED') statusText = this.isEn ? 'Canceled' : '已取消'
      else if (status === 'FAILED') {
        statusText = this.isEn ? 'Trade failed' : '交易失败'
        statusClass = 'down'
      } else if (status === 'EXPIRED') statusText = this.isEn ? 'Expired' : '已过期'
      else {
        statusText = this.isEn ? 'Completed' : '已完成'
        statusClass = 'up'
      }
      return {
        id: o.id,
        raw: o,
        chain: o.chain,
        buy,
        market,
        history,
        open,
        symbol: tradeToken.symbol || (buy ? tokenOut.symbol : tokenIn.symbol) || '--',
        logo: tradeToken.logo_url || tradeToken.logo || '',
        time: fullTime(o.created_at),
        price: priceText(primary),
        mcap: moneyText(mcap),
        showTrigger: !open && !market && Number(o.trigger_price) > 0,
        trigger: priceText(o.trigger_price),
        input: inputAmount === '' ? '--' : `${formatNumber(inputAmount, 6)} ${tokenIn.symbol || ''}`.trim(),
        inputUsd: inputUsdRaw !== '' && inputUsdRaw !== null && inputUsdRaw !== undefined && Number.isFinite(Number(inputUsdRaw)) ? ` (≈${formatAmount(inputUsdRaw)})` : '',
        output: outputAmount === '' ? '--' : `${formatNumber(outputAmount, outputAmount === '0.00' ? 2 : 6)} ${tokenOut.symbol || ''}`.trim(),
        cancelable: !history && (status === 'PENDING' || status === 'TRIGGERED'),
        statusText,
        statusClass
      }
    },
    openOrder(o) {
      this.$router.push({ path: `/trade/order/${o.id}` })
    },
    shareUrl() {
      const h = this.shareHolding
      if (!h) return window.location.href
      return `${window.location.origin}${window.location.pathname}#/token/${h.chain}/${h.address}`
    },
    async copyShare() {
      const ok = await copyText(this.shareUrl())
      showToast(ok ? (this.isEn ? 'Copied' : '已复制') : (this.isEn ? 'Copy failed' : '复制失败'))
    },
    async shareLink() {
      const url = this.shareUrl()
      if (navigator.share) {
        try {
          await navigator.share({ url, title: this.shareHolding && this.shareHolding.symbol })
        } catch (e) {
          // cancelled
        }
        return
      }
      this.copyShare()
    },
    pnlClass(h) {
      const n = Number(h.unrealized_pnl)
      if (!Number.isFinite(n) || n === 0) return ''
      return n > 0 ? 'up' : 'down'
    },
    tabLabel(t) {
      const base = this.isEn ? t.labelEn : t.labelZh
      if (t.key === 'holdings' && this.tab === 'holdings' && this.visibleHoldings.length > 0) return `${base}(${this.visibleHoldings.length})`
      if (t.key === 'open' && this.tab === 'open' && this.orderCards.length > 0) return `${base}(${this.orderCards.length})`
      return base
    },
    onLogoError(e) {
      if (e.target.src !== placeholder) e.target.src = placeholder
    },
    switchTab(key) {
      if (this.tab === key) return
      this.tab = key
      this.list = []
      this.load()
    },
    async load() {
      this.loggedIn = !!getToken()
      if (!this.loggedIn) {
        this.list = []
        this.holdings = []
        return
      }
      const seq = ++this.seq
      this.loading = true
      try {
        if (this.tab === 'holdings') {
          const res = await getPositions({ silent: true })
          if (seq !== this.seq) return
          this.holdings = flattenPositions((res && res.ok && res.data) || {})
        } else {
          const tab = ORDER_TABS.find((t) => t.key === this.tab)
          const params = { status: tab.status.join(','), offset: 0, limit: 100 }
          if (this.onlyCurrent && this.token) params.token = this.token
          const res = await getTradeOrders(params, { silent: true })
          if (seq !== this.seq) return
          this.list = (res && res.ok && res.data && res.data.list) || []
        }
      } catch (e) {
        if (seq === this.seq) {
          this.list = []
          if (this.tab === 'holdings') this.holdings = []
        }
      } finally {
        if (seq === this.seq) this.loading = false
      }
    },
    onSelectHolding(h) {
      if (!h || !h.chain || !h.address) return
      this.$emit('select-pair', {
        chain: h.chain,
        address: h.address,
        symbol: h.symbol,
        name: h.name,
        logo: h.logo_url,
        decimals: h.decimals
      })
    },
    resolveOutputMint(holding) {
      const assets = quoteAssetsFor(holding.chain, this.natives, holding.address)
      const want = String(this.paySymbol || '').toUpperCase()
      const hit = assets.find((a) => String(a.symbol || '').toUpperCase() === want) || assets[0]
      return (hit && hit.address) || ''
    },
    openTpsl(h) {
      this.tpslHolding = h
      this.tpslOutputMint = this.resolveOutputMint(h)
      this.tpslOpen = true
    },
    async sellAll(h) {
      if (!h || !h.wallet_address) {
        showToast(this.$t('trade.noWallet'))
        return
      }
      const outputMint = this.resolveOutputMint(h)
      if (!outputMint) {
        showToast(this.isEn ? 'Quote mint unavailable' : '报价币不可用')
        return
      }
      try {
        await showConfirmDialog({
          title: this.isEn ? 'Sell all' : '全部卖出',
          message: this.isEn
            ? `Market sell ${h.amount} ${h.symbol || ''}?`
            : `市价卖出全部 ${h.amount} ${h.symbol || ''}？`
        })
      } catch (e) {
        return
      }
      await this.executeSellAll(h, outputMint)
    },
    async executeSellAll(h, outputMint, secAuth = null) {
      this.sellingKey = h.key
      const payload = {
        chain: h.chain,
        type: ORDER_TYPE.SELL_MARKET,
        from: h.wallet_address,
        input_mint: h.address,
        output_mint: outputMint,
        input_amount: String(h.amount),
        trigger_price: h.last_price_usd || '0',
        preset: this.preset,
        sell_all: true
      }
      if (secAuth && secAuth.security_password) payload.security_password = secAuth.security_password
      try {
        const res = await createTradeOrder(payload, { silent: true })
        if (res && res.ok) {
          expectOrder(orderIdFromResponse(res.data))
          showToast(this.isEn ? 'Order submitted' : '下单成功')
          this.onHoldingActionDone()
        } else {
          this.onSellError(res && res.error, payload)
        }
      } catch (e) {
        const bodyErr = e && e.response && e.response.data && e.response.data.error
        if (bodyErr) this.onSellError(bodyErr, payload)
        else showToast(this.$t('common.networkError'))
      } finally {
        this.sellingKey = ''
      }
    },
    onSellError(err, payload) {
      if (isSecurityStepUp(err) || isSecurityPasswordFailure(err)) {
        this.pendingSell = payload
        this.secOpen = true
        if (isSecurityPasswordFailure(err)) {
          showToast((err && (err.message || err.reason)) || (this.isEn ? 'Security password incorrect' : '安全密码错误'))
        }
        return
      }
      showToast((err && (err.message || err.reason)) || this.$t('trade.orderFailed'))
    },
    onSecurityConfirm(password) {
      this.secOpen = false
      const payload = this.pendingSell
      this.pendingSell = null
      if (!payload) return
      const h = this.holdings.find(
        (row) => row.address === payload.input_mint && row.chain === payload.chain && row.wallet_address === payload.from
      )
      if (!h) return
      this.executeSellAll(h, payload.output_mint, { security_password: password })
    },
    onHoldingActionDone() {
      this.load()
      this.$emit('changed')
    },
    async cancel(o) {
      if (this.cancelingId) return
      this.cancelingId = o.id
      try {
        const res = await cancelTradeOrder(o.id)
        if (res && res.ok) {
          showToast(this.isEn ? 'Order canceled' : '委托已取消')
          this.load()
          this.$emit('changed')
        }
      } catch (e) {
        // request.js already toasts
      } finally {
        this.cancelingId = ''
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.orders {
  padding-bottom: 40px;
  &__tabs {
    display: flex;
    height: 88px;
    align-items: center;
    padding: 0 16px;
    border-bottom: 1px solid var(--border-gutter);
  }
  &__tab {
    position: relative;
    padding: 0 16px;
    font-size: 28px;
    color: var(--text-tertiary);
    line-height: 88px;
    &.is-active {
      font-weight: 500;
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
  &__filter {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    padding: 24px 32px 0;
    font-size: 24px;
    color: var(--text-tertiary);
    cursor: pointer;
  }
  &__check {
    width: 24px;
    height: 24px;
    display: block;
  }
  &__state {
    display: flex;
    justify-content: center;
    padding: 80px 0;
    font-size: 24px;
    color: var(--text-tertiary);
    &.empty {
      flex-direction: column;
      align-items: center;
      gap: 32px;
      padding: 48px 0;
    }
  }
  &__empty-art {
    position: relative;
    width: 160px;
    height: 160px;
    img:first-child {
      position: absolute;
      left: 32px;
      top: 27px;
      width: 96px;
      height: 106px;
      transform: rotate(-90deg) scaleY(-1);
    }
    .badge {
      position: absolute;
      left: 20px;
      top: 18px;
      width: 43.6px;
      height: 43.6px;
    }
  }
  &__skeleton {
    display: flex;
    flex-direction: column;
    gap: 24px;
    padding: 24px 32px 48px;
    i {
      height: 144px;
      border-radius: 16px;
      background: var(--bg-secondary, #1e1e1e);
      animation: pulse 1.2s ease-in-out infinite;
      &.first {
        height: 240px;
      }
    }
  }
}

@keyframes pulse {
  50% {
    opacity: 0.55;
  }
}

.list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 72px;
  padding: 0 32px;
  font-size: 24px;
  color: var(--text-tertiary);
}

.card {
  display: flex;
  flex-direction: column;
  gap: 32px;
  padding: 32px 0;
  border-bottom: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.06));
  &__top {
    display: flex;
    align-items: center;
    padding: 8px 32px;
  }
  &__avatar {
    position: relative;
    flex-shrink: 0;
    width: 64px;
    height: 64px;
    margin-right: 16px;
    &--sm {
      width: 56px;
      height: 56px;
      img:first-child {
        width: 56px;
        height: 56px;
      }
    }
    img:first-child {
      width: 64px;
      height: 64px;
      border-radius: 50%;
      object-fit: cover;
      background: var(--bg-secondary, #1e1e1e);
    }
  }
  &__chain {
    position: absolute;
    right: -2px;
    bottom: -2px;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    border: 2px solid #111;
  }
  &__name {
    flex: 1;
    min-width: 0;
  }
  &__sym {
    font-size: 28px;
    font-weight: 600;
    line-height: 40px;
    color: var(--text-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__sub {
    margin-top: 8px;
    font-size: 22px;
    line-height: 30px;
    color: var(--text-tertiary);
  }
  &__tags {
    display: flex;
    gap: 8px;
    margin-top: 8px;
    i {
      padding: 4px 8px;
      border-radius: 8px;
      font-style: normal;
      font-size: 20px;
      line-height: 28px;
      &.buy {
        color: #03c376;
        background: rgba(3, 195, 118, 0.14);
      }
      &.sell {
        color: #fa5151;
        background: rgba(250, 81, 81, 0.14);
      }
    }
  }
  &__right {
    text-align: right;
    margin-left: 8px;
  }
  &__value {
    font-size: 28px;
    font-weight: 600;
    line-height: 40px;
    color: var(--text-primary);
    white-space: nowrap;
    em {
      margin-left: 4px;
      font-style: normal;
      font-size: 22px;
      font-weight: 400;
      color: var(--text-tertiary);
    }
  }
  &__pnl {
    margin-top: 8px;
    font-size: 22px;
    line-height: 30px;
    color: var(--text-primary);
  }
  &__share {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-left: 8px;
    padding: 12px;
    border: 0;
    border-radius: 16px;
    background: var(--bg-secondary, #1e1e1e);
    img {
      width: 28px;
      height: 28px;
    }
  }
  &__status {
    margin-left: 16px;
    font-size: 24px;
    line-height: 32px;
    color: var(--text-tertiary);
    white-space: nowrap;
    &.warning {
      color: #f5a623;
    }
  }
  &__rows {
    display: flex;
    flex-direction: column;
    gap: 24px;
    padding: 0 32px;
    &--compact {
      gap: 16px;
      .card__row {
        font-size: 22px;
        line-height: 30px;
        b {
          font-weight: 500;
        }
      }
    }
  }
  &__row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 24px;
    font-size: 24px;
    line-height: 32px;
    span {
      color: var(--text-tertiary);
      flex-shrink: 0;
    }
    b {
      font-weight: 400;
      color: var(--text-primary);
      text-align: right;
      word-break: break-all;
      em {
        margin-left: 4px;
        font-style: normal;
        color: var(--text-tertiary);
      }
    }
  }
  &__actions {
    display: flex;
    gap: 24px;
    padding: 0 32px;
    button {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 12px 24px;
      min-height: 56px;
      border: 0;
      border-radius: 999px;
      background: var(--bg-secondary, #1e1e1e);
      font-size: 24px;
      font-weight: 500;
      line-height: 32px;
      color: var(--text-primary);
      &:disabled {
        opacity: 0.6;
      }
    }
  }
}

.order-block {
  cursor: pointer;
}

.up {
  color: #03c376 !important;
}
.down {
  color: #fa5151 !important;
}

.pnl-share {
  background: #111 !important;
  padding: 0 48px calc(40px + env(safe-area-inset-bottom));
  box-sizing: border-box;
  .sheet-handle {
    width: 72px;
    height: 8px;
    margin: 16px auto 24px;
    border-radius: 8px;
    background: #3a3a3a;
  }
  h3 {
    margin: 0 0 24px;
    text-align: center;
    font-size: 32px;
    font-weight: 600;
    color: #fff;
  }
  &__card {
    border-radius: 24px;
    padding: 60px 48px 48px;
    background: linear-gradient(140deg, #211f1e 6%, #242424 18%, #272726 34%, #282828 53%, #000 77%, #0c0a0a 96%);
  }
  &__token {
    display: flex;
    align-items: center;
    gap: 24px;
    font-size: 28px;
    font-weight: 500;
    color: #fff;
    img {
      width: 80px;
      height: 80px;
      border-radius: 50%;
    }
  }
  &__pct {
    margin: 48px 0 24px;
    font-size: 56px;
    font-weight: 600;
    color: #fff;
  }
  &__line {
    display: flex;
    justify-content: space-between;
    margin-top: 20px;
    font-size: 24px;
    color: #8c8c8c;
    b {
      color: #fff;
      font-weight: 500;
    }
  }
  &__actions {
    display: flex;
    gap: 24px;
    margin-top: 48px;
    button {
      flex: 1;
      height: 88px;
      border: 0;
      border-radius: 999px;
      background: #1e1e1e;
      color: #fff;
      font-size: 28px;
      font-weight: 500;
      &.primary {
        background: #03c376;
        color: #111;
      }
    }
  }
}
</style>
