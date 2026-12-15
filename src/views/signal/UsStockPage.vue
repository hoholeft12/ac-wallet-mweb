<template>
  <div class="page-us">
    <signal-page-bar :title="$t('signal.usStocks')" />

    <div class="page-us__tabs">
      <button
        v-for="cat in categories"
        :key="cat"
        type="button"
        class="page-us__tab"
        :class="{ 'is-active': cat === category }"
        @click="category = cat"
      >
        {{ categoryLabel(cat) }}
        <i />
      </button>
    </div>

    <div class="page-us__sort">
      <span>{{ $t('home.boardToken') }}</span>
      <button type="button" @click="toggleSort('volume')">
        {{ $t('home.boardVol') }}<i class="sort-arrows" :class="arrowClass('volume')"><b /><b /></i>
      </button>
      <span class="page-us__sort-gap" />
      <button type="button" @click="toggleSort('price')">
        {{ $t('home.boardPrice') }}<i class="sort-arrows" :class="arrowClass('price')"><b /><b /></i>
      </button>
      <button type="button" @click="toggleSort('price_change')">
        {{ $t('home.boardChange') }}<i class="sort-arrows" :class="arrowClass('price_change')"><b /><b /></i>
      </button>
    </div>

    <van-pull-refresh
      v-model="refreshing"
      class="page-us__refresh"
      :success-text="$t('common.refreshSuccess')"
      @refresh="onRefresh"
    >
      <div v-if="loading && !list.length" class="page-us__sk">
        <i v-for="n in 8" :key="n" />
      </div>
      <div v-else-if="error && !list.length" class="page-us__state">
        <p>{{ $t('home.loadFailed') }}</p>
        <button type="button" @click="reload">{{ $t('common.retry') }}</button>
      </div>
      <div v-else-if="!rows.length" class="page-us__state">
        <p>{{ $t('common.noData') }}</p>
      </div>
      <div v-else>
        <button
          v-for="row in rows"
          :key="`${row.chain}:${row.address}`"
          type="button"
          class="us-row"
          @click="openToken(row)"
        >
          <span class="us-row__logo">
            <img :src="row.logo_url || placeholder" alt="" @error="onLogoError" />
            <img v-if="chainIcon(row.chain)" class="us-row__chain" :src="chainIcon(row.chain)" alt="" />
          </span>
          <span class="us-row__main">
            <b>{{ titleOf(row) }}</b>
            <em>
              <span>{{ row.symbol || '--' }}</span>
              <i>·</i>
              <span>{{ amount(volumeOf(row)) }}</span>
            </em>
          </span>
          <span class="us-row__price">{{ priceOf(row) }}</span>
          <span class="us-row__change" :class="changeClass(row)">{{ changeText(row) }}</span>
        </button>
      </div>
    </van-pull-refresh>
  </div>
</template>

<script>
import { showToast } from 'vant'
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import SignalPageBar from '@/components/signal/SignalPageBar.vue'
import { getUsStocksBoard } from '@/api/signal'
import { chainIcon } from '@/utils/chain'
import { formatAmount, formatPrice, formatSignedPercent } from '@/utils/format'
import { US_STOCK_CATEGORIES, matchesUsStockCategory, periodMetric, sortUsStocks, tokenPath } from '@/utils/signal'

const PAGE_SIZE = 100
const MAX_PAGES = 5
const AUTO_REFRESH_MS = 120000

