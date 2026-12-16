<template>
  <section ref="root" class="board">
    <div ref="sticky" class="board__sticky" :style="{ top: `calc(${stickyTop / 75}rem + var(--safe-top))` }">
      <!-- Primary tabs -->
      <div ref="tabsScroll" class="board__tabs">
        <div class="board__star" :class="{ 'is-active': starActive }" @click="selectStar">
          <svg viewBox="0 0 20 20" width="100%" height="100%">
            <path
              fill="currentColor"
              d="M10.8023 2.50432C10.4501 1.87943 9.55022 1.87943 9.198 2.50433L7.13829 6.15863C7.00689 6.39175 6.78057 6.55618 6.51825 6.60911L2.40631 7.43878C1.70315 7.58065 1.42508 8.43649 1.91055 8.96458L4.74951 12.0527C4.93062 12.2497 5.01707 12.5158 4.98634 12.7816L4.50474 16.9487C4.42239 17.6613 5.15041 18.1902 5.80267 17.8917L9.61696 16.146C9.86029 16.0346 10.14 16.0346 10.3834 16.146L14.1977 17.8917C14.8499 18.1902 15.5779 17.6613 15.4956 16.9487L15.014 12.7816C14.9833 12.5158 15.0697 12.2497 15.2508 12.0527L18.0898 8.96458C18.5752 8.43649 18.2972 7.58065 17.594 7.43878L13.4821 6.60911C13.2198 6.55618 12.9934 6.39175 12.862 6.15863L10.8023 2.50432Z"
            />
          </svg>
        </div>
        <template v-if="tabsLoading && !tabs.length">
          <i v-for="i in 4" :key="`sk${i}`" class="board__tab-skeleton" :class="{ 'is-first': i === 1 }" />
        </template>
        <div
          v-for="(tab, i) in tabs"
          :key="tab.name"
          class="board__tab"
          :class="{ 'is-active': !starActive && i === tabIndex }"
          @click="selectTab(i, $event)"
        >
          {{ tabLabel(tab) }}
          <i class="board__tab-bar" />
        </div>
      </div>

      <!-- Chain chips + period -->
      <div class="board__filters">
        <div class="board__chips-wrap">
          <div class="board__chips">
            <div
              v-for="(chain, i) in chains"
              :key="chain || 'all'"
              class="board__chip"
              :class="{ 'is-active': i === chainIndex }"
              @click="selectChain(i)"
            >
              {{ chain ? chainLabel(chain) : $t('common.all') }}
            </div>
          </div>
          <div class="board__fade" />
        </div>
        <div class="board__period" @click="periodPopup = true">
          <span>{{ periodLabel }}</span>
          <i class="board__period-caret" />
        </div>
      </div>

      <!-- Table header -->
      <div class="board__header">
        <span class="board__col">{{ $t('home.boardToken') }}</span>
        <span class="board__col is-sortable" @click="toggleSort('market_cap')">
          {{ $t('home.boardMcap') }}<i class="sort-arrows" :class="arrowClass('market_cap')"><b /><b /></i>
        </span>
        <span class="board__col is-sortable" @click="toggleSort('volume')">
          {{ $t('home.boardVol') }}<i class="sort-arrows" :class="arrowClass('volume')"><b /><b /></i>
        </span>
        <span class="board__header-spacer" />
        <span class="board__col is-sortable" @click="toggleSort('price')">
          {{ $t('home.boardPrice') }}<i class="sort-arrows" :class="arrowClass('price')"><b /><b /></i>
        </span>
        <span class="board__col board__col--change is-sortable" @click="toggleSort('price_change')">
          {{ $t('home.boardChange') }}<i class="sort-arrows" :class="arrowClass('price_change')"><b /><b /></i>
        </span>
      </div>
    </div>

    <div class="board__body">
      <template v-if="list.length">
        <van-list
          v-model:loading="loading"
          v-model:error="error"
          :finished="finished"
          :immediate-check="false"
          :offset="200"
          :finished-text="tx('noMore')"
          :error-text="tx('loadMoreFailed')"
          @load="fetchPage(false)"
        >
          <token-row
            v-for="token in list"
            :key="`${token.chain}:${token.address}`"
            :token="token"
            :period="period"
            @select="$emit('token', $event)"
          />
        </van-list>
      </template>

      <div v-else-if="loading || (!starActive && tabsLoading && !tabs.length)" class="board__skeletons">
        <div v-for="i in 8" :key="i" class="board__skeleton-row">
          <i class="sk sk--avatar" />
          <div class="board__skeleton-main">
            <i class="sk sk--title" />
            <i class="sk sk--sub" />
          </div>
          <i class="sk sk--price" />
          <i class="sk sk--change" />
        </div>
      </div>

      <div v-else-if="starActive && loaded" class="board__state">
        <div class="board__state-title">{{ hasToken ? $t('home.favEmpty') : $t('home.favLoginHint') }}</div>
        <div v-if="hasToken" class="board__state-sub">{{ tx('favEmptySub') }}</div>
        <button v-else class="board__retry" type="button" @click="goLogin">{{ $t('common.loginFirst') }}</button>
      </div>

      <div v-else-if="firstError" class="board__state">
        <div class="board__state-title">{{ $t('home.loadFailed') }}</div>
        <div class="board__state-sub">{{ firstErrorText }}</div>
        <button class="board__retry" type="button" @click="refresh">{{ $t('common.retry') }}</button>
      </div>

      <div v-else-if="loaded" class="board__state">
        <div class="board__state-title">{{ $t('common.noData') }}</div>
      </div>
    </div>

    <van-popup v-model:show="periodPopup" position="bottom" round teleport="body" class="period-sheet">
      <div class="period-sheet__title">{{ $t('home.periodTitle') }}</div>
      <div
        v-for="opt in periods"
        :key="opt.value"
        class="period-sheet__item"
        :class="{ 'is-active': opt.value === period }"
        @click="selectPeriod(opt.value)"
      >
        <span>{{ $t(opt.labelKey) }}</span>
        <van-icon v-if="opt.value === period" name="success" class="period-sheet__check" />
      </div>
      <div class="period-sheet__gap" />
      <div class="period-sheet__cancel" @click="periodPopup = false">{{ $t('common.cancel') }}</div>
    </van-popup>
  </section>
