<template>
  <van-popup
    :show="show"
    position="bottom"
    round
    teleport="body"
    class="quick-sheet"
    @update:show="$emit('update:show', $event)"
    @open="onOpen"
  >
    <i class="quick-sheet__handle" />

    <header class="quick-sheet__head">
      <div class="quick-sheet__avatar">
        <img class="quick-sheet__logo" :src="tokenLogo || placeholder" alt="" @error="onLogoError" />
        <img v-if="chainLogo" class="quick-sheet__chain" :src="chainLogo" alt="" />
      </div>
      <div class="quick-sheet__token">
        <div class="quick-sheet__symbol">{{ token.symbol || '--' }}</div>
        <div class="quick-sheet__addr">{{ addressText }}</div>
      </div>
      <div class="quick-sheet__price">
        <div class="quick-sheet__price-value">{{ priceText }}</div>
        <div class="quick-sheet__price-change" :class="changeTrend">{{ changeText }}</div>
      </div>
      <span class="quick-sheet__preset" @click="presetShow = true">
        {{ slippageText }}
      </span>
      <span class="quick-sheet__close" @click="close">
        <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </span>
    </header>

    <div class="side">
      <span class="side__chip" :class="{ 'is-buy': isBuy }" @click="setSide(true)">{{ $t('trade.buy') }}</span>
      <span class="side__chip" :class="{ 'is-sell': !isBuy }" @click="setSide(false)">{{ $t('trade.sell') }}</span>
    </div>

    <div class="row row--select" @click="paySheet = true">
      <span class="row__label">{{ isBuy ? $t('trade.payWith') : $t('trade.receiveWith') }}</span>
      <span class="row__value">
        {{ paySymbol }}
        <svg class="row__caret" viewBox="0 0 12 12" width="12" height="12" fill="none" aria-hidden="true">
          <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </span>
    </div>

    <div class="amount">
      <input
        :value="amount"
        class="amount__input"
        type="text"
        inputmode="decimal"
        :placeholder="$t('trade.amountPlaceholder')"
        @input="onAmount"
      />
      <span class="amount__suffix">{{ inSymbol }}</span>
    </div>

    <div class="pct">
      <span
        v-for="(slot, i) in quickSlots"
        :key="`${slot}-${i}`"
        class="pct__chip"
        :class="{ 'is-active': slotIndex === i }"
        @click="applySlot(i)"
      >
        {{ isBuy ? slot : slot }}
      </span>
    </div>

    <div v-if="isBuy" class="tpsl" @click="doubleOut = !doubleOut">
      <span class="tpsl__box" :class="{ 'is-on': doubleOut }" />
      <span>{{ $t('trade.doubleOut') }}</span>
    </div>

    <div class="info">
      <div v-if="loggedIn" class="info__row">
        <span class="info__label">{{ $t('trade.available') }}</span>
        <span class="info__value">{{ availableText }}</span>
      </div>
      <div class="info__row">
        <span class="info__label">{{ $t('trade.estReceive') }}</span>
        <span class="info__value is-strong">
          <van-loading v-if="quoting" size="14" color="#8C8C8C" />
          <template v-else>{{ estimateText }}</template>
        </span>
      </div>
      <div class="info__row">
        <span class="info__label">{{ $t('trade.minReceive') }}</span>
        <span class="info__value">{{ minText }}</span>
      </div>
      <div class="info__meta">
        <span>{{ $t('trade.slippage') }} {{ slippageText }}</span>
        <span>{{ $t('trade.fee') }} {{ feeText }}</span>
        <span v-if="gasText">Gas {{ gasText }}</span>
        <span class="info__quote" :class="{ 'is-live': !!quote, 'is-error': !!quoteError }">{{ quoteHint }}</span>
      </div>
    </div>

    <button class="quick-sheet__submit" :class="isBuy ? 'is-buy' : 'is-sell'" :disabled="submitting" @click="submit">
      <van-loading v-if="submitting" size="18" color="#fff" />
      <template v-else>{{ isBuy ? $t('trade.buy') : $t('trade.sell') }} {{ token.symbol }}</template>
    </button>

    <van-action-sheet
      v-model:show="paySheet"
      :actions="payActions"
      :cancel-text="$t('common.cancel')"
      teleport="body"
      :title="isBuy ? $t('trade.payWith') : $t('trade.receiveWith')"
      @select="onPaySelect"
    />

    <trade-preset-sheet
      v-model:show="presetShow"
      :chain="chain"
      :address="currentWallet"
      @saved="onPresetSaved"
    />

    <security-password-sheet
      v-model:show="secPwdShow"
      :loading="submitting"
      @confirm="onSecurityPasswordConfirm"
    />
  </van-popup>