export default {
  name: 'UsStockPage',
  components: { SignalPageBar },
  data() {
    return {
      placeholder,
      categories: US_STOCK_CATEGORIES,
      category: 'all',
      /** null = volume desc with the header unselected, matching Flutter. */
      sortField: null,
      desc: true,
      list: [],
      loading: false,
      refreshing: false,
      error: false,
      seq: 0
    }
  },
  computed: {
    rows() {
      const filtered = this.list.filter((row) => matchesUsStockCategory(row, this.category))
      const field = this.sortField || 'volume'
      const desc = this.sortField == null ? true : this.desc
      return sortUsStocks(filtered, field, desc)
    }
  },
  mounted() {
    this.reload()
    this.timer = setInterval(() => {
      if (document.visibilityState === 'visible') this.reload()
    }, AUTO_REFRESH_MS)
  },
  beforeUnmount() {
    clearInterval(this.timer)
  },
  methods: {
    chainIcon,
    categoryLabel(cat) {
      if (cat === 'm7') return this.$t('signal.usM7')
      if (cat === 'crypto') return this.$t('signal.usCrypto')
      if (cat === 'etf') return this.$t('signal.usEtf')
      return this.$t('common.all')
    },
    toggleSort(field) {
      if (this.sortField !== field) {
        this.sortField = field
        this.desc = true
      } else if (this.desc) {
        this.desc = false
      } else {
        this.sortField = null
        this.desc = true
      }
    },
    arrowClass(field) {
      if (this.sortField !== field) return ''
      return this.desc ? 'is-desc' : 'is-asc'
    },
    async onRefresh() {
      this.refreshing = true
      try {
        await this.reload()
      } finally {
        this.refreshing = false
      }
    },
    async reload() {
      const seq = ++this.seq
      if (!this.list.length) {
        this.loading = true
        this.error = false
      }
      try {
        const items = await this.fetchAll(seq)
        if (seq !== this.seq) return
        this.list = items
        this.error = false
      } catch (e) {
        if (seq !== this.seq) return
        if (!this.list.length) this.error = true
      } finally {
        if (seq === this.seq) this.loading = false
      }
    },
    async fetchAll(seq) {
      const seen = new Set()
      const items = []
      for (let page = 0; page < MAX_PAGES; page++) {
        const res = await getUsStocksBoard(
          {
            chain: 'all',
            period: '24h',
            sort_field: 'volume',
            sort_order: 'desc',
            honeypot: false,
            offset: page,
            limit: PAGE_SIZE
          },
          { silent: true }
        )
        if (seq !== this.seq) return items
        if (!res || !res.ok) throw new Error('load failed')
        const data = res.data || {}
        const batch = Array.isArray(data.list) ? data.list : []
        batch.forEach((row) => {
          if (!row || !row.address) return
          const key = `${row.chain}:${row.address}`
          if (seen.has(key)) return
          seen.add(key)
          items.push(row)
        })
        const total = Number(data.total) || 0
        if (batch.length < PAGE_SIZE || (total > 0 && items.length >= total)) break
      }
      return items
    },
    titleOf(row) {
      const name = String(row.name || '').trim()
      return name || row.symbol || '--'
    },
    volumeOf(row) {
      return periodMetric(row, 'volume')
    },
    amount(value) {
      const n = Number(value)
      if (!isFinite(n) || value === '' || value === null || value === undefined) return '--'
      return formatAmount(value)
    },
    priceOf(row) {
      return formatPrice(row.last_price_usd, { prefix: '' })
    },
    changeOf(row) {
      const value = periodMetric(row, 'price_change')
      return value === '' || value === null || value === undefined ? null : value
    },
    changeText(row) {
      const value = this.changeOf(row)
      return value === null ? '-' : formatSignedPercent(value)
    },
    changeClass(row) {
      const value = this.changeOf(row)
      if (value === null) return 'is-empty'
      return String(value).trim().startsWith('-') ? 'is-down' : 'is-up'
    },
    openToken(row) {
      const path = tokenPath(row.chain, row.address)
      if (!path) {
        showToast(this.$t('home.missingToken'))
        return
      }
      this.$router.push(path)
    },
    onLogoError(e) {
      if (e.target.src !== this.placeholder) e.target.src = this.placeholder
    }
  }
}
</script>