</template>

<script>
import TokenRow from './TokenRow.vue'
import { getBoard, getBoardTabs } from '@/api/home'
import { getTokenFavorites } from '@/api/token'
import { getToken } from '@/utils/request'
import { chainLabel, DEFAULT_BOARD_CHAINS } from '@/utils/chain'
import ws from '@/utils/ws'

/** Flatten nested favorite price_change into board-row fields TokenRow expects. */
function normalizeFavoriteToken(raw) {
  if (!raw || typeof raw !== 'object') return null
  const nested = (raw.statistic && raw.statistic.price_change) || raw.price_change
  const token = { ...raw }
  if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
    ;['1m', '5m', '1h', '6h', '24h'].forEach((suffix) => {
      const value = nested[`change_${suffix}`]
      if (value != null && token[`price_change_${suffix}`] == null) {
        token[`price_change_${suffix}`] = String(value)
      }
    })
  }
  return token
}

const PAGE_SIZE = 20
const MAX_WS_SUBS = 40
const PERIODS = ['1m', '5m', '1h', '6h', '24h'].map((value) => ({ value, labelKey: `home.period${value}` }))

/** Board-only copy that has no key in the shared i18n messages yet. */
const LOCAL_TEXT = {
  zh: {
    favEmptySub: '在代币详情添加自选后将显示在这里',
    noMore: '没有更多了',
    loadMoreFailed: '加载失败，点击重试',
    tabsFailed: '榜单分类加载失败，请检查网络后重试',
    checkNetwork: '请检查网络后重试'
  },
  en: {
    favEmptySub: 'Tokens you favorite on the detail page will show up here',
    noMore: 'No more',
    loadMoreFailed: 'Failed to load, tap to retry',
    tabsFailed: 'Failed to load board tabs, check your network and retry',
    checkNetwork: 'Check your network and retry'
  }
}

