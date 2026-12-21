<template>
  <div class="order-detail">
    <header class="order-detail__bar">
      <button type="button" class="order-detail__back" :aria-label="$t('common.back')" @click="goBack">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
      </button>
      <h1>{{ order ? statusTitle : (isEn ? 'Order details' : '订单详情') }}</h1>
      <span />
    </header>

    <div v-if="loading && !order" class="order-detail__state"><van-loading size="24" color="#8C8C8C" /></div>
    <div v-else-if="!order" class="order-detail__state">
      <img :src="emptyIcon" alt="" />
      <p>{{ isEn ? 'Order details' : '订单详情' }}</p>
      <button type="button" @click="load">{{ $t('common.retry') }}</button>
    </div>

    <template v-else>
      <div class="order-detail__body">
        <div v-if="failBanner" class="order-detail__banner">
          <span>!</span>
          <p>{{ failBanner }}</p>
        </div>
        <div class="order-detail__status">
          <img :src="statusIcon" alt="" />
          <span>{{ statusTitle }}</span>
        </div>

        <section class="order-detail__card">
          <div class="order-detail__label">{{ isEn ? 'Paid' : '支付数量' }}</div>
          <div class="amount">
            <div class="amount__avatar">
              <img :src="logo(order.token_in) || placeholder" alt="" @error="onLogoError" />
              <img v-if="chainLogo" class="amount__chain" :src="chainLogo" alt="" />
            </div>
            <div>
              <div class="amount__value">-{{ qty(inputAmount) }} {{ symbol(order.token_in) }}</div>
              <div v-if="payUsd" class="amount__usd">{{ money(payUsd) }}</div>
            </div>
          </div>
          <div class="order-detail__label order-detail__label--next">{{ receiveLabel }}</div>
          <div class="amount">
            <div class="amount__avatar">
              <img :src="logo(order.token_out) || placeholder" alt="" @error="onLogoError" />
              <img v-if="chainLogo" class="amount__chain" :src="chainLogo" alt="" />
            </div>
            <div>
              <div class="amount__value">{{ isSuccess ? '+' : '' }}{{ qty(receiveAmount) }} {{ receiveSymbol }}</div>
              <div v-if="receiveUsd" class="amount__usd">{{ money(receiveUsd) }}</div>
            </div>
          </div>
        </section>

        <h2 class="order-detail__section">{{ isEn ? 'Order details' : '订单详情' }}</h2>
        <section class="order-detail__card order-detail__card--rows">
          <div class="row">
            <span>{{ isEn ? 'Type' : '类型' }}</span>
            <span class="tags">
              <i :class="isBuy ? 'buy' : 'sell'">{{ isMarket ? (isEn ? 'Market' : '市价') : (isEn ? 'Limit' : '限价') }}</i>
              <i :class="isBuy ? 'buy' : 'sell'">{{ isBuy ? (isEn ? 'Buy' : '买入') : (isEn ? 'Sell' : '卖出') }}</i>
            </span>
          </div>
          <div class="row">
            <span>{{ isOpen ? (isEn ? 'Order price/MCap' : '委托价格/市值') : (isEn ? 'Fill price/MCap' : '成交价格/市值') }}</span>
            <b>{{ price(primaryPrice) }} / {{ money(primaryMcap) }}</b>
          </div>
          <div v-if="!isOpen && !isMarket && Number(order.trigger_price) > 0" class="row">
            <span>{{ isEn ? 'Order price' : '委托价' }}</span>
            <b>{{ price(order.trigger_price) }}</b>
          </div>
          <div class="row">
            <span>{{ receiveLabel }}</span>
            <b>{{ qty(receiveAmount) }} {{ receiveSymbol }}</b>
          </div>
          <div class="row">
            <span>{{ isEn ? 'Order time' : '委托时间' }}</span>
            <b>{{ timeText }}</b>
          </div>
          <div class="row">
            <span>{{ isEn ? 'Gas fee' : 'Gas 费' }}</span>
            <b>{{ fee(order.gas_fee, order.gas_fee_symbol) }}</b>
          </div>
          <div v-if="platformFee" class="row">
            <span>{{ isEn ? 'Platform fee' : '平台手续费' }}</span>
            <b>{{ fee(platformFee, platformFeeAsset) }}</b>
          </div>
          <div class="row">
            <span>{{ isEn ? 'Priority fee' : '优先费' }}</span>
            <b>{{ fee(order.priority_fee_quote, order.priority_fee_unit) }}</b>
          </div>
          <div class="row">
            <span>{{ isEn ? 'MEV protection' : 'MEV防夹' }}</span>
            <b>{{ mevText }}</b>
          </div>
          <div class="row">
            <span>{{ isEn ? 'Slippage' : '滑点设置' }}</span>
            <b>{{ slippageText }}</b>
          </div>
          <div class="row">
            <span>{{ isEn ? 'Transaction hash' : '交易哈希' }}</span>
            <b class="hash" :class="{ link: hash }" @click="openHash">
              {{ hashText }}
              <img v-if="hash" :src="copyIcon" alt="" @click.stop="copyHash" />
            </b>
          </div>
        </section>
      </div>
      <footer class="order-detail__footer">
        <button type="button" @click="goTrade">{{ isEn ? 'Trade' : '去交易' }}</button>
      </footer>
    </template>
  </div>
