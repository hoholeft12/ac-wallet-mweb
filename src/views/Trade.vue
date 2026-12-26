<template>
  <div
    class="page-trade"
    @touchstart.passive="onPullStart"
    @touchmove.passive="onPullMove"
    @touchend="onPullEnd"
  >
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
        <img :src="ordersIcon" alt="" />
      </button>
    </nav>

    <swap-panel v-if="topTab === 'swap'" @submitted="onSwapSubmitted" />

    <template v-else>
    <div v-if="klineOpen" class="spot__kline">
      <token-kline-chart
        :key="`trade-k-${chain}-${address}`"
        :chain="chain"
        :address="address"
        :pools="''"
        compact
      />
      <button type="button" class="spot__kline-collapse" @click="klineOpen = false">
        <span>⌃</span>{{ isEn ? 'Collapse' : '收起' }}
      </button>
    </div>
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
        <img class="spot__caret" :src="arrowDownIcon" alt="" />
      </div>
      <div class="spot__actions">
        <span class="spot__icon" :title="isEn ? 'K-line' : 'K线详情'" @click="openDetail">
          <img :src="klineIcon" alt="" />
        </span>
        <span class="spot__icon" :title="isEn ? 'More' : '更多'" @click="moreOpen = true">
          <img :src="moreIcon" alt="" />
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
          <img class="field__caret" :src="downFillIcon" alt="" />
        </div>

        <div class="field field--select" @click="paySheet = true">
          <span>{{ isBuy ? (isEn ? `Pay with ${paySymbol}` : `支付 ${paySymbol}`) : (isEn ? `Receive ${paySymbol}` : `接收 ${paySymbol}`) }}</span>
          <img class="field__caret" :src="downFillIcon" alt="" />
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
        <template v-else>
          <div v-if="orderMode === 'limit'" class="field field--input">
            <input
              :value="limitPrice"
              class="field__input"
              type="text"
              inputmode="decimal"
              :placeholder="isEn ? 'Price' : '价格'"
              @input="onLimitPrice"
            />
            <span class="field__suffix">USDT</span>
          </div>
          <div class="field field--input">
            <input
              :value="amount"
              class="field__input"
              type="text"
              inputmode="decimal"
              :placeholder="isEn ? 'Amount' : '数量'"
              @input="onAmount"
            />
            <span class="field__suffix">{{ inSymbol }}</span>
          </div>
          <amount-slider :value="percent || 0" @input="applyPercent" />
        </template>

        <div class="kv">
          <span class="kv__label">{{ isEn ? 'Available' : '可用' }}</span>
          <span class="kv__value">{{ availableText }}</span>
          <img class="kv__add" :src="addFundsIcon" :alt="isEn ? 'Add funds' : '转入资产'" @click="goReceive" />
        </div>
        <div class="kv">
          <span class="kv__label">{{ isEn ? 'Est. Receive' : '预计收到' }}</span>
          <span class="kv__value">{{ estimateText }}</span>
        </div>

        <div v-if="isBuy" class="tpsl">
          <div class="tpsl__toggle" @click="tpslEnabled = !tpslEnabled">
            <span class="tpsl__label">{{ isEn ? 'TP/SL' : '止盈/止损' }}</span>
            <img class="tpsl__check" :src="tpslEnabled ? checkboxOnIcon : checkboxOffIcon" alt="" />
          </div>
          <p class="tpsl__hint">{{ isEn ? 'Only applies to this buy' : '仅对本笔买入生效' }}</p>
          <div v-if="tpslEnabled" class="tpsl__modes">
            <span class="tpsl__chip" :class="{ 'is-active': tpslMode === 'doubleOut' }" @click="tpslMode = 'doubleOut'">
              {{ isEn ? '2x sell half' : '翻倍出本' }}
            </span>
            <span class="tpsl__chip" :class="{ 'is-active': tpslMode === 'custom' }" @click="tpslMode = 'custom'">
              {{ isEn ? 'Custom' : '自定义' }}
            </span>
          </div>
          <div v-if="tpslEnabled && tpslMode === 'custom'" class="tpsl__rules">
            <div v-for="(rule, i) in tpslRules.slice(0, 3)" :key="i" class="tpsl__rule">
              <span class="tpsl__index">#{{ i + 1 }}</span>
              <span class="tpsl__pill"><span>{{ rule.kind === 'sl' ? (isEn ? 'SL' : '止损') : (isEn ? 'TP' : '止盈') }}</span><b>{{ rule.trigger }} <em>%</em></b></span>
              <span class="tpsl__pill"><span>{{ isEn ? 'Sell' : '卖出' }}</span><b>{{ rule.sell }} <em>%</em></b></span>
              <img class="tpsl__remove" :src="subtractIcon" alt="" @click="tpslRules.splice(i, 1)" />
            </div>
            <div class="tpsl__add" @click="tpslSheet = true">{{ isEn ? '+ Add/edit more rules' : '+ 添加/编辑更多规则' }}</div>
          </div>
        </div>

        <button
          class="spot__submit"
          :class="[isBuy ? 'is-buy' : 'is-sell', { 'is-disabled': submitDisabled }]"
          :disabled="submitting"
          @click="onSubmitClick"
        >
          <van-loading v-if="submitting" size="16" color="#fff" />
          <template v-else-if="!loggedIn">{{ $t('trade.loginAction') }}</template>
          <template v-else>{{ submitLabel }}</template>
        </button>

        <div class="preset" @click="$router.push({ path: '/profile/trade-presets', query: { chain } })">
          <span v-if="mevSupported" class="preset__chip">
            <img :src="mevIcon" alt="" />{{ mevOn ? (isEn ? 'On' : '开') : (isEn ? 'Off' : '关') }}
          </span>
          <span class="preset__chip"><img :src="slippageIcon" alt="" />{{ slippageText }}</span>
          <span class="preset__chip"><img :src="gasIcon" alt="" />{{ gasFeeText }}</span>
          <img class="preset__arrow" :src="chevronIcon" alt="" />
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
            <span>{{ isEn ? 'Price(USDT)' : '价格(USDT)' }}</span>
            <span>{{ isEn ? 'Value' : '价值' }}</span>
          </div>
        </div>
        <div class="tape__list">
          <div v-if="tapeLoading && !visibleTape.length">
            <div v-for="i in tapeRows" :key="i" class="tape__row tape__row--skeleton"><i /><i /></div>
          </div>
          <div v-for="t in visibleTape" :key="t.key" class="tape__row" :class="t.buy ? 'up' : 'down'">
            <span>{{ t.price }}</span>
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

    <van-popup v-model:show="modeSheet" position="bottom" round teleport="body" class="mode-sheet">
      <div class="sheet-handle" />
      <button
        v-for="item in modeActions"
        :key="item.value"
        type="button"
        class="mode-sheet__row"
        @click="onModeSelect(item)"
      >
        <span>{{ item.name }}</span>
        <img v-if="orderMode === item.value" :src="checkIcon" alt="" />
      </button>
    </van-popup>

    <van-popup v-model:show="moreOpen" position="bottom" round teleport="body" class="more-sheet">
      <div class="sheet-handle" />
      <div class="more-sheet__row">
        <button type="button" class="more-sheet__item" @click="toggleTradeFavorite">
          <span class="more-sheet__tile"><img :src="favorite ? favOnIcon : favIcon" alt="" /></span>
          <span>{{ isEn ? 'Favorite' : '收藏' }}</span>
        </button>
        <button type="button" class="more-sheet__item" @click="openPreferences">
          <span class="more-sheet__tile"><img :src="prefsIcon" alt="" /></span>
          <span>{{ isEn ? 'Preferences' : '偏好设置' }}</span>
        </button>
        <button type="button" class="more-sheet__item" @click="openReceiveFromMore">
          <span class="more-sheet__tile"><img :src="receiveIcon" alt="" /></span>
          <span>{{ isEn ? 'Receive' : '接收' }}</span>
        </button>
        <button type="button" class="more-sheet__item" @click="openSecurityFromMore">
          <span class="more-sheet__tile"><img :src="securityIcon" alt="" /></span>
          <span>{{ isEn ? 'Security' : '安全检测' }}</span>
        </button>
      </div>
    </van-popup>

    <van-popup v-model:show="tpslSheet" position="bottom" round teleport="body" class="tpsl-sheet">
      <div class="sheet-handle" />
      <h3>{{ isEn ? 'TP/SL' : '止盈止损' }}</h3>
      <p class="tpsl-sheet__desc">{{ isEn ? 'Sell percentage is based on the amount filled by this buy.' : '卖出比例按本次买入成交的数量计算，与已有持仓无关。' }}</p>
      <div v-for="(rule, i) in tpslRules" :key="i" class="tpsl-sheet__rule">
        <button type="button" class="tpsl-sheet__kind" @click="rule.kind = rule.kind === 'sl' ? 'tp' : 'sl'">
          {{ rule.kind === 'sl' ? (isEn ? 'SL' : '止损') : (isEn ? 'TP' : '止盈') }}
        </button>
        <input v-model="rule.trigger" type="text" inputmode="decimal" :placeholder="isEn ? 'Trigger %' : '触发 %'" />
        <input v-model="rule.sell" type="text" inputmode="decimal" :placeholder="isEn ? 'Sell %' : '卖出 %'" />
        <img :src="subtractIcon" alt="" @click="tpslRules.splice(i, 1)" />
      </div>
      <div class="tpsl-sheet__adds">
        <button type="button" :disabled="tpCount >= 3" @click="tpslRules.push({ kind: 'tp', trigger: '', sell: '' })">+ {{ isEn ? 'Take profit' : '止盈' }}</button>
        <button type="button" :disabled="slCount >= 3" @click="tpslRules.push({ kind: 'sl', trigger: '', sell: '' })">+ {{ isEn ? 'Stop loss' : '止损' }}</button>
      </div>
      <button type="button" class="tpsl-sheet__ok" @click="tpslSheet = false">{{ isEn ? 'Confirm' : '确定' }}</button>
    </van-popup>

    <van-popup v-model:show="paySheet" position="bottom" round teleport="body" class="currency-sheet">
      <div class="sheet-handle" />
      <h3>{{ isBuy ? (isEn ? 'Select payment currency' : '选择支付币种') : (isEn ? 'Select receive currency' : '选择接收币种') }}</h3>
      <div class="currency-sheet__head">
        <span>{{ isEn ? 'Token' : '代币' }}</span>
        <span>{{ isEn ? 'Available' : '可用' }}</span>
      </div>
      <div
        v-for="(a, i) in payAssets"
        :key="`${a.symbol}-${a.address}`"
        class="currency-sheet__row"
        :class="{ 'is-selected': i === payIndex }"
        @click="onPaySelect(a, i)"
      >
        <span class="currency-sheet__avatar">
          <img :src="a.logo || placeholder" alt="" @error="onLogoError" />
          <img v-if="chainLogo" class="currency-sheet__chain" :src="chainLogo" alt="" />
        </span>
        <span class="currency-sheet__name">
          <b>{{ a.symbol }}</b>
          <small>{{ currencyPrice(a) }}</small>
        </span>
        <span class="currency-sheet__bal">
          <b>{{ currencyBalance(a) }}</b>
          <small>{{ currencyUsd(a) }}</small>
        </span>
      </div>
    </van-popup>

    <van-popup v-model:show="confirmOpen" position="bottom" round teleport="body" class="confirm-sheet" @closed="onConfirmClosed">
      <div class="sheet-handle" />
      <h3>{{ confirmTitle }}</h3>
      <div class="confirm-sheet__token">
        <span class="confirm-sheet__avatar">
          <img :src="tokenLogo || placeholder" alt="" @error="onLogoError" />
          <img v-if="chainLogo" class="confirm-sheet__chain" :src="chainLogo" alt="" />
        </span>
        <span>
          <b>{{ token.symbol }}</b>
          <span class="confirm-sheet__tags">
            <i :class="isBuy ? 'buy' : 'sell'">{{ confirmModeTag }}</i>
            <i :class="isBuy ? 'buy' : 'sell'">{{ isBuy ? $t('trade.buy') : $t('trade.sell') }}</i>
          </span>
        </span>
      </div>
      <div class="confirm-sheet__card">
        <div class="confirm-sheet__row">
          <span>{{ isEn ? 'Fill price/MCap' : '成交价格/市值' }}</span>
          <b>{{ confirmPrice }} / {{ confirmMcap }}</b>
        </div>
        <div class="confirm-sheet__row">
          <span>{{ isBuy ? (isEn ? 'Buy amount' : '买入数量') : (isEn ? 'Sell amount' : '卖出数量') }}</span>
          <b>{{ confirmAmountText }} {{ inSymbol }}<em v-if="confirmInputUsd"> (≈{{ confirmInputUsd }})</em></b>
        </div>
        <div class="confirm-sheet__row">
          <span>{{ isEn ? 'Est. receive' : '预计获得' }}</span>
          <b>{{ estimateText }}</b>
        </div>
        <div v-if="orderMode !== 'limit' && confirmMinOut" class="confirm-sheet__row">
          <span>{{ isEn ? 'Min. receive' : '最低收到' }}</span>
          <b>{{ confirmMinOut }} {{ isBuy ? token.symbol : paySymbol }}</b>
        </div>
        <div class="confirm-sheet__row">
          <span>{{ isEn ? 'Est. Gas' : '预估 Gas' }}</span>
          <b>{{ gasFeeText }}</b>
        </div>
        <div class="confirm-sheet__row">
          <span>{{ isEn ? 'Fee' : '手续费' }}</span>
          <b>{{ confirmFee }}</b>
        </div>
      </div>
      <label class="confirm-sheet__skip" @click.prevent="confirmSkip = !confirmSkip">
        <img :src="confirmSkip ? checkboxOnIcon : checkboxOffIcon" alt="" />
        <span>{{ isEn ? "Don't show again (change this in Preferences from the top-right menu)" : '不再提示 (您可在交易页右上角菜单【偏好设置】更改设置)' }}</span>
      </label>
      <button type="button" class="confirm-sheet__btn" :class="isBuy ? 'is-buy' : 'is-sell'" @click="acceptConfirm">{{ confirmTitle }}</button>
    </van-popup>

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
import { Popup, showToast } from 'vant'
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import ordersIcon from '@/assets/images/exchange/orders.svg'
import klineIcon from '@/assets/images/exchange/kline_dark.svg'
import moreIcon from '@/assets/images/exchange/more_fill_dark.svg'
import arrowDownIcon from '@/assets/images/exchange/arrow_down_fill_dark.svg'
import downFillIcon from '@/assets/images/exchange/cex_down_fill_dark.svg'
import addFundsIcon from '@/assets/images/exchange/circle_out_add.svg'
import checkboxOnIcon from '@/assets/images/exchange/checkbox_checked_dark.svg'
import checkboxOffIcon from '@/assets/images/exchange/checkbox_unchecked.svg'
import subtractIcon from '@/assets/images/exchange/circle_out_subtract.svg'
import mevIcon from '@/assets/images/exchange/mev_shield.svg'
import slippageIcon from '@/assets/images/exchange/slippage_candle.svg'
import gasIcon from '@/assets/images/exchange/gas_pump.svg'
import chevronIcon from '@/assets/images/exchange/chevron_right_12.svg'
import checkIcon from '@/assets/images/exchange/order_type_check_dark.svg'
import favIcon from '@/assets/images/exchange/more_favorite_dark.svg'
import favOnIcon from '@/assets/images/token-detail/star_filled.svg'
import prefsIcon from '@/assets/images/exchange/more_prefs_dark.svg'
import receiveIcon from '@/assets/images/exchange/more_receive_dark.svg'
import securityIcon from '@/assets/images/exchange/more_security_dark.svg'
import AmountSlider from '@/components/trade/AmountSlider.vue'
import TokenKlineChart from '@/components/token/TokenKlineChart.vue'
import { addTokenFavorite, getTokenFavorite, removeTokenFavorite } from '@/api/token'
import TradeTokenSheet from '@/components/trade/TradeTokenSheet.vue'
import TradeOrderList from '@/components/trade/TradeOrderList.vue'
import TradePresetSheet from '@/components/trade/TradePresetSheet.vue'
import SwapPanel from '@/components/trade/SwapPanel.vue'
import SecurityPasswordSheet from '@/components/common/SecurityPasswordSheet.vue'
import { openAstraCoreApp } from '@/utils/openApp'
import { expectOrder, orderIdFromResponse } from '@/utils/tradePush'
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
  settingForSide,
  sanitizeAmount,
  sellSlotPercent,
  spendableAfterGas,
  toBaseUnits,
  tpslRulesIssue,
  visibleSlippageBps,
  walletFor
} from '@/utils/trade'

