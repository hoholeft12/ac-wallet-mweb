<template>
  <div class="holders">
    <div class="holders__summary">
      <div class="holders__sum-col">
        <button type="button" class="holders__toggle" @click="showTop100 = !showTop100">
          {{ showTop100 ? (isEn ? 'TOP 100' : 'TOP 100') : (isEn ? 'TOP 10 holdings' : 'TOP 10持仓数据') }}
          <img :src="swapIcon" alt="" />
        </button>
        <b>{{ holderPercent(showTop100 ? summary.top100 : summary.top10) }}</b>
      </div>
      <div class="holders__sum-col">
        <span>{{ isEn ? `TOP ${topN} avg buy` : `TOP ${topN} 平均买价` }}</span>
        <b>{{ priceText(showTop100 ? summary.top100Buy : summary.top10Buy) }}</b>
      </div>
      <div class="holders__sum-col is-end">
        <span>{{ isEn ? `TOP ${topN} avg sell` : `TOP ${topN} 平均卖价` }}</span>
        <b>{{ priceText(showTop100 ? summary.top100Sell : summary.top10Sell) }}</b>
      </div>
    </div>

    <div class="activity-chips">
      <button
        v-for="tag in tags"
        :key="tag.key"
        type="button"
        :class="{ 'is-active': tag.key === activeTag }"
        @click="selectTag(tag.key)"
      >{{ chipLabel(tag) }}</button>
    </div>

    <div class="holders__head">
      <span class="holders__col-a">{{ isEn ? 'Address' : '地址' }}</span>
      <span class="holders__col-b">{{ isEn ? 'Share' : '持仓占比' }}</span>
      <span class="holders__col-c">{{ isEn ? 'Total profit' : '总利润' }}</span>
    </div>

    <div v-if="loading && !list.length" class="list-skeleton">
      <i v-for="n in 6" :key="n" />
    </div>
    <div v-else-if="error && !list.length" class="list-empty">
      <span class="list-empty__art"><img :src="emptyDoc" alt="" /><img class="badge" :src="emptyBadge" alt="" /></span>
      <p>{{ isEn ? 'Failed to load' : '加载失败' }}</p>
      <button type="button" @click="reload">{{ $t('common.retry') }}</button>
    </div>
    <template v-else>
      <div v-if="finished && !list.length" class="list-empty">
        <span class="list-empty__art"><img :src="emptyDoc" alt="" /><img class="badge" :src="emptyBadge" alt="" /></span>
        <p>{{ isEn ? 'No holders' : '暂无持有人' }}</p>
      </div>
      <div v-for="item in list" :key="item.address" class="holders__row">
        <div class="holders__col-a holders__addr-cell">
          <span class="holders__rank" :class="{ top: item.rank <= 3 }">{{ item.rank }}</span>
          <div class="holders__addr">
            <span>{{ item.short }}</span>
            <span v-if="item.icons.length" class="tag-icons">
              <img v-for="icon in item.icons" :key="icon.key" :src="icon.icon" alt="" />
            </span>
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
      <div v-if="list.length" class="holders__hint">{{ isEn ? 'Only some holder addresses are shown' : '仅展示部分持币地址' }}</div>
    </template>
  </div>
</template>

<script>
import { getTokenHolders } from '@/api/token'
import { formatAmount, formatPercent, formatPrice, trendOf } from '@/utils/format'
import swapIcon from '@/assets/images/token-detail/price_convert.svg'
import {
  ACTIVITY_TAGS,
  emptyBadge,
  emptyDoc,
  holderPercent,
  shortAddr,
  tagIcons
} from './tokenActivity'

const LIMIT = 50

