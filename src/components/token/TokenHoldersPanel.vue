<template>
  <div class="holders">
    <div v-if="summary" class="holders__summary">
      <div class="holders__stat">
        <span class="holders__stat-label">前10持仓</span>
        <span class="holders__stat-value">{{ summary.top10 }}</span>
      </div>
      <div class="holders__stat">
        <span class="holders__stat-label">前100持仓</span>
        <span class="holders__stat-value">{{ summary.top100 }}</span>
      </div>
      <div class="holders__stat">
        <span class="holders__stat-label">聪明钱</span>
        <span class="holders__stat-value">{{ summary.smart }}</span>
      </div>
    </div>
    <div class="holders__head">
      <span class="holders__col-a">地址</span>
      <span class="holders__col-b">持仓占比</span>
      <span class="holders__col-c">总利润</span>
    </div>
    <van-list
      v-model:loading="loading"
      v-model:error="error"
      :finished="finished"
      :finished-text="list.length ? '没有更多了' : ''"
      error-text="加载失败，点击重试"
      @load="load"
    >
      <div v-for="item in list" :key="item.address" class="holders__row" @click="copy(item.address)">
        <div class="holders__col-a">
          <div class="holders__addr">
            <span class="holders__rank">{{ item.rank }}</span>
            {{ item.short }}
          </div>
          <div v-if="item.tags.length" class="holders__tags">
            <span v-for="tag in item.tags" :key="tag" class="holders__tag">{{ tag }}</span>
          </div>
        </div>
        <div class="holders__col-b">
          <div class="holders__value">{{ item.percent }}</div>
          <div class="holders__meta">{{ item.balance }}</div>
        </div>
        <div class="holders__col-c">
          <div class="holders__value" :class="item.pnlClass">{{ item.pnl }}</div>
          <div class="holders__meta" :class="item.pnlClass">{{ item.pnlPercent }}</div>
        </div>
      </div>
    </van-list>
    <div v-if="finished && !list.length" class="holders__empty">暂无持有人</div>
  </div>
</template>

<script>
import { showToast } from 'vant'
import { getTokenHolders } from '@/api/token'
import { formatAmount, formatPercent, shortAddress, trendOf } from '@/utils/format'
import { copyText } from '@/utils/clipboard'

const LIMIT = 50

const TAG_LABELS = {
  top10: 'Top10',
  follow: '关注',
  smart: '聪明钱',
  deployer: '开发者',
  bot: '机器人',
  sniper: '狙击者',
  insider: '老鼠仓'
}

export default {
  name: 'TokenHoldersPanel',
  props: {
    chain: { type: String, required: true },
    address: { type: String, required: true }
  },
  emits: ['total'],
  data() {
    return { list: [], page: 0, total: 0, summary: null, loading: false, finished: false, error: false }
  },
  methods: {
    async load() {
      try {
        const res = await getTokenHolders(
          this.chain,
          this.address,
          { offset: this.page, limit: LIMIT, tag: 'all' },
          { silent: true }
        )
        if (!res || !res.ok) throw new Error('holders')
        const data = res.data || {}
        const rows = data.list || []
        if (this.page === 0) {
          this.total = Number(data.total) || 0
          this.summary = {
            top10: formatPercent(data.top10_holder_percent, { sign: false }),
            top100: formatPercent(data.top100_holder_percent, { sign: false }),
            smart: data.counts && data.counts.smart != null ? data.counts.smart : '--'
          }
          this.$emit('total', (data.counts && data.counts.all) || this.total)
        }
        // balances move between requests, so a holder can show up on two pages (duplicate :key)
        const seen = new Set(this.list.map((r) => r.address))
        const start = this.page * LIMIT
        this.list.push(
          ...rows
            .map((h, i) => this.toRow(h, start + i + 1))
            .filter((r) => !seen.has(r.address) && seen.add(r.address))
        )
        this.page += 1
        if (rows.length < LIMIT || (this.total > 0 && this.list.length >= this.total)) this.finished = true
      } catch (e) {
        this.error = true
      } finally {
        this.loading = false
      }
    },
    toRow(h, rank) {
      const pnlTrend = trendOf(h.total_pnl)
      return {
        rank,
        address: h.user_address,
        short: shortAddress(h.user_address, 6, 4),
        tags: (h.tags || []).map((t) => TAG_LABELS[t] || t),
        percent: formatPercent(h.holding_percent, { sign: false }),
        balance: formatAmount(h.balance, { prefix: '' }),
        pnl: formatAmount(h.total_pnl),
        pnlPercent: formatPercent(h.total_pnl_percent),
        pnlClass: pnlTrend
      }
    },
    async copy(addr) {
      showToast((await copyText(addr)) ? this.$t('common.copySuccess') : this.$t('common.copyFailed'))
    }
  }
}
</script>

<style lang="scss" scoped>
.holders {
  &__summary {
    display: flex;
    gap: 16px;
    padding: 24px 32px 8px;
  }
  &__stat {
    flex: 1;
    padding: 16px 20px;
    border-radius: 16px;
    background: var(--bg-card);
  }
  &__stat-label {
    display: block;
    font-size: 20px;
    line-height: 28px;
    color: var(--text-tertiary);
  }
  &__stat-value {
    display: block;
    margin-top: 4px;
    font-size: 26px;
    font-weight: 600;
    line-height: 36px;
    color: var(--text-primary);
  }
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
    min-height: 112px;
    padding-top: 12px;
    padding-bottom: 12px;
    &:active {
      background: rgba(255, 255, 255, 0.03);
    }
  }
  &__col-a {
    flex: 1;
    min-width: 0;
  }
  &__col-b {
    width: 180px;
    text-align: right;
  }
  &__col-c {
    width: 200px;
    text-align: right;
  }
  &__addr {
    display: flex;
    align-items: center;
    font-size: 24px;
    font-weight: 600;
    line-height: 32px;
    color: var(--text-primary);
    white-space: nowrap;
  }
  &__rank {
    min-width: 40px;
    margin-right: 8px;
    font-size: 20px;
    font-weight: 400;
    color: var(--text-tertiary);
  }
  &__tags {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 8px;
    padding-left: 48px;
  }
  &__tag {
    padding: 0 8px;
    border-radius: 6px;
    background: var(--bg-elevated);
    font-size: 18px;
    line-height: 28px;
    color: var(--text-secondary);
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
    font-size: 20px;
    line-height: 28px;
    color: var(--text-tertiary);
    white-space: nowrap;
  }
  .up {
    color: var(--up);
  }
  .down {
    color: var(--down);
  }
  &__empty {
    padding: 80px 0;
    font-size: 24px;
    color: var(--text-tertiary);
    text-align: center;
  }
}
</style>