<style lang="scss" scoped>
.page-us {
  min-height: 100vh;
  padding-top: var(--safe-top);
  background: var(--bg);
  &__tabs {
    display: flex;
    gap: 40px;
    padding: 8px 32px 0;
    overflow-x: auto;
    border-bottom: 1px solid var(--border);
    scrollbar-width: none;
    &::-webkit-scrollbar { display: none; }
  }
  &__tab {
    position: relative;
    flex-shrink: 0;
    padding-bottom: 16px;
    font-size: 30px;
    font-weight: 500;
    color: var(--text-tertiary);
    &.is-active {
      font-weight: 600;
      color: var(--text-primary);
      i {
        background: var(--text-primary);
      }
    }
    i {
      position: absolute;
      bottom: 0;
      left: 50%;
      width: 32px;
      height: 6px;
      margin-left: -16px;
      background: transparent;
      border-radius: 2px;
    }
  }
  &__sort {
    display: flex;
    align-items: center;
    height: 64px;
    padding: 0 32px;
    font-size: 22px;
    color: var(--text-tertiary);
    button {
      display: inline-flex;
      align-items: center;
      color: var(--text-tertiary);
    }
    button + button {
      margin-left: 24px;
    }
  }
  &__sort-gap { flex: 1; }
  &__refresh.van-pull-refresh {
    min-height: calc(100vh - 220px - var(--safe-top));
    overflow: visible;
  }
  &__sk i {
    display: block;
    height: 96px;
    margin: 12px 32px;
    background: var(--bg-card);
    border-radius: 16px;
    animation: us-pulse 0.9s ease-in-out infinite alternate;
  }
  &__state {
    padding: 160px 48px;
    text-align: center;
    p { font-size: 28px; color: var(--text-tertiary); }
    button {
      min-width: 180px;
      height: 68px;
      margin-top: 28px;
      padding: 0 32px;
      font-size: 26px;
      color: #fff;
      background: var(--accent);
      border-radius: 999px;
    }
  }
}

.sort-arrows {
  position: relative;
  display: inline-block;
  width: 12px;
  height: 32px;
  margin-left: 4px;
  b {
    position: absolute;
    left: 0;
    width: 0;
    height: 0;
    border-right: 6px solid transparent;
    border-left: 6px solid transparent;
  }
  b:first-child {
    top: 6px;
    border-bottom: 8px solid var(--border);
  }
  b:last-child {
    top: 18px;
    border-top: 8px solid var(--border);
  }
  &.is-desc b:first-child { border-bottom-color: var(--text-primary); }
  &.is-asc b:last-child { border-top-color: var(--text-primary); }
}

.us-row {
  display: flex;
  align-items: center;
  width: 100%;
  padding: 20px 32px;
  text-align: left;
  &__logo {
    position: relative;
    flex-shrink: 0;
    width: 72px;
    height: 72px;
    img:first-child {
      width: 72px;
      height: 72px;
      object-fit: cover;
      background: var(--bg-elevated);
      border-radius: 50%;
    }
  }
  &__chain {
    position: absolute;
    right: -2px;
    bottom: -2px;
    width: 26px;
    height: 26px;
    background: var(--bg);
    border: 2px solid var(--bg);
    border-radius: 50%;
  }
  &__main {
    flex: 1;
    min-width: 0;
    margin-left: 16px;
    b, em {
      display: block;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    b {
      font-size: 28px;
      font-weight: 600;
    }
    em {
      margin-top: 6px;
      font-size: 22px;
      font-style: normal;
      color: var(--text-tertiary);
    }
    i {
      margin: 0 8px;
      font-style: normal;
    }
  }
  &__price {
    flex-shrink: 0;
    max-width: 180px;
    margin-left: 12px;
    overflow: hidden;
    font-size: 28px;
    font-weight: 600;
    text-align: right;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__change {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 120px;
    height: 48px;
    margin-left: 24px;
    font-size: 22px;
    font-weight: 500;
    color: #fff;
    border-radius: 8px;
    &.is-up { background: var(--up); }
    &.is-down { background: var(--down); }
    &.is-empty {
      color: var(--text-tertiary);
      background: var(--bg-elevated);
    }
  }
}

@keyframes us-pulse {
  from { opacity: 0.45; }
  to { opacity: 1; }
}
</style>
