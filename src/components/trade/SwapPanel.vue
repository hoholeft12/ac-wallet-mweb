<template>
  <div class="swap">
    <div v-if="bootLoading" class="swap__state"><van-loading size="24" color="#8C8C8C" /></div>
    <div v-else-if="bootError" class="swap__state">
      <p>{{ bootError }}</p>
      <button type="button" class="swap__retry" @click="bootstrap">{{ $t('common.retry') }}</button>
    </div>
    <template v-else>
      <div class="swap__cards">
        <section class="swap__card swap__card--pay">
          <div class="swap__card-top">
            <button type="button" class="swap__token" @click="openPicker('from')">
              <span class="swap__avatar">
                <img :src="(fromToken && fromToken.logo_url) || placeholder" alt="" @error="onLogoError" />
                <img v-if="chainLogo(fromToken && fromToken.chain)" class="swap__chain" :src="chainLogo(fromToken && fromToken.chain)" alt="" />
              </span>
              <span>{{ (fromToken && fromToken.symbol) || '--' }}</span>
              <img class="swap__caret" :src="caretIcon" alt="" />
            </button>
            <div class="swap__balance">
              <img :src="walletIcon" alt="" />
              <span>{{ formatNumber(fromBalance, 6) }}</span>
              <button type="button" class="swap__max" @click="applyMax">MAX</button>
            </div>
          </div>
          <input
            :value="amount"
            class="swap__amount"
            :class="{ 'is-empty': !amount }"
            type="text"
            inputmode="decimal"
            placeholder="0"
            @input="onAmount"
          />
          <div class="swap__usd">{{ fromUsdText || '≈$0.00' }}</div>
        </section>

        <section class="swap__card swap__card--recv">
          <button type="button" class="swap__token" @click="openPicker('to')">
            <span class="swap__avatar">
              <img :src="(toToken && toToken.logo_url) || placeholder" alt="" @error="onLogoError" />
              <img v-if="chainLogo(toToken && toToken.chain)" class="swap__chain" :src="chainLogo(toToken && toToken.chain)" alt="" />
            </span>
            <span>{{ (toToken && toToken.symbol) || '--' }}</span>
            <img class="swap__caret" :src="caretIcon" alt="" />
          </button>
          <div class="swap__recv">
            <div class="swap__recv-amt" :class="{ 'is-empty': !Number(receiveRaw) }">{{ receiveText }}</div>
            <div class="swap__usd">{{ toUsdText || '≈$0.00' }}</div>
          </div>
        </section>

        <button type="button" class="swap__flip" :aria-label="isEn ? 'Flip' : '切换'" @click="flip">
          <img :src="flipIcon" alt="" />
        </button>
      </div>

      <button type="button" class="swap__submit" :disabled="submitDisabled" @click="onSubmit">
        <van-loading v-if="quoting || executing" size="18" color="#111" />
        <template v-else>{{ submitLabel }}</template>
      </button>

      <div v-if="quote" class="swap__info">
        <div><span>{{ isEn ? 'Rate' : '汇率' }}</span><span>{{ rateText }}</span></div>
        <div><span class="underline">{{ isEn ? 'Fee' : '手续费' }}</span><span>{{ feeText }}</span></div>
        <div><span>Gas</span><span>{{ gasText }}</span></div>
      </div>
    </template>

    <swap-token-sheet v-model:show="pickerOpen" :tokens="pickerTokens" @select="onPick" />
    <swap-confirm-sheet
      v-model:show="confirmOpen"
      :from-symbol="fromToken && fromToken.symbol"
      :to-symbol="toToken && toToken.symbol"
      :pay-amount="amount"
      :receive-amount="receiveText"
      :min-receive="minReceiveText"
      :fee-usd="feeUsd"
      :gas-text="gasText"
      :to-address="toWalletAddress"
      :busy="executing"
      @confirm="execute"
    />
  </div>
</template>

<script>
import { showToast } from 'vant'
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import walletIcon from '@/assets/images/exchange/balance_wallet.svg'
import flipIcon from '@/assets/images/exchange/flip.svg'
import caretIcon from '@/assets/images/exchange/cex_down_fill_dark.svg'
import { chainIcon } from '@/utils/chain'
import SwapTokenSheet from '@/components/trade/SwapTokenSheet.vue'
import SwapConfirmSheet from '@/components/trade/SwapConfirmSheet.vue'
import { getBalances, getWallets } from '@/api/assets'
import { executeSwap, getSwapTokens, previewSwap } from '@/api/swap'
import { formatAmount, formatNumber } from '@/utils/format'
import { goLogin } from '@/utils/loginRedirect'
import { getToken, responseError } from '@/utils/request'
import { sanitizeAmount, verifyErrorText } from '@/utils/trade'
import { flattenBalanceBook, flattenWallets } from '@/utils/transferAssets'
import {
  fromRawAmount,
  loadAllSwapTokens,
  previewTokenAddress,
  balanceKey,
  isSwapResultUnknown,
  isWrappedSol,
  normalizeSwapStatus,
  swapErrorText,
  swapStatusLabel,
  toRawAmount,
  tokenKey
} from '@/utils/swap'