export default {
  name: 'HomeBoardPanel',
  components: { TokenRow },
  props: {
    /** Sticky offset (750-design px) below any fixed header above the board; Home top bar = 110. */
    stickyTop: { type: Number, default: 110 }
  },
  emits: ['token'],
  data() {
    return {
      tabs: [],
      tabsLoading: false,
      tabIndex: 0,
      starActive: false,
      chainIndex: 0,
      period: '24h',
      periods: PERIODS,
      periodPopup: false,
      sortField: '',
      sortOrder: 'desc',
      list: [],
      /** next page index; /board `offset` is a 0-based page number, not a row offset */
      page: 0,
      total: 0,
      loading: false,
      finished: false,
      error: false,
      firstError: '',
      loaded: false,
      seq: 0
    }
  },
  computed: {
    currentTab() {
      return this.tabs[this.tabIndex] || null
    },
    chains() {
      const tab = this.currentTab
      const raw = [...new Set(((tab && tab.chains) || []).filter(Boolean))]
      if (!raw.length) return ['', ...DEFAULT_BOARD_CHAINS]
      if (raw.length === 1) return raw
      return ['', ...raw]
    },
    currentChain() {
      return this.chains[this.chainIndex] || ''
    },
    periodLabel() {
      const p = PERIODS.find((o) => o.value === this.period)
      return p ? this.$t(p.labelKey) : this.period
    },
    /** firstError is either a server message or a LOCAL_TEXT key, so it re-translates on locale switch. */
    firstErrorText() {
      return LOCAL_TEXT.zh[this.firstError] ? this.tx(this.firstError) : this.firstError
    },
    hasToken() {
      return !!getToken()
    }
  },
  mounted() {
    this._priceUnsubs = new Map()
    this._flashTimers = new Map()
    this.refresh()
  },
  // Home is kept alive: drop the (up to MAX_WS_SUBS) price topics while another tab is shown
  activated() {
    if (!this._inactive) return
    this._inactive = false
    this.syncPriceSubs()
  },
  deactivated() {
    this._inactive = true
    this.clearPriceSubs()
  },
  beforeUnmount() {
    this.clearPriceSubs()
  },
  methods: {
    clearPriceSubs() {
      if (this._priceUnsubs) {
        this._priceUnsubs.forEach((unsub) => unsub())
        this._priceUnsubs.clear()
      }
      if (this._flashTimers) {
        this._flashTimers.forEach((t) => clearTimeout(t))
        this._flashTimers.clear()
      }
    },
    syncPriceSubs() {
      // a list load finishing after leaving Home must not resubscribe
      if (this._inactive) return
      if (!this._priceUnsubs) this._priceUnsubs = new Map()
      const targetTopics = new Map()
      const max = Math.min(this.list.length, MAX_WS_SUBS)
      for (let i = 0; i < max; i += 1) {
        const item = this.list[i]
        if (!item || !item.chain || !item.address) continue
        const topic = `price_${String(item.chain).toLowerCase()}_${item.address}`
        targetTopics.set(topic, `${item.chain}:${item.address}`)
      }
      // Unsubscribe topics no longer in the active window
      this._priceUnsubs.forEach((unsub, topic) => {
        if (!targetTopics.has(topic)) {
          unsub()
          this._priceUnsubs.delete(topic)
        }
      })
      // Subscribe new topics
      targetTopics.forEach((key, topic) => {
        if (this._priceUnsubs.has(topic)) return
        const unsub = ws.subscribe(topic, (payload) => {
          this.onPriceTick(key, payload)
        })
        this._priceUnsubs.set(topic, unsub)
      })
    },
    onPriceTick(key, payload) {
      if (!payload) return
      const nextRaw = payload.price != null ? payload.price : payload.last_price_usd
      const nextNum = Number(nextRaw)
      if (!(nextNum > 0)) return
      const idx = this.list.findIndex((t) => `${t.chain}:${t.address}` === key)
      if (idx < 0) return
      const prev = this.list[idx]
      const prevNum = Number(prev.last_price_usd)
      const flash = prevNum > 0 && nextNum !== prevNum ? (nextNum > prevNum ? 'up' : 'down') : prev._flash || ''
      const updated = { ...prev, last_price_usd: String(nextRaw), _flash: flash }
      // Recalculate active period change if base price is available
      const agoKey = `price_${this.period}_ago`
      const baseNum = Number(prev[agoKey])
      if (baseNum > 0) {
        updated[`price_change_${this.period}`] = (((nextNum - baseNum) / baseNum) * 100).toFixed(2)
      }
      const supply = Number(prev.total_supply)
      if (supply > 0 && prev.market_cap) {
        updated.market_cap = String(supply * nextNum)
      }
      this.list.splice(idx, 1, updated)
      if (flash) {
        if (this._flashTimers.has(key)) clearTimeout(this._flashTimers.get(key))
        const timer = setTimeout(() => {
          this._flashTimers.delete(key)
          const i = this.list.findIndex((t) => `${t.chain}:${t.address}` === key)
          if (i >= 0 && this.list[i]._flash) {
            this.list.splice(i, 1, { ...this.list[i], _flash: '' })
          }
        }, 650)
        this._flashTimers.set(key, timer)
      }
    },
    chainLabel,
    tx(key) {
      return (LOCAL_TEXT[this.$i18n.locale] || LOCAL_TEXT.zh)[key] || LOCAL_TEXT.zh[key] || key
    },
    tabLabel(tab) {
      const names = tab.i18n_name || {}
      return (this.$i18n.locale === 'en' ? names.en_US : names.zh_CN) || tab.name
    },

    /** Reload tabs + first page; used by mount and pull-to-refresh. */
    async refresh() {
      await this.loadTabs()
      await this.fetchPage(true)
    },

    async loadTabs() {
      this.tabsLoading = true
      try {
        const res = await getBoardTabs({ chain: 'all' }, { silent: true })
        if (res && res.ok && Array.isArray(res.data)) {
          const prevName = this.currentTab && this.currentTab.name
          const prevChain = this.currentChain
          this.tabs = res.data.filter((t) => t && t.name && t.name !== '美股')
          const idx = this.tabs.findIndex((t) => t.name === prevName)
          this.tabIndex = idx >= 0 ? idx : 0
          const chainIdx = this.chains.indexOf(prevChain)
          this.chainIndex = chainIdx >= 0 ? chainIdx : 0
        }
      } catch (e) {
        // keep previous tabs; empty state handles the rest
      } finally {
        this.tabsLoading = false
      }
    },

    async fetchPage(reset) {
      if (this.starActive) {
        await this.fetchFavorites(reset)
        return
      }
      const seq = reset ? ++this.seq : this.seq
      if (reset) {
        this.list = []
        this.page = 0
        this.total = 0
        this.finished = false
        this.error = false
        this.firstError = ''
      }
      const tab = this.currentTab
      if (!tab) {
        this.loading = false
        this.finished = true
        this.loaded = true
        if (!this.tabs.length) this.firstError = 'tabsFailed'
        return
      }
      this.loading = true
      const params = {
        chain: this.currentChain || 'all',
        name: tab.name,
        period: this.period,
        sort_order: this.sortField ? this.sortOrder : 'desc',
        honeypot: false,
        offset: this.page,
        limit: PAGE_SIZE
      }
      if (this.sortField) params.sort_field = this.sortField
      try {
        const res = await getBoard(params, { silent: true })
        if (seq !== this.seq) return
        if (!res || !res.ok) {
          throw new Error((res && res.error && res.error.message) || '')
        }
        const data = res.data || {}
        const items = Array.isArray(data.list) ? data.list : []
        const seen = new Set(this.list.map((t) => `${t.chain}:${t.address}`))
        this.list = this.list.concat(items.filter((t) => !seen.has(`${t.chain}:${t.address}`)))
        this.page += 1
        this.total = Number(data.total) || 0
        this.finished = items.length < PAGE_SIZE || (this.total > 0 && this.list.length >= this.total)
        this.syncPriceSubs()
      } catch (e) {
        if (seq !== this.seq) return
        if (this.list.length) {
          this.error = true
        } else {
          this.firstError = (e && e.message && !/^Request failed/.test(e.message) && e.message) || 'checkNetwork'
          this.finished = true
        }
      } finally {
        if (seq === this.seq) {
          this.loading = false
          this.loaded = true
        }
      }
    },

    async fetchFavorites(reset) {
      const seq = reset ? ++this.seq : this.seq
      if (reset) {
        this.list = []
        this.page = 0
        this.total = 0
        this.finished = false
        this.error = false
        this.firstError = ''
      }
      if (!getToken()) {
        this.loading = false
        this.finished = true
        this.loaded = true
        this.clearPriceSubs()
        return
      }
      this.loading = true
      // API only accepts price | price_change; map mcap/volume sorts to price like Flutter.
      const sortField = this.sortField === 'price_change' ? 'price_change' : 'price'
      const params = {
        type: 'dex',
        chain: this.currentChain || 'all',
        sort_field: sortField,
        sort_order: this.sortOrder || 'desc',
        offset: this.page,
        limit: PAGE_SIZE
      }
      try {
        const res = await getTokenFavorites(params, { silent: true })
        if (seq !== this.seq) return
        if (!res || !res.ok) {
          throw new Error((res && res.error && res.error.message) || '')
        }
        const data = res.data || {}
        const raw = Array.isArray(data.list) ? data.list : []
        const items = raw.map(normalizeFavoriteToken).filter(Boolean)
        const seen = new Set(this.list.map((t) => `${t.chain}:${t.address}`))
        this.list = this.list.concat(items.filter((t) => !seen.has(`${t.chain}:${t.address}`)))
        this.page += 1
        this.total = Number(data.total) || 0
        this.finished = items.length < PAGE_SIZE || (this.total > 0 && this.list.length >= this.total)
        this.syncPriceSubs()
      } catch (e) {
        if (seq !== this.seq) return
        if (this.list.length) {
          this.error = true
        } else {
          this.firstError = (e && e.message && !/^Request failed/.test(e.message) && e.message) || 'checkNetwork'
          this.finished = true
        }
      } finally {
        if (seq === this.seq) {
          this.loading = false
          this.loaded = true
        }
      }
    },

    goLogin() {
      this.$router.push({ path: '/login', query: { redirect: '/' } })
    },

    /** Keep the sticky bar pinned (not jumping to top) when switching filters. */
    retainStickyOffset() {
      const root = this.$refs.root
      const sticky = this.$refs.sticky
      if (!root || !sticky) return
      const stickyTop = parseFloat(getComputedStyle(sticky).top) || 0
      const threshold = root.getBoundingClientRect().top + window.scrollY - stickyTop
      if (window.scrollY > threshold) window.scrollTo(0, threshold)
    },

    reload() {
      this.retainStickyOffset()
      this.fetchPage(true)
    },

    selectStar() {
      if (this.starActive) return
      this.retainStickyOffset()
      this.starActive = true
      this.reload()
    },

    selectTab(i, evt) {
      if (!this.starActive && i === this.tabIndex) return
      const prevChain = this.currentChain
      this.starActive = false
      this.tabIndex = i
      const idx = this.chains.indexOf(prevChain)
      this.chainIndex = idx >= 0 ? idx : 0
      this.scrollTabIntoView(evt && evt.currentTarget)
      this.reload()
    },

    scrollTabIntoView(el) {
      const box = this.$refs.tabsScroll
      if (!el || !box) return
      box.scrollTo({ left: el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2, behavior: 'smooth' })
    },

    selectChain(i) {
      if (i === this.chainIndex) return
      this.chainIndex = i
      this.reload()
    },

    selectPeriod(value) {
      this.periodPopup = false
      if (value === this.period) return
      this.period = value
      this.reload()
    },

    /** desc -> asc -> default (backend score order) */
    toggleSort(field) {
      if (this.sortField !== field) {
        this.sortField = field
        this.sortOrder = 'desc'
      } else if (this.sortOrder === 'desc') {
        this.sortOrder = 'asc'
      } else {
        this.sortField = ''
        this.sortOrder = 'desc'
      }
      this.reload()
    },

    arrowClass(field) {
      if (this.sortField !== field) return ''
      return this.sortOrder === 'desc' ? 'is-desc' : 'is-asc'
    }
  }
}
</script>

