<template>
  <van-popup
    :show="show"
    position="bottom"
    round
    teleport="body"
    class="token-sheet"
    @update:show="$emit('update:show', $event)"
    @opened="focusInput"
  >
    <div class="token-sheet__title">{{ $t('trade.pickToken') }}</div>
    <div class="token-sheet__search">
      <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
        <circle cx="11" cy="11" r="6.5" />
        <path d="M16 16l4 4" />
      </svg>
      <input
        ref="input"
        v-model="keyword"
        class="token-sheet__input"
        type="search"
        :placeholder="$t('trade.searchToken')"
        @input="onInput"
      />
    </div>
    <div v-if="!keyword" class="token-sheet__tabs">
      <span
        v-for="t in tabs"
        :key="t.name"
        class="token-sheet__tab"
        :class="{ 'is-active': t.name === tab }"
        @click="switchTab(t.name)"
      >
        {{ $t(t.labelKey) }}
      </span>
    </div>
    <div class="token-sheet__list">
      <div v-if="loading && !list.length" class="token-sheet__state"><van-loading size="24" color="#8C8C8C" /></div>
      <div v-else-if="!list.length" class="token-sheet__state">{{ keyword ? $t('search.empty') : $t('common.noData') }}</div>
      <div v-for="t in list" :key="`${t.chain}:${t.address}`" class="token-sheet__row" @click="pick(t)">
        <div class="token-sheet__avatar">
          <img class="token-sheet__logo" :src="t.logo || placeholder" alt="" @error="onLogoError" />
          <img v-if="t.chainLogo" class="token-sheet__chain" :src="t.chainLogo" alt="" />
        </div>
        <div class="token-sheet__info">
          <div class="token-sheet__symbol">{{ t.symbol || '--' }}</div>
          <div class="token-sheet__name">{{ t.name }}</div>
        </div>
        <div class="token-sheet__price">
          <div>{{ t.price }}</div>
          <div class="token-sheet__change" :class="t.trend">{{ t.change }}</div>
        </div>
      </div>
    </div>
  </van-popup>
</template>

<script>
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import { getBoard } from '@/api/home'
import { searchTokens } from '@/api/search'
import { chainIcon } from '@/utils/chain'
import { formatPrice, formatSignedPercent, trendOf } from '@/utils/format'

const TABS = [
  { name: 'Major', labelKey: 'trade.tabMajor' },
  { name: 'Hot', labelKey: 'trade.tabHot' }
]

export default {
  name: 'TradeTokenSheet',
  props: {
    show: { type: Boolean, default: false }
  },
  emits: ['update:show', 'select'],
  data() {
    return { placeholder, tabs: TABS, tab: TABS[0].name, keyword: '', list: [], loading: false, seq: 0, timer: null }
  },
  watch: {
    show(v) {
      if (v && !this.keyword && !this.list.length) this.loadBoard()
    }
  },
  beforeUnmount() {
    clearTimeout(this.timer)
  },
  methods: {
    focusInput() {
      // don't pop the keyboard over the list on open; only focus when searching
      if (this.keyword && this.$refs.input) this.$refs.input.focus()
    },
    switchTab(name) {
      if (this.tab === name) return
      this.tab = name
      this.loadBoard()
    },
    onInput() {
      clearTimeout(this.timer)
      this.timer = setTimeout(() => (this.keyword.trim() ? this.search() : this.loadBoard()), 300)
    },
    toRow(t) {
      const price = t.last_price_usd !== undefined ? t.last_price_usd : t.price
      return {
        chain: t.chain,
        address: t.address,
        symbol: t.symbol,
        name: t.name,
        logo: t.logo_thumb || t.logo_url || '',
        chainLogo: chainIcon(t.chain),
        price: formatPrice(price),
        change: formatSignedPercent(t.price_change_24h),
        trend: trendOf(t.price_change_24h)
      }
    },
    async run(fn) {
      const seq = ++this.seq
      this.loading = true
      try {
        const rows = await fn()
        if (seq === this.seq) this.list = rows.map(this.toRow)
      } catch (e) {
        if (seq === this.seq) this.list = []
      } finally {
        if (seq === this.seq) this.loading = false
      }
    },
    loadBoard() {
      return this.run(async () => {
        const res = await getBoard(
          { chain: 'all', name: this.tab, period: '24h', sort_order: 'desc', offset: 0, limit: 30 },
          { silent: true }
        )
        return (res && res.ok && res.data && res.data.list) || []
      })
    },
    search() {
      return this.run(async () => {
        const res = await searchTokens({ text: this.keyword.trim().slice(0, 256) }, { silent: true })
        return (res && res.ok && res.data && res.data.entries) || []
      })
    },
    pick(t) {
      this.$emit('select', { chain: t.chain, address: t.address })
      this.$emit('update:show', false)
    },
    onLogoError(e) {
      if (e.target.src !== placeholder) e.target.src = placeholder
    }
  }
}
</script>

<style lang="scss" scoped>
.token-sheet {
  display: flex;
  flex-direction: column;
  height: 75vh;
  padding-bottom: var(--safe-bottom);

  &__title {
    padding: 32px 32px 24px;
    font-size: 32px;
    font-weight: 600;
    text-align: center;
    color: var(--text-primary);
  }
  &__search {
    display: flex;
    align-items: center;
    gap: 12px;
    height: 72px;
    margin: 0 32px;
    padding: 0 24px;
    border-radius: 999px;
    background: var(--bg-elevated);
    color: var(--text-tertiary);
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
  &__tabs {
    display: flex;
    gap: 40px;
    padding: 28px 32px 8px;
  }
  &__tab {
    font-size: 28px;
    color: var(--text-tertiary);
    &.is-active {
      font-weight: 600;
      color: var(--text-primary);
    }
  }
  &__list {
    flex: 1;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    padding: 8px 0 24px;
  }
  &__state {
    padding: 120px 0;
    text-align: center;
    font-size: 26px;
    color: var(--text-tertiary);
    display: flex;
    justify-content: center;
  }
  &__row {
    display: flex;
    align-items: center;
    padding: 20px 32px;
    &:active {
      background: var(--bg-elevated);
    }
  }
  &__avatar {
    position: relative;
    flex: none;
    width: 68px;
    height: 60px;
    margin-right: 20px;
  }
  &__logo {
    display: block;
    width: 60px;
    height: 60px;
    border-radius: 50%;
    object-fit: cover;
    background: var(--bg-elevated);
  }
  &__chain {
    position: absolute;
    left: 38px;
    top: 36px;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: 2px solid var(--bg-card);
    background: var(--bg-card);
    object-fit: cover;
    display: block;
  }
  &__info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  &__symbol {
    font-size: 28px;
    font-weight: 600;
    line-height: 36px;
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  &__name {
    margin-top: 4px;
    font-size: 22px;
    line-height: 30px;
    color: var(--text-tertiary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  &__price {
    flex-shrink: 0;
    margin-left: 16px;
    text-align: right;
    font-size: 26px;
    line-height: 36px;
    color: var(--text-primary);
    font-variant-numeric: tabular-nums;
  }
  &__change {
    margin-top: 4px;
    font-size: 22px;
    line-height: 30px;
  }
}
</style>
