<template>
  <div class="spot">
    <!-- token bar (Flutter _TokenBar) -->
    <header class="spot__bar">
      <div class="spot__pair" @click="sheet = true">
        <div class="spot__avatar">
          <img class="spot__logo" :src="tokenLogo || placeholder" alt="" @error="onLogoError" />
          <img v-if="chainLogo" class="spot__chain" :src="chainLogo" alt="" />
        </div>
        <span class="spot__symbol">{{ token.symbol || '选择代币' }}</span>
        <i class="spot__caret" />
      </div>
      <span class="spot__icon" @click="openDetail">
        <svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 19h16" />
          <path d="M7 15V9M12 15V5M17 15v-4" />
        </svg>
      </span>
    </header>

    <div class="spot__body">
      <!-- left: order form -->
      <div class="spot__form">
        <div class="side">
          <span class="side__chip" :class="{ 'is-buy': isBuy }" @click="setSide(true)">买入</span>
          <span class="side__chip" :class="{ 'is-sell': !isBuy }" @click="setSide(false)">卖出</span>
        </div>

        <div class="field field--select" @click="onMode">
          <span>市价单</span>
          <i class="field__caret" />
        </div>
        <div class="field field--select" @click="paySheet = true">
          <span>{{ isBuy ? `使用 ${paySymbol} 支付` : `兑换为 ${paySymbol}` }}</span>
          <i class="field__caret" />
        </div>

        <div class="field">
          <input
            :value="amount"
            class="field__input"
            type="text"
            inputmode="decimal"
            :placeholder="isBuy ? '支付数量' : '卖出数量'"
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
            {{ p === 100 ? '全部' : `${p}%` }}
          </span>
        </div>

        <div class="kv">
          <span class="kv__label">可用</span>
          <span class="kv__value">{{ availableText }}</span>
        </div>
        <div class="kv">
          <span class="kv__label">预计{{ isBuy ? '得到' : '收到' }}</span>
          <span class="kv__value">{{ estimateText }}</span>
        </div>

        <button
          class="spot__submit"
          :class="isBuy ? 'is-buy' : 'is-sell'"
          :disabled="submitting"
          @click="submit"
        >
          <van-loading v-if="submitting" size="18" color="#fff" />
          <template v-else>{{ isBuy ? '买入' : '卖出' }} {{ token.symbol || '' }}</template>
        </button>

        <div class="preset">
          <span class="preset__chip">滑点 {{ slippageText }}</span>
          <span class="preset__chip">费率 {{ feeText }}</span>
          <span v-if="gasText" class="preset__chip">Gas {{ gasText }}</span>
        </div>
      </div>

      <!-- right: market side (Flutter _MarketSide) -->
      <div class="spot__market">
        <div v-for="s in stats" :key="s.label" class="mini">
          <span class="mini__label">{{ s.label }}</span>
          <span class="mini__value">{{ s.value }}</span>
        </div>
        <div class="spot__price" :class="changeTrend">{{ priceText }}</div>
        <div class="spot__change" :class="changeTrend">{{ changeText }}</div>
        <div class="tape__head">
          <span>价格(USD)</span>
          <span>金额</span>
        </div>
        <div v-if="tapeLoading && !tape.length">
          <div v-for="i in tapeRows" :key="i" class="tape__row tape__row--skeleton"><i /><i /></div>
        </div>
        <div v-for="t in tape" :key="t.key" class="tape__row">
          <span :class="t.buy ? 'up' : 'down'">{{ t.price }}</span>
          <span>{{ t.usd }}</span>
        </div>
      </div>
    </div>

    <!-- quote preview -->
    <section class="quote">
      <div class="quote__head">
        <span class="quote__title">报价</span>
        <span v-if="quoting" class="quote__tag"><van-loading size="12" color="#8C8C8C" /> 询价中</span>
        <span v-else-if="quote" class="quote__tag is-live">实时报价</span>
        <span v-else class="quote__tag">{{ referenceHint }}</span>
      </div>
      <div v-for="r in quoteRows" :key="r.label" class="kv kv--quote">
        <span class="kv__label">{{ r.label }}</span>
        <span class="kv__value">{{ r.value }}</span>
      </div>
    </section>

    <div class="spot__divider" />
    <trade-order-list ref="orders" :token="address" />

    <trade-token-sheet v-model:show="sheet" @select="$emit('pair', $event)" />
    <van-action-sheet
      v-model:show="paySheet"
      :actions="payActions"
      cancel-text="取消"
      teleport="body"
      :title="isBuy ? '支付币种' : '兑换币种'"
      @select="onPaySelect"
    />
  </div>
