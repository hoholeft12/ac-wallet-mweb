<template>
  <div class="page-search">
    <header class="page-search__bar">
      <span class="page-search__back" @click="goBack">
        <svg viewBox="0 0 12 12" width="48" height="48" fill="none">
          <path d="M7.75 9L4.75 6L7.75 3" stroke="currentColor" stroke-width="1.17" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </span>
      <div class="page-search__input">
        <img class="page-search__icon" :src="searchIcon" alt="" />
        <input
          ref="input"
          v-model="keyword"
          type="text"
          autofocus
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          enterkeyhint="search"
          maxlength="256"
          :placeholder="$t('search.placeholder')"
          @input="onInput"
          @keydown.enter="onEnter"
        />
        <span v-if="keyword" class="page-search__clear" @click="clearKeyword">
          <svg viewBox="0 0 16 16" width="32" height="32">
            <circle cx="8" cy="8" r="7" fill="#555" />
            <path d="M5.5 5.5l5 5M10.5 5.5l-5 5" stroke="#111" stroke-width="1.4" stroke-linecap="round" />
          </svg>
        </span>
      </div>
      <span class="page-search__cancel" @click="goBack">{{ $t('common.cancel') }}</span>
    </header>

    <!-- 输入态：结果 -->
    <div v-if="query" class="page-search__results">
      <div v-if="loading" class="page-search__state">
        <van-loading size="24px" color="#8C8C8C" />
      </div>
      <div v-else-if="error" class="page-search__state">
        <p>{{ $t('search.failed') }}</p>
        <span class="page-search__retry" @click="runSearch(query)">{{ $t('common.reload') }}</span>
      </div>
      <div v-else-if="!entries.length" class="page-search__state">
        <p>{{ $t('search.empty') }}</p>
      </div>
      <template v-else>
        <search-result-row
          v-for="item in entries"
          :key="`${item.chain}:${item.address}`"
          :token="item"
          @select="openToken"
        />
      </template>
    </div>

    <!-- 空闲态：搜索历史 + 热搜 -->
    <div v-else class="page-search__idle">
      <section v-if="history.length" class="page-search__section">
        <div class="page-search__head">
          <h3>{{ $t('search.history') }}</h3>
          <span class="page-search__trash" @click="onClearHistory">
            <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 001 1h8a1 1 0 001-1l1-12M9 7V4h6v3" />
            </svg>
          </span>
        </div>
        <div class="page-search__chips">
          <span v-for="(h, i) in history" :key="`${h.keyword}-${i}`" class="page-search__chip" @click="useKeyword(h.keyword)">
            {{ h.keyword }}
          </span>
        </div>
      </section>

      <section class="page-search__section">
        <div class="page-search__head">
          <h3>{{ $t('search.hot') }}</h3>
        </div>
        <div v-if="hotLoading" class="page-search__state is-small">
          <van-loading size="20px" color="#8C8C8C" />
        </div>
        <div v-else-if="hotError" class="page-search__state is-small">
          <p>{{ $t('home.loadFailed') }}</p>
          <span class="page-search__retry" @click="loadHot">{{ $t('common.reload') }}</span>
        </div>
        <div v-else-if="!hot.length" class="page-search__state is-small">
          <p>{{ $t('common.noData') }}</p>
        </div>
        <div v-else class="page-search__chips">
          <span v-for="(h, i) in hot" :key="`${h.chain}-${h.target_value}-${i}`" class="page-search__chip" @click="onHotClick(h)">
            <img v-if="chainIconOf(h.chain)" class="page-search__chip-chain" :src="chainIconOf(h.chain)" alt="" />
            {{ h.keyword }}
          </span>
        </div>
      </section>
    </div>
  </div>
</template>

<script>
import { showConfirmDialog, showToast } from 'vant'
import searchIcon from '@/assets/images/home/search.svg'
import SearchResultRow from '@/components/search/SearchResultRow.vue'
import { clearSearchHistory, getSearchHistory, getSearchHot, searchTokens } from '@/api/search'
import { getToken } from '@/utils/request'
import { chainIcon } from '@/utils/chain'

const DEBOUNCE_MS = 300