</template>

<script>
import { showToast } from 'vant'
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import copyIcon from '@/assets/images/token-detail/copy_dark.svg'
import emptyIcon from '@/assets/images/illustrations/kline_empty_doc_dark.svg'
import successIcon from '@/assets/images/result/result_success_order.svg'
import failedIcon from '@/assets/images/result/result_failed_order.svg'
import canceledIcon from '@/assets/images/result/result_canceled.svg'
import ongoingIcon from '@/assets/images/result/result_ongoing.svg'
import { getTradeOrder } from '@/api/trade'
import { chainIcon } from '@/utils/chain'
import { formatAmount, formatNumber, formatPrice } from '@/utils/format'
import { copyText } from '@/utils/clipboard'
import { getToken } from '@/utils/request'
import { goLogin } from '@/utils/loginRedirect'

const EXPLORERS = {
  solana: 'https://solscan.io/tx/',
  sol: 'https://solscan.io/tx/',
  bsc: 'https://bscscan.com/tx/',
  base: 'https://basescan.org/tx/',
  polygon: 'https://polygonscan.com/tx/',
  arbitrum: 'https://arbiscan.io/tx/',
  ethereum: 'https://etherscan.io/tx/',
  robinhood: 'https://robinhoodchain.blockscout.com/tx/',
  anubis: 'https://anubisscan.io/tx/'
}

