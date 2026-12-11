<template>
  <van-popup
    :show="show"
    position="bottom"
    round
    teleport="body"
    class="stocks-sheet"
    @update:show="$emit('update:show', $event)"
    @open="onOpen"
  >
    <div class="stocks-sheet__head">
      <span class="stocks-sheet__title">{{ $t('signal.usStocks') }}</span>
      <van-icon name="cross" class="stocks-sheet__close" @click="$emit('update:show', false)" />
    </div>

    <div class="stocks-sheet__chains">
      <span
        v-for="c in chains"
        :key="c"
        class="stocks-sheet__chain"
        :class="{ 'is-active': c === chain }"
        @click="selectChain(c)"
      >
        {{ c === 'all' ? $t('common.all') : chainLabel(c) }}
      </span>
    </div>

    <div class="stocks-sheet__body">
      <div v-if="loading && !list.length" class="stocks-sheet__skeletons">
        <div v-for="i in 7" :key="i" class="stocks-sheet__sk-row">
          <i class="stocks-sk stocks-sk--avatar" />
          <div class="stocks-sheet__sk-main">
            <i class="stocks-sk stocks-sk--title" />
            <i class="stocks-sk stocks-sk--sub" />
          </div>
          <i class="stocks-sk stocks-sk--price" />
          <i class="stocks-sk stocks-sk--change" />
        </div>
      </div>

      <div v-else-if="error && !list.length" class="stocks-sheet__state">
        <div class="stocks-sheet__state-title">{{ $t('home.loadFailed') }}</div>
        <button class="stocks-sheet__retry" type="button" @click="load(true)">{{ $t('common.retry') }}</button>
      </div>

      <div v-else-if="!list.length && loaded" class="stocks-sheet__state">
        <div class="stocks-sheet__state-title">{{ $t('common.noData') }}</div>
      </div>

      <van-list
        v-else-if="list.length"
        v-model:loading="loadingMore"
        v-model:error="moreError"
        :finished="finished"
        :immediate-check="false"
        :offset="160"
        :finished-text="lt('noMore')"
        :error-text="lt('loadMoreError')"
        @load="load(false)"
      >
        <div
          v-for="row in list"
          :key="`${row.chain}:${row.address}`"
          class="stocks-row"
          @click="onSelect(row)"
        >
          <div class="stocks-row__avatar">
            <img class="stocks-row__logo" :src="row.logo_url || placeholder" alt="" loading="lazy" @error="onLogoError" />
            <img v-if="chainIcon(row.chain)" class="stocks-row__chain" :src="chainIcon(row.chain)" alt="" />
          </div>

          <div class="stocks-row__main">
            <div class="stocks-row__top">
              <b class="stocks-row__symbol">{{ row.symbol || '--' }}</b>
              <span v-if="row.name" class="stocks-row__name">{{ row.name }}</span>
            </div>
            <div class="stocks-row__sub">
              <span>{{ $t('home.boardVol') }} {{ amount(row.volume_24h) }}</span>
              <i class="stocks-row__dot" />
              <span>{{ $t('home.boardMcap') }} {{ amount(row.market_cap) }}</span>
            </div>
          </div>

          <div class="stocks-row__right">
            <div class="stocks-row__price">{{ formatPrice(row.last_price_usd) }}</div>
            <div class="stocks-row__change" :class="trendOf(row.price_change_24h)">
              {{ formatPercent(row.price_change_24h) }}
            </div>
          </div>
        </div>
      </van-list>
    </div>
  </van-popup>
</template>

<script>
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import { getUsStocksBoard } from '@/api/signal'
import { chainIcon, chainLabel } from '@/utils/chain'
import { formatAmount, formatPercent, formatPrice, trendOf } from '@/utils/format'

const CHAINS = ['all', 'solana', 'bsc']
const PAGE_SIZE = 30