export default {
  name: 'Search',
  components: { SearchResultRow },
  data() {
    return {
      searchIcon,
      keyword: '',
      /** trimmed keyword that the results area is bound to */
      query: '',
      entries: [],
      loading: false,
      error: false,
      hot: [],
      hotLoading: true,
      hotError: false,
      history: []
    }
  },
  mounted() {
    this.$nextTick(() => this.$refs.input && this.$refs.input.focus())
    this.loadHot()
    this.loadHistory()
  },
  beforeUnmount() {
    clearTimeout(this._timer)
  },
  methods: {
    chainIconOf: chainIcon,

    goBack() {
      if (window.history.length > 1) this.$router.back()
      else this.$router.replace('/')
    },

    /* ---------- idle data ---------- */
    async loadHot() {
      this.hotLoading = true
      this.hotError = false
      try {
        const res = await getSearchHot({}, { silent: true })
        if (res && res.ok) {
          this.hot = (res.data && res.data.list) || []
        } else {
          this.hotError = true
        }
      } catch (e) {
        this.hotError = true
      } finally {
        this.hotLoading = false
      }
    },
    async loadHistory() {
      // 未登录直接空；已登录但 token 过期（401）也静默为空
      if (!getToken()) {
        this.history = []
        return
      }
      try {
        const res = await getSearchHistory()
        this.history = res && res.ok ? (res.data && res.data.list) || [] : []
      } catch (e) {
        this.history = []
      }
    },
    async onClearHistory() {
      try {
        await showConfirmDialog({
          title: this.$t('search.clearTitle'),
          message: this.$t('search.clearMsg'),
          confirmButtonText: this.$t('common.confirm'),
          cancelButtonText: this.$t('common.cancel')
        })
      } catch (e) {
        return
      }
      try {
        const res = await clearSearchHistory()
        if (res && res.ok) this.history = []
      } catch (e) {
        // request.js already toasted
      }
    },

    /* ---------- search ---------- */
    onInput() {
      clearTimeout(this._timer)
      const q = this.keyword.trim()
      if (!q) return this.reset()
      this._timer = setTimeout(() => this.runSearch(q), DEBOUNCE_MS)
    },
    onEnter() {
      clearTimeout(this._timer)
      const q = this.keyword.trim()
      if (q) this.runSearch(q)
      if (this.$refs.input) this.$refs.input.blur()
    },
    reset() {
      this._seq = (this._seq || 0) + 1 // invalidate in-flight requests
      this.query = ''
      this.entries = []
      this.loading = false
      this.error = false
    },
    clearKeyword() {
      clearTimeout(this._timer)
      this.keyword = ''
      this.reset()
      this.$nextTick(() => this.$refs.input && this.$refs.input.focus())
      this.loadHistory()
    },
    useKeyword(text) {
      clearTimeout(this._timer)
      this.keyword = text
      this.runSearch(text.trim())
    },
    async runSearch(text) {
      if (!text) return
      const seq = (this._seq = (this._seq || 0) + 1)
      this.query = text
      this.loading = true
      this.error = false
      try {
        const res = await searchTokens({ text }, { silent: true })
        if (seq !== this._seq) return // stale
        if (res && res.ok) {
          this.entries = (res.data && res.data.entries) || []
        } else {
          this.entries = []
          this.error = true
        }
      } catch (e) {
        if (seq !== this._seq) return
        this.entries = []
        this.error = true
      } finally {
        if (seq === this._seq) this.loading = false
      }
    },

    /* ---------- navigation ---------- */
    onHotClick(item) {
      if (item.target_type === 'token' && item.chain && item.target_value) {
        this.goToken(item.chain, item.target_value)
      } else {
        this.useKeyword(item.keyword)
      }
    },
    openToken(token) {
      if (!token.chain || !token.address) return showToast(this.$t('home.missingToken'))
      this.goToken(token.chain, token.address)
    },
    goToken(chain, address) {
      this.$router.push(`/token/${encodeURIComponent(chain)}/${encodeURIComponent(address)}`)
    }
  }
}
</script>

<style lang="scss" scoped>
.page-search {
  min-height: 100vh;
  padding-top: var(--safe-top);
  background: var(--bg);

  &__bar {
    display: flex;
    align-items: center;
    height: 96px;
    padding: 0 32px 0 8px;
  }
  &__back {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 64px;
    height: 64px;
    color: var(--text-primary);
  }
  &__input {
    display: flex;
    flex: 1;
    align-items: center;
    min-width: 0;
    height: 68px;
    padding: 0 24px;
    border-radius: 999px;
    background: var(--bg-card);
    input {
      flex: 1;
      min-width: 0;
      border: 0;
      outline: none;
      background: transparent;
      font-size: 28px;
      color: var(--text-primary);
      caret-color: var(--accent);
      &::placeholder {
        color: var(--text-tertiary);
      }
    }
  }
  &__icon {
    flex-shrink: 0;
    width: 40px;
    height: 40px;
    margin-right: 12px;
  }
  &__clear {
    display: flex;
    flex-shrink: 0;
    margin-left: 12px;
  }
  &__cancel {
    flex-shrink: 0;
    margin-left: 24px;
    font-size: 28px;
    color: var(--text-primary);
  }

  &__section {
    padding: 16px 32px 0;
  }
  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 72px;
    h3 {
      font-size: 30px;
      font-weight: 600;
      color: var(--text-primary);
    }
  }
  &__trash {
    display: flex;
    padding: 8px;
    color: var(--text-tertiary);
  }
  &__chips {
    display: flex;
    flex-wrap: wrap;
    gap: 20px 20px;
    padding: 8px 0 24px;
  }
  &__chip {
    display: inline-flex;
    align-items: center;
    max-width: 100%;
    height: 64px;
    padding: 0 28px;
    overflow: hidden;
    border-radius: 999px;
    background: var(--bg-card);
    font-size: 26px;
    color: var(--text-secondary);
    white-space: nowrap;
    text-overflow: ellipsis;

    &:active {
      background: var(--bg-elevated);
    }
  }
  &__chip-chain {
    width: 32px;
    height: 32px;
    margin-right: 10px;
    border-radius: 50%;
  }

  &__results {
    padding-top: 8px;
  }
  &__state {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding-top: 240px;
    font-size: 28px;
    color: var(--text-tertiary);
    text-align: center;

    &.is-small {
      padding: 40px 0;
      font-size: 26px;
    }
  }
  &__retry {
    margin-top: 24px;
    padding: 12px 36px;
    border: 1px solid var(--border);
    border-radius: 999px;
    font-size: 26px;
    color: var(--text-primary);
  }
}
</style>
