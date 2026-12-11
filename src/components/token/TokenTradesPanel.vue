<template>
  <div class="trades">
    <div class="trades__head">
      <span class="trades__col-a">类型/时间</span>
      <span class="trades__col-b">价值/价格</span>
      <span class="trades__col-c">地址</span>
    </div>
    <van-list
      v-model:loading="loading"
      v-model:error="error"
      :finished="finished"
      :finished-text="list.length ? '没有更多了' : ''"
      error-text="加载失败，点击重试"
      @load="load"
    >
      <div v-for="item in list" :key="item.key" class="trades__row" @click="open(item)">
        <div class="trades__col-a">
          <div class="trades__amount" :class="item.buy ? 'up' : 'down'">
            <span class="trades__side" :class="item.buy ? 'is-buy' : 'is-sell'">{{ item.buy ? 'B' : 'S' }}</span>
            {{ item.buy ? '+' : '-' }}{{ item.amount }}
          </div>
          <div class="trades__meta">{{ item.time }}</div>
        </div>
        <div class="trades__col-b">
          <div class="trades__value">{{ item.usd }}</div>
          <div class="trades__meta">{{ item.price }}</div>
        </div>
        <div class="trades__col-c">
          <div class="trades__value">{{ item.trader }}</div>
          <div class="trades__meta">{{ item.dex }}</div>
        </div>
      </div>
    </van-list>
    <div v-if="finished && !list.length" class="trades__empty">暂无交易活动</div>
  </div>
</template>

<script>
import { getTokenTransactions } from '@/api/token'
import { formatAmount, formatPrice, formatTimeAgo, shortAddress } from '@/utils/format'
import { dexLabel } from '@/utils/chain'
import wsClient from '@/utils/ws'

const LIMIT = 20
const MAX_LIVE = 80

export default {
  name: 'TokenTradesPanel',
  props: {
    chain: { type: String, required: true },
    address: { type: String, required: true },
    /** topics.transaction from token detail */
    txTopic: { type: String, default: '' }
  },
  data() {
    return { list: [], page: 0, loading: false, finished: false, error: false }
  },
  watch: {
    txTopic: {
      immediate: true,
      handler() {
        this.syncWs()
      }
    }
  },
  beforeUnmount() {
    this.unsubWs()
  },
  methods: {
    syncWs() {
      this.unsubWs()
      if (!this.txTopic) return
      this._wsOff = wsClient.subscribe(this.txTopic, (payload) => {
        if (!payload) return
        const row = this.toRow({
          ...payload,
          tx_hash: payload.id || payload.tx_hash || payload.hash,
          type: payload.type,
          tx_timestamp: payload.timestamp
        })
        if (this.list.some((r) => r.key === row.key)) return
        // cap only the live rows on top; never cut the history the user already paged in
        row.live = true
        const live = [row, ...this.list.filter((r) => r.live)].slice(0, MAX_LIVE)
        this.list = [...live, ...this.list.filter((r) => !r.live)]
      })
    },
    unsubWs() {
      if (this._wsOff) {
        this._wsOff()
        this._wsOff = null
      }
    },
    async load() {
      try {
        const res = await getTokenTransactions(
          this.chain,
          this.address,
          { offset: this.page, limit: LIMIT },
          { silent: true }
        )
        if (!res || !res.ok) throw new Error('trades')
        const rows = (res.data && res.data.list) || []
        // new trades shift later pages, so a page can repeat rows already shown (duplicate :key)
        const seen = new Set(this.list.map((r) => r.key))
        this.list.push(...rows.map(this.toRow).filter((r) => !seen.has(r.key) && seen.add(r.key)))
        this.page += 1
        if (rows.length < LIMIT) this.finished = true
      } catch (e) {
        this.error = true
      } finally {
        this.loading = false
      }
    },
    toRow(t) {
      const type = t.tx_type || t.type
      const buy = String(type || '').toLowerCase() === 'buy'
      return {
        key: `${t.tx_hash || t.hash || t.id}-${t.log_index || ''}-${t.trader_address || ''}`,
        buy,
        amount: formatAmount(t.base_token_amount, { prefix: '' }),
        time: formatTimeAgo(t.tx_timestamp || t.created_at || t.timestamp),
        usd: formatAmount(t.usd_amount || t.usd_total),
        price: formatPrice(t.base_token_usd_price),
        trader: shortAddress(t.trader_address),
        dex: dexLabel(t.protocol || t.dex),
        url: t.explorer_url
      }
    },
    open(item) {
      if (item.url) window.open(item.url, '_blank', 'noopener')
    }
  }
}
</script>

<style lang="scss" scoped>
.trades {
  &__head,
  &__row {
    display: flex;
    align-items: center;
    padding: 0 32px;
  }
  &__head {
    height: 64px;
    font-size: 22px;
    color: var(--text-tertiary);
  }
  &__row {
    height: 112px;
    &:active {
      background: rgba(255, 255, 255, 0.03);
    }
  }
  &__col-a {
    flex: 1;
    min-width: 0;
  }
  &__col-b {
    width: 200px;
    text-align: right;
  }
  &__col-c {
    width: 220px;
    text-align: right;
  }
  &__amount {
    display: flex;
    align-items: center;
    font-size: 24px;
    font-weight: 600;
    line-height: 32px;
    white-space: nowrap;
  }
  &__side {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    margin-right: 8px;
    border-radius: 16px;
    font-size: 20px;
    font-weight: 400;
    &.is-buy {
      background: rgba(3, 195, 118, 0.14);
    }
    &.is-sell {
      background: rgba(250, 81, 81, 0.14);
    }
  }
  &__value {
    font-size: 24px;
    font-weight: 600;
    line-height: 32px;
    color: var(--text-primary);
    white-space: nowrap;
  }
  &__meta {
    margin-top: 8px;
    overflow: hidden;
    font-size: 20px;
    line-height: 28px;
    color: var(--text-tertiary);
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  &__empty {
    padding: 80px 0;
    font-size: 24px;
    color: var(--text-tertiary);
    text-align: center;
  }
}
</style>