const LOCAL = {
  zh: {
    noMore: '没有更多了',
    loadMoreError: '加载失败，点击重试'
  },
  en: {
    noMore: 'No more',
    loadMoreError: 'Failed to load, tap to retry'
  }
}

export default {
  name: 'UsStocksSheet',
  props: {
    show: { type: Boolean, default: false }
  },
  emits: ['update:show'],
  data() {
    return {
      placeholder,
      chains: CHAINS,
      chain: 'all',
      list: [],
      /** next page index; /board/us-stocks `offset` is a 0-based page number */
      page: 0,
      total: 0,
      loading: false,
      loadingMore: false,
      error: false,
      moreError: false,
      finished: false,
      loaded: false,
      seq: 0
    }
  },
  methods: {
    chainIcon,
    chainLabel,
    formatPrice,
    formatPercent,
    trendOf,
    lt(key) {
      return (LOCAL[this.$i18n.locale] || LOCAL.zh)[key]
    },
    onOpen() {
      this.load(true)
    },
    selectChain(c) {
      if (c === this.chain) return
      this.chain = c
      this.load(true)
    },
    async load(reset = true) {
      const seq = reset ? ++this.seq : this.seq
      if (reset) {
        this.loading = true
        this.loadingMore = false
        this.error = false
        this.moreError = false
        this.finished = false
        this.list = []
        this.page = 0
        this.total = 0
      } else {
        this.loadingMore = true
      }
      try {
        const res = await getUsStocksBoard(
          {
            chain: this.chain,
            period: '24h',
            sort_order: 'desc',
            offset: this.page,
            limit: PAGE_SIZE
          },
          { silent: true }
        )
        if (seq !== this.seq) return
        if (!res || !res.ok) throw new Error('load failed')
        const data = res.data || {}
        const items = Array.isArray(data.list) ? data.list : []
        const seen = new Set(this.list.map((t) => `${t.chain}:${t.address}`))
        const next = items.filter((t) => t && t.address && !seen.has(`${t.chain}:${t.address}`))
        this.list = this.list.concat(next)
        this.page += 1
        this.total = Number(data.total) || 0
        this.finished = items.length < PAGE_SIZE || (this.total > 0 && this.list.length >= this.total)
      } catch (e) {
        if (seq !== this.seq) return
        if (this.list.length) {
          this.moreError = true
        } else {
          this.error = true
          this.finished = true
        }
      } finally {
        if (seq === this.seq) {
          this.loading = false
          this.loadingMore = false
          this.loaded = true
        }
      }
    },
    amount(v) {
      const n = Number(v)
      return isNaN(n) || n === 0 ? '--' : formatAmount(v)
    },
    onSelect(row) {
      if (!row || !row.chain || !row.address) return
      this.$emit('update:show', false)
      this.$router.push(`/token/${encodeURIComponent(row.chain)}/${encodeURIComponent(row.address)}`)
    },
    onLogoError(e) {
      if (e.target.src !== placeholder) e.target.src = placeholder
    }
  }
}
</script>