<style lang="scss" scoped>
.board {
  &__sticky {
    position: sticky;
    top: calc(110px + var(--safe-top));
    z-index: 10;
    padding-top: 16px;
    background: var(--bg);
  }

  // ---- primary tabs
  &__tabs {
    display: flex;
    align-items: center;
    gap: 32px;
    height: 88px;
    padding: 0 32px;
    overflow-x: auto;
    scrollbar-width: none;
    &::-webkit-scrollbar {
      display: none;
    }
  }
  &__star {
    flex-shrink: 0;
    width: 40px;
    height: 40px;
    color: var(--text-tertiary);
    &.is-active {
      color: var(--accent);
    }
    svg {
      display: block;
    }
  }
  &__tab {
    position: relative;
    display: flex;
    flex-shrink: 0;
    align-items: center;
    height: 100%;
    font-size: 32px;
    font-weight: 500;
    line-height: 48px;
    color: var(--text-tertiary);
    white-space: nowrap;

    &.is-active {
      font-weight: 600;
      color: var(--text-primary);
      .board__tab-bar {
        display: block;
      }
    }
  }
  &__tab-bar {
    position: absolute;
    left: 50%;
    bottom: 6px;
    display: none;
    width: 32px;
    height: 6px;
    border-radius: 2px;
    background: var(--accent);
    transform: translateX(-50%);
  }
  &__tab-skeleton {
    flex-shrink: 0;
    width: 96px;
    height: 32px;
    border-radius: 8px;
    background: var(--bg-card);
    animation: board-pulse 0.9s ease-in-out infinite alternate;
    &.is-first {
      width: 72px;
    }
  }

  // ---- chain chips + period
  &__filters {
    display: flex;
    align-items: center;
    height: 88px;
    padding-right: 32px;
  }
  &__chips-wrap {
    position: relative;
    flex: 1;
    min-width: 0;
    height: 100%;
    margin-right: 20px;
  }
  &__chips {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 100%;
    padding: 0 40px 0 32px;
    overflow-x: auto;
    scrollbar-width: none;
    &::-webkit-scrollbar {
      display: none;
    }
  }
  &__chip {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    height: 48px;
    padding: 0 20px;
    border-radius: 8px;
    font-size: 24px;
    font-weight: 500;
    color: var(--text-tertiary);
    white-space: nowrap;
    &.is-active {
      background: var(--bg-card);
      color: var(--text-primary);
    }
  }
  &__fade {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    width: 40px;
    background: linear-gradient(to right, rgba(17, 17, 17, 0) 0%, var(--bg) 55%);
    pointer-events: none;
  }
  &__period {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    font-size: 24px;
    font-weight: 500;
    color: var(--text-primary);
  }
  &__period-caret {
    width: 0;
    height: 0;
    margin-left: 8px;
    border-top: 10px solid var(--text-tertiary);
    border-right: 8px solid transparent;
    border-left: 8px solid transparent;
  }

  // ---- table header
  &__header {
    display: flex;
    align-items: center;
    min-height: 64px;
    padding: 0 32px;
    font-size: 24px;
    line-height: 32px;
    color: var(--text-tertiary);
  }
  &__col {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    & + & {
      margin-left: 24px;
    }
  }
  &__col--change {
    margin-left: 64px !important;
  }
  &__header-spacer {
    flex: 1;
  }

  // ---- body
  &__body {
    min-height: calc(100vh - 366px - var(--safe-top) - var(--tabbar-height));
  }
  &__state {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 160px 64px 80px;
    text-align: center;
  }
  &__state-title {
    font-size: 28px;
    font-weight: 500;
    line-height: 40px;
    color: var(--text-primary);
  }
  &__state-sub {
    margin-top: 12px;
    font-size: 24px;
    line-height: 32px;
    color: var(--text-tertiary);
  }
  &__retry {
    min-width: 160px;
    height: 64px;
    margin-top: 32px;
    padding: 0 32px;
    border: 0;
    border-radius: 999px;
    background: var(--accent);
    font-size: 24px;
    font-weight: 500;
    color: #fff;
  }

  &__skeleton-row {
    display: flex;
    align-items: center;
    padding: 20px 32px;
  }
  &__skeleton-main {
    flex: 1;
    margin-left: 20px;
  }
}

