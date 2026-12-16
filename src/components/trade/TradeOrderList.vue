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
    <label v-if="loggedIn" class="orders__filter" @click.prevent="onlyCurrent = !onlyCurrent">
      <i class="orders__check" :class="{ 'is-on': onlyCurrent }" />
      {{ isEn ? 'Current token only' : '只看当前代币' }}
    </label>

    <template v-if="tab === 'holdings'">
      <div v-if="!loggedIn" class="orders__state">{{ $t('trade.holdingsLogin') }}</div>
      <div v-else-if="loading && !holdings.length" class="orders__state"><van-loading size="24" color="#8C8C8C" /></div>
      <div v-else-if="!visibleHoldings.length" class="orders__state">{{ $t('trade.holdingsEmpty') }}</div>
      <article v-for="h in visibleHoldings" :key="h.key" class="holding" @click="onSelectHolding(h)">
        <div class="holding__top">
          <div class="holding__left">
            <div class="holding__avatar">
              <img :src="h.logo_url || placeholder" alt="" @error="onLogoError" />
              <img v-if="chainLogo(h.chain)" class="holding__chain" :src="chainLogo(h.chain)" alt="" />
            </div>
            <div>
              <div class="holding__sym">{{ h.symbol || '--' }}</div>
              <div class="holding__amt">{{ formatAmt(h.amount) }}</div>
            </div>
          </div>
          <div class="holding__right">
            <div class="holding__usd">{{ formatUsd(h) }}</div>
            <div class="holding__pnl" :class="pnlClass(h)">{{ pnlText(h) }}</div>
          </div>
        </div>
        <div class="holding__grid">
          <div>
            <div class="holding__k">{{ isEn ? 'Avg buy' : '平均买入' }}</div>
            <div class="holding__v">{{ avgText(h) }}</div>
          </div>
          <div>
            <div class="holding__k">{{ isEn ? 'Bought' : '已买入' }}</div>
            <div class="holding__v">{{ boughtText(h) }}</div>
          </div>
          <div>
            <div class="holding__k">{{ isEn ? 'Sold' : '已卖出' }}</div>
            <div class="holding__v">{{ soldText(h) }}</div>
          </div>
        </div>
        <div class="holding__actions" @click.stop>
          <button type="button" class="holding__btn" @click="openTpsl(h)">{{ isEn ? 'Limit TP/SL' : '限价止盈/止损' }}</button>
          <button type="button" class="holding__btn is-accent" :disabled="sellingKey === h.key" @click="sellAll(h)">
            <van-loading v-if="sellingKey === h.key" size="16" color="#111" />
            <template v-else>{{ isEn ? 'Sell all' : '全部卖出' }}</template>
          </button>
        </div>
      </article>
    </template>

    <template v-else>
      <div v-if="!loggedIn" class="orders__state">{{ isEn ? 'Sign in to view orders' : '登录后查看委托' }}</div>
      <div v-else-if="loading && !list.length" class="orders__state"><van-loading size="24" color="#8C8C8C" /></div>
      <div v-else-if="!list.length" class="orders__state">
        {{ tab === 'open' ? (isEn ? 'No open orders' : '暂无当前委托') : (isEn ? 'No order history' : '暂无历史委托') }}
      </div>
      <div v-for="o in rows" :key="o.id" class="orders__row">
        <div class="orders__line">
          <span class="orders__side" :class="o.buy ? 'up' : 'down'">{{ o.typeText }}</span>
          <span class="orders__pair">{{ o.pair }}</span>
          <span class="orders__status">{{ o.statusText }}</span>
          <span v-if="o.cancelable" class="orders__cancel" @click="cancel(o)">{{ isEn ? 'Cancel' : '撤单' }}</span>
        </div>
        <div class="orders__line orders__line--meta">
          <span>{{ isEn ? 'Amount' : '数量' }} {{ o.amountIn }}</span>
          <span>{{ o.value }}</span>
          <span>{{ o.time }}</span>
        </div>
      </div>
    </template>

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
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import HoldingTpslSheet from '@/components/trade/HoldingTpslSheet.vue'
import SecurityPasswordSheet from '@/components/common/SecurityPasswordSheet.vue'
import { getPositions } from '@/api/assets'
import { cancelTradeOrder, createTradeOrder, getTradeOrders, ORDER_STATUS, ORDER_TYPE } from '@/api/trade'
import { chainIcon } from '@/utils/chain'
import {
  formatAmount,
  formatNumber,
  formatPrice,
  formatSignedPercent,
  formatSignedUsd,
  formatTimeAgo
} from '@/utils/format'
import { filterHoldings, flattenPositions, holdingAvgBuy, holdingUsdValue } from '@/utils/holdings'
import { getToken } from '@/utils/request'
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
    labelZh: '当前委托',
    labelEn: 'Open',
    status: [ORDER_STATUS.PENDING, ORDER_STATUS.TRIGGERED, ORDER_STATUS.EXECUTING]
  },
  {
    key: 'history',
    labelZh: '历史委托',
    labelEn: 'History',
    status: [ORDER_STATUS.EXECUTED, ORDER_STATUS.CANCELED, ORDER_STATUS.FAILED, ORDER_STATUS.EXPIRED]
  }
]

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
  components: { HoldingTpslSheet, SecurityPasswordSheet },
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
  },
  methods: {
    chainLogo: chainIcon,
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
      const usd = Number(h.total_buy_usd) > 0 ? ` (≈${formatAmount(h.total_buy_usd)})` : ''
      return `${amt} ${h.symbol || ''}${usd}`
    },
    soldText(h) {
      const amt = formatNumber(h.total_sell || '0', 4)
      const usd = Number(h.total_sell_usd) > 0 ? ` (≈${formatAmount(h.total_sell_usd)})` : ''
      return `${amt} ${h.symbol || ''}${usd}`
    },
    pnlText(h) {
      return `${formatSignedUsd(h.unrealized_pnl)} (${formatSignedPercent(h.unrealized_pnl_percent)})`
    },
    pnlClass(h) {
      const n = Number(h.unrealized_pnl)
      if (!Number.isFinite(n) || n === 0) return ''
      return n > 0 ? 'up' : 'down'
    },
    tabLabel(t) {
      const base = this.isEn ? t.labelEn : t.labelZh
      if (t.key === 'holdings' && this.tab === 'holdings' && this.loggedIn) return `${base}(${this.visibleHoldings.length})`
      if (t.key === 'open' && this.tab === 'open' && this.loggedIn) return `${base}(${this.list.length})`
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
      try {
        const res = await cancelTradeOrder(o.id)
        if (res && res.ok) {
          showToast(this.isEn ? 'Order canceled' : '已撤单')
          this.load()
        }
      } catch (e) {
        // request.js already toasts
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.orders {
  &__tabs {
    display: flex;
    gap: 32px;
    height: 88px;
    align-items: center;
    padding: 0 32px;
    border-bottom: 1px solid var(--border-gutter);
  }
  &__tab {
    position: relative;
    font-size: 28px;
    color: var(--text-tertiary);
    line-height: 88px;
    &.is-active {
      font-weight: 500;
      color: var(--text-primary);
      &::after {
        content: '';
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        height: 6px;
        border-radius: 2px;
        background: var(--text-primary);
      }
    }
  }
  &__filter {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 16px 32px 0;
    font-size: 24px;
    color: var(--text-secondary);
  }
  &__check {
    width: 24px;
    height: 24px;
    border-radius: 6px;
    border: 2px solid var(--text-tertiary);
    box-sizing: border-box;
    &.is-on {
      border-color: var(--accent);
      background: var(--accent);
    }
  }
  &__state {
    display: flex;
    justify-content: center;
    padding: 80px 0;
    font-size: 26px;
    color: var(--text-tertiary);
  }
  &__row {
    padding: 24px 32px;
    border-bottom: 1px solid var(--border-gutter);
  }
  &__line {
    display: flex;
    align-items: center;
    gap: 16px;
    font-size: 28px;
    color: var(--text-primary);
    &--meta {
      margin-top: 12px;
      justify-content: space-between;
      font-size: 22px;
      color: var(--text-tertiary);
    }
  }
  &__side {
    font-weight: 500;
  }
  &__pair {
    flex: 1;
  }
  &__status {
    font-size: 24px;
    color: var(--text-secondary);
  }
  &__cancel {
    padding: 4px 20px;
    border-radius: 999px;
    background: var(--bg-elevated);
    font-size: 22px;
    color: var(--text-primary);
  }
}

.holding {
  padding: 28px 32px;
  border-bottom: 1px solid var(--border-gutter);
  &__top {
    display: flex;
    justify-content: space-between;
    gap: 16px;
  }
  &__left {
    display: flex;
    gap: 16px;
    align-items: center;
  }
  &__avatar {
    position: relative;
    width: 72px;
    height: 72px;
    img:first-child {
      width: 72px;
      height: 72px;
      border-radius: 50%;
      object-fit: cover;
      background: var(--bg-elevated);
    }
  }
  &__chain {
    position: absolute;
    right: -2px;
    bottom: -2px;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    border: 2px solid var(--bg);
  }
  &__sym {
    font-size: 28px;
    font-weight: 600;
  }
  &__amt {
    margin-top: 4px;
    font-size: 22px;
    color: var(--text-tertiary);
  }
  &__right {
    text-align: right;
  }
  &__usd {
    font-size: 28px;
    font-weight: 600;
  }
  &__pnl {
    margin-top: 4px;
    font-size: 22px;
    color: var(--text-tertiary);
    &.up {
      color: var(--up, #03c376);
    }
    &.down {
      color: var(--down, #ff5a5a);
    }
  }
  &__grid {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 12px;
    margin-top: 20px;
  }
  &__k {
    font-size: 20px;
    color: var(--text-tertiary);
  }
  &__v {
    margin-top: 4px;
    font-size: 22px;
    color: var(--text-secondary);
    word-break: break-all;
  }
  &__actions {
    display: flex;
    gap: 16px;
    margin-top: 20px;
  }
  &__btn {
    flex: 1;
    height: 64px;
    border-radius: 32px;
    background: var(--bg-elevated);
    font-size: 24px;
    color: var(--text-primary);
    &.is-accent {
      background: var(--accent);
      color: #111;
      font-weight: 600;
    }
    &:disabled {
      opacity: 0.6;
    }
  }
}

.up {
  color: var(--up, #03c376);
}
.down {
  color: var(--down, #ff5a5a);
}
</style>
