<template>
  <div class="page-sm">
    <signal-page-bar :title="$t('signal.smartMoney')">
      <template #side>
        <button class="page-sm__follow" type="button" :aria-label="$t('signal.follows')" @click="openFollows">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
            <path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2" />
            <circle cx="9" cy="7" r="3" />
            <path d="M19 8v6M22 11h-6" />
          </svg>
        </button>
      </template>
    </signal-page-bar>
    <signal-chain-chips :model-value="chain" @update:model-value="selectChain" />

    <van-pull-refresh
      v-model="refreshing"
      class="page-sm__refresh"
      :success-text="$t('common.refreshSuccess')"
      @refresh="onRefresh"
    >
      <div v-if="loading && !list.length" class="page-sm__sk">
        <i v-for="n in 4" :key="n" />
      </div>
      <div v-else-if="error && !list.length" class="page-sm__state">
        <p>{{ $t('home.loadFailed') }}</p>
        <button type="button" @click="load(true)">{{ $t('common.retry') }}</button>
      </div>
      <div v-else-if="!list.length" class="page-sm__state">
        <p>{{ $t('signal.emptySmart') }}</p>
        <span>{{ $t('signal.emptySmartHint') }}</span>
      </div>
      <van-list
        v-else
        v-model:loading="loadingMore"
        v-model:error="moreError"
        :finished="finished"
        :offset="160"
        :finished-text="$t('signal.noMore')"
        :error-text="$t('signal.loadMoreError')"
        :loading-text="$t('common.loading')"
        @load="onLoadMore"
      >
        <div class="page-sm__list">
          <smart-money-trade-card
            v-for="row in list"
            :key="row.txHash || `${row.address}:${row.createdAt}`"
            :trade="row"
            :now="now"
            @trader="openTrader"
          />
        </div>
      </van-list>
    </van-pull-refresh>
  </div>
</template>

<script>
import SignalChainChips from '@/components/signal/SignalChainChips.vue'
import SignalPageBar from '@/components/signal/SignalPageBar.vue'
import SmartMoneyTradeCard from '@/components/signal/SmartMoneyTradeCard.vue'
import { getSmartSignal } from '@/api/signal'
import { SMART_MONEY_DEFAULT_CHAIN, apiAddress, appendUnique, asList, mapSmartTrade, pageHasMore, tradeKey } from '@/utils/signal'

const PAGE_SIZE = 20

export default {
  name: 'SmartMoneyPage',
  components: { SignalChainChips, SignalPageBar, SmartMoneyTradeCard },
  data() {
    return {
      chain: SMART_MONEY_DEFAULT_CHAIN,
      list: [],
      page: 0,
      loading: false,
      loadingMore: false,
      refreshing: false,
      error: false,
      moreError: false,
      finished: false,
      busy: false,
      seq: 0,
      now: Date.now()
    }
  },
  mounted() {
    this.load(true)
    this.timer = setInterval(() => {
      this.now = Date.now()
    }, 30000)
  },
  beforeUnmount() {
    clearInterval(this.timer)
  },
  methods: {
    selectChain(chain) {
      this.chain = chain
      this.list = []
      this.load(true)
    },
    async onRefresh() {
      this.refreshing = true
      try {
        await this.load(true)
      } finally {
        this.refreshing = false
      }
    },
    onLoadMore() {
      if (this.busy || this.finished || !this.list.length) {
        this.loadingMore = false
        return
      }
      this.load(false)
    },
    async load(reset) {
      if (!reset && (this.busy || this.finished)) {
        this.loadingMore = false
        return
      }
      const seq = reset ? ++this.seq : this.seq
      const chain = this.chain
      this.busy = true
      if (reset) {
        this.loading = this.list.length === 0
        this.error = false
        this.moreError = false
        this.finished = false
        this.page = 0
      }
      try {
        const res = await getSmartSignal({ chain, offset: this.page, limit: PAGE_SIZE }, { silent: true })
        if (seq !== this.seq || chain !== this.chain) return
        if (!res || !res.ok) throw new Error('load failed')
        const data = res.data || {}
        const raw = asList(data)
        const items = raw
          .map((row) => mapSmartTrade(row, chain))
          .filter((row) => row.chain.toLowerCase() === chain.toLowerCase())
        this.list = reset ? items : appendUnique(this.list, items, tradeKey)
        this.page += 1
        this.finished = !pageHasMore(data, raw, this.list.length, PAGE_SIZE)
        this.error = false
      } catch (e) {
        if (seq !== this.seq) return
        if (this.list.length && !reset) this.moreError = true
        else {
          this.error = true
          this.finished = true
        }
      } finally {
        if (seq === this.seq) {
          this.busy = false
          this.loading = false
          this.loadingMore = false
        }
      }
    },
    openTrader(trade) {
      if (!trade.traderAddress) return
      this.$router.push({
        path: `/signal/smart-money/${encodeURIComponent(trade.chain)}/${encodeURIComponent(apiAddress(trade.traderAddress))}`,
        query: trade.traderName ? { name: trade.traderName } : {}
      })
    },
    openFollows() {
      this.$router.push('/signal/smart-money/follows')
    }
  }
}
</script>

<style lang="scss" scoped>
.page-sm {
  min-height: 100vh;
  padding-top: var(--safe-top);
  background: var(--bg);
  &__follow {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 64px;
    height: 64px;
    color: var(--text-primary);
    svg {
      width: 40px;
      height: 40px;
    }
  }
  &__refresh.van-pull-refresh {
    min-height: calc(100vh - 176px - var(--safe-top));
    overflow: visible;
  }
  &__list {
    display: flex;
    flex-direction: column;
    gap: 24px;
    padding: 8px 32px 32px;
  }
  &__sk i {
    display: block;
    height: 280px;
    margin: 0 32px 24px;
    background: var(--bg-card);
    border-radius: 32px;
    animation: sm-pulse 0.9s ease-in-out infinite alternate;
  }
  &__state {
    padding: 160px 48px;
    text-align: center;
    p {
      font-size: 28px;
      color: var(--text-tertiary);
    }
    span {
      display: block;
      margin-top: 12px;
      font-size: 24px;
      color: var(--text-tertiary);
    }
    button {
      min-width: 180px;
      height: 68px;
      margin-top: 28px;
      padding: 0 32px;
      font-size: 26px;
      font-weight: 500;
      color: #fff;
      background: var(--accent);
      border-radius: 999px;
    }
  }
}

@keyframes sm-pulse {
  from { opacity: 0.45; }
  to { opacity: 1; }
}
</style>