</template>

<script>
import { ActionSheet, showConfirmDialog, showToast } from 'vant'
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import TradeTokenSheet from '@/components/trade/TradeTokenSheet.vue'
import TradeOrderList from '@/components/trade/TradeOrderList.vue'
import { getTokenDetail, getTokenTransactions } from '@/api/token'
import { createTradeOrder, getGasPrice, getNativeCoinInfo, getTradeQuote, getUserBalances, ORDER_TYPE } from '@/api/trade'
import { getToken } from '@/utils/request'
import { chainIcon } from '@/utils/chain'
import { formatAmount, formatPrice, formatSignedPercent, trendOf } from '@/utils/format'
import {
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
const TAPE_ROWS = 9
const POLL_MS = 10000
const QUOTE_DEBOUNCE_MS = 500
const GAS_CHAINS = ['bsc', 'base', 'monad', 'xone', 'xlayer', 'anubis', 'robinhood']

const has = (v) => v !== null && v !== undefined && v !== ''

export default {
  name: 'TradeSpotPanel',
  components: { TradeTokenSheet, TradeOrderList, [ActionSheet.name]: ActionSheet },
  props: {
    chain: { type: String, required: true },
    address: { type: String, required: true },
    side: { type: String, default: 'buy' },
    active: { type: Boolean, default: true }
  },
  emits: ['pair'],
  data() {
    return {
      placeholder,
      percents: PERCENTS,
      tapeRows: TAPE_ROWS,
      detail: null,
      natives: [],
      payIndex: 0,
      isBuy: this.side !== 'sell',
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
      sheet: false,
      paySheet: false,
      submitting: false,
      quoteSeq: 0,
      quoteTimer: null,
      pollTimer: null
    }
  },
  computed: {
    token() {
      const d = this.detail || {}
      return {
        symbol: d.symbol || '',
        decimals: has(d.decimals) ? Number(d.decimals) : 18,
        price: d.last_price_usd,
        address: this.address
      }
    },
    tokenLogo() {
      return (this.detail && (this.detail.logo_thumb || this.detail.logo_url)) || ''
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
    payActions() {
      return this.payAssets.map((a, i) => ({ name: a.symbol, color: i === this.payIndex ? '#03C376' : undefined }))
    },
    /** asset you give / get for the current side */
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
    /** local estimate from USD prices when the quote API isn't available (guest) */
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
      if (!getToken()) return '参考估算 · 登录后实时询价'
      return this.quoteError ? '参考估算 · 询价失败' : '参考估算'
    },
    quoteRows() {
      const e = this.estimate
      const tokenPrice = Number(this.token.price)
      const payPrice = Number(this.payAsset && this.payAsset.price)
      const rate = tokenPrice > 0 && payPrice > 0 ? tokenPrice / payPrice : NaN
      return [
        { label: `预计${this.isBuy ? '得到' : '收到'}`, value: e ? `${displayAmount(e.out)} ${this.outSymbol}` : '--' },
        { label: '最少得到', value: e ? `${displayAmount(e.min)} ${this.outSymbol}` : '--' },
        { label: '支付价值', value: e && e.usd > 0 ? formatAmount(e.usd) : '--' },
        {
          label: '参考价格',
          value: isFinite(rate) ? `1 ${this.token.symbol} ≈ ${displayAmount(rate)} ${this.paySymbol}` : '--'
        },
        { label: '手续费', value: this.feeText }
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
      if (this.availableRaw === null) return `-- ${this.inSymbol}`
      return `${displayAmount(this.availableRaw)} ${this.inSymbol}`
    },
    priceText() {
      return formatPrice(this.token.price)
    },
    changeText() {
      const v = this.detail && this.detail.price_change_24h
      return has(v) ? formatSignedPercent(v) : '--'
    },
    changeTrend() {
      return trendOf(this.detail && this.detail.price_change_24h)
    },
    stats() {
      const d = this.detail || {}
      return [
        { label: '市值', value: formatAmount(d.market_cap) },
        { label: '24h额', value: formatAmount(d.volume_24h) },
        { label: '流动性', value: formatAmount(d.liquidity) },
        { label: '持有人', value: has(d.holder_count) ? formatAmount(d.holder_count, { prefix: '' }) : '--' }
      ]
    },
    pairKey() {
      return `${this.chain}:${this.address}`
    },
    quoteKey() {
      return [this.chain, this.address, this.isBuy, this.payAsset && this.payAsset.address, this.amount].join('|')
    }
  },
  watch: {
    pairKey: {
      immediate: true,
      handler() {
        this.resetPair()
        this.loadDetail()
        this.loadTape()
        this.loadGas()
        this.loadAccount()
      }
    },
    side(v) {
      this.setSide(v !== 'sell')
    },
    quoteKey() {
      this.scheduleQuote()
    },
    active: {
      immediate: true,
      handler(v, old) {
        if (v) {
          this.startPoll()
          // the pair watcher already loads it on mount
          if (old !== undefined) this.loadAccount()
        } else {
          this.stopPoll()
        }
      }
    }
  },
  created() {
    this.loadNatives()
  },
  beforeUnmount() {
    this.stopPoll()
    clearTimeout(this.quoteTimer)
  },
  methods: {
    resetPair() {
      this.detail = null
      this.tape = []
      this.payIndex = 0
      this.amount = ''
      this.percent = null
      this.sellAll = false
      this.quote = null
      this.quoteError = ''
      this.gasGwei = ''
    },
    async loadDetail() {
      const key = this.pairKey
      try {
        const res = await getTokenDetail(this.chain, this.address, { silent: true })
        if (key !== this.pairKey) return
        if (res && res.ok && res.data) this.detail = res.data
        else if (!this.detail) showToast((res && res.error && res.error.message) || '代币加载失败')
      } catch (e) {
        if (!this.detail && key === this.pairKey) showToast('代币加载失败')
      }
    },
    async loadTape() {
      const key = this.pairKey
      this.tapeLoading = true
      try {
        const res = await getTokenTransactions(this.chain, this.address, { offset: 0, limit: TAPE_ROWS }, { silent: true })
        if (key !== this.pairKey) return
        const rows = (res && res.ok && res.data && res.data.list) || []
        this.tape = rows.slice(0, TAPE_ROWS).map((t, i) => ({
          key: `${t.tx_hash || t.hash || i}-${t.log_index || ''}-${i}`,
          buy: (t.tx_type || t.type) === 'Buy',
          price: formatPrice(t.base_token_usd_price, { prefix: '' }),
          usd: formatAmount(t.usd_amount || t.usd_total)
        }))
      } catch (e) {
        // keep the previous tape on transient errors
      } finally {
        if (key === this.pairKey) this.tapeLoading = false
      }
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
      if (!getToken()) {
        this.wallets = []
        this.balances = null
        return
      }
      const chain = this.chain
      this.wallets = await loadWallets()
      try {
        const res = await getUserBalances({}, { silent: true })
        if (chain !== this.chain || !res || !res.ok || !res.data) return
        const byAddress = {}
        const bySymbol = {}
        const wallets = Object.values(res.data).flatMap((group) => (Array.isArray(group) ? group : [group]))
        wallets
          .filter((w) => w && w.chain === chain)
          .flatMap((w) => w.assets || [])
          .forEach((a) => {
            byAddress[String(a.address || '').toLowerCase()] = a.amount
            if (a.symbol) bySymbol[a.symbol] = a.amount
          })
        this.balances = { byAddress, bySymbol }
      } catch (e) {
        this.balances = null
      }
    },
    startPoll() {
      this.stopPoll()
      this.pollTimer = setInterval(() => {
        if (document.hidden) return
        this.loadDetail()
        this.loadTape()
      }, POLL_MS)
    },
    stopPoll() {
      clearInterval(this.pollTimer)
      this.pollTimer = null
    },
    setSide(buy) {
      if (this.isBuy === buy) return
      this.isBuy = buy
      this.amount = ''
      this.percent = null
      this.sellAll = false
    },
    onMode() {
      showToast('暂仅支持市价单')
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
    },
    requireLogin() {
      if (getToken()) return true
      showToast('请先登录')
      this.$router.push({ path: '/login', query: { redirect: this.$route.fullPath } })
      return false
    },
    applyPercent(p) {
      if (!this.requireLogin()) return
      const bal = Number(this.availableRaw)
      if (!(bal > 0)) {
        showToast(`${this.inSymbol} 余额不足`)
        return
      }
      this.percent = p
      this.sellAll = !this.isBuy && p === 100
      this.amount = this.sellAll ? String(this.availableRaw) : plainDecimal((bal * p) / 100, this.inDecimals)
    },
    scheduleQuote() {
      clearTimeout(this.quoteTimer)
      this.quoteSeq++
      this.quote = null
      this.quoteError = ''
      this.quoting = false
      if (!(this.amountNum > 0) || !getToken()) return
      this.quoteTimer = setTimeout(this.fetchQuote, QUOTE_DEBOUNCE_MS)
    },
    async fetchQuote() {
      const seq = this.quoteSeq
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
            amount_in: toBaseUnits(this.amount, this.inDecimals),
            slippage_bps: DEFAULT_SLIPPAGE_BPS
          },
          { silent: true }
        )
        if (seq !== this.quoteSeq) return
        if (res && res.ok && res.data) this.quote = res.data
        else this.quoteError = (res && res.error && res.error.message) || '询价失败'
      } catch (e) {
        if (seq === this.quoteSeq) this.quoteError = '询价失败'
      } finally {
        if (seq === this.quoteSeq) this.quoting = false
      }
    },
    async submit() {
      if (!this.requireLogin()) return
      if (!this.detail || !this.payAsset) {
        showToast('请选择代币')
        return
      }
      if (!(this.amountNum > 0)) {
        showToast('请输入数量')
        return
      }
      const from = walletFor(this.wallets.length ? this.wallets : await loadWallets(), this.chain)
      if (!from) {
        showToast('未找到该链钱包')
        return
      }
      const e = this.estimate
      try {
        await showConfirmDialog({
          title: `确认${this.isBuy ? '买入' : '卖出'} ${this.token.symbol}`,
          message: [
            `支付 ${displayAmount(this.amount)} ${this.inSymbol}`,
            `预计得到 ${e ? displayAmount(e.out) : '--'} ${this.outSymbol}`,
            `滑点 ${this.slippageText} · 手续费 ${this.feeText}`
          ].join('\n'),
          confirmButtonText: '确认',
          confirmButtonColor: this.isBuy ? '#03C376' : '#FA5151',
          teleport: 'body'
        })
      } catch (err) {
        return
      }
      this.submitting = true
      try {
        const res = await createTradeOrder({
          chain: this.chain,
          type: this.isBuy ? ORDER_TYPE.BUY_MARKET : ORDER_TYPE.SELL_MARKET,
          from,
          input_mint: this.inAsset.address,
          output_mint: this.outAsset.address,
          input_amount: this.amount,
          trigger_price: String(this.token.price || '0'),
          sell_all: this.sellAll
        })
        if (res && res.ok) {
          showToast('下单成功')
          this.amount = ''
          this.percent = null
          this.sellAll = false
          if (this.$refs.orders) this.$refs.orders.load()
          this.loadAccount()
        }
      } catch (err) {
        // request.js already toasts (incl. security password required)
      } finally {
        this.submitting = false
      }
    },
    openDetail() {
      this.$router.push(`/token/${encodeURIComponent(this.chain)}/${encodeURIComponent(this.address)}`)
    },
    onLogoError(e) {
      if (e.target.src !== placeholder) e.target.src = placeholder
    }
  }
}
</script>

