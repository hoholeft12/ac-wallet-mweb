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
    <div class="quick-sheet__bar">
      <i class="quick-sheet__handle" />
    </div>

    <div class="side">
      <span class="side__chip" :class="{ 'is-buy': isBuy }" @click="setSide(true)">{{ $t('trade.buy') }}</span>
      <span class="side__chip" :class="{ 'is-sell': !isBuy }" @click="setSide(false)">{{ $t('trade.sell') }}</span>
    </div>

    <div class="token-row">
      <div class="token-row__avatar">
        <img class="token-row__logo" :src="tokenLogo || placeholder" alt="" @error="onLogoError" />
      </div>
      <div class="token-row__meta">
        <div class="token-row__symbol">{{ token.symbol || '--' }}</div>
        <div class="token-row__addr">{{ addressText }}</div>
      </div>
      <div class="token-row__price">
        <div class="token-row__price-value">{{ priceText }}</div>
        <div v-if="changeText" class="token-row__price-change" :class="changeTrend">{{ changeText }}</div>
      </div>
    </div>

    <div class="avail">
      <span class="avail__label">{{ $t('trade.available') }}</span>
      <button v-if="editingSlots" type="button" class="avail__save" @click="saveSlots">{{ isEn ? 'Save' : '保存' }}</button>
      <button v-else type="button" class="avail__edit" :aria-label="isEn ? 'Edit' : '编辑'" @click="startEditSlots">
        <img :src="editIcon" alt="" />
      </button>
      <span class="avail__value">
        {{ availableAmount }}
        <span>{{ inSymbol }}</span>
        <button type="button" class="avail__add" :aria-label="isEn ? 'Receive' : '接收'" @click="goReceive">
          <img :src="addIcon" alt="" />
        </button>
      </span>
    </div>

    <div class="pct">
      <template v-for="(slot, i) in chipSlots">
        <input
          v-if="editingSlots"
          :key="`edit-${i}`"
          v-model="slotDraft[i]"
          class="pct__chip is-input"
          type="text"
          inputmode="decimal"
          @input="onSlotInput(i, $event)"
        />
        <button
          v-else
          :key="`${slot}-${i}`"
          type="button"
          class="pct__chip"
          :class="{ 'is-active': slotIndex === i, 'is-empty': !slot }"
          @click="slot && applySlot(i)"
        >
          {{ slot || '--' }}
        </button>
      </template>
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
      <button v-if="isBuy" type="button" class="amount__suffix is-btn" @click="paySheet = true">
        {{ inSymbol }}
        <svg viewBox="0 0 12 12" fill="none" aria-hidden="true">
          <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <span v-else class="amount__suffix">{{ inSymbol }}</span>
    </div>

    <div v-if="isBuy" class="line" @click="doubleOut = !doubleOut">
      <span class="line__label">{{ $t('trade.doubleOut') }}</span>
      <img class="check-icon" :src="doubleOut ? checkOnIcon : checkOffIcon" alt="" />
    </div>
    <div v-else class="line" @click="paySheet = true">
      <span class="line__label">{{ isEn ? 'Sell to' : '卖出为' }}</span>
      <span class="line__value">
        {{ paySymbol }}
        <svg viewBox="0 0 12 12" fill="none" aria-hidden="true">
          <path d="M4.5 3L7.5 6L4.5 9" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </span>
    </div>

    <div class="est">
      <span class="est__label">{{ isEn ? 'Est. receive' : '预计收到' }}</span>
      <span class="est__value">
        <template v-if="quoteError && !quoting && !quote">
          <span class="est__error">{{ quoteError }}</span>
          <button type="button" class="est__retry" @click="fetchQuote()">{{ isEn ? 'Retry quote' : '重新获取报价' }}</button>
        </template>
        <template v-else>{{ estimateText }}</template>
      </span>
    </div>
    <div v-if="highTax" class="high-tax-banner">
      <img :src="sirenIcon" alt="" />
      <span>{{ highTaxMessage }}</span>
    </div>

    <button type="button" class="preset-line" @click="openPresets">
      <img v-if="chainLogo" class="preset-line__chain" :src="chainLogo" alt="" />
      <span class="preset-line__name">{{ presetLabel }}</span>
      <span class="preset-line__meta">
        <span v-if="supportsMev"><img :src="mevIcon" alt="" />{{ mevOn ? $t('trade.presetMevOn') : $t('trade.presetMevOff') }}</span>
        <span><img :src="slippageIcon" alt="" />{{ slippageText }}</span>
        <span><img :src="gasIcon" alt="" />{{ gasFeeText }}</span>
      </span>
      <svg class="preset-line__chevron" viewBox="0 0 12 12" fill="none" aria-hidden="true">
        <path d="M4.5 3L7.5 6L4.5 9" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </button>

    <button
      class="quick-sheet__submit"
      :class="[isBuy ? 'is-buy' : 'is-sell', { 'is-blocked': actionBlocked }]"
      :disabled="submitting || actionBlocked"
      @click="onSubmitClick"
    >
      <van-loading v-if="submitting" size="18" color="#fff" />
      <template v-else>{{ actionLabel }}</template>
    </button>

    <van-popup v-model:show="paySheet" position="bottom" round teleport="body" class="pay-sheet">
      <div class="pay-sheet__handle" />
      <h3 class="pay-sheet__title">
        {{ isBuy ? (isEn ? 'Select payment token' : '选择支付币种') : (isEn ? 'Select receiving token' : '选择收款币种') }}
      </h3>
      <div class="pay-sheet__head">
        <span>{{ isEn ? 'Token' : '代币' }}</span>
        <span>{{ $t('trade.available') }}</span>
      </div>
      <div class="pay-sheet__list">
        <button
          v-for="(asset, i) in payAssets"
          :key="asset.address || asset.symbol"
          type="button"
          class="pay-sheet__row"
          :class="{ 'is-active': i === payIndex }"
          @click="selectPay(i)"
        >
          <img class="pay-sheet__logo" :src="asset.logo || placeholder" alt="" @error="onLogoError" />
          <span class="pay-sheet__name">
            <b>{{ asset.symbol }}</b>
            <small>{{ chainName }}</small>
          </span>
          <span class="pay-sheet__bal">
            <b>{{ assetAmount(asset) }}</b>
            <small>{{ assetUsd(asset) }}</small>
          </span>
        </button>
      </div>
    </van-popup>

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
import { Popup, showConfirmDialog, showToast } from 'vant'
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import editIcon from '@/assets/images/exchange/wallet_edit.svg'
import addIcon from '@/assets/images/exchange/add_circle.svg'
import checkOnIcon from '@/assets/images/exchange/checkbox_checked_dark.svg'
import checkOffIcon from '@/assets/images/exchange/checkbox_unchecked.svg'
import mevIcon from '@/assets/images/exchange/mev_shield.svg'
import slippageIcon from '@/assets/images/exchange/slippage_candle.svg'
import gasIcon from '@/assets/images/exchange/gas_pump.svg'
import sirenIcon from '@/assets/images/token-detail/warn_siren.svg'
import { patchTradeSetting, updateTradeSetting } from '@/api/trade'
import TradePresetSheet from '@/components/trade/TradePresetSheet.vue'
import SecurityPasswordSheet from '@/components/common/SecurityPasswordSheet.vue'
import { createTradeOrder, getGasPrice, getNativeCoinInfo, getTradeQuote, getBalances, ORDER_TYPE } from '@/api/trade'
import { getToken } from '@/utils/request'
import { expectOrder, orderIdFromResponse } from '@/utils/tradePush'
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
  settingForSide,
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
const LOCAL = {
  zh: { quoting: '询价中' },
  en: { quoting: 'Quoting' }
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
  components: { [Popup.name]: Popup, TradePresetSheet, SecurityPasswordSheet },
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
      editIcon,
      addIcon,
      checkOnIcon,
      checkOffIcon,
      mevIcon,
      slippageIcon,
      gasIcon,
      sirenIcon,
      editingSlots: false,
      slotDraft: [],
      savingSlots: false,
      gasEstimate: null,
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
      walletMissing: false,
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
    sideSetting() {
      return settingForSide(this.tradeSetting, this.isBuy)
    },
    presetSlippageBps() {
      if (this.sideSetting && this.sideSetting.slippageBps > 0) return this.sideSetting.slippageBps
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
    chipSlots() {
      const slots = (this.quickSlots || []).slice(0, 4)
      while (slots.length < 4) slots.push('')
      return slots
    },
    presetLabel() {
      return (this.tradeSetting && this.tradeSetting.name) || 'P1'
    },
    mevOn() {
      if (this.sideSetting) return !!this.sideSetting.mev
      return !!(this.preset && this.preset.mev)
    },
    priorityLabel() {
      const fee = this.sideSetting ? this.sideSetting.priorityFee : this.preset && this.preset.priorityFee
      if (Number(fee) === 1) return this.isEn ? 'Fast' : '快速'
      if (Number(fee) === 2) return this.isEn ? 'Turbo' : '极速'
      return this.isEn ? 'Standard' : '标准'
    },
    walletMissText() {
      return this.$t('trade.noWallet')
    },
    isEn() {
      return this.$i18n.locale === 'en'
    },
    currentWallet() {
      return walletFor(Array.isArray(this.wallets) ? this.wallets : [], this.chain) || ''
    },
    slippageText() {
      if (this.sideSetting && this.sideSetting.autoSlippage) return this.isEn ? 'Auto' : '自动'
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
      if (!amountMeetsMinUnit(this.amount, this.inDecimals)) return null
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
      if (!(this.amountNum > 0)) return `≈ 0 ${this.outSymbol} ($0)`
      if (!e) return this.quote ? `≈ -- ${this.outSymbol}` : `≈ -- ${this.outSymbol}`
      const usd = e.usd > 0 ? ` (${formatAmount(e.usd)})` : ''
      return `≈ ${displayAmount(e.out)} ${this.outSymbol}${usd}`
    },
    minText() {
      return this.estimate ? `${displayAmount(this.estimate.min)} ${this.outSymbol}` : '--'
    },
    quoteHint() {
      if (this.walletMissing) return this.walletMissText
      if (!this.loggedIn) return this.$t('trade.quoteEstimate')
      if (this.quoting) return this.lt('quoting')
      if (this.quote) return this.$t('trade.quoteLive')
      if (this.quoteError) return this.quoteError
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
    availableAmount() {
      if (this.availableRaw === null) return this.loggedIn ? '0' : '--'
      return displayAmount(this.availableRaw || '0')
    },
    chainName() {
      const names = { bsc: 'BSC', solana: 'Solana', sol: 'Solana', base: 'Base', eth: 'ETH', ethereum: 'ETH' }
      return names[String(this.chain).toLowerCase()] || this.chain
    },
    supportsMev() {
      return String(this.chain).toLowerCase() !== 'anubis'
    },
    gasFeeText() {
      const gas = this.gasEstimate
      const chain = String(this.chain || '').toLowerCase()
      const native = (this.natives || []).find((n) => String(n.chain || '').toLowerCase() === chain && n.type !== 'stable')
      const nativePrice = Number(native && native.coin_price)
      if (!gas || !(nativePrice > 0)) return '$--'
      const val = (key) => {
        const v = gas[key]
        if (v === undefined || v === null || v === '') return ''
        return typeof v === 'object' ? String(v.value ?? '') : String(v)
      }
      const setting = this.sideSetting || {}
      const tier = [0, 1, 2].includes(Number(setting.priorityFee)) ? Number(setting.priorityFee) : 0
      const mev = setting.mev === undefined ? true : !!setting.mev
      const jito = chain === 'solana' && mev
      const tiers = jito
        ? [val('recommended') || val('low') || val('standard') || val('slow'), val('high') || val('medium') || val('fast'), val('very_high')]
        : [val('low') || val('standard') || val('slow'), val('medium') || val('fast'), val('high') || val('very_high')]
      const raw = Number(tiers[tier])
      const legacy = ['low', 'medium', 'high', 'recommended', 'very_high'].some((k) => val(k) !== '')
      let usd = 0
      if (chain === 'solana') usd = (legacy ? raw / 1e9 : raw) * nativePrice
      else if (legacy) usd = (raw / 1e18) * nativePrice * 900000
      else usd = Number(tier === 0 ? val('standard') || val('slow') : val('fast') || val('standard')) * nativePrice
      if (!(usd > 0)) return '$--'
      return formatAmount(usd)
    },
    highTax() {
      const s = this.detail && this.detail.security
      if (!s) return false
      if (typeof s.swap_fee_high === 'boolean') return s.swap_fee_high
      const buy = parseFloat(String(s.buy_tax_str || s.buy_tax || '0'))
      const sell = parseFloat(String(s.sell_tax_str || s.sell_tax || '0'))
      return buy >= 10 || sell >= 10
    },
    highTaxMessage() {
      const s = (this.detail && this.detail.security) || {}
      const pct = (raw) => {
        const text = String(raw ?? '').trim()
        if (!text) return '--'
        return text.endsWith('%') ? text : `${text}%`
      }
      const buy = s.buy_tax_str || s.buy_tax
      const sell = s.sell_tax_str || s.sell_tax
      const buyHigh = parseFloat(String(buy || '0')) >= 10
      const sellHigh = parseFloat(String(sell || '0')) >= 10
      const useBuy = this.isBuy ? buyHigh || !sellHigh : buyHigh && !sellHigh
      if (useBuy) {
        return this.isEn
          ? `High-tax token: total buy tax ${pct(buy)}. You may receive noticeably less than quoted`
          : `高税代币：买入综合税率 ${pct(buy)}，到手数量会明显少于报价`
      }
      return this.isEn
        ? `High-tax token: total sell tax ${pct(sell)}. You may receive noticeably less than quoted`
        : `高税代币：卖出综合税率 ${pct(sell)}，到手数量会明显少于报价`
    },
    amountEmpty() {
      return !(this.amountNum > 0) || !amountMeetsMinUnit(this.amount, this.inDecimals)
    },
    insufficient() {
      if (this.availableRaw === null || !(this.amountNum > 0)) return false
      return compareDecimal(this.amount || '0', this.availableRaw || '0') > 0
    },
    quoteFailed() {
      return this.isBuy && !this.quote && !this.amountEmpty && !!this.quoteError && !this.quoting
    },
    actionLabel() {
      const belowMin = this.amountNum > 0 && !amountMeetsMinUnit(this.amount, this.inDecimals)
      if (this.amountEmpty) {
        if (belowMin) return this.isEn ? 'Amount is below the minimum unit' : '数量低于最小精度'
        return this.isEn ? 'Enter amount' : '请输入数量'
      }
      if (this.isBuy) {
        if (this.loggedIn && !this.quote) {
          if (this.quoteFailed) return this.isEn ? 'Retry quote' : '重新获取报价'
          return this.isEn ? 'No quote' : '暂无报价'
        }
        if (this.insufficient) return this.isEn ? `Insufficient ${this.paySymbol}, top up` : `${this.paySymbol}余额不足，去充值`
        return this.$t('trade.buy')
      }
      if (this.insufficient) return this.isEn ? `Insufficient ${this.token.symbol}` : `${this.token.symbol}余额不足`
      return this.$t('trade.sell')
    },
    actionBlocked() {
      if (!this.loggedIn) return this.amountEmpty
      if (this.isBuy) return this.amountEmpty || (!this.quote && !this.quoteFailed)
      return this.amountEmpty || this.insufficient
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
      this.walletMissing = false
      this._walletToasted = false
      this.resetForm()
      this.editingSlots = false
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
      const key = this.pairKey
      try {
        const res = await getGasPrice(this.chain, { silent: true })
        if (key !== this.pairKey || !res || !res.ok || !res.data) return
        const wei = Number((res.data.recommended || res.data.medium || {}).value)
        if (wei > 0) this.gasGwei = displayAmount(wei / 1e9, 3)
        this.gasEstimate = res.data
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
      const from = walletFor(Array.isArray(this.wallets) ? this.wallets : [], chain)
      this.walletMissing = !from
      this.tradeSetting = await loadTradeSetting(chain, from)
      if (chain === this.chain && this.isBuy && !this.amount && this.slotIndex < 0 && this.chipSlots[0]) {
        this.slotIndex = 0
        this.amount = sanitizeAmount(String(this.chipSlots[0]), this.inDecimals)
      }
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
      if (this.isBuy === buy || this.savingSlots) return
      this.isBuy = buy
      this.editingSlots = false
      this.amount = buy ? '' : '0'
      this.percent = null
      this.sellAll = false
      this.slotIndex = -1
      this.doubleOut = false
    },
    selectPay(index) {
      this.payIndex = index
      this.paySheet = false
    },
    assetAmount(asset) {
      if (!this.balances) return '0'
      return displayAmount(balanceOf(this.balances, asset) || '0')
    },
    assetUsd(asset) {
      const amount = this.balances ? Number(balanceOf(this.balances, asset) || 0) : 0
      const price = Number(asset.price || (asset.native ? 0 : 1))
      return formatAmount(amount * (price > 0 ? price : 0))
    },
    openPresets() {
      this.close()
      this.$router.push({
        path: '/profile/trade-presets',
        query: { chain: this.chain, side: this.isBuy ? 'buy' : 'sell' }
      })
    },
    goReceive() {
      if (!this.loggedIn) {
        goLogin(this.$router, this.$route.fullPath)
        return
      }
      this.close()
      this.$router.push('/receive')
    },
    startEditSlots() {
      if (!this.loggedIn) {
        showToast(this.$t('common.loginFirst'))
        return
      }
      this.slotDraft = this.chipSlots.map((s) => String(s || '').replace('%', ''))
      this.editingSlots = true
    },
    onSlotInput(i, e) {
      const v = sanitizeAmount(e.target.value, 6)
      if (e.target.value !== v) e.target.value = v
      this.slotDraft.splice(i, 1, v)
    },
    async saveSlots() {
      if (this.savingSlots) return
      const fallback = this.chipSlots.map((s) => String(s || '').replace('%', ''))
      const slots = [0, 1, 2, 3].map((i) => String(this.slotDraft[i] || '').trim() || fallback[i] || '')
      const stable = ['USDT', 'USDC', 'USD1', 'USDG'].includes(String(this.paySymbol).toUpperCase())
      this.savingSlots = true
      try {
        if (this.isBuy && stable) {
          localStorage.setItem('exchangeUsdtBuySlots', JSON.stringify(slots))
        } else {
          if (!this.currentWallet) {
            showToast(this.isEn ? 'No wallet available' : '暂无可用钱包')
            return
          }
          // 整行一起保存：滑点等带这个方向自己的，不把买入的滑点写进卖出预设
          const setting = this.sideSetting || {}
          const body = {
            name: setting.name || (this.tradeSetting && this.tradeSetting.name) || 'P1',
            slippage_bps: setting.slippageBps || DEFAULT_SLIPPAGE_BPS,
            auto_slippage_bps: !!setting.autoSlippage,
            mev: !!setting.mev,
            priority_fee: setting.priorityFee || 0,
            slots,
            trade_type: this.isBuy ? ORDER_TYPE.BUY_MARKET : ORDER_TYPE.SELL_MARKET
          }
          if (!this.isBuy) {
            await updateTradeSetting(this.chain, this.currentWallet, body, { silent: true })
          } else if (setting.id) {
            await patchTradeSetting(setting.id, body, { silent: true })
          } else {
            await updateTradeSetting(this.chain, this.currentWallet, body, { silent: true })
          }
          this.tradeSetting = await loadTradeSetting(this.chain, this.currentWallet)
        }
        this.editingSlots = false
        if (this.isBuy) {
          this.slotIndex = 0
          this.amount = sanitizeAmount(slots[0], this.inDecimals)
        }
      } catch (e) {
        showToast(this.$t('common.networkError'))
      } finally {
        this.savingSlots = false
      }
    },
    onSubmitClick() {
      if (!this.loggedIn) {
        this.submit()
        return
      }
      if (this.quoteFailed) {
        this.fetchQuote()
        return
      }
      this.submit()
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
    async ensurePayer() {
      if (!Array.isArray(this.wallets) || !this.wallets.length) this.wallets = await loadWallets()
      const list = Array.isArray(this.wallets) ? this.wallets : []
      return walletFor(list, this.chain) || ''
    },
    noteMissingWallet(background) {
      this.quote = null
      this.quoteError = this.walletMissText
      this.walletMissing = true
      this.quoting = false
      if (!background && !this._walletToasted) {
        this._walletToasted = true
        showToast(this.walletMissText)
      }
    },
    async fetchQuote(background = false) {
      const seq = this.quoteSeq
      const payer = await this.ensurePayer()
      if (seq !== this.quoteSeq) return false
      if (!payer) {
        this.noteMissingWallet(background)
        return false
      }
      this.walletMissing = false
      if (!this.inAsset || !this.outAsset) return false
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
          priority_fee: this.sideSetting ? this.sideSetting.priorityFee : (this.preset ? this.preset.priorityFee : 0)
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
        const from = await this.ensurePayer()
        if (!from) {
          this.noteMissingWallet(false)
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
        const slip = visibleSlippageBps(this.sideSetting)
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
          expectOrder(orderIdFromResponse(res.data))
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
  position: relative;
  padding: 0 32px calc(16px + var(--safe-bottom));
  box-sizing: border-box;
  background: var(--bg-card);

  &__bar {
    position: relative;
    height: 56px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  &__close {
    position: absolute;
    top: 50%;
    right: -8px;
    transform: translateY(-50%);
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 48px;
    height: 48px;
    padding: 0;
    border: 0;
    background: transparent;
    cursor: pointer;
    img {
      width: 36px;
      height: 36px;
      display: block;
    }
  }

  &__handle {
    display: block;
    width: 62px;
    height: 6px;
    border-radius: 4px;
    background: var(--border);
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

.quick-sheet {
  background: #111111 !important;
}

.avail {
  justify-content: flex-start !important;
  &__edit,
  &__add,
  &__save {
    display: inline-flex;
    align-items: center;
    padding: 0;
    border: 0;
    background: transparent;
  }
  &__edit {
    margin-left: 8px;
    img {
      width: 28px;
      height: 28px;
      filter: invert(62%) brightness(0.9);
    }
  }
  &__save {
    margin-left: 8px;
    font-size: 24px;
    color: var(--accent);
  }
  &__value {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    margin-left: auto;
    font-size: 24px;
  }
  &__add img {
    display: block;
    width: 32px;
    height: 32px;
    margin-left: 4px;
  }
}

.pct__chip.is-input {
  min-width: 0;
  padding: 0 8px;
  outline: 0;
  text-align: center;
  font-size: 28px;
}

.check-icon {
  width: 32px;
  height: 32px;
}

.est__value {
  flex-direction: column;
  align-items: flex-end;
  font-size: 24px !important;
  font-weight: 500 !important;
}
.est__error {
  color: var(--text-tertiary);
  font-weight: 500;
}
.est__retry {
  padding: 0;
  border: 0;
  background: transparent;
  font-size: 24px;
  font-weight: 500;
  color: var(--accent);
}

.high-tax-banner {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-top: 24px;
  padding: 16px 20px;
  border-radius: 16px;
  background: rgba(250, 81, 81, 0.1);
  font-size: 24px;
  line-height: 32px;
  color: #fa5151;
  img {
    width: 28px;
    height: 28px;
    flex: none;
  }
}

.preset-line__meta span {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  img {
    width: 24px;
    height: 24px;
  }
}

.quick-sheet__submit.is-blocked {
  background: #272727 !important;
  color: #8c8c8c !important;
  opacity: 1 !important;
}

.pay-sheet {
  height: 740px;
  background: #111111 !important;
  &__handle {
    width: 62px;
    height: 6px;
    margin: 12px auto 0;
    border-radius: 4px;
    background: #474747;
  }
  &__title {
    margin: 32px 32px 16px;
    font-size: 32px;
    font-weight: 500;
    color: var(--text-primary);
  }
  &__head {
    display: flex;
    justify-content: space-between;
    padding: 16px 32px;
    font-size: 24px;
    color: var(--text-tertiary);
  }
  &__list {
    overflow-y: auto;
    max-height: 560px;
  }
  &__row {
    display: flex;
    align-items: center;
    width: 100%;
    padding: 20px 32px;
    border: 0;
    background: transparent;
    text-align: left;
    &.is-active {
      background: #1e1e1e;
    }
  }
  &__logo {
    width: 56px;
    height: 56px;
    margin-right: 16px;
    border-radius: 50%;
    object-fit: cover;
  }
  &__name,
  &__bal {
    display: flex;
    flex-direction: column;
    b {
      font-size: 28px;
      font-weight: 500;
      color: var(--text-primary);
    }
    small {
      font-size: 24px;
      color: var(--text-tertiary);
    }
  }
  &__name {
    flex: 1;
  }
  &__bal {
    align-items: flex-end;
  }
}

.side {
  display: flex;
  height: 80px;
  margin-top: 4px;
  padding: 8px;
  border-radius: 999px;
  background: #1e1e1e;
  box-sizing: border-box;
  &__chip {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    border-radius: 999px;
    font-size: 26px;
    font-weight: 600;
    color: var(--text-tertiary);
    cursor: pointer;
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

.token-row {
  display: flex;
  align-items: center;
  margin-top: 32px;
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
    border: 2px solid var(--bg-card);
    border-radius: 50%;
    background: var(--bg-card);
  }
  &__meta {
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
    margin-left: 12px;
    text-align: right;
  }
  &__price-value {
    font-size: 28px;
    font-weight: 600;
    line-height: 36px;
    color: var(--text-primary);
    font-variant-numeric: tabular-nums;
  }
  &__price-change {
    font-size: 22px;
    line-height: 30px;
    font-variant-numeric: tabular-nums;
  }
}

.avail {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 32px;
  font-size: 28px;
  line-height: 36px;
  &__label {
    color: var(--text-primary);
  }
  &__value {
    min-width: 0;
    color: var(--text-primary);
    font-weight: 500;
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
}

.pct {
  display: flex;
  gap: 16px;
  margin-top: 24px;
  &__chip {
    flex: 1;
    height: 72px;
    border: 2px solid transparent;
    border-radius: 16px;
    background: var(--bg-elevated);
    box-sizing: border-box;
    font-size: 26px;
    font-weight: 500;
    color: var(--text-primary);
    cursor: pointer;
    &.is-empty {
      color: var(--text-tertiary);
      cursor: default;
    }
    &.is-active {
      border-color: var(--text-primary);
    }
  }
}

.amount {
  display: flex;
  align-items: center;
  height: 88px;
  margin-top: 24px;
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
    font-variant-numeric: tabular-nums;
    &::placeholder {
      font-weight: 400;
      color: var(--text-tertiary);
    }
  }
  &__suffix {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    flex: none;
    margin-left: 12px;
    padding: 0;
    border: 0;
    background: transparent;
    font-size: 26px;
    color: var(--text-secondary);
    &.is-btn {
      cursor: pointer;
      color: var(--text-primary);
    }
    svg {
      width: 20px;
      height: 20px;
    }
  }
}

.line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 32px;
  min-height: 44px;
  cursor: pointer;
  &__label {
    font-size: 28px;
    color: var(--text-primary);
  }
  &__value {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 28px;
    font-weight: 500;
    color: var(--text-primary);
    svg {
      width: 24px;
      height: 24px;
      color: var(--text-tertiary);
    }
  }
}

.check {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 2px solid var(--text-tertiary);
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  &.is-on {
    border-color: var(--up);
    background: var(--up);
  }
  svg {
    width: 22px;
    height: 22px;
    display: block;
  }
}

.est {
  display: flex;
  align-items: center;
  gap: 24px;
  margin-top: 24px;
  &__label {
    flex: none;
    font-size: 28px;
    color: var(--text-primary);
  }
  &__value {
    display: flex;
    flex: 1;
    min-width: 0;
    justify-content: flex-end;
    font-size: 28px;
    font-weight: 600;
    color: var(--text-primary);
    text-align: right;
    word-break: break-all;
    font-variant-numeric: tabular-nums;
  }
  &__sub {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 8px 16px;
    margin-top: 8px;
    font-size: 22px;
    line-height: 30px;
    color: var(--text-tertiary);
  }
  &__hint {
    margin-left: auto;
    &.is-live {
      color: var(--accent);
    }
    &.is-error {
      color: var(--warning);
    }
  }
}

.preset-line {
  display: flex;
  align-items: center;
  width: 100%;
  margin-top: 24px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  text-align: left;
  &__chain {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    flex: none;
  }
  &__name {
    margin-left: 8px;
    font-size: 28px;
    font-weight: 500;
    color: var(--text-primary);
    flex: none;
  }
  &__meta {
    display: flex;
    flex: 1;
    min-width: 0;
    justify-content: flex-end;
    gap: 16px;
    margin-left: 16px;
    font-size: 24px;
    font-weight: 500;
    color: var(--text-primary);
    span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
  &__chevron {
    width: 28px;
    height: 28px;
    margin-left: 4px;
    flex: none;
    color: var(--text-tertiary);
  }
}
</style>
