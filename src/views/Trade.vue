<template>
  <div class="page-trade">
    <nav class="trade-tabs">
      <button
        v-for="t in topTabs"
        :key="t.key"
        type="button"
        class="trade-tabs__item"
        :class="{ 'is-active': topTab === t.key }"
        @click="setTopTab(t.key)"
      >
        {{ t.label }}
      </button>
      <button
        v-if="topTab === 'swap'"
        type="button"
        class="trade-tabs__history"
        :aria-label="isEn ? 'Swap history' : '闪兑记录'"
        @click="openSwapHistory"
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8">
          <circle cx="12" cy="12" r="8" />
          <path d="M12 8v4l3 2" />
        </svg>
      </button>
    </nav>

    <div v-if="topTab === 'perp'" class="trade-empty">
      <p>{{ isEn ? 'Perpetuals are available in the App' : '合约交易请在 App 中使用' }}</p>
      <button type="button" class="trade-empty__btn" @click="openApp">{{ isEn ? 'Open App' : '打开 App' }}</button>
    </div>

    <swap-panel v-else-if="topTab === 'swap'" @submitted="onSwapSubmitted" />

    <template v-else>
    <!-- Token bar (Flutter _TokenBar) -->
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
          <span>{{ modeLabel }}</span>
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

        <div v-if="orderMode === 'oneClick'" class="pct">
          <span
            v-for="(slot, i) in oneClickSlots"
            :key="`${slot}-${i}`"
            class="pct__chip"
            :class="{ 'is-active': slotIndex === i }"
            @click="applySlot(i)"
          >
            {{ slot }}
          </span>
        </div>
        <div v-else class="pct">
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

        <div v-if="isBuy" class="tpsl">
          <label class="tpsl__toggle">
            <input v-model="tpslEnabled" type="checkbox" />
            <span>{{ isEn ? 'TP/SL' : '止盈止损' }}</span>
          </label>
          <div v-if="tpslEnabled" class="tpsl__modes">
            <span class="tpsl__chip" :class="{ 'is-active': tpslMode === 'doubleOut' }" @click="tpslMode = 'doubleOut'">
              {{ isEn ? '2x sell half' : '翻倍出本' }}
            </span>
            <span class="tpsl__chip" :class="{ 'is-active': tpslMode === 'custom' }" @click="tpslMode = 'custom'">
              {{ isEn ? 'Custom' : '自定义' }}
            </span>
          </div>
          <div v-if="tpslEnabled && tpslMode === 'custom'" class="tpsl__rules">
            <div v-for="(rule, i) in tpslRules" :key="i" class="tpsl__rule">
              <span class="tpsl__chip" :class="{ 'is-active': rule.kind === 'tp' }" @click="rule.kind = 'tp'">{{ isEn ? 'TP' : '止盈' }}</span>
              <span class="tpsl__chip" :class="{ 'is-active': rule.kind === 'sl' }" @click="rule.kind = 'sl'">{{ isEn ? 'SL' : '止损' }}</span>
              <input v-model="rule.trigger" class="tpsl__input" type="text" inputmode="decimal" :placeholder="isEn ? 'Trigger %' : '触发 %'" />
              <input v-model="rule.sell" class="tpsl__input" type="text" inputmode="decimal" :placeholder="isEn ? 'Sell %' : '卖出 %'" />
              <span class="tpsl__remove" @click="tpslRules.splice(i, 1)">×</span>
            </div>
            <span class="tpsl__add" @click="tpslRules.push({ kind: 'tp', trigger: '', sell: '' })">{{ isEn ? 'Add rule' : '添加规则' }}</span>
          </div>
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
          <template v-else-if="!loggedIn">{{ $t('trade.loginAction') }}</template>
          <template v-else>{{ isBuy ? $t('trade.buy') : $t('trade.sell') }} {{ token.symbol || '' }}</template>
        </button>

        <div class="preset" @click="presetOpen = true">
          <span class="preset__chip">{{ presetName || 'P1' }}</span>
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

    <div class="spot__divider" />
    <trade-order-list
      ref="orders"
      :token="address"
      :chain="chain"
      :natives="natives"
      :pay-symbol="paySymbol"
      :preset-name="presetName"
      :trade-setting="tradeSetting"
      @select-pair="onPairSelect"
      @changed="loadAccount"
    />
    </template>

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
import SwapPanel from '@/components/trade/SwapPanel.vue'
import SecurityPasswordSheet from '@/components/common/SecurityPasswordSheet.vue'
import { openAstraCoreApp } from '@/utils/openApp'
import { getTokenDetail, getTokenTransactions } from '@/api/token'
import { createTradeOrder, getBalances, getGasPrice, getNativeCoinInfo, getTradeQuote, ORDER_TYPE } from '@/api/trade'
import { getToken } from '@/utils/request'
import { goLogin } from '@/utils/loginRedirect'
import { chainIcon } from '@/utils/chain'
import { formatAmount, formatPrice, formatSignedPercent, trendOf } from '@/utils/format'
import { priceTopicOf, transactionTopicOf, windowSlot } from '@/utils/tokenRealtime'
import wsClient from '@/utils/ws'
import {
  DEFAULT_PAIR,
  DEFAULT_SLIPPAGE_BPS,
  amountExceedsAvailable,
  amountMeetsMinUnit,
  balanceOf,
  buildFollowUpOrders,
  buyGasBlock,
  compareDecimal,
  displayAmount,
  forgetGasReserve,
  fromBaseUnits,
  gasBlockMessage,
  gasReserveOf,
  indexBalances,
  isSameTradeAsset,
  isSecurityPasswordFailure,
  isSecurityStepUp,
  limitOrderCondition,
  loadTradeSetting,
  loadWallets,
  nativeBalanceOf,
  oneClickBuySlots,
  oneClickSellSlots,
  percentOf,
  platformFeeBps,
  quoteAssetsFor,
  quoteOutDecimals,
  recordGasFromError,
  recordGasReserve,
  resolveOrderPreset,
  sanitizeAmount,
  sellSlotPercent,
  spendableAfterGas,
  toBaseUnits,
  tpslRulesIssue,
  visibleSlippageBps,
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
const QUOTE_TTL_MS = 30000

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
    SwapPanel,
    SecurityPasswordSheet,
    [ActionSheet.name]: ActionSheet
  },
  data() {
    const saved = readSavedPair()
    const tab = this.$route.query.tab
    return {
      placeholder,
      percents: PERCENTS,
      tapeRows: TAPE_ROWS_DEFAULT,
      topTab: tab === 'swap' || tab === 'perp' ? tab : 'spot',
      chain: (saved && saved.chain) || DEFAULT_PAIR.chain,
      address: (saved && saved.address) || DEFAULT_PAIR.address,
      detail: null,
      livePrice: null,
      natives: [],
      payIndex: 0,
      isBuy: true,
      orderMode: 'oneClick',
      limitPrice: '',
      amount: '',
      percent: null,
      sellAll: false,
      slotIndex: 0,
      quote: null,
      quoteAt: 0,
      quoteFor: '',
      quoting: false,
      quoteError: '',
      wallets: [],
      balances: null,
      balancesFailed: false,
      tradeSetting: null,
      tpslEnabled: false,
      tpslMode: 'doubleOut',
      tpslRules: [{ kind: 'tp', trigger: '', sell: '' }],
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
      pollTimer: null,
      loggedIn: !!getToken()
    }
  },
  computed: {
    isEn() {
      return this.$i18n.locale === 'en'
    },
    topTabs() {
      return [
        { key: 'spot', label: this.isEn ? 'Spot' : '现货' },
        { key: 'perp', label: this.isEn ? 'Perps' : '合约' },
        { key: 'swap', label: this.isEn ? 'Swap' : '跨链·闪兑' }
      ]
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
    modeLabel() {
      if (this.orderMode === 'limit') return this.isEn ? 'Limit Order' : '限价单'
      if (this.orderMode === 'market') return this.isEn ? 'Market Order' : '市价单'
      return this.isBuy ? (this.isEn ? 'One-click Buy' : '一键买入') : (this.isEn ? 'One-click Sell' : '一键卖出')
    },
    modeActions() {
      return [
        {
          name: this.isBuy ? (this.isEn ? 'One-click Buy' : '一键买入') : (this.isEn ? 'One-click Sell' : '一键卖出'),
          value: 'oneClick',
          color: this.orderMode === 'oneClick' ? '#03C376' : undefined
        },
        { name: this.isEn ? 'Market Order' : '市价单', value: 'market', color: this.orderMode === 'market' ? '#03C376' : undefined },
        { name: this.isEn ? 'Limit Order' : '限价单', value: 'limit', color: this.orderMode === 'limit' ? '#03C376' : undefined }
      ]
    },
    oneClickSlots() {
      if (this.isBuy) return oneClickBuySlots(this.paySymbol, this.tradeSetting && this.tradeSetting.slots)
      return oneClickSellSlots(this.tradeSetting && this.tradeSetting.sellSlots)
    },
    presetName() {
      return resolveOrderPreset(this.tradeSetting)
    },
    quoteInputKey() {
      return [this.chain, this.address, this.isBuy, this.payAsset && this.payAsset.address, this.amount, this.presetName].join('|')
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
      if (this.tradeSetting && this.tradeSetting.slippageBps > 0) return this.tradeSetting.slippageBps
      if (this.customSlippageBps) return this.customSlippageBps
      return this.quote && has(this.quote.slippage_bps) ? Number(this.quote.slippage_bps) : DEFAULT_SLIPPAGE_BPS
    },
    slippageText() {
      if (this.tradeSetting && this.tradeSetting.autoSlippage) return this.isEn ? 'Auto' : '自动'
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
        const decimals = quoteOutDecimals({
          isBuy: this.isBuy,
          pairDecimals: this.token.decimals,
          receiveDecimals: this.payAsset ? this.payAsset.decimals : 0,
          quoteDecimals: Number(q.token_out_decimals)
        })
        const out = fromBaseUnits(q.estimated_amount_out, decimals)
        const min = fromBaseUnits(q.amount_out_min, decimals)
        return { out: Number(out), min: Number(min), usd: Number(q.usd_amount) }
      }
      return this.localEstimate
    },
    estimateText() {
      return this.estimate ? `${displayAmount(this.estimate.out)} ${this.outSymbol}` : `-- ${this.outSymbol}`
    },
    availableRaw() {
      if (!this.balances || !this.inAsset) return null
      return balanceOf(this.balances, this.inAsset)
    },
    spendableRaw() {
      if (this.availableRaw === null) return null
      if (!(this.isBuy && this.payAsset && this.payAsset.native)) return this.availableRaw
      const reserve = gasReserveOf(this.chain, this.presetName)
      if (!reserve) return this.availableRaw
      const spendable = spendableAfterGas(this.availableRaw, reserve)
      return compareDecimal(spendable, '0') > 0 ? spendable : this.availableRaw
    },
    availableText() {
      if (!getToken()) return `-- ${this.inSymbol}`
      return this.availableRaw !== null ? `${displayAmount(this.availableRaw)} ${this.inSymbol}` : `-- ${this.inSymbol}`
    },
    stats() {
      const d = this.detail || {}
      return [
        { label: this.$t('trade.mcap'), value: formatAmount(d.market_cap) },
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
    this.loggedIn = !!getToken()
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
      if (q.tab === 'swap' || q.tab === 'perp' || q.tab === 'spot') this.topTab = q.tab
      const nextChain = q.chain ? String(q.chain).toLowerCase() : this.chain
      const nextAddr = q.address ? String(q.address) : this.address
      if (q.side === 'buy') this.isBuy = true
      else if (q.side === 'sell') this.isBuy = false

      const changed = nextChain !== this.chain || nextAddr !== this.address
      if (changed || initial) {
        this.chain = nextChain
        this.address = nextAddr
        savePair(this.chain, this.address)
        if (this.topTab === 'spot') this.resetPair()
      }
    },
    setTopTab(key) {
      if (this.topTab === key) return
      this.topTab = key
      const query = { ...this.$route.query, tab: key }
      if (key !== 'spot') {
        delete query.chain
        delete query.address
        delete query.side
      } else {
        query.chain = this.chain
        query.address = this.address
      }
      this.$router.replace({ path: '/trade', query }).catch(() => {})
      if (key === 'spot') {
        this.$nextTick(() => {
          this.resetPair()
          if (this.$refs.orders) this.$refs.orders.load()
        })
      }
    },
    openSwapHistory() {
      if (!getToken()) {
        goLogin(this.$router, '/history?type=swap')
        return
      }
      this.$router.push({ path: '/history', query: { type: 'swap' } })
    },
    openApp() {
      openAstraCoreApp()
    },
    onSwapSubmitted() {
      // history icon remains available; balances refresh inside SwapPanel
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
      this.slotIndex = 0
      this.quote = null
      this.quoteAt = 0
      this.quoteFor = ''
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
      this.topTab = 'spot'
      this.$router.replace({
        path: '/trade',
        query: { tab: 'spot', chain: t.chain, address: t.address }
      })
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
        this.balancesFailed = false
        this.tradeSetting = null
        return
      }
      try {
        const chain = this.chain
        const [wallets, res] = await Promise.all([loadWallets(), getBalances({ silent: true })])
        this.wallets = wallets
        if (chain !== this.chain) return
        const from = walletFor(wallets, chain)
        this.tradeSetting = await loadTradeSetting(chain, from)
        if (res && res.ok && res.data) {
          this.balances = indexBalances(res.data, chain, from)
          this.balancesFailed = false
        } else {
          this.balancesFailed = true
        }
      } catch (e) {
        this.balancesFailed = true
      }
    },
    setSide(buy) {
      if (this.isBuy === buy) return
      this.isBuy = buy
      this.amount = ''
      this.percent = null
      this.sellAll = false
      this.slotIndex = 0
      this.quote = null
      this.quoteError = ''
      if (!buy) this.tpslEnabled = false
    },
    onModeSelect(item) {
      this.orderMode = item.value
      this.modeSheet = false
      this.amount = ''
      this.percent = null
      this.sellAll = false
      this.slotIndex = 0
      if (this.orderMode === 'limit') {
        this.limitPrice = ''
        this.quote = null
      } else {
        this.scheduleQuote()
      }
    },
    onPaySelect(item, index) {
      this.payIndex = index
      this.paySheet = false
      this.percent = null
      this.slotIndex = 0
      this.quote = null
      this.scheduleQuote()
    },
    onLimitPrice(e) {
      this.limitPrice = sanitizeAmount(e.target.value, 12)
      e.target.value = this.limitPrice
    },
    onAmount(e) {
      this.amount = sanitizeAmount(e.target.value, this.inDecimals)
      e.target.value = this.amount
      this.percent = null
      this.sellAll = false
      this.slotIndex = -1
      this.scheduleQuote()
    },
    spendBase() {
      return this.spendableRaw !== null ? this.spendableRaw : this.availableRaw
    },
    applyPercent(p) {
      if (!getToken()) {
        goLogin(this.$router, this.$route.fullPath)
        return
      }
      const base = this.spendBase()
      if (!(compareDecimal(base || '0', '0') > 0)) {
        showToast(this.isEn ? 'Insufficient balance' : '可用余额不足')
        return
      }
      this.percent = p
      this.sellAll = !this.isBuy && p === 100
      const val = p === 100 ? String(base) : percentOf(base, p, this.inDecimals)
      this.amount = sanitizeAmount(String(val), this.inDecimals)
      this.scheduleQuote()
    },
    applySlot(index) {
      if (!getToken()) {
        goLogin(this.$router, this.$route.fullPath)
        return
      }
      this.slotIndex = index
      const slot = this.oneClickSlots[index]
      if (this.isBuy) {
        this.sellAll = false
        this.percent = null
        this.amount = sanitizeAmount(String(slot || ''), this.inDecimals)
      } else {
        const pct = sellSlotPercent(slot)
        const base = this.availableRaw
        if (!(compareDecimal(base || '0', '0') > 0)) {
          showToast(this.isEn ? 'Insufficient balance' : '可用余额不足')
          return
        }
        this.percent = pct
        this.sellAll = pct >= 100
        this.amount = pct >= 100 ? String(base) : percentOf(base, pct, this.inDecimals)
      }
      this.scheduleQuote()
    },
    nativeSpendable() {
      if (!this.inAsset || !this.inAsset.native || !has(this.gasReserve) || this.availableRaw === null) return null
      const left = spendableAfterGas(this.availableRaw, this.gasReserve)
      return compareDecimal(left, '0') > 0 ? left : null
    },
    scheduleQuote() {
      clearTimeout(this.quoteTimer)
      this.quote = null
      this.quoteAt = 0
      this.quoteFor = ''
      this.quoteError = ''
      if (this.orderMode === 'limit') return
      if (!getToken() || !(this.amountNum > 0) || !this.inAsset || !this.outAsset) return
      if (isSameTradeAsset(this.chain, this.inAsset.address, this.outAsset.address)) return
      this.quoteTimer = setTimeout(() => this.fetchQuote(), QUOTE_DEBOUNCE_MS)
    },
    async fetchQuote() {
      const seq = ++this.quoteSeq
      const amountIn = toBaseUnits(this.amount, this.inDecimals)
      if (!amountIn || amountIn === '0') return false
      const payer = walletFor(this.wallets.length ? this.wallets : await loadWallets(), this.chain)
      if (seq !== this.quoteSeq || !payer || !this.inAsset || !this.outAsset) return false
      const key = this.quoteInputKey
      this.quoting = true
      try {
        const params = {
          chain: this.chain,
          type: this.isBuy ? ORDER_TYPE.BUY_LIMIT : ORDER_TYPE.SELL_LIMIT,
          payer,
          token_in: this.inAsset.address,
          token_out: this.outAsset.address,
          amount_in: amountIn
        }
        if (this.tradeSetting && this.tradeSetting.slippageBps > 0) params.slippage_bps = this.tradeSetting.slippageBps
        if (this.tradeSetting) params.priority_fee = this.tradeSetting.priorityFee
        if (this.presetName) params.preset = this.presetName
        const res = await getTradeQuote(params, { silent: true })
        if (seq !== this.quoteSeq) return false
        if (res && res.ok && res.data) {
          if (this.inAsset && this.inAsset.native && has(res.data.gas_reserve)) {
            this.gasReserve = res.data.gas_reserve
            // first「全部」before any reserve was known: shrink to balance − gas_reserve and quote again
            const spendable = this.nativeSpendable()
            if (this.percent === 100 && spendable !== null && compareDecimal(this.amount || '0', spendable) > 0) {
              this.amount = sanitizeAmount(spendable, this.inDecimals)
              this.scheduleQuote()
              return
            }
          }
          this.quote = res.data
          this.quoteAt = Date.now()
          this.quoteFor = key
          this.quoteError = ''
          if (this.isBuy && res.data.gas_reserve) recordGasReserve(this.chain, res.data.gas_reserve, this.presetName)
          return true
        }
        this.quoteError = (res && res.error && res.error.message) || 'quote failed'
        return false
      } catch (e) {
        const bodyErr = e && e.response && e.response.data && e.response.data.error
        if (seq === this.quoteSeq) this.quoteError = (bodyErr && bodyErr.message) || 'quote failed'
        return false
      } finally {
        if (seq === this.quoteSeq) this.quoting = false
      }
    },
    quoteIsFresh() {
      return !!(this.quote && this.quoteFor === this.quoteInputKey && Date.now() - this.quoteAt <= QUOTE_TTL_MS)
    },
    async onPresetSaved(preset) {
      if (preset && preset.slippage_bps) this.customSlippageBps = Number(preset.slippage_bps)
      else if (preset && preset.slippage) this.customSlippageBps = Math.round(Number(preset.slippage) * 100)
      forgetGasReserve(this.chain)
      this.gasReserve = ''
      const from = walletFor(this.wallets, this.chain)
      this.tradeSetting = await loadTradeSetting(this.chain, from)
      this.scheduleQuote()
    },
    async submit(secAuth = null) {
      if (this.submitting) return
      this.loggedIn = !!getToken()
      if (!this.loggedIn) {
        goLogin(this.$router, this.$route.fullPath)
        return
      }
      this.submitting = true
      try {
        if (!(this.amountNum > 0) || compareDecimal(this.amount || '0', '0') <= 0) {
          showToast(this.isEn ? 'Please enter amount' : '请输入数量')
          return
        }
        if (!amountMeetsMinUnit(this.amount, this.inDecimals)) {
          showToast(this.isEn ? 'Amount is below the minimum unit' : '数量低于最小精度')
          return
        }
        if (this.orderMode === 'limit' && !(compareDecimal(this.limitPrice || '0', '0') > 0)) {
          showToast(this.isEn ? 'Please enter target price' : '请输入目标价格')
          return
        }
        if (!this.inAsset || !this.outAsset || isSameTradeAsset(this.chain, this.inAsset.address, this.outAsset.address)) {
          showToast(this.isEn ? 'Cannot trade the same asset' : '支付币与收到币不能相同')
          return
        }
        if (this.tpslEnabled && this.isBuy && this.tpslMode === 'custom') {
          const issue = tpslRulesIssue(this.tpslRules)
          if (issue) {
            showToast(this.isEn ? 'Check take-profit / stop-loss rules' : '请检查止盈止损规则')
            return
          }
        }
        if (this.balances === null || this.balancesFailed) {
          await this.loadAccount()
        }
        if (this.balances === null) {
          showToast(this.isEn ? 'Balance unavailable, please retry' : '余额暂不可用，请重试')
          return
        }
        const available = this.isBuy && this.payAsset && this.payAsset.native && gasReserveOf(this.chain, this.presetName)
          ? spendableAfterGas(this.availableRaw || '0', gasReserveOf(this.chain, this.presetName))
          : (this.availableRaw || '0')
        const compareAgainst = this.isBuy && this.payAsset && this.payAsset.native ? available : (this.availableRaw || '0')
        if (amountExceedsAvailable(this.amount, compareAgainst, this.inDecimals)) {
          showToast(this.isEn ? 'Insufficient balance' : '可用余额不足')
          return
        }
        const from = walletFor(this.wallets.length ? this.wallets : await loadWallets(), this.chain)
        if (!from) {
          showToast(this.isEn ? 'Wallet not found for this chain' : '未找到当前链钱包')
          return
        }
        if (this.orderMode !== 'limit') {
          if (this.quoting) {
            showToast(this.isEn ? 'Quoting, please wait' : '询价中，请稍候')
            return
          }
          if (!this.quoteIsFresh()) {
            const ok = await this.fetchQuote()
            if (!ok || !this.quoteIsFresh()) {
              showToast(this.isEn ? 'Quote expired, please retry' : '报价已失效，请重试')
              return
            }
          }
        }
        if (this.isBuy) {
          const blocked = buyGasBlock({
            payIsNative: !!(this.payAsset && this.payAsset.native),
            inputAmount: this.amount,
            nativeBalance: nativeBalanceOf(this.balances, this.payAssets, this.chain),
            gasReserve: gasReserveOf(this.chain, this.presetName),
            nativeSymbol: (this.payAssets.find((a) => a.native) || {}).symbol || ''
          })
          if (blocked) {
            showToast(gasBlockMessage(blocked, this.isEn))
            return
          }
        }

        if (!secAuth) {
          const sideText = this.isBuy ? this.$t('trade.buy') : this.$t('trade.sell')
          const modeText =
            this.orderMode === 'limit'
              ? (this.isEn ? 'Limit' : '限价')
              : this.orderMode === 'oneClick'
                ? (this.isEn ? 'One-click' : '一键')
                : (this.isEn ? 'Market' : '市价')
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

        const isLimit = this.orderMode === 'limit'
        const type = isLimit
          ? this.isBuy
            ? ORDER_TYPE.BUY_LIMIT
            : ORDER_TYPE.SELL_LIMIT
          : this.isBuy
            ? ORDER_TYPE.BUY_MARKET
            : ORDER_TYPE.SELL_MARKET

        const payload = {
          chain: this.chain,
          type,
          from,
          input_mint: this.inAsset.address,
          output_mint: this.outAsset.address,
          input_amount: this.amount,
          trigger_price: String(isLimit ? this.limitPrice : this.currentPrice || '0'),
          sell_all: this.sellAll
        }
        if (this.presetName) payload.preset = this.presetName
        const slip = visibleSlippageBps(this.tradeSetting)
        if (slip != null) payload.slippage_bps = slip
        if (isLimit) {
          payload.condition = limitOrderCondition(this.limitPrice, this.currentPrice || this.limitPrice)
        }
        const follow = buildFollowUpOrders({
          isBuy: this.isBuy,
          enabled: this.tpslEnabled,
          mode: this.tpslMode,
          rules: this.tpslRules
        })
        if (follow) payload.follow_up_orders = follow
        if (secAuth && secAuth.security_password) payload.security_password = secAuth.security_password
        if (secAuth && secAuth.security_ticket) payload.security_ticket = secAuth.security_ticket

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
            this.onOrderError(res && res.error, secAuth, payload)
          }
        } catch (e) {
          const bodyErr = e && e.response && e.response.data && e.response.data.error
          if (bodyErr) this.onOrderError(bodyErr, secAuth, payload)
          else showToast(this.$t('common.networkError'))
        }
      } finally {
        this.submitting = false
      }
    },
    onOrderError(err, secAuth, payload) {
      recordGasFromError(this.chain, err, this.presetName)
      if (isSecurityStepUp(err) || (secAuth && isSecurityPasswordFailure(err))) {
        this.pendingPayload = payload || true
        this.secOpen = true
        if (secAuth && isSecurityPasswordFailure(err)) {
          showToast((err && (err.message || err.reason)) || (this.isEn ? 'Security password incorrect' : '安全密码错误'))
        }
        return
      }
      if (isSecurityPasswordFailure(err)) {
        this.pendingPayload = payload || true
        this.secOpen = true
        showToast((err && (err.message || err.reason)) || (this.isEn ? 'Security password incorrect' : '安全密码错误'))
        return
      }
      showToast((err && (err.message || err.reason)) || this.$t('common.networkError'))
    },
    onSecurityConfirm(password) {
      this.secOpen = false
      if (this.pendingPayload) {
        this.pendingPayload = null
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

.trade-tabs {
  display: flex;
  align-items: center;
  gap: 28px;
  height: 88px;
  padding: 0 32px;
  border-bottom: 1px solid var(--border-gutter);
  &__item {
    position: relative;
    height: 88px;
    font-size: 28px;
    color: var(--text-tertiary);
    &.is-active {
      font-weight: 600;
      color: var(--text-primary);
      &::after {
        content: '';
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        height: 6px;
        border-radius: 2px;
        background: var(--accent);
      }
    }
  }
  &__history {
    margin-left: auto;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 64px;
    height: 64px;
    border-radius: 50%;
    color: var(--text-secondary);
    &:active {
      background: var(--bg-elevated);
    }
  }
}

.trade-empty {
  padding: 160px 48px;
  text-align: center;
  font-size: 28px;
  color: var(--text-tertiary);
  &__btn {
    margin-top: 28px;
    height: 80px;
    padding: 0 40px;
    border-radius: 40px;
    background: var(--accent);
    font-size: 28px;
    font-weight: 600;
    color: #111;
  }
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

.tpsl {
  margin-top: 16px;
  font-size: 22px;
  color: var(--text-secondary);
  &__toggle {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  &__modes,
  &__rule {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-top: 10px;
  }
  &__chip,
  &__add {
    padding: 6px 12px;
    border-radius: 10px;
    background: var(--bg-card);
    color: var(--text-secondary);
    cursor: pointer;
    &.is-active {
      background: rgba(3, 195, 118, 0.16);
      color: var(--accent);
    }
  }
  &__input {
    width: 110px;
    height: 48px;
    padding: 0 10px;
    border: 0;
    border-radius: 10px;
    background: var(--bg-card);
    color: var(--text-primary);
    font-size: 20px;
  }
  &__remove {
    cursor: pointer;
    color: var(--text-tertiary);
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

</style>