.sk {
  display: block;
  border-radius: 8px;
  background: var(--bg-card);
  animation: board-pulse 0.9s ease-in-out infinite alternate;
  &--avatar {
    width: 56px;
    height: 56px;
    border-radius: 50%;
  }
  &--title {
    width: 144px;
    height: 28px;
  }
  &--sub {
    width: 240px;
    height: 24px;
    margin-top: 12px;
  }
  &--price {
    width: 112px;
    height: 28px;
  }
  &--change {
    width: 120px;
    height: 48px;
    margin-left: 32px;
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
  &.is-desc b:first-child {
    border-bottom-color: var(--text-primary);
  }
  &.is-asc b:last-child {
    border-top-color: var(--text-primary);
  }
}

@keyframes board-pulse {
  from { opacity: 0.45; }
  to { opacity: 1; }
}
</style>

<style lang="scss">
.period-sheet.van-popup {
  padding-bottom: var(--safe-bottom);
  background: var(--bg-card);

  .period-sheet__title {
    height: 104px;
    font-size: 32px;
    font-weight: 600;
    line-height: 104px;
    color: var(--text-primary);
    text-align: center;
  }
  .period-sheet__item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 104px;
    padding: 0 40px;
    font-size: 28px;
    color: var(--text-secondary);
    &.is-active {
      font-weight: 600;
      color: var(--text-primary);
    }
  }
  .period-sheet__check {
    font-size: 36px;
    color: var(--accent);
  }
  .period-sheet__gap {
    height: 16px;
    background: var(--bg);
  }
  .period-sheet__cancel {
    height: 104px;
    font-size: 28px;
    line-height: 104px;
    color: var(--text-primary);
    text-align: center;
  }
}
</style>