<style lang="scss" scoped>
.spot {
  &__bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 24px 32px;
  }
  &__pair {
    display: flex;
    align-items: center;
    min-width: 0;
  }
  &__avatar {
    position: relative;
    flex: none;
    width: 56px;
    height: 56px;
  }
  &__logo {
    width: 56px;
    height: 56px;
    border-radius: 50%;
    object-fit: cover;
    background: var(--bg-elevated);
  }
  &__chain {
    position: absolute;
    right: -2px;
    bottom: -2px;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: 2px solid var(--bg);
  }
  &__symbol {
    margin-left: 24px;
    font-size: 36px;
    font-weight: 500;
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  &__caret {
    flex: none;
    margin-left: 8px;
    border: 10px solid transparent;
    border-top: 12px solid var(--text-primary);
    border-bottom: 0;
  }
  &__icon {
    display: flex;
    color: var(--text-primary);
  }
  &__body {
    display: flex;
    gap: 16px;
    padding: 16px 32px 0;
  }
  &__form {
    flex: 11;
    min-width: 0;
  }
  &__market {
    flex: 9;
    min-width: 0;
  }
  &__submit {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 72px;
    margin-top: 32px;
    border: 0;
    border-radius: 999px;
    font-size: 28px;
    font-weight: 500;
    color: #fff;
    &.is-buy {
      background: var(--accent);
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
  }
  &__change {
    font-size: 24px;
    line-height: 32px;
  }
  &__divider {
    height: 16px;
    margin-top: 24px;
    background: var(--bg-card);
  }
}

.side {
  display: flex;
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
    font-weight: 500;
    color: var(--text-tertiary);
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
  height: 64px;
  margin-top: 16px;
  padding: 0 20px;
  border-radius: 12px;
  background: var(--bg-card);
  font-size: 24px;
  color: var(--text-primary);
  &--select {
    height: 56px;
    justify-content: space-between;
  }
  &__caret {
    border: 8px solid transparent;
    border-top: 10px solid var(--text-tertiary);
    border-bottom: 0;
  }
  &__input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: transparent;
    font-size: 26px;
    color: var(--text-primary);
    &::placeholder {
      color: var(--text-tertiary);
    }
  }
  &__suffix {
    flex: none;
    margin-left: 8px;
    color: var(--text-secondary);
  }
}