const QUOTE_DEBOUNCE_MS = 250
const QUOTE_REFRESH_MS = 10000

export default {
  name: 'SwapPanel',
  components: { SwapTokenSheet, SwapConfirmSheet },
  data() {
    return {
      placeholder,
      walletIcon,
      flipIcon,
      caretIcon,
      bootLoading: true,
      bootError: '',
      catalog: [],
      balances: null,
      wallets: [],
      fromToken: null,
      toToken: null,
      amount: '',
      quote: null,
      quoting: false,
      quoteError: '',
      quoteSeq: 0,
      quoteTimer: null,
      refreshTimer: null,
      pickerOpen: false,
      pickerSide: 'from',
      confirmOpen: false,
      executing: false,
      loggedIn: !!getToken()
    }
  },
  computed: {
    isEn() {
      return this.$i18n.locale === 'en'
    },
    balanceMap() {
      const map = {}
      const book = flattenBalanceBook(this.balances)
      book.assets.forEach((a) => {
        const k = balanceKey(a.chain, a.address)
        if (!map[k] || !isWrappedSol(a.chain, a.address)) map[k] = a
      })
      return map
    },
    pickerTokens() {
      return this.catalog.map((t) => {
        const bal = this.balanceMap[balanceKey(t.chain, t.address)]
        const price = Number(t.price_usd || (bal && bal.last_price_usd) || 0)
        const amount = (bal && bal.amount) || '0'
        return {
          ...t,
          amount,
          usd_amount: String(Number(amount) * (Number.isFinite(price) ? price : 0)),
          logo_url: t.logo_url || (bal && bal.logo_url) || ''
        }
      })
    },
    fromBalance() {
      if (!this.fromToken) return '0'
      const bal = this.balanceMap[balanceKey(this.fromToken.chain, this.fromToken.address)]
      return (bal && bal.amount) || '0'
    },
    fromBalanceText() {
      return `${formatNumber(this.fromBalance, 6)} ${(this.fromToken && this.fromToken.symbol) || ''}`
    },
    fromUsdText() {
      const price = Number(this.fromToken && this.fromToken.price_usd)
      const amt = Number(this.amount)
      if (!Number.isFinite(price) || !Number.isFinite(amt) || !amt) return ''
      return `≈ ${formatAmount(amt * price)}`
    },
    receiveRaw() {
      const q = this.quote && this.quote.quote
      if (!q) return ''
      return q.formatted_amount_out || fromRawAmount(q.amount_out, this.toToken && this.toToken.decimals)
    },
    receiveText() {
      if (this.quoting && !this.receiveRaw) return '...'
      return this.receiveRaw || '0'
    },
    toUsdText() {
      const price = Number(this.toToken && this.toToken.price_usd)
      const amt = Number(this.receiveRaw)
      if (!Number.isFinite(price) || !Number.isFinite(amt) || !amt) return ''
      return `≈ ${formatAmount(amt * price)}`
    },
    minReceiveText() {
      const q = this.quote && this.quote.quote
      if (!q) return '--'
      if (q.amount_out_min != null) return fromRawAmount(q.amount_out_min, this.toToken && this.toToken.decimals)
      return this.receiveRaw || '--'
    },
    feeUsd() {
      const total = this.quote && this.quote.total_cost
      const q = this.quote && this.quote.quote
      return (total && total.swap_fee_usd) || (q && q.formatted_fee) || (q && q.fee_amount) || ''
    },
    feeText() {
      return this.feeUsd !== '' && this.feeUsd != null ? formatAmount(this.feeUsd) : '--'
    },
    gasText() {
      const gas = this.quote && this.quote.gas_estimate
      const total = this.quote && this.quote.total_cost
      if (total && total.gas_fee_formatted) return total.gas_fee_formatted
      if (gas && gas.gas_fee_formatted) return gas.gas_fee_formatted
      if (gas && (gas.gas_cost_native || gas.gas_fee_native)) {
        return `${gas.gas_cost_native || gas.gas_fee_native}`
      }
      if (total && total.gas_fee_usd) return formatAmount(total.gas_fee_usd)
      return '--'
    },
    rateText() {
      const q = this.quote && this.quote.quote
      if (!q || !q.exchange_rate) return '--'
      return `1 ${(this.fromToken && this.fromToken.symbol) || ''} ≈ ${q.exchange_rate} ${(this.toToken && this.toToken.symbol) || ''}`
    },
    toWalletAddress() {
      if (!this.toToken) return ''
      const chain = String(this.toToken.chain || '').toLowerCase()
      const hit = this.wallets.find((w) => String(w.chain || '').toLowerCase() === chain)
      return (hit && hit.address) || ''
    },
    insufficient() {
      return Number(this.amount) > 0 && Number(this.amount) > Number(this.fromBalance)
    },
    submitLabel() {
      if (!this.loggedIn) return this.$t('trade.loginAction')
      if (this.quoteError) return this.quoteError
      if (this.insufficient) return this.$t('trade.insufficientBalance')
      if (!this.amount || this.amount === '0') return this.isEn ? 'Enter amount' : '输入数量'
      return this.isEn ? 'Swap' : '兑换'
    },
    submitDisabled() {
      if (this.quoting || this.executing) return true
      if (!this.loggedIn) return false
      if (!this.amount || this.amount === '0') return true
      if (this.insufficient) return true
      if (this.quoteError) return true
      return !this.quote
    }
  },
  mounted() {
    this.bootstrap()
  },
  beforeUnmount() {
    this.clearTimers()
  },
  activated() {
    this.loggedIn = !!getToken()
    if (!this.catalog.length) this.bootstrap()
    else if (this.loggedIn) this.reloadBalances()
    // 离开期间报价停了刷新，预览只留 30 秒，回来先重新询价
    if (this.amount && !this.executing) this.scheduleQuote(true)
  },
  deactivated() {
    this.clearTimers()
  },
  methods: {
    chainLogo: chainIcon,
    formatNumber,
    clearTimers() {
      if (this.quoteTimer) clearTimeout(this.quoteTimer)
      if (this.refreshTimer) clearInterval(this.refreshTimer)
      this.quoteTimer = null
      this.refreshTimer = null
    },
    onLogoError(e) {
      if (e.target.src !== placeholder) e.target.src = placeholder
    },
    async bootstrap() {
      this.bootLoading = true
      this.bootError = ''
      this.loggedIn = !!getToken()
      try {
        const catalog = await loadAllSwapTokens((params) => getSwapTokens(params, { silent: true }))
        this.catalog = (catalog || [])
          .filter((t) => t && t.chain && t.address && t.symbol)
          .map((t) => ({
            chain: String(t.chain).toLowerCase(),
            address: t.address,
            symbol: t.symbol,
            name: t.name || t.symbol,
            decimals: Number(t.decimals) || (String(t.chain).toLowerCase() === 'solana' ? 9 : 18),
            price_usd: t.price_usd || '0',
            logo_url: t.logo_url || '',
            whitelist: t.whitelist !== false
          }))
        if (!this.catalog.length) throw new Error(this.isEn ? 'No swap tokens' : '暂无闪兑代币')
        if (this.loggedIn) await this.reloadBalances()
        if (!this.fromToken) this.fromToken = this.catalog[0]
        if (!this.toToken || tokenKey(this.toToken.chain, this.toToken.address) === tokenKey(this.fromToken.chain, this.fromToken.address)) {
          this.toToken = this.catalog.find((t) => tokenKey(t.chain, t.address) !== tokenKey(this.fromToken.chain, this.fromToken.address)) || this.catalog[1] || this.catalog[0]
        }
      } catch (e) {
        this.bootError = (e && e.message) || this.$t('common.networkError')
      } finally {
        this.bootLoading = false
      }
    },
    async reloadBalances() {
      if (!getToken()) return
      try {
        const [bal, wal] = await Promise.all([
          getBalances({ silent: true }),
          getWallets({ silent: true })
        ])
        if (bal && bal.ok) this.balances = bal.data
        if (wal && wal.ok) this.wallets = flattenWallets(wal.data)
      } catch (e) {
        // keep previous
      }
    },
    openPicker(side) {
      this.pickerSide = side
      this.pickerOpen = true
    },
    onPick(t) {
      if (!t) return
      const other = this.pickerSide === 'from' ? this.toToken : this.fromToken
      if (other && tokenKey(other.chain, other.address) === tokenKey(t.chain, t.address)) {
        if (this.pickerSide === 'from') this.toToken = this.fromToken
        else this.fromToken = this.toToken
      }
      if (this.pickerSide === 'from') this.fromToken = t
      else this.toToken = t
      this.scheduleQuote(true)
    },
    flip() {
      const a = this.fromToken
      this.fromToken = this.toToken
      this.toToken = a
      this.scheduleQuote(true)
    },
    applyMax() {
      this.amount = sanitizeAmount(this.fromBalance, (this.fromToken && this.fromToken.decimals) || 18)
      this.scheduleQuote(true)
    },
    onAmount(e) {
      this.amount = sanitizeAmount(e.target.value, (this.fromToken && this.fromToken.decimals) || 18)
      this.scheduleQuote(false)
    },
    scheduleQuote(immediate) {
      this.clearTimers()
      this.quoteError = ''
      if (!this.loggedIn || !this.amount || this.amount === '0' || !this.fromToken || !this.toToken) {
        this.quote = null
        return
      }
      const wait = immediate ? 0 : QUOTE_DEBOUNCE_MS
      this.quoteTimer = setTimeout(() => this.fetchQuote(), wait)
    },
    async fetchQuote() {
      if (!getToken()) return
      if (!this.fromToken || !this.toToken) return
      const amount = toRawAmount(this.amount, this.fromToken.decimals)
      if (!amount || amount === '0') {
        this.quote = null
        return
      }
      const seq = ++this.quoteSeq
      this.quoting = true
      try {
        const params = {
          from_chain: this.fromToken.chain,
          to_chain: this.toToken.chain,
          from_token: previewTokenAddress(this.fromToken.chain, this.fromToken.address),
          to_token: previewTokenAddress(this.toToken.chain, this.toToken.address),
          amount,
          from_decimals: this.fromToken.decimals,
          to_decimals: this.toToken.decimals
        }
        const res = await previewSwap(params, { silent: true })
        if (seq !== this.quoteSeq) return
        if (res && res.ok && res.data) {
          this.quote = res.data
          this.quoteError = ''
          if (this.refreshTimer) clearInterval(this.refreshTimer)
          this.refreshTimer = setInterval(() => this.fetchQuote(), QUOTE_REFRESH_MS)
        } else {
          this.quote = null
          this.quoteError = this.mapQuoteError(res && res.error)
        }
      } catch (e) {
        if (seq !== this.quoteSeq) return
        this.quote = null
        this.quoteError = this.mapQuoteError(responseError(e))
      } finally {
        if (seq === this.quoteSeq) this.quoting = false
      }
    },
    mapQuoteError(err) {
      return swapErrorText(err, this.isEn) || this.$t('trade.quoteFailed')
    },
    onSubmit() {
      this.loggedIn = !!getToken()
      if (!this.loggedIn) {
        goLogin(this.$router, '/trade?tab=swap')
        return
      }
      if (this.insufficient) {
        showToast(this.$t('trade.insufficientBalance'))
        return
      }
      if (!this.quote || !this.quote.preview_id) {
        this.fetchQuote().then(() => {
          if (this.quote && this.quote.preview_id) this.confirmOpen = true
        })
        return
      }
      this.confirmOpen = true
    },
    async execute() {
      if (this.executing) return
      if (!this.quote || !this.quote.preview_id) {
        showToast(this.quoteError || this.$t('trade.quoteFailed'))
        return
      }
      // 提交的就是确认框里显示的这份报价，不再换新的：后端按 preview_id 去重，换了就会当成另一笔。
      // 提交期间停掉定时询价、作废在途的询价。
      const previewId = this.quote.preview_id
      this.executing = true
      this.clearTimers()
      this.quoteSeq += 1
      this.quoting = false
      try {
        const res = await executeSwap({ preview_id: previewId, max_slippage: '1.0' }, { silent: true })
        if (res && res.ok) {
          const failed = normalizeSwapStatus(res.data && res.data.status) === 'failed'
          showToast(failed ? swapStatusLabel('failed', this.isEn) : this.isEn ? 'Swap submitted' : '兑换已提交')
          this.closeSubmitted(res.data)
        } else {
          this.onExecuteError({ response: { status: 200, data: res } })
        }
      } catch (e) {
        this.onExecuteError(e)
      } finally {
        this.executing = false
      }
    },
    closeSubmitted(data) {
      this.amount = ''
      this.quote = null
      this.confirmOpen = false
      this.reloadBalances()
      this.$emit('submitted', data)
    },
    onExecuteError(e) {
      if (isSwapResultUnknown(e)) {
        // 结果不明不报失败，也不留着金额让用户再点一次：带到兑换记录里看这一笔
        showToast({
          message: this.isEn
            ? 'The swap may already have been submitted. Check your records before trying again.'
            : '兑换可能已经提交，请先在记录里确认结果，不要重复提交',
          duration: 4000
        })
        this.closeSubmitted()
        if (this.$route.path === '/trade') this.$router.push({ path: '/history', query: { type: 'swap' } })
        return
      }
      const err = responseError(e)
      showToast(swapErrorText(err, this.isEn) || verifyErrorText(err, this.isEn) || this.$t('trade.orderFailed'))
      // 明确没提交：关掉确认框重新询价，用户看过新报价再确认
      this.confirmOpen = false
      this.scheduleQuote(true)
    }
  }
}
</script>