export default {
  name: 'TradeOrderDetail',
  data() {
    return { placeholder, copyIcon, emptyIcon, order: null, loading: false }
  },
  computed: {
    isEn() {
      return this.$i18n.locale === 'en'
    },
    id() {
      return String(this.$route.params.id || '')
    },
    status() {
      return String((this.order && this.order.status) || '').toUpperCase()
    },
    type() {
      const raw = String((this.order && this.order.type) || '').toUpperCase()
      return { 0: 'BUY_LIMIT', 1: 'SELL_LIMIT', 2: 'BUY_MARKET', 3: 'SELL_MARKET' }[raw] || raw
    },
    isBuy() {
      return this.type.startsWith('BUY')
    },
    isMarket() {
      return this.type.includes('MARKET')
    },
    isSuccess() {
      return this.status === 'EXECUTED'
    },
    isFailed() {
      return this.status === 'FAILED'
    },
    isCanceled() {
      return this.status === 'CANCELED' || this.status === 'CANCELLED'
    },
    isExpired() {
      return this.status === 'EXPIRED'
    },
    isOpen() {
      return ['PENDING', 'TRIGGERED', 'EXECUTING'].includes(this.status)
    },
    statusTitle() {
      if (this.isSuccess) return this.isEn ? 'Success' : '成功'
      if (this.isExpired) return this.isEn ? 'Expired' : '已过期'
      if (this.isFailed) return this.isEn ? 'Failed' : '失败'
      if (this.isCanceled) return this.isEn ? 'Canceled' : '已取消'
      if (this.status === 'EXECUTING') return this.isEn ? 'Trading' : '交易中'
      if (this.status === 'PENDING' || this.status === 'TRIGGERED') return this.isEn ? 'Waiting to trigger' : '等待触发'
      return this.isEn ? 'Open' : '委托中'
    },
    statusIcon() {
      if (this.isSuccess) return successIcon
      if (this.isFailed) return failedIcon
      if (this.isCanceled || this.isExpired) return canceledIcon
      return ongoingIcon
    },
    chainLogo() {
      return chainIcon(this.order && this.order.chain)
    },
    inputAmount() {
      return (this.order && (this.order.input_amount || this.order.amount_in)) || '0'
    },
    receiveAmount() {
      if (!this.order) return '0'
      if (this.isOpen) return this.order.amount_out || '0'
      if (this.isSuccess) return this.order.actual_amount_out || this.order.executed_amount_out || this.order.amount_out || '0'
      return '0'
    },
    receiveLabel() {
      return this.isOpen ? (this.isEn ? 'Est. receive' : '预计获得') : (this.isEn ? 'Received' : '到账数量')
    },
    receiveSymbol() {
      return this.symbol(this.order && this.order.token_out) || this.symbol(this.order && this.order.trade_token) || '—'
    },
    payUsd() {
      const o = this.order || {}
      if (!this.isOpen && o.executed_value_usd) return o.executed_value_usd
      return o.amount_in_value_usd || o.executed_value_usd || ''
    },
    receiveUsd() {
      const o = this.order || {}
      if (this.isFailed || this.isCanceled || this.isExpired) return ''
      return o.executed_value_usd || o.amount_out_value_usd || ''
    },
    primaryPrice() {
      const o = this.order || {}
      if (this.isOpen) return o.trigger_price || o.executed_price
      return o.executed_price || o.trigger_price
    },
    primaryMcap() {
      const o = this.order || {}
      return o.market_cap || o.executed_market_cap || (o.trade_token && o.trade_token.market_cap) || ''
    },
    timeText() {
      const raw = this.order && this.order.created_at
      if (!raw) return '—'
      const d = new Date(raw)
      if (Number.isNaN(d.getTime())) return String(raw)
      const p = (n) => String(n).padStart(2, '0')
      return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
    },
    platformFee() {
      const meta = (this.order && this.order.metadata) || {}
      return meta.fee_amount || (this.order && this.order.platform_fee) || ''
    },
    platformFeeAsset() {
      const meta = (this.order && this.order.metadata) || {}
      const asset = meta.fee_asset || ''
      return String(asset).startsWith('0x') ? '' : asset
    },
    mevText() {
      const o = this.order || {}
      const meta = o.metadata || {}
      const value = meta.mev !== undefined ? meta.mev : o.mev
      if (value === undefined || value === null) return '—'
      return value === true || value === 'true' ? (this.isEn ? 'On' : '开') : (this.isEn ? 'Off' : '关')
    },
    slippageText() {
      const v = this.order && this.order.slippage_percent
      if (v === undefined || v === null || v === '') {
        const bps = this.order && this.order.slippage_bps
        return Number(bps) > 0 ? `${Number(bps) / 100}%` : '—'
      }
      return String(v).endsWith('%') ? String(v) : `${v}%`
    },
    hash() {
      return String((this.order && (this.order.transaction_id || this.order.tx_hash)) || '').trim()
    },
    hashText() {
      if (!this.hash) return '—'
      return this.hash.length > 14 ? `${this.hash.slice(0, 6)}...${this.hash.slice(-6)}` : this.hash
    },
    failBanner() {
      if (this.isExpired) return this.isEn ? 'Trade failed: Order expired' : '交易失败：订单已过期'
      if (!this.isFailed) return ''
      return this.isEn ? 'Trade failed: Trade failed. Please try again later.' : '交易失败：交易失败，请稍后重试'
    }
  },
  created() {
    if (!getToken()) {
      goLogin(this.$router, this.$route.fullPath)
      return
    }
    this.load()
    this._onPush = () => this.load(true)
    window.addEventListener('astracore:trade-updated', this._onPush)
  },
  beforeUnmount() {
    window.removeEventListener('astracore:trade-updated', this._onPush)
  },
  methods: {
    async load(quiet = false) {
      if (!quiet) this.loading = true
      try {
        const res = await getTradeOrder(this.id, { silent: true })
        if (res && res.ok && res.data) this.order = res.data.order || res.data
      } catch (e) {
        // keep previous
      } finally {
        this.loading = false
      }
    },
    symbol(token) {
      return (token && token.symbol) || ''
    },
    logo(token) {
      return (token && (token.logo_url || token.logo)) || ''
    },
    qty(v) {
      if (v === '' || v === null || v === undefined) return '--'
      return formatNumber(v, 6)
    },
    price(v) {
      return v === '' || v === null || v === undefined ? '--' : formatPrice(v)
    },
    money(v) {
      return v === '' || v === null || v === undefined ? '--' : formatAmount(v)
    },
    fee(amount, unit) {
      if (amount === '' || amount === null || amount === undefined) return '—'
      return `${formatNumber(amount, 6)}${unit ? ` ${unit}` : ''}`
    },
    onLogoError(e) {
      if (e.target.src !== placeholder) e.target.src = placeholder
    },
    async copyHash() {
      await copyText(this.hash)
      showToast(this.isEn ? 'Copied' : '已复制')
    },
    openHash() {
      if (!this.hash) return
      const base = EXPLORERS[String(this.order.chain || '').toLowerCase()]
      if (base) window.open(base + this.hash, '_blank', 'noopener')
    },
    goBack() {
      if (window.history.length > 1) this.$router.back()
      else this.$router.replace('/trade')
    },
    goTrade() {
      const o = this.order || {}
      const token = this.isBuy ? o.token_out : o.token_in
      const address = (token && token.address) || (this.isBuy ? o.output_mint : o.input_mint) || ''
      const query = { tab: 'spot' }
      if (o.chain && address) {
        query.chain = o.chain
        query.address = address
      }
      this.$router.push({ path: '/trade', query })
    }
  }
}
</script>