export default {
  name: 'TokenHoldersPanel',
  props: {
    chain: { type: String, required: true },
    address: { type: String, required: true }
  },
  emits: ['total'],
  data() {
    return {
      swapIcon,
      emptyDoc,
      emptyBadge,
      tags: ACTIVITY_TAGS,
      activeTag: 'all',
      showTop100: true,
      list: [],
      counts: {},
      summary: {},
      loading: false,
      finished: false,
      error: false,
      seq: 0
    }
  },
  computed: {
    isEn() {
      return this.$i18n.locale === 'en'
    },
    topN() {
      return this.showTop100 ? 100 : 10
    }
  },
  mounted() {
    this.reload()
  },
  methods: {
    holderPercent,
    priceText(v) {
      return v === undefined || v === null || v === '' ? '--' : formatPrice(v)
    },
    chipLabel(tag) {
      const base = this.isEn ? tag.en : tag.zh
      if (tag.key === 'all') return base
      const n = Number(this.counts[tag.key]) || 0
      if (tag.key === this.activeTag || n > 0) return `${base}(${n})`
      return base
    },
    selectTag(tag) {
      if (tag === this.activeTag) return
      this.activeTag = tag
      this.reload()
    },
    reload() {
      this.list = []
      this.finished = false
      this.error = false
      this.load()
    },
    async load() {
      const seq = ++this.seq
      this.loading = true
      try {
        const res = await getTokenHolders(
          this.chain,
          this.address,
          { offset: 0, limit: LIMIT, tag: this.activeTag },
          { silent: true }
        )
        if (seq !== this.seq) return
        if (!res || !res.ok) throw new Error('holders')
        const data = res.data || {}
        const rows = data.list || []
        if (this.activeTag === 'all') {
          this.counts = data.counts || {}
          this.$emit('total', (data.counts && data.counts.all) || Number(data.total) || 0)
        }
        this.summary = {
          top10: data.top10_holder_percent,
          top100: data.top100_holder_percent,
          top10Buy: data.top10_avg_buy_price,
          top10Sell: data.top10_avg_sell_price,
          top100Buy: data.top100_avg_buy_price,
          top100Sell: data.top100_avg_sell_price
        }
        this.list = rows.map((h, i) => this.toRow(h, i + 1))
        this.finished = true
      } catch (e) {
        if (seq === this.seq) {
          this.error = true
          this.finished = true
        }
      } finally {
        if (seq === this.seq) this.loading = false
      }
    },
    toRow(h, rank) {
      const pnlRaw = h.total_pnl
      return {
        rank,
        address: h.user_address,
        short: shortAddr(h.user_address),
        icons: tagIcons(h.tags),
        percent: holderPercent(h.holding_percent),
        balance: formatAmount(h.balance, { prefix: '' }),
        pnl: pnlRaw === undefined || pnlRaw === null || pnlRaw === '' ? '--' : formatAmount(pnlRaw),
        pnlPercent: h.total_pnl_percent === undefined || h.total_pnl_percent === null || h.total_pnl_percent === '' ? '--' : formatPercent(h.total_pnl_percent),
        pnlClass: pnlRaw === undefined || pnlRaw === null || pnlRaw === '' ? 'muted' : trendOf(pnlRaw)
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.activity-chips {
  display: flex;
  gap: 12px;
  padding: 24px 32px 24px 24px;
  overflow-x: auto;
  &::-webkit-scrollbar {
    display: none;
  }
  button {
    flex-shrink: 0;
    padding: 12px 8px;
    border: 0;
    border-radius: 12px;
    background: transparent;
    color: var(--text-tertiary);
    font-size: 24px;
    line-height: 32px;
    &.is-active {
      background: #1e1e1e;
      color: var(--text-primary);
    }
  }
}

.tag-icons {
  display: inline-flex;
  gap: 8px;
  margin-top: 8px;
  img {
    width: 24px;
    height: 24px;
  }
}

.list-skeleton {
  padding: 8px 32px;
  i {
    display: block;
    height: 96px;
    margin-bottom: 24px;
    border-radius: 12px;
    background: #1e1e1e;
  }
}

.list-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 96px 32px;
  color: var(--text-tertiary);
  font-size: 24px;
  &__art {
    position: relative;
    width: 160px;
    height: 160px;
    img {
      width: 100%;
      height: 100%;
    }
    .badge {
      position: absolute;
      right: 8px;
      bottom: 16px;
      width: 64px;
      height: 64px;
    }
  }
  p {
    margin: 16px 0 0;
  }
  button {
    margin-top: 16px;
    border: 0;
    background: transparent;
    color: var(--accent);
    font-size: 24px;
  }
}

.holders {
  &__summary {
    display: flex;
    margin: 24px 32px 0;
    padding: 28px 24px;
    border-radius: 24px;
    background: #1e1e1e;
  }
  &__sum-col {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
    span,
    .holders__toggle {
      font-size: 22px;
      line-height: 32px;
      color: var(--text-tertiary);
    }
    b {
      font-size: 24px;
      font-weight: 500;
      line-height: 32px;
      color: var(--text-primary);
    }
    &.is-end {
      align-items: flex-end;
    }
  }
  &__toggle {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 0;
    border: 0;
    background: transparent;
    img {
      width: 24px;
      height: 24px;
    }
  }
  &__head,
  &__row {
    display: flex;
    align-items: center;
    padding: 0 32px;
  }
  &__head {
    padding-top: 8px;
    padding-bottom: 8px;
    font-size: 24px;
    line-height: 32px;
    color: var(--text-tertiary);
  }
  &__row {
    height: 140px;
  }
  &__col-a {
    width: 408px;
    flex-shrink: 0;
    min-width: 0;
  }
  &__col-b {
    width: 158px;
    flex-shrink: 0;
    text-align: left;
  }
  &__col-c {
    flex: 1;
    text-align: right;
  }
  &__addr-cell {
    display: flex;
    align-items: center;
  }
  &__rank {
    width: 24px;
    margin-right: 24px;
    font-size: 24px;
    color: var(--text-secondary);
    &.top {
      color: #03c376;
    }
  }
  &__addr {
    display: flex;
    flex-direction: column;
    min-width: 0;
    > span:first-child {
      font-size: 24px;
      font-weight: 600;
      line-height: 32px;
      color: var(--text-primary);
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
    font-size: 22px;
    line-height: 32px;
    color: var(--text-tertiary);
    white-space: nowrap;
  }
  .up {
    color: var(--up);
  }
  .down {
    color: var(--down);
  }
  .muted {
    color: var(--text-tertiary);
  }
  &__hint {
    padding: 24px 0;
    font-size: 24px;
    color: var(--text-tertiary);
    text-align: center;
  }
}
</style>