<style lang="scss">
.stocks-sheet.van-popup {
  display: flex;
  flex-direction: column;
  height: 82vh;
  background: var(--bg-card);

  .stocks-sheet__head {
    position: relative;
    flex-shrink: 0;
    height: 104px;
    text-align: center;
  }
  .stocks-sheet__title {
    font-size: 32px;
    font-weight: 600;
    line-height: 104px;
    color: var(--text-primary);
  }
  .stocks-sheet__close {
    position: absolute;
    top: 32px;
    right: 32px;
    font-size: 40px;
    color: var(--text-tertiary);
  }
  .stocks-sheet__chains {
    display: flex;
    flex-shrink: 0;
    gap: 16px;
    padding: 0 32px 16px;
  }
  .stocks-sheet__chain {
    height: 56px;
    padding: 0 24px;
    font-size: 24px;
    line-height: 56px;
    color: var(--text-tertiary);
    background: var(--bg-elevated);
    border-radius: 8px;
    &.is-active {
      color: #fff;
      background: var(--accent);
    }
  }
  .stocks-sheet__body {
    flex: 1;
    min-height: 0;
    padding-bottom: var(--safe-bottom);
    overflow-y: auto;
  }
  .stocks-sheet__state {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 140px 48px;
    text-align: center;
  }
  .stocks-sheet__state-title {
    font-size: 28px;
    color: var(--text-tertiary);
  }
  .stocks-sheet__retry {
    min-width: 180px;
    height: 68px;
    margin-top: 32px;
    padding: 0 32px;
    font-size: 26px;
    font-weight: 500;
    color: #fff;
    background: var(--accent);
    border: 0;
    border-radius: 999px;
  }

  .stocks-sheet__skeletons {
    padding: 8px 32px;
  }
  .stocks-sheet__sk-row {
    display: flex;
    align-items: center;
    padding: 20px 0;
  }
  .stocks-sheet__sk-main {
    flex: 1;
    margin-left: 20px;
  }
  .stocks-sk {
    display: block;
    background: var(--bg-elevated);
    border-radius: 8px;
    animation: stocks-pulse 0.9s ease-in-out infinite alternate;
    &--avatar {
      width: 72px;
      height: 72px;
      border-radius: 50%;
    }
    &--title {
      width: 160px;
      height: 28px;
    }
    &--sub {
      width: 240px;
      height: 22px;
      margin-top: 12px;
    }
    &--price {
      width: 112px;
      height: 28px;
    }
    &--change {
      width: 116px;
      height: 44px;
      margin-left: 20px;
    }
  }

  .stocks-row {
    display: flex;
    align-items: center;
    padding: 20px 32px;
    gap: 20px;
    &__avatar {
      position: relative;
      flex-shrink: 0;
      width: 76px;
      height: 76px;
    }
    &__logo {
      width: 76px;
      height: 76px;
      object-fit: cover;
      background: var(--bg-elevated);
      border-radius: 50%;
    }
    &__chain {
      position: absolute;
      right: -2px;
      bottom: -2px;
      width: 28px;
      height: 28px;
      background: var(--bg-card);
      border: 2px solid var(--bg-card);
      border-radius: 50%;
      object-fit: cover;
    }
    &__main {
      flex: 1;
      min-width: 0;
    }
    &__top {
      display: flex;
      align-items: baseline;
      gap: 10px;
      min-width: 0;
    }
    &__symbol {
      flex-shrink: 0;
      font-size: 28px;
      font-weight: 600;
      color: var(--text-primary);
    }
    &__name {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      font-size: 22px;
      color: var(--text-tertiary);
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    &__sub {
      display: flex;
      align-items: center;
      margin-top: 10px;
      overflow: hidden;
      font-size: 22px;
      color: var(--text-tertiary);
      white-space: nowrap;
    }
    &__dot {
      display: inline-block;
      width: 6px;
      height: 6px;
      margin: 0 10px;
      background: var(--border);
      border-radius: 50%;
    }
    &__right {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      flex-shrink: 0;
      gap: 8px;
    }
    &__price {
      font-size: 28px;
      font-weight: 600;
      color: var(--text-primary);
    }
    &__change {
      min-width: 112px;
      height: 40px;
      padding: 0 12px;
      font-size: 22px;
      font-weight: 500;
      line-height: 40px;
      text-align: center;
      border-radius: 8px;
      &.up {
        color: var(--up);
        background: rgba(24, 198, 117, 0.14);
      }
      &.down {
        color: var(--down);
        background: rgba(250, 81, 81, 0.14);
      }
      &.flat {
        color: var(--text-tertiary);
        background: var(--bg-elevated);
      }
    }
  }
}

@keyframes stocks-pulse {
  from {
    opacity: 0.45;
  }
  to {
    opacity: 1;
  }
}
</style>