<style lang="scss" scoped>
.order-detail {
  min-height: 100vh;
  background: var(--bg);
  color: var(--text-primary);
  padding-bottom: 140px;
  &__bar {
    display: grid;
    grid-template-columns: 88px 1fr 88px;
    align-items: center;
    height: 88px;
    h1 {
      margin: 0;
      text-align: center;
      font-size: 34px;
      font-weight: 600;
    }
  }
  &__back {
    width: 88px;
    height: 88px;
    border: 0;
    background: transparent;
    color: inherit;
    svg { width: 44px; height: 44px; }
  }
  &__state {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 24px;
    padding: 120px 48px;
    color: var(--text-tertiary);
    font-size: 24px;
    img { width: 160px; }
    button {
      height: 72px;
      padding: 0 40px;
      border: 0;
      border-radius: 999px;
      background: var(--accent);
      color: #fff;
    }
  }
  &__body { padding: 32px; }
  &__banner {
    display: flex;
    gap: 16px;
    margin-bottom: 32px;
    padding: 24px 32px;
    border: 1px solid var(--border);
    border-radius: 16px;
    span {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: var(--down);
      color: #fff;
      text-align: center;
      line-height: 40px;
      font-weight: 700;
    }
    p { margin: 0; font-size: 28px; font-weight: 500; }
  }
  &__status {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    margin-bottom: 32px;
    font-size: 28px;
    font-weight: 500;
    img { width: 96px; height: 96px; }
  }
  &__card {
    padding: 24px;
    border-radius: 16px;
    background: var(--bg-card);
    &--rows { border-radius: 12px; }
  }
  &__label {
    font-size: 24px;
    font-weight: 500;
    &--next { margin-top: 32px; }
  }
  &__section {
    margin: 32px 0 16px;
    font-size: 28px;
    font-weight: 500;
  }
  &__footer {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    padding: 16px 32px calc(16px + env(safe-area-inset-bottom));
    background: var(--bg);
    button {
      width: 100%;
      height: 88px;
      border: 0;
      border-radius: 999px;
      background: var(--accent);
      color: #fff;
      font-size: 30px;
      font-weight: 500;
    }
  }
}
.amount {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 16px;
  &__avatar {
    position: relative;
    width: 80px;
    height: 80px;
    img:first-child { width: 80px; height: 80px; border-radius: 50%; object-fit: cover; }
  }
  &__chain {
    position: absolute;
    right: -2px;
    bottom: -2px;
    width: 28px;
    height: 28px;
    border-radius: 50%;
  }
  &__value { font-size: 28px; font-weight: 500; }
  &__usd { margin-top: 8px; font-size: 24px; color: var(--text-tertiary); }
}
.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  min-height: 64px;
  font-size: 24px;
  > span:first-child { color: var(--text-tertiary); }
  b { font-weight: 500; text-align: right; }
}
.tags {
  display: flex;
  gap: 8px;
  i {
    padding: 4px 8px;
    border-radius: 8px;
    font-style: normal;
    font-size: 20px;
    &.buy { color: var(--up); background: rgba(3, 195, 118, 0.14); }
    &.sell { color: var(--down); background: rgba(250, 81, 81, 0.14); }
  }
}
.hash {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  &.link { text-decoration: underline; }
  img { width: 24px; height: 24px; }
}
</style>