</template>

<script>
import { ActionSheet, showConfirmDialog, showToast } from 'vant'
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import TradePresetSheet from '@/components/trade/TradePresetSheet.vue'
import SecurityPasswordSheet from '@/components/common/SecurityPasswordSheet.vue'
import { createTradeOrder, getGasPrice, getNativeCoinInfo, getTradeQuote, getBalances, ORDER_TYPE } from '@/api/trade'
import { getToken } from '@/utils/request'
import { chainIcon } from '@/utils/chain'
import { formatAmount, formatPrice, formatSignedPercent, shortAddress, trendOf } from '@/utils/format'
import {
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
  visibleSlippageBps,
  walletFor
} from '@/utils/trade'
import { goLogin } from '@/utils/loginRedirect'

const QUOTE_DEBOUNCE_MS = 500
const QUOTE_TTL_MS = 30000
const QUOTE_REFRESH_MS = 20000
const GAS_CHAINS = ['bsc', 'base', 'monad', 'xone', 'xlayer', 'anubis', 'robinhood']

const LOCAL = {
  zh: { quoting: '询价中', noWallet: '未找到该链钱包' },
  en: { quoting: 'Quoting', noWallet: 'No wallet on this chain' }
}

const has = (v) => v !== null && v !== undefined && v !== ''

const PRESET_STORAGE_KEY = 'ac_trade_preset'

const readPreset = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(PRESET_STORAGE_KEY) || 'null')
    if (!raw || typeof raw !== 'object') return { slippage: DEFAULT_SLIPPAGE_BPS / 100, mev: false, priorityFee: 0 }
    return {
      slippage: Number(raw.slippage) > 0 ? Number(raw.slippage) : DEFAULT_SLIPPAGE_BPS / 100,
      mev: Boolean(raw.mev),
      priorityFee: [0, 1, 2].includes(Number(raw.priorityFee)) ? Number(raw.priorityFee) : 0
    }
  } catch (e) {
    return { slippage: DEFAULT_SLIPPAGE_BPS / 100, mev: false, priorityFee: 0 }
  }
}

