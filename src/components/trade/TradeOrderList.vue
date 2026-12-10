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
        {{ t.label }}
      </span>
    </nav>
    <label v-if="loggedIn" class="orders__filter" @click.prevent="onlyCurrent = !onlyCurrent">
      <i class="orders__check" :class="{ 'is-on': onlyCurrent }" />
      只看当前代币
    </label>

    <div v-if="!loggedIn" class="orders__state">登录后查看委托</div>
    <div v-else-if="loading && !list.length" class="orders__state"><van-loading size="24" color="#8C8C8C" /></div>
    <div v-else-if="!list.length" class="orders__state">{{ tab === 'open' ? '暂无当前委托' : '暂无历史委托' }}</div>
    <div v-for="o in rows" :key="o.id" class="orders__row">
      <div class="orders__line">
        <span class="orders__side" :class="o.buy ? 'up' : 'down'">{{ o.typeText }}</span>
        <span class="orders__pair">{{ o.pair }}</span>
        <span class="orders__status">{{ o.statusText }}</span>
        <span v-if="o.cancelable" class="orders__cancel" @click="cancel(o)">撤单</span>
      </div>
      <div class="orders__line orders__line--meta">
        <span>数量 {{ o.amountIn }}</span>
        <span>{{ o.value }}</span>
        <span>{{ o.time }}</span>
      </div>
    </div>
  </section>
</template>

<script>
import { showToast } from 'vant'
import { cancelTradeOrder, getTradeOrders, ORDER_STATUS } from '@/api/trade'
import { getToken } from '@/utils/request'
import { formatAmount, formatTimeAgo } from '@/utils/format'
import { displayAmount } from '@/utils/trade'

const TABS = [
  { key: 'open', label: '当前委托', status: [ORDER_STATUS.PENDING, ORDER_STATUS.TRIGGERED, ORDER_STATUS.EXECUTING] },
  {
    key: 'history',
    label: '历史委托',
    status: [ORDER_STATUS.EXECUTED, ORDER_STATUS.CANCELED, ORDER_STATUS.FAILED, ORDER_STATUS.EXPIRED]
  }
]

const TYPE_TEXT = { BUY_LIMIT: '限价买', SELL_LIMIT: '限价卖', BUY_MARKET: '市价买', SELL_MARKET: '市价卖' }
const STATUS_TEXT = {
  PENDING: '待处理',
  TRIGGERED: '已触发',
  EXECUTED: '已成交',
  CANCELED: '已取消',
  FAILED: '失败',
  EXPIRED: '已过期',
  EXECUTING: '执行中'
}

export default {
  name: 'TradeOrderList',
  props: {
    token: { type: String, default: '' }
  },
  data() {
    return { tabs: TABS, tab: 'open', onlyCurrent: false, list: [], loading: false, loggedIn: !!getToken(), seq: 0 }
  },
  computed: {
    rows() {
      return this.list.map((o) => {
        const buy = /^BUY/.test(o.type)
        const tokenIn = o.token_in || {}
        const tokenOut = o.token_out || {}
        const base = buy ? tokenOut : tokenIn
        const quote = buy ? tokenIn : tokenOut
        return {
          id: o.id,
          buy,
          typeText: TYPE_TEXT[o.type] || o.type,
          pair: `${base.symbol || '--'}/${quote.symbol || '--'}`,
          statusText: STATUS_TEXT[o.status] || o.status,
          amountIn: `${displayAmount(o.amount_in)} ${tokenIn.symbol || ''}`,
          value: Number(o.amount_in_value_usd) > 0 ? formatAmount(o.amount_in_value_usd) : '--',
          time: formatTimeAgo(o.created_at),
          // EXECUTING is already broadcast and can't be canceled
          cancelable: o.status === 'PENDING' || o.status === 'TRIGGERED'
        }
      })
    }
  },
  watch: {
    onlyCurrent() {
      this.load()
    },
    token() {
      if (this.onlyCurrent) this.load()
    }
  },
  mounted() {
    this.load()
  },
  methods: {
    switchTab(key) {
      if (this.tab === key) return
      this.tab = key
      this.list = []
      this.load()
    },
    async load() {
      this.loggedIn = !!getToken()
      if (!this.loggedIn) return
      const seq = ++this.seq
      const tab = TABS.find((t) => t.key === this.tab)
      const params = { status: tab.status.join(','), offset: 0, limit: 20 }
      if (this.onlyCurrent && this.token) params.token = this.token
      this.loading = true
      try {
        const res = await getTradeOrders(params, { silent: true })
        if (seq !== this.seq) return
        this.list = (res && res.ok && res.data && res.data.list) || []
      } catch (e) {
        if (seq === this.seq) this.list = []
      } finally {
        if (seq === this.seq) this.loading = false
      }
    },
    async cancel(o) {
      try {
        const res = await cancelTradeOrder(o.id)
        if (res && res.ok) {
          showToast(this.$i18n.locale === 'en' ? 'Order canceled' : '已撤单')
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
</style>