<style lang="scss" scoped>
.swap {
  padding: 32px 32px 48px;
  color: var(--text-primary);
  &__state {
    padding: 120px 0;
    text-align: center;
    color: var(--text-tertiary);
  }
  &__retry {
    margin-top: 16px;
    padding: 12px 28px;
    border-radius: 999px;
    background: var(--bg-elevated);
    color: var(--text-primary);
  }
  &__cards {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 16px;
    height: 502px;
  }
  &__card {
    position: relative;
    box-sizing: border-box;
    border-radius: 32px;
    background: #1e1e1e;
    &--pay {
      height: 316px;
      padding: 32px 24px;
      -webkit-mask-image: radial-gradient(circle 44px at 50% calc(100% + 8px), transparent 43px, #000 44px);
      mask-image: radial-gradient(circle 44px at 50% calc(100% + 8px), transparent 43px, #000 44px);
    }
    &--recv {
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: 170px;
      padding: 32px 24px;
      -webkit-mask-image: radial-gradient(circle 44px at 50% -8px, transparent 43px, #000 44px);
      mask-image: radial-gradient(circle 44px at 50% -8px, transparent 43px, #000 44px);
    }
  }
  &__card-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    height: 80px;
  }
  &__token {
    display: inline-flex;
    align-items: center;
    gap: 16px;
    height: 80px;
    padding: 12px 24px;
    border: 0;
    border-radius: 999px;
    background: #111;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
    font-size: 28px;
    font-weight: 500;
    color: var(--text-primary);
  }
  &__avatar {
    position: relative;
    width: 56px;
    height: 56px;
    flex-shrink: 0;
    > img:first-child {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      object-fit: cover;
      background: #1e1e1e;
    }
  }
  &__chain {
    position: absolute;
    right: -2px;
    bottom: -2px;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: 2px solid #111;
  }
  &__caret {
    width: 24px;
    height: 24px;
  }
  &__balance {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 24px;
    font-weight: 500;
    > img {
      width: 28px;
      height: 28px;
      margin-right: 4px;
    }
  }
  &__max {
    height: 48px;
    padding: 0 16px;
    border: 0;
    border-radius: 999px;
    background: #272727;
    font-size: 24px;
    color: #03c376;
  }
  &__amount {
    display: block;
    width: 100%;
    height: 72px;
    margin-top: 32px;
    padding: 0;
    border: 0;
    outline: none;
    text-align: center;
    font-size: 56px;
    font-weight: 600;
    line-height: 72px;
    color: var(--text-primary);
    background: transparent;
    &::placeholder {
      color: var(--text-tertiary);
    }
  }
  &__usd {
    font-size: 22px;
    line-height: 30px;
    text-align: center;
    color: var(--text-tertiary);
  }
  &__recv {
    flex: 1;
    min-width: 0;
    margin-left: 24px;
    text-align: right;
    .swap__usd {
      text-align: right;
    }
  }
  &__recv-amt {
    height: 72px;
    font-size: 56px;
    font-weight: 600;
    line-height: 72px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    &.is-empty {
      color: var(--text-tertiary);
    }
  }
  &__flip {
    position: absolute;
    z-index: 2;
    top: 288px;
    left: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 72px;
    height: 72px;
    margin-left: -36px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: #1e1e1e;
    img {
      width: 44px;
      height: 44px;
    }
  }
  &__submit {
    width: 100%;
    height: 80px;
    margin-top: 24px;
    border: 0;
    border-radius: 999px;
    background: #03c376;
    font-size: 32px;
    font-weight: 500;
    color: #fff;
    &:disabled {
      background: #272727;
      color: #8c8c8c;
    }
  }
  &__info {
    margin-top: 32px;
    display: flex;
    flex-direction: column;
    gap: 24px;
    font-size: 24px;
    font-weight: 500;
    div {
      display: flex;
      justify-content: space-between;
      gap: 24px;
      height: 32px;
      span:first-child {
        color: var(--text-tertiary);
      }
      span:last-child {
        color: var(--text-primary);
        text-align: right;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .underline {
        text-decoration: underline;
      }
    }
  }
}
</style>