/** Flutter TokenQuickTradeSheet: market buy / sell of the detail token against the chain's stables / native */
export default {
  name: 'TradeQuickSheet',
  components: { [ActionSheet.name]: ActionSheet, TradePresetSheet, SecurityPasswordSheet },
  props: {
    show: { type: Boolean, default: false },
    chain: { type: String, required: true },
    address: { type: String, required: true },
    /** GET /token/:chain/:address data */
    detail: { type: Object, default: null },
    /** live price from the K-line tick; falls back to detail.last_price_usd */
    price: { type: [String, Number], default: '' },
    side: { type: String, default: 'buy' }
  },
  emits: ['update:show', 'success'],
  data() {
    return {
      placeholder,
      natives: [],
      payIndex: 0,
      isBuy: this.side !== 'sell',
      amount: '',
      percent: null,
      sellAll: false,
      slotIndex: -1,
      doubleOut: false,
      quote: null,
      quoteAt: 0,
      quoteFor: '',
      quoting: false,
      quoteError: '',
      wallets: [],
      balances: null,
      balancesFailed: false,
      tradeSetting: null,
      gasGwei: '',
      paySheet: false,
      presetShow: false,
      secPwdShow: false,
      pendingOrder: null,
      preset: readPreset(),
      submitting: false,
      loggedIn: !!getToken(),
      quoteSeq: 0,
      quoteTimer: null,
      quoteRefreshTimer: null
    }
  },
  computed: {
    token() {
      const d = this.detail || {}
      return {
        symbol: d.symbol || '',
        decimals: has(d.decimals) && Number(d.decimals) > 0 ? Number(d.decimals) : 18,
        price: this.price || d.last_price_usd,
        address: this.address
      }
    },
    tokenLogo() {
      return (this.detail && (this.detail.logo_thumb || this.detail.logo_url)) || ''
    },
    chainLogo() {
      return chainIcon(this.chain)
    },
    addressText() {
      return shortAddress(this.address, 5, 4)
    },
    priceText() {
      return formatPrice(this.token.price)
    },
    change() {
      const d = this.detail || {}
      const w = d.windows && d.windows['24h']
      return w && has(w.price_change) ? w.price_change : d.price_change_24h
    },
    changeText() {
      return has(this.change) ? formatSignedPercent(this.change) : ''
    },
    changeTrend() {
      return trendOf(this.change)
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
    payActions() {
      return this.payAssets.map((a, i) => ({ name: a.symbol, color: i === this.payIndex ? '#03C376' : undefined }))
    },
    inAsset() {
      return this.isBuy ? this.payAsset : this.token
    },
    outAsset() {
      return this.isBuy ? this.token : this.payAsset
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
    presetSlippageBps() {
      if (this.tradeSetting && this.tradeSetting.slippageBps > 0) return this.tradeSetting.slippageBps
      const s = Number(this.preset && this.preset.slippage)
      return s > 0 ? Math.round(s * 100) : DEFAULT_SLIPPAGE_BPS
    },
    slippageBps() {
      return this.quote && has(this.quote.slippage_bps) ? Number(this.quote.slippage_bps) : this.presetSlippageBps
    },
    presetName() {
      return resolveOrderPreset(this.tradeSetting)
    },
    quickSlots() {
      if (this.isBuy) return oneClickBuySlots(this.paySymbol, this.tradeSetting && this.tradeSetting.slots)
      return oneClickSellSlots(this.tradeSetting && this.tradeSetting.sellSlots)
    },
    isEn() {
      return this.$i18n.locale === 'en'
    },
    currentWallet() {
      return walletFor(this.wallets, this.chain) || ''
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
    /** local estimate from USD prices when there is no live quote (guest / quote failed) */
    localEstimate() {
      const inPrice = Number(this.inAsset && this.inAsset.price)
      const outPrice = Number(this.outAsset && this.outAsset.price)
      if (!(this.amountNum > 0) || !(inPrice > 0) || !(outPrice > 0)) return null
      const out = ((this.amountNum * inPrice) / outPrice) * (1 - this.feeBps / 10000)
      return { out, min: out * (1 - this.slippageBps / 10000), usd: this.amountNum * inPrice }
    },
    estimate() {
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
      const e = this.estimate
      if (!e) return `-- ${this.outSymbol}`
      const usd = e.usd > 0 ? ` (${formatAmount(e.usd)})` : ''
      return `≈ ${displayAmount(e.out)} ${this.outSymbol}${usd}`
    },
    minText() {
      return this.estimate ? `${displayAmount(this.estimate.min)} ${this.outSymbol}` : '--'
    },
    quoteHint() {
      if (!this.loggedIn) return this.$t('trade.quoteEstimate')
      if (this.quoting) return this.lt('quoting')
      if (this.quote) return this.$t('trade.quoteLive')
      if (this.quoteError) return this.$t('trade.quoteFailed')
      return ''
    },
    availableRaw() {
      if (!this.balances || !this.inAsset) return null
      return balanceOf(this.balances, this.inAsset)
    },
    spendableRaw() {
      if (this.availableRaw === null) return null
      if (!(this.isBuy && this.payAsset && (this.payAsset.native || false))) return this.availableRaw
      const reserve = gasReserveOf(this.chain, this.presetName)
      if (!reserve) return this.availableRaw
      const spendable = spendableAfterGas(this.availableRaw, reserve)
      return compareDecimal(spendable, '0') > 0 ? spendable : this.availableRaw
    },
    availableText() {
      if (this.availableRaw === null) return `-- ${this.inSymbol}`
      return `${displayAmount(this.availableRaw)} ${this.inSymbol}`
    },
    pairKey() {
      return `${this.chain}:${this.address}`
    },
    quoteKey() {
      return [this.pairKey, this.isBuy, this.payAsset && this.payAsset.address, this.amount, this.presetSlippageBps, this.presetName].join('|')
    }
  },
  watch: {
    pairKey() {
      this.resetForm()
      this.gasGwei = ''
      this.balances = null
    },
    quoteKey() {
      this.scheduleQuote()
    }
  },
  beforeUnmount() {
    clearTimeout(this.quoteTimer)
    clearInterval(this.quoteRefreshTimer)
  },
  methods: {
    lt(key) {
      return (LOCAL[this.$i18n.locale] || LOCAL.zh)[key]
    },
    onOpen() {
      this.isBuy = this.side !== 'sell'
      this.loggedIn = !!getToken()
      this.preset = readPreset()
      this.resetForm()
      if (!this.natives.length) this.loadNatives()
      this.loadGas()
      this.loadAccount()
      clearInterval(this.quoteRefreshTimer)
      this.quoteRefreshTimer = setInterval(() => {
        if (!this.show || this.submitting || !(this.amountNum > 0) || this.quoting) return
        this.fetchQuote(true)
      }, QUOTE_REFRESH_MS)
    },
    async onPresetSaved(preset) {
      this.preset = preset || readPreset()
      forgetGasReserve(this.chain)
      this.tradeSetting = await loadTradeSetting(this.chain, this.currentWallet)
      this.scheduleQuote()
    },
    close() {
      this.$emit('update:show', false)
    },
    resetForm() {
      this.payIndex = 0
      this.amount = ''
      this.percent = null
      this.sellAll = false
      this.slotIndex = -1
      this.doubleOut = false
      this.quote = null
      this.quoteAt = 0
      this.quoteFor = ''
      this.quoteError = ''
    },
    async loadNatives() {
      try {
        const res = await getNativeCoinInfo({ silent: true })
        if (res && res.ok && Array.isArray(res.data)) this.natives = res.data
      } catch (e) {
        // fall back to the built-in stable list
      }
    },
    async loadGas() {
      if (!GAS_CHAINS.includes(this.chain)) return
      const key = this.pairKey
      try {
        const res = await getGasPrice(this.chain, { silent: true })
        if (key !== this.pairKey || !res || !res.ok || !res.data) return
        const wei = Number((res.data.recommended || res.data.medium || {}).value)
        if (wei > 0) this.gasGwei = displayAmount(wei / 1e9, 3)
      } catch (e) {
        // gas chip is optional
      }
    },
    async loadAccount() {
      if (!this.loggedIn) {
        this.wallets = []
        this.balances = null
        this.balancesFailed = false
        this.tradeSetting = null
        return
      }
      const chain = this.chain
      this.wallets = await loadWallets()
      const from = walletFor(this.wallets, chain)
      this.tradeSetting = await loadTradeSetting(chain, from)
      try {
        const res = await getBalances({ silent: true })
        if (chain !== this.chain || !res || !res.ok || !res.data) {
          this.balancesFailed = true
          return
        }
        this.balances = indexBalances(res.data, chain, from)
        this.balancesFailed = false
      } catch (e) {
        this.balances = null
        this.balancesFailed = true
      }
    },
    setSide(buy) {
      if (this.isBuy === buy) return
      this.isBuy = buy
      this.amount = ''
      this.percent = null
      this.sellAll = false
      this.slotIndex = -1
      this.doubleOut = false
    },
    onPaySelect(_, index) {
      this.payIndex = index
      this.paySheet = false
    },
    onAmount(e) {
      const v = sanitizeAmount(e.target.value, this.inDecimals)
      if (e.target.value !== v) e.target.value = v
      this.amount = v
      this.percent = null
      this.sellAll = false
      this.slotIndex = -1
    },
    applySlot(index) {
      if (!this.loggedIn) {
        showToast(this.$t('common.loginFirst'))
        return
      }
      this.slotIndex = index
      const slot = this.quickSlots[index]
      if (this.isBuy) {
        this.sellAll = false
        this.percent = null
        this.amount = sanitizeAmount(String(slot || ''), this.inDecimals)
        return
      }
      const base = this.availableRaw
      if (!(compareDecimal(base || '0', '0') > 0)) {
        showToast(this.$t('trade.insufficientBalance'))
        return
      }
      const pct = sellSlotPercent(slot)
      this.percent = pct
      this.sellAll = pct >= 100
      this.amount = this.sellAll ? String(base) : percentOf(base, pct, this.inDecimals)
    },
    scheduleQuote() {
      clearTimeout(this.quoteTimer)
      this.quoteSeq++
      this.quote = null
      this.quoteAt = 0
      this.quoteFor = ''
      this.quoteError = ''
      this.quoting = false
      if (!this.show || !(this.amountNum > 0) || !this.loggedIn) return
      if (this.inAsset && this.outAsset && isSameTradeAsset(this.chain, this.inAsset.address, this.outAsset.address)) return
      this.quoteTimer = setTimeout(() => this.fetchQuote(), QUOTE_DEBOUNCE_MS)
    },
    quoteIsFresh() {
      return !!(this.quote && this.quoteFor === this.quoteKey && Date.now() - this.quoteAt <= QUOTE_TTL_MS)
    },
    async fetchQuote(background = false) {
      const seq = background ? this.quoteSeq : this.quoteSeq
      const payer = walletFor(this.wallets.length ? this.wallets : await loadWallets(), this.chain)
      if (seq !== this.quoteSeq || !payer || !this.inAsset || !this.outAsset) return false
      const amountIn = toBaseUnits(this.amount, this.inDecimals)
      if (!amountIn || amountIn === '0') return false
      const key = this.quoteKey
      if (!background) this.quoting = true
      try {
        const params = {
          chain: this.chain,
          type: this.isBuy ? ORDER_TYPE.BUY_LIMIT : ORDER_TYPE.SELL_LIMIT,
          payer,
          token_in: this.inAsset.address,
          token_out: this.outAsset.address,
          amount_in: amountIn,
          slippage_bps: this.presetSlippageBps,
          priority_fee: this.tradeSetting ? this.tradeSetting.priorityFee : (this.preset ? this.preset.priorityFee : 0)
        }
        if (this.presetName) params.preset = this.presetName
        const res = await getTradeQuote(params, { silent: true })
        if (seq !== this.quoteSeq) return false
        if (res && res.ok && res.data) {
          this.quote = res.data
          this.quoteAt = Date.now()
          this.quoteFor = key
          this.quoteError = ''
          if (this.isBuy && res.data.gas_reserve) recordGasReserve(this.chain, res.data.gas_reserve, this.presetName)
          return true
        }
        if (background && this.quote) return false
        this.quote = null
        this.quoteError = (res && res.error && res.error.message) || this.$t('trade.quoteFailed')
        return false
      } catch (e) {
        if (seq === this.quoteSeq && !(background && this.quote)) {
          this.quote = null
          this.quoteError = this.$t('trade.quoteFailed')
        }
        return false
      } finally {
        if (seq === this.quoteSeq) this.quoting = false
      }
    },
    async submit() {
      if (this.submitting) return
      if (!getToken()) {
        showToast(this.$t('common.loginFirst'))
        this.close()
        goLogin(this.$router, this.$route.fullPath)
        return
      }
      this.submitting = true
      try {
        if (!this.payAsset || !this.inAsset || !this.outAsset) return
        if (!(this.amountNum > 0) || compareDecimal(this.amount || '0', '0') <= 0) {
          showToast(this.$t('trade.enterAmount'))
          return
        }
        if (!amountMeetsMinUnit(this.amount, this.inDecimals)) {
          showToast(this.isEn ? 'Amount is below the minimum unit' : '数量低于最小精度')
          return
        }
        if (isSameTradeAsset(this.chain, this.inAsset.address, this.outAsset.address)) {
          showToast(this.isEn ? 'Cannot trade the same asset' : '支付币与收到币不能相同')
          return
        }
        if (this.balances === null || this.balancesFailed) await this.loadAccount()
        if (this.balances === null) {
          showToast(this.isEn ? 'Balance unavailable, please retry' : '余额暂不可用，请重试')
          return
        }
        const reserve = gasReserveOf(this.chain, this.presetName)
        const available =
          this.isBuy && this.payAsset.native && reserve
            ? spendableAfterGas(this.availableRaw || '0', reserve)
            : (this.availableRaw || '0')
        if (amountExceedsAvailable(this.amount, available, this.inDecimals)) {
          showToast(this.$t('trade.insufficientBalance'))
          return
        }
        const from = walletFor(this.wallets.length ? this.wallets : await loadWallets(), this.chain)
        if (!from) {
          showToast(this.lt('noWallet'))
          return
        }
        if (this.quoting) {
          showToast(this.lt('quoting'))
          return
        }
        if (this.isBuy && !this.quoteIsFresh()) {
          const ok = await this.fetchQuote()
          if (!ok || !this.quoteIsFresh()) {
            showToast(this.isEn ? 'Quote expired, please retry' : '报价已失效，请重试')
            return
          }
        } else if (!this.isBuy && !this.quoteIsFresh()) {
          const ok = await this.fetchQuote()
          if (!ok || !this.quote) {
            showToast(this.$t('trade.quoteFailed'))
            return
          }
        }
        if (this.isBuy) {
          const blocked = buyGasBlock({
            payIsNative: !!(this.payAsset && this.payAsset.native),
            inputAmount: this.amount,
            nativeBalance: nativeBalanceOf(this.balances, this.payAssets, this.chain),
            gasReserve: reserve,
            nativeSymbol: (this.payAssets.find((a) => a.native) || {}).symbol || ''
          })
          if (blocked) {
            showToast(gasBlockMessage(blocked, this.isEn))
            return
          }
        }
        const e = this.estimate
        try {
          await showConfirmDialog({
            title: `${this.$t('trade.confirmOrderTitle')} · ${this.isBuy ? this.$t('trade.buy') : this.$t('trade.sell')} ${this.token.symbol}`,
            message: [
              `${displayAmount(this.amount)} ${this.inSymbol} → ${e ? displayAmount(e.out) : '--'} ${this.outSymbol}`,
              `${this.$t('trade.slippage')} ${this.slippageText} · ${this.$t('trade.fee')} ${this.feeText}`
            ].join('\n'),
            confirmButtonText: this.$t('common.confirm'),
            cancelButtonText: this.$t('common.cancel'),
            confirmButtonColor: this.isBuy ? '#03C376' : '#FA5151',
            teleport: 'body'
          })
        } catch (err) {
          return
        }
        const payload = {
          chain: this.chain,
          type: this.isBuy ? ORDER_TYPE.BUY_MARKET : ORDER_TYPE.SELL_MARKET,
          from,
          input_mint: this.inAsset.address,
          output_mint: this.outAsset.address,
          input_amount: this.amount,
          trigger_price: String(this.token.price || '0'),
          sell_all: this.sellAll
        }
        if (this.presetName) payload.preset = this.presetName
        const slip = visibleSlippageBps(this.tradeSetting)
        if (slip != null) payload.slippage_bps = slip
        else if (!this.tradeSetting && this.presetSlippageBps) payload.slippage_bps = this.presetSlippageBps
        const follow = buildFollowUpOrders({
          isBuy: this.isBuy,
          enabled: this.doubleOut,
          mode: 'doubleOut',
          rules: []
        })
        if (follow) payload.follow_up_orders = follow
        this.submitting = false
        await this.executeOrder(payload)
      } finally {
        this.submitting = false
      }
    },
    async executeOrder(payload) {
      if (this.submitting) return
      this.submitting = true
      try {
        const res = await createTradeOrder(payload, { silent: true })
        if (res && res.ok) {
          this.secPwdShow = false
          this.pendingOrder = null
          showToast(this.$t('trade.orderSubmitted'))
          this.$emit('success', res.data)
          this.resetForm()
          this.close()
          this.loadAccount()
          return
        }
        this.onOrderError(res && res.error, payload)
      } catch (err) {
        const bodyErr = err && err.response && err.response.data && err.response.data.error
        if (bodyErr) this.onOrderError(bodyErr, payload)
        else showToast(this.$t('common.retry'))
      } finally {
        this.submitting = false
      }
    },
    onOrderError(err, payload) {
      recordGasFromError(this.chain, err, this.presetName)
      const sentPassword = !!(payload && payload.security_password)
      if (isSecurityStepUp(err) || isSecurityPasswordFailure(err)) {
        this.pendingOrder = { ...payload }
        delete this.pendingOrder.security_password
        this.secPwdShow = true
        if (sentPassword || isSecurityPasswordFailure(err)) {
          showToast((err && (err.message || err.reason)) || (this.isEn ? 'Security password incorrect' : '安全密码错误'))
        }
        return
      }
      showToast((err && err.message) || this.$t('common.retry'))
    },
    async onSecurityPasswordConfirm(password) {
      if (!this.pendingOrder) return
      await this.executeOrder({ ...this.pendingOrder, security_password: password })
    },
    onLogoError(e) {
      if (e.target.src !== placeholder) e.target.src = placeholder
    }
  }
}
</script>

<style lang="scss" scoped>
.quick-sheet {
  padding: 0 32px calc(24px + var(--safe-bottom));
  box-sizing: border-box;
  background: #1e1e1e;

  &__handle {
    display: block;
    width: 62px;
    height: 6px;
    margin: 12px auto 24px;
    border-radius: 4px;
    background: var(--border);
  }
  &__head {
    display: flex;
    align-items: center;
  }
  &__avatar {
    position: relative;
    flex: none;
    width: 68px;
    height: 64px;
  }
  &__logo {
    display: block;
    width: 64px;
    height: 64px;
    border-radius: 50%;
    background: var(--bg-elevated);
    object-fit: cover;
  }
  &__chain {
    position: absolute;
    left: 40px;
    top: 38px;
    width: 28px;
    height: 28px;
    border: 2px solid #1e1e1e;
    border-radius: 50%;
    background: #1e1e1e;
  }
  &__token {
    flex: 1;
    min-width: 0;
    margin-left: 16px;
  }
  &__symbol {
    overflow: hidden;
    font-size: 30px;
    font-weight: 600;
    line-height: 40px;
    color: var(--text-primary);
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  &__addr {
    font-size: 22px;
    line-height: 30px;
    color: var(--text-tertiary);
  }
  &__price {
    flex: none;
    margin-left: 16px;
    text-align: right;
  }
  &__price-value {
    font-size: 30px;
    font-weight: 600;
    line-height: 40px;
    color: var(--text-primary);
  }
  &__price-change {
    font-size: 22px;
    line-height: 30px;
  }
  &__preset {
    flex: none;
    margin-left: 16px;
    padding: 6px 14px;
    border-radius: 999px;
    background: var(--bg-elevated);
    font-size: 20px;
    color: var(--text-secondary);
    &:active {
      opacity: 0.8;
    }
  }
  &__close {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 56px;
    height: 56px;
    margin: -8px -12px 0 12px;
    color: var(--text-tertiary);
  }
  &__submit {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 88px;
    margin-top: 32px;
    border: 0;
    border-radius: 999px;
    font-size: 30px;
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
    &:disabled {
      opacity: 0.6;
    }
  }
}

.side {
  display: flex;
  height: 72px;
  margin-top: 32px;
  padding: 6px;
  border-radius: 999px;
  background: var(--bg);
  box-sizing: border-box;
  &__chip {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    border-radius: 999px;
    font-size: 26px;
    font-weight: 500;
    color: var(--text-tertiary);
    &.is-buy {
      background: var(--up);
      color: #fff;
    }
    &.is-sell {
      background: var(--down);
      color: #fff;
    }
  }
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 80px;
  margin-top: 24px;
  padding: 0 24px;
  border-radius: 16px;
  background: var(--bg-elevated);
  font-size: 26px;
  &__label {
    color: var(--text-tertiary);
  }
  &__value {
    display: flex;
    align-items: center;
    gap: 6px;
    font-weight: 500;
    color: var(--text-primary);
  }
  &__caret {
    width: 20px;
    height: 20px;
    flex-shrink: 0;
    color: var(--text-secondary);
  }
}

.amount {
  display: flex;
  align-items: center;
  height: 88px;
  margin-top: 16px;
  padding: 0 24px;
  border-radius: 16px;
  background: var(--bg-elevated);
  &__input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: transparent;
    font-size: 32px;
    font-weight: 500;
    color: var(--text-primary);
    caret-color: var(--accent);
    &::placeholder {
      font-weight: 400;
      color: var(--text-tertiary);
    }
  }
  &__suffix {
    flex: none;
    margin-left: 12px;
    font-size: 26px;
    color: var(--text-secondary);
  }
}

.tpsl {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 16px;
  font-size: 24px;
  color: var(--text-secondary);
  &__box {
    width: 28px;
    height: 28px;
    border-radius: 6px;
    border: 2px solid var(--text-tertiary);
    box-sizing: border-box;
    &.is-on {
      border-color: var(--accent);
      background: var(--accent);
    }
  }
}

.pct {
  display: flex;
  gap: 16px;
  margin-top: 16px;
  &__chip {
    flex: 1;
    height: 64px;
    border: 2px solid transparent;
    border-radius: 12px;
    background: var(--bg-elevated);
    box-sizing: border-box;
    font-size: 24px;
    line-height: 60px;
    text-align: center;
    color: var(--text-secondary);
    &.is-active {
      border-color: var(--text-primary);
      color: var(--text-primary);
    }
  }
}

.info {
  margin-top: 24px;
  &__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    min-height: 44px;
    font-size: 24px;
    & + & {
      margin-top: 8px;
    }
  }
  &__label {
    flex: none;
    color: var(--text-tertiary);
  }
  &__value {
    display: flex;
    min-width: 0;
    justify-content: flex-end;
    text-align: right;
    color: var(--text-primary);
    word-break: break-all;
    &.is-strong {
      font-weight: 600;
    }
  }
  &__meta {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 24px;
    margin-top: 16px;
    font-size: 22px;
    color: var(--text-tertiary);
  }
  &__quote {
    margin-left: auto;
    &.is-live {
      color: var(--accent);
    }
    &.is-error {
      color: var(--warning);
    }
  }
}
</style>