.pct {
  display: flex;
  gap: 8px;
  margin-top: 16px;
  &__chip {
    flex: 1;
    height: 44px;
    line-height: 42px;
    text-align: center;
    border-radius: 8px;
    border: 1px solid var(--border);
    font-size: 22px;
    color: var(--text-secondary);
    &.is-active {
      border-color: var(--accent);
      color: var(--accent);
    }
  }
}

.kv {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-top: 16px;
  font-size: 22px;
  line-height: 32px;
  &__label {
    flex: none;
    color: var(--text-tertiary);
  }
  &__value {
    min-width: 0;
    text-align: right;
    color: var(--text-primary);
    word-break: break-all;
  }
  &--quote {
    margin-top: 12px;
    font-size: 24px;
  }
}

.preset {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  margin-top: 24px;
  &__chip {
    font-size: 20px;
    color: var(--text-tertiary);
  }
}

.mini {
  display: flex;
  justify-content: space-between;
  font-size: 20px;
  line-height: 32px;
  &__label {
    color: var(--text-tertiary);
  }
  &__value {
    color: var(--text-primary);
  }
}

.tape {
  &__head {
    display: flex;
    justify-content: space-between;
    margin: 16px 0 8px;
    font-size: 22px;
    color: var(--text-tertiary);
  }
  &__row {
    display: flex;
    justify-content: space-between;
    height: 40px;
    align-items: center;
    font-size: 22px;
    color: var(--text-primary);
    &--skeleton i {
      display: block;
      width: 96px;
      height: 20px;
      border-radius: 4px;
      background: var(--bg-elevated);
      &:last-child {
        width: 72px;
      }
    }
  }
}

.quote {
  margin: 32px 32px 0;
  padding: 24px;
  border-radius: 16px;
  background: var(--bg-card);
  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  &__title {
    font-size: 28px;
    font-weight: 500;
    color: var(--text-primary);
  }
  &__tag {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 22px;
    color: var(--text-tertiary);
    &.is-live {
      color: var(--accent);
    }
  }
}
</style>