const PERCENTS = [25, 50, 75, 100]
const TAPE_ROWS_MAX = 50
const TAPE_ROWS_DEFAULT = 8
const TAPE_ROW_PX = 40
const POLL_MS = 10000
const QUOTE_DEBOUNCE_MS = 500
const PAIR_KEY = 'trade_pair'
const QUOTE_TTL_MS = 30000

const has = (v) => v !== null && v !== undefined && v !== ''
const formatCount = (v) => (has(v) ? formatAmount(v, { prefix: '' }) : '--')
// one row per fill: (tx_hash, log_index) — same key shape as TokenTradesPanel
const tradeKey = (hash, logIndex, trader) => `${hash || ''}-${logIndex || ''}-${trader || ''}`

export function readTradePrefs() {
  const defaults = {
    marketOrderConfirm: true,
    limitOrderConfirm: true,
    closeAllConfirm: true,
    cancelAllOrdersConfirm: true,
    pullExpandKline: true
  }
  try {
    return { ...defaults, ...(JSON.parse(localStorage.getItem('trade_preferences') || '{}') || {}) }
  } catch (e) {
    return defaults
  }
}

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
    AmountSlider,
    TokenKlineChart,
    [Popup.name]: Popup
  },
  data() {
    const saved = readSavedPair()
    const tab = this.$route.query.tab
    return {
      placeholder,
      percents: PERCENTS,
      tapeRows: TAPE_ROWS_DEFAULT,
      topTab: tab === 'swap' ? tab : 'spot',
      ordersIcon,
      klineIcon,
      moreIcon,
      arrowDownIcon,
      downFillIcon,
      addFundsIcon,
      checkboxOnIcon,
      checkboxOffIcon,
      subtractIcon,
      mevIcon,
      slippageIcon,
      gasIcon,
      chevronIcon,
      checkIcon,
      favIcon,
      favOnIcon,
      prefsIcon,
      receiveIcon,
      securityIcon,
      moreOpen: false,
      confirmOpen: false,
      confirmSkip: false,
      confirmAmount: '',
      favorite: false,
      klineOpen: false,
      tpslSheet: false,
      pullStartY: null,
      pullDistance: 0,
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
      gasEstimate: null,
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
        { key: 'spot', label: this.isEn ? 'Trade' : '交易' },
        { key: 'swap', label: this.isEn ? 'Cross-chain · Swap' : '跨链·闪兑' }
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
        },
        { name: this.isEn ? 'Market Order' : '市价单', value: 'market' },
        { name: this.isEn ? 'Limit Order' : '限价单', value: 'limit' }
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
    sideSetting() {
      return settingForSide(this.tradeSetting, this.isBuy)
    },
    slippageBps() {
      if (this.sideSetting && this.sideSetting.slippageBps > 0) return this.sideSetting.slippageBps
      if (this.customSlippageBps) return this.customSlippageBps
      return this.quote && has(this.quote.slippage_bps) ? Number(this.quote.slippage_bps) : DEFAULT_SLIPPAGE_BPS
    },
    slippageText() {
      if (this.sideSetting && this.sideSetting.autoSlippage) return this.isEn ? 'Auto' : '自动'
      return `${this.slippageBps / 100}%`
    },
    feeText() {
      return (this.quote && this.quote.platform_fee_str) || `${this.feeBps / 100}%`
    },
    confirmTitle() {
      const symbol = this.token.symbol || ''
      return this.isBuy ? (this.isEn ? `Buy ${symbol}` : `买入 ${symbol}`) : (this.isEn ? `Sell ${symbol}` : `卖出 ${symbol}`)
    },
    confirmModeTag() {
      if (this.orderMode === 'oneClick') return this.isEn ? 'One-click' : '一键'
      if (this.orderMode === 'limit') return this.isEn ? 'Limit' : '限价'
      return this.isEn ? 'Market' : '市价'
    },
    confirmPrice() {
      return this.effectiveTokenPrice > 0 ? formatPrice(this.effectiveTokenPrice) : '--'
    },
    confirmMcap() {
      const cap = this.detail && this.detail.market_cap
      return Number(cap) > 0 ? formatAmount(cap) : '--'
    },
    confirmAmountText() {
      return displayAmount(this.confirmAmount)
    },
    confirmInputUsd() {
      const usd = (this.quote && this.quote.usd_amount) || (this.estimate && this.estimate.usd)
      return Number(usd) > 0 ? formatAmount(usd) : ''
    },
    confirmMinOut() {
      return this.estimate && Number(this.estimate.min) > 0 ? displayAmount(this.estimate.min) : ''
    },
    confirmFee() {
      const q = this.quote || {}
      const route = parseFloat(String(q.fee_str || '').replace('%', ''))
      const platform = parseFloat(String(q.platform_fee_str || '').replace('%', ''))
      if (Number.isFinite(route) || Number.isFinite(platform)) {
        const total = (Number.isFinite(route) ? route : 0) + (Number.isFinite(platform) ? platform : 0)
        return `${Number(total.toFixed(4))}%`
      }
      return this.feeText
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
        { label: this.isEn ? 'Holders' : '持币人数', value: formatCount(d.holder_count) }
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
    },
    mevSupported() {
      return String(this.chain || '').toLowerCase() !== 'anubis'
    },
    mevOn() {
      return this.sideSetting ? !!this.sideSetting.mev : true
    },
    gasFeeText() {
      const gas = this.gasEstimate
      if (!gas) return '$--'
      const chain = String(this.chain || '').toLowerCase()
      const native = (this.natives || []).find((n) => String(n.chain || '').toLowerCase() === chain && n.type === 'native')
      const nativePrice = Number(native && native.coin_price)
      if (!(nativePrice > 0)) return '$--'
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
      if (chain === 'solana') {
        const amount = legacy ? raw / 1e9 : raw
        usd = amount * nativePrice
      } else if (legacy) {
        usd = (raw / 1e18) * nativePrice * 900000
      } else {
        const quoted = Number(tier === 0 ? val('standard') || val('slow') : val('fast') || val('standard'))
        usd = quoted * nativePrice
      }
      if (!(usd > 0)) return '$--'
      return formatAmount(usd)
    },
    tpCount() {
      return this.tpslRules.filter((r) => r.kind !== 'sl').length
    },
    slCount() {
      return this.tpslRules.filter((r) => r.kind === 'sl').length
    },
    hasInput() {
      if (this.orderMode === 'oneClick') return this.slotIndex >= 0
      return this.amountNum > 0
    },
    insufficient() {
      if (!this.loggedIn || this.availableRaw === null) return false
      if (!this.isBuy && !(Number(this.availableRaw) > 0)) return true
      if (!this.hasInput || !(this.amountNum > 0)) return false
      return amountExceedsAvailable(this.amount, this.spendBase() || '0', this.inDecimals)
    },
    submitDisabled() {
      if (!this.loggedIn) return false
      if (this.insufficient && !this.isBuy) return true
      if (!this.hasInput) return true
      if (this.orderMode === 'limit' && !(Number(this.limitPrice) > 0)) return true
      return false
    },
    submitLabel() {
      const side = this.isBuy ? this.$t('trade.buy') : this.$t('trade.sell')
      if (this.insufficient) {
        const symbol = this.isBuy ? this.paySymbol : this.token.symbol
        if (this.isBuy) return this.isEn ? `${symbol} insufficient, top up` : `${symbol}余额不足，去充值`
        return this.isEn ? `${symbol} insufficient` : `${symbol}余额不足`
      }
      if (this.amountNum > 0 && !amountMeetsMinUnit(this.amount, this.inDecimals)) {
        return this.isEn ? 'Amount is below minimum unit' : '金额过小，低于该币种最小精度'
      }
      return side
    }
  },
  watch: {
    '$route.query': {
      handler() {
        if (this.$route.path !== '/trade') return
        this.syncFromRoute()
      }
    },
    address() {
      this.klineOpen = false
      this.loadFavorite()
    },
    orderMode() {
      this.$nextTick(() => this.syncTapeHeight())
    },
    tpslEnabled() {
      this.$nextTick(() => this.syncTapeHeight())
    },
    isBuy() {
      this.$nextTick(() => this.syncTapeHeight())
    }
  },
  created() {
    this.syncFromRoute(true)
    this.loadNatives()
    this.loadFavorite()
  },
  mounted() {
    this.bindTapeObserver()
    this.$nextTick(() => this.syncTapeHeight())
    this._onTradeUpdated = () => this.loadAccount()
    window.addEventListener('astracore:trade-updated', this._onTradeUpdated)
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
    window.removeEventListener('astracore:trade-updated', this._onTradeUpdated)
    this.offPage = true
    this.stopPoll()
    this.unsubWs()
    this.unbindTapeObserver()
    clearTimeout(this.quoteTimer)
  },
  methods: {
    syncFromRoute(initial = false) {
      const q = this.$route.query || {}
      if (q.tab === 'swap' || q.tab === 'spot') this.topTab = q.tab
      else if (q.tab === 'perp') this.topTab = 'spot'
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
    goReceive() {
      if (!getToken()) {
        goLogin(this.$router, '/receive')
        return
      }
      this.$router.push('/receive')
    },
    openPreferences() {
      this.moreOpen = false
      this.$router.push('/trade/preferences')
    },
    openReceiveFromMore() {
      this.moreOpen = false
      this.goReceive()
    },
    openSecurityFromMore() {
      this.moreOpen = false
      if (!this.chain || !this.address) return
      this.$router.push({
        path: `/token/${encodeURIComponent(this.chain)}/${encodeURIComponent(this.address)}`,
        query: { tab: 'security' }
      })
    },
    async loadFavorite() {
      if (!getToken() || !this.address) {
        this.favorite = false
        return
      }
      try {
        const res = await getTokenFavorite(this.chain, this.address)
        this.favorite = !!(res && res.ok && res.data === true)
      } catch (e) {
        this.favorite = false
      }
    },
    async toggleTradeFavorite() {
      this.moreOpen = false
      if (!getToken()) {
        goLogin(this.$router, this.$route.fullPath)
        return
      }
      try {
        const res = this.favorite
          ? await removeTokenFavorite(this.chain, this.address)
          : await addTokenFavorite(this.chain, this.address)
        if (res && res.ok) {
          this.favorite = !this.favorite
          showToast(this.favorite ? (this.isEn ? 'Added to favorites' : '已收藏') : (this.isEn ? 'Removed from favorites' : '已取消收藏'))
        }
      } catch (e) {
        showToast(this.isEn ? 'Favorite failed' : '收藏失败')
      }
    },
    ensureOneClickAmount() {
      if (this.orderMode !== 'oneClick' || this.amountNum > 0 || this.slotIndex < 0) return
      const slot = this.oneClickSlots[this.slotIndex]
      if (this.isBuy) {
        this.amount = sanitizeAmount(String(slot || ''), this.inDecimals)
        return
      }
      const pct = sellSlotPercent(slot)
      const base = this.availableRaw
      if (!(compareDecimal(base || '0', '0') > 0)) return
      this.percent = pct
      this.sellAll = pct >= 100
      this.amount = pct >= 100 ? String(base) : percentOf(base, pct, this.inDecimals)
    },
    onSubmitClick() {
      if (!this.loggedIn) {
        this.submit()
        return
      }
      if (this.insufficient && this.isBuy) {
        this.goReceive()
        return
      }
      if (this.submitDisabled) return
      this.ensureOneClickAmount()
      const prefs = readTradePrefs()
      const skip = this.orderMode === 'limit' ? !prefs.limitOrderConfirm : !prefs.marketOrderConfirm
      this.submit(null, skip)
    },
    onPullStart(e) {
      const top = window.scrollY || document.documentElement.scrollTop || 0
      if (top > 0 || this.topTab !== 'spot' || this.klineOpen) return
      if (!readTradePrefs().pullExpandKline) return
      this.pullStartY = e.touches[0].clientY
      this.pullDistance = 0
    },
    onPullMove(e) {
      if (this.pullStartY === null) return
      this.pullDistance = e.touches[0].clientY - this.pullStartY
    },
    onPullEnd() {
      if (this.pullStartY !== null && this.pullDistance >= 120) this.klineOpen = true
      this.pullStartY = null
      this.pullDistance = 0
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
      this.gasEstimate = null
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
      let rows = Math.max(1, Math.min(TAPE_ROWS_MAX, Math.ceil(room / TAPE_ROW_PX)))
      if (!this.tapeLoading) rows = Math.min(rows, Math.max(this.tape.length, 1))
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
    // 切换代币后，上一个币的慢响应不能再写进来：现价会跟着错，确认框和预估都按错的价格算
    isCurrentPair(chain, address) {
      return chain === this.chain && address === this.address
    },
    async loadDetail(quiet = false) {
      const { chain, address } = this
      try {
        const res = await getTokenDetail(chain, address, { silent: true })
        if (!this.isCurrentPair(chain, address)) return
        if (res && res.ok && res.data) {
          this.detail = res.data
          // left the page while loading: subscribing now would leak the topics (and keep the WS open)
          if (this.offPage) return
          // Rebind price/transaction topics once REST topics are available
          this.subWs()
        }
      } catch (e) {
        if (!quiet && this.isCurrentPair(chain, address)) this.detail = null
      }
    },
    async loadTape(quiet = false) {
      const { chain, address } = this
      if (!quiet) this.tapeLoading = true
      try {
        const res = await getTokenTransactions(
          chain,
          address,
          { method: 'token', limit: TAPE_ROWS_MAX },
          { silent: true }
        )
        if (!this.isCurrentPair(chain, address)) return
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
        if (!quiet && this.isCurrentPair(chain, address)) this.tape = []
      } finally {
        if (this.isCurrentPair(chain, address)) this.tapeLoading = false
      }
    },
    async loadGas() {
      try {
        const chain = this.chain
        const res = await getGasPrice(chain === 'sol' ? 'solana' : chain, { silent: true })
        // models.EstimateGas: { recommended: { value } } in wei (same read as TradeQuickSheet)
        if (chain !== this.chain || !res || !res.ok || !res.data) return
        this.gasEstimate = res.data
        const wei = Number((res.data.recommended || res.data.medium || {}).value)
        if (wei > 0) this.gasGwei = displayAmount(wei / 1e9, 3)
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
        const setting = await loadTradeSetting(chain, from)
        if (chain !== this.chain) return
        this.tradeSetting = setting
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
    currencyBalance(a) {
      if (!getToken()) return '--'
      const bal = balanceOf(this.balances, a)
      return bal === null || bal === undefined ? '0' : displayAmount(bal)
    },
    currencyUsd(a) {
      const bal = Number(balanceOf(this.balances, a) || 0)
      const price = Number(a.price || 0)
      if (!getToken() || !(price > 0)) return '--'
      return formatAmount(bal * price)
    },
    currencyPrice(a) {
      return Number(a.price) > 0 ? formatPrice(a.price) : '--'
    },
    openConfirm() {
      this.confirmSkip = false
      this.confirmAmount = this.amount
      this.confirmOpen = true
      return new Promise((resolve) => {
        this._confirmResolve = resolve
      })
    },
    acceptConfirm() {
      const resolve = this._confirmResolve
      this._confirmResolve = null
      this.confirmOpen = false
      if (resolve) resolve(true)
    },
    onConfirmClosed() {
      const resolve = this._confirmResolve
      this._confirmResolve = null
      if (resolve) resolve(false)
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
        if (this.sideSetting && this.sideSetting.slippageBps > 0) params.slippage_bps = this.sideSetting.slippageBps
        if (this.sideSetting) params.priority_fee = this.sideSetting.priorityFee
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
    async submit(secAuth = null, skipConfirm = false) {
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

        if (!secAuth && !skipConfirm) {
          const sideText = this.isBuy ? this.$t('trade.buy') : this.$t('trade.sell')
          const modeText =
            this.orderMode === 'limit'
              ? (this.isEn ? 'Limit' : '限价')
              : this.orderMode === 'oneClick'
                ? (this.isEn ? 'One-click' : '一键')
                : (this.isEn ? 'Market' : '市价')
          void sideText
          void modeText
          const accepted = await this.openConfirm()
          if (!accepted) return
          if (this.confirmSkip) {
            const prefs = readTradePrefs()
            if (this.orderMode === 'limit') prefs.limitOrderConfirm = false
            else prefs.marketOrderConfirm = false
            try {
              localStorage.setItem('trade_preferences', JSON.stringify(prefs))
            } catch (e) {
              // storage unavailable
            }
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
        const slip = visibleSlippageBps(this.sideSetting)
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
            expectOrder(orderIdFromResponse(res.data))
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
  gap: 48px;
  height: 96px;
  padding: 0 32px;
  &__item {
    position: relative;
    height: 96px;
    font-size: 32px;
    font-weight: 500;
    color: var(--text-tertiary);
    &.is-active {
      font-weight: 600;
      color: var(--text-primary);
    }
  }
  &__history {
    margin-left: auto;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 48px;
    height: 48px;
    img {
      width: 48px;
      height: 48px;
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
    min-width: 0;
    margin-left: 24px;
    display: flex;
    align-items: center;
  }
  &__symbol {
    font-size: 36px;
    font-weight: 500;
    line-height: 44px;
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  &__caret {
    flex: none;
    margin-left: 8px;
    width: 32px;
    height: 32px;
  }
  &__actions {
    display: flex;
    align-items: center;
    gap: 32px;
    flex-shrink: 0;
  }
  &__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    cursor: pointer;
    img {
      width: 40px;
      height: 40px;
      display: block;
    }
  }
  &__body {
    display: flex;
    align-items: stretch;
    gap: 16px;
    padding: 16px 32px 0;
  }
  &__kline {
    position: relative;
    background: #000;
  }
  &__kline-collapse {
    position: absolute;
    top: 8px;
    right: 16px;
    z-index: 2;
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 12px 20px;
    border-radius: 999px;
    background: rgba(30, 30, 30, 0.92);
    color: var(--text-secondary);
    font-size: 24px;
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
    height: 64px;
    margin-top: 32px;
    border: 0;
    border-radius: 999px;
    font-size: 28px;
    font-weight: 500;
    color: #fff;
    cursor: pointer;
    &.is-buy {
      background: var(--accent);
      color: #fff;
    }
    &.is-disabled {
      background: var(--accent-disable) !important;
      color: var(--text-tertiary) !important;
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
    margin-top: 16px;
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
    height: 2px;
    margin-top: 24px;
    background: var(--border-gutter);
  }
}

.side {
  display: flex;
  width: 100%;
  height: 56px;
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
    font-size: 28px;
    font-weight: 400;
    color: var(--text-tertiary);
    cursor: pointer;
    &.is-buy {
      background: var(--accent);
      color: #fff;
    }
    &.is-sell {
      background: var(--down);
      color: #fff;
    }
  }
}

.field {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 56px;
  margin-top: 16px;
  padding: 0 16px;
  border-radius: 8px;
  background: var(--bg-card);
  font-size: 24px;
  font-weight: 500;
  color: var(--text-primary);
  &--select {
    cursor: pointer;
  }
  &--input {
    border-radius: 12px;
  }
  &__caret {
    flex: none;
    width: 36px;
    height: 36px;
  }
  &__input {
    flex: 1;
    min-width: 0;
    border: 0;
    background: transparent;
    color: var(--text-primary);
    font-size: 24px;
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
  margin-top: 24px;
  &__toggle {
    display: flex;
    align-items: center;
    height: 32px;
  }
  &__label {
    font-size: 22px;
    color: var(--text-tertiary);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  &__check {
    margin-left: auto;
    width: 28px;
    height: 28px;
  }
  &__hint {
    margin: 4px 0 0;
    font-size: 20px;
    line-height: 28px;
    color: var(--text-tertiary);
  }
  &__modes {
    display: flex;
    gap: 20px;
    margin-top: 16px;
  }
  &__chip {
    flex: 1;
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 8px;
    border: 2px solid transparent;
    background: var(--bg-card);
    color: var(--text-tertiary);
    font-size: 20px;
    box-sizing: border-box;
    &.is-active {
      border-color: var(--text-primary);
      color: var(--text-primary);
    }
  }
  &__rules {
    margin-top: 16px;
    padding: 0 32px 16px;
  }
  &__rule {
    position: relative;
    display: flex;
    gap: 8px;
    padding: 8px 0;
  }
  &__index {
    position: absolute;
    left: -28px;
    top: 14px;
    font-size: 20px;
    color: var(--text-tertiary);
  }
  &__pill {
    flex: 1;
    display: flex;
    align-items: center;
    height: 40px;
    padding: 0 8px;
    border-radius: 8px;
    background: var(--bg-card);
    font-size: 20px;
    color: var(--text-tertiary);
    b {
      margin-left: auto;
      font-weight: 400;
      color: var(--text-primary);
    }
    em {
      font-style: normal;
      color: var(--text-tertiary);
    }
  }
  &__remove {
    position: absolute;
    right: -28px;
    top: 16px;
    width: 24px;
    height: 24px;
  }
  &__add {
    height: 40px;
    margin-top: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 8px;
    background: var(--bg-card);
    color: var(--text-primary);
    font-size: 20px;
  }
}

.pct {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-top: 16px;
  margin-bottom: 16px;
  &__chip {
    height: 56px;
    line-height: 52px;
    text-align: center;
    border-radius: 12px;
    border: 2px solid transparent;
    background: var(--bg-card);
    color: var(--text-primary);
    font-size: 24px;
    box-sizing: border-box;
    cursor: pointer;
    &.is-active {
      border-color: var(--text-primary);
    }
  }
}

.kv {
  display: flex;
  align-items: center;
  height: 32px;
  margin-top: 16px;
  font-size: 24px;
  &__add {
    width: 28px;
    height: 28px;
    margin-left: 8px;
  }
  &__label {
    color: var(--text-tertiary);
  }
  &__value {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--text-primary);
    font-variant-numeric: tabular-nums;
    text-align: right;
  }
}

.preset {
  position: relative;
  display: flex;
  align-items: center;
  gap: 24px;
  margin-top: 32px;
  padding-right: 28px;
  cursor: pointer;
  &__chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: var(--text-tertiary);
    font-size: 22px;
    img {
      width: 24px;
      height: 24px;
    }
  }
  &__arrow {
    position: absolute;
    right: 0;
    width: 24px;
    height: 24px;
  }
}

.mini {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 40px;
  font-size: 24px;
  &__label {
    font-size: 22px;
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
    margin-top: 16px;
    padding-bottom: 8px;
    font-size: 24px;
    color: var(--text-tertiary);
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
    font-variant-numeric: tabular-nums;
    &.up {
      color: var(--up);
    }
    &.down {
      color: var(--down);
    }
    .up {
      color: var(--up);
    }
    .down {
      color: var(--down);
    }
    &.up,
    &.down {
      span {
        color: inherit;
      }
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

<style lang="scss">
.sheet-handle {
  width: 62px;
  height: 6px;
  margin: 12px auto 0;
  border-radius: 99px;
  background: var(--text-tertiary);
}
.currency-sheet.van-popup,
.confirm-sheet.van-popup {
  background: #111;
  padding-bottom: calc(48px + env(safe-area-inset-bottom));
  color: #fff;
  h3 {
    margin: 24px 0 16px;
    padding: 0 32px;
    font-size: 32px;
    font-weight: 600;
    color: #fff;
  }
}
.currency-sheet {
  &__head {
    display: flex;
    justify-content: space-between;
    padding: 16px 32px;
    font-size: 24px;
    color: #8c8c8c;
  }
  &__row {
    display: flex;
    align-items: center;
    padding: 24px 32px;
    &.is-selected {
      background: #1e1e1e;
    }
  }
  &__avatar {
    position: relative;
    width: 72px;
    height: 72px;
    margin-right: 24px;
    > img:first-child {
      width: 72px;
      height: 72px;
      border-radius: 50%;
      object-fit: cover;
    }
  }
  &__chain {
    position: absolute;
    right: -2px;
    bottom: -2px;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    border: 2px solid #111;
  }
  &__name,
  &__bal {
    display: flex;
    flex-direction: column;
    gap: 4px;
    b {
      font-size: 28px;
      font-weight: 600;
      color: #fff;
    }
    small {
      font-size: 22px;
      color: #8c8c8c;
    }
  }
  &__name {
    flex: 1;
  }
  &__bal {
    align-items: flex-end;
  }
}
.confirm-sheet {
  &__token {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 36px 32px 12px;
    b {
      display: block;
      font-size: 36px;
      font-weight: 500;
      line-height: 52px;
    }
  }
  &__avatar {
    position: relative;
    width: 96px;
    height: 96px;
    > img:first-child {
      width: 96px;
      height: 96px;
      border-radius: 50%;
      object-fit: cover;
    }
  }
  &__chain {
    position: absolute;
    right: -2px;
    bottom: -2px;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    border: 2px solid #111;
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
  &__card {
    display: flex;
    flex-direction: column;
    gap: 24px;
    margin: 24px 32px 0;
    padding: 24px;
    border-radius: 12px;
    background: #1e1e1e;
  }
  &__row {
    display: flex;
    justify-content: space-between;
    gap: 24px;
    font-size: 24px;
    line-height: 32px;
    > span {
      color: #8c8c8c;
    }
    b {
      font-weight: 400;
      text-align: right;
      color: #fff;
      em {
        font-style: normal;
        color: #8c8c8c;
      }
    }
  }
  &__skip {
    display: flex;
    align-items: center;
    gap: 12px;
    margin: 16px 32px 0;
    font-size: 24px;
    color: #8c8c8c;
    img {
      width: 32px;
      height: 32px;
    }
  }
  &__btn {
    display: block;
    width: calc(100% - 64px);
    height: 88px;
    margin: 32px 32px 0;
    border: 0;
    border-radius: 999px;
    font-size: 32px;
    font-weight: 500;
    color: #fff;
    &.is-buy {
      background: #03c376;
    }
    &.is-sell {
      background: #fa5151;
    }
  }
}
.mode-sheet.van-popup,
.more-sheet.van-popup,
.tpsl-sheet.van-popup {
  background: var(--bg-card);
  padding-bottom: calc(68px + env(safe-area-inset-bottom));
}
.mode-sheet {
  padding-left: 32px;
  padding-right: 32px;
  &__row {
    display: flex;
    align-items: center;
    width: 100%;
    padding: 24px 0;
    margin-top: 0;
    border: 0;
    background: transparent;
    color: var(--text-primary);
    font-size: 32px;
    text-align: left;
    img {
      width: 40px;
      height: 40px;
      margin-left: auto;
    }
  }
}
.more-sheet__row {
  display: flex;
  padding: 32px 24px 0;
}
.more-sheet__item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  border: 0;
  background: transparent;
  color: var(--text-secondary);
  font-size: 24px;
}
.more-sheet__tile {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 88px;
  height: 88px;
  border-radius: 16px;
  background: var(--bg-elevated);
  img {
    width: 48px;
    height: 48px;
  }
}
.tpsl-sheet {
  padding: 0 32px;
  h3 {
    margin: 24px 0 16px;
    font-size: 36px;
    font-weight: 600;
    color: var(--text-primary);
  }
  &__desc {
    margin: 0 0 24px;
    font-size: 24px;
    color: var(--text-tertiary);
  }
  &__rule {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-bottom: 16px;
    input {
      flex: 1;
      min-width: 0;
      height: 80px;
      padding: 0 20px;
      border: 0;
      border-radius: 16px;
      background: var(--bg-elevated);
      color: var(--text-primary);
      font-size: 28px;
    }
    img {
      width: 32px;
      height: 32px;
    }
  }
  &__kind {
    width: 120px;
    height: 80px;
    border: 0;
    border-radius: 16px;
    background: var(--bg-elevated);
    color: var(--text-primary);
    font-size: 26px;
  }
  &__adds {
    display: flex;
    gap: 16px;
    button {
      flex: 1;
      height: 96px;
      border: 0;
      border-radius: 16px;
      background: var(--bg-elevated);
      color: var(--text-primary);
      font-size: 28px;
      &:disabled {
        opacity: 0.4;
      }
    }
  }
  &__ok {
    width: 100%;
    height: 80px;
    margin-top: 32px;
    border: 0;
    border-radius: 999px;
    background: var(--accent);
    color: #fff;
    font-size: 28px;
    font-weight: 500;
  }
}
</style>
