<template>
  <div class="page-trader">
    <signal-page-bar>
      <span class="page-trader__chain">
        <img v-if="chainLogo" :src="chainLogo" alt="" />
        {{ chainName }}
      </span>
    </signal-page-bar>

    <van-pull-refresh
      v-model="refreshing"
      class="page-trader__refresh"
      :success-text="$t('common.refreshSuccess')"
      @refresh="onRefresh"
    >
      <section class="page-trader__hero">
        <div class="page-trader__who">
          <img v-if="avatar" class="page-trader__avatar" :src="avatar" alt="" @error="avatar = ''" />
          <i v-else class="page-trader__letter">{{ letter }}</i>
          <div class="page-trader__name">
            <b>{{ title }}</b>
            <button type="button" @click="copyAddress">{{ shortAddress(address, 6, 4) }}</button>
          </div>
          <button class="page-trader__follow" :class="{ 'is-on': following }" type="button" :disabled="followBusy" @click="toggleFollow">
            {{ following ? $t('signal.following') : $t('signal.follow') }}
          </button>
        </div>
        <div class="page-trader__pnl" :class="pnlClass">{{ pnlText }}</div>
        <div class="page-trader__pnl-label">{{ $t('signal.pnl30d') }}</div>
        <div class="page-trader__stats">
          <div>
            <span>{{ $t('signal.winRate') }}</span>
            <b>{{ winRateText }}</b>
          </div>
          <div>
            <span>{{ $t('signal.trades7d') }}</span>
            <b>{{ statText(summary.trade_count_7d) }}</b>
          </div>
          <div>
            <span>{{ $t('signal.tokenCount') }}</span>
            <b>{{ statText(summary.token_count) }}</b>
          </div>
        </div>
      </section>

      <h2 class="page-trader__feed">{{ $t('signal.feed') }}</h2>

      <div v-if="loading && !list.length" class="page-trader__state">{{ $t('common.loading') }}</div>
      <div v-else-if="error && !list.length" class="page-trader__state">
        <p>{{ $t('home.loadFailed') }}</p>
        <button type="button" @click="loadFeed(true)">{{ $t('common.retry') }}</button>
      </div>
      <div v-else-if="!list.length" class="page-trader__state">
        <p>{{ $t('signal.emptySmart') }}</p>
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
        <div class="page-trader__list">
          <smart-money-trade-card
            v-for="row in list"
            :key="row.txHash || row.createdAt"
            :trade="row"
            :show-trader="false"
            :now="now"
          />
        </div>
      </van-list>
    </van-pull-refresh>
  </div>
</template>

<script>
import { showToast } from 'vant'
import SignalPageBar from '@/components/signal/SignalPageBar.vue'
import SmartMoneyTradeCard from '@/components/signal/SmartMoneyTradeCard.vue'
import { followSmartMoney, getSmartMoneyFollows, getSmartSignal, getTraderSummary, unfollowSmartMoney } from '@/api/signal'
import { chainIcon, chainLabel } from '@/utils/chain'
import { copyText } from '@/utils/clipboard'
import { getToken } from '@/utils/request'
import { shortAddress } from '@/utils/format'
import { apiAddress, appendUnique, asList, mapSmartTrade, maskedAddress, pageHasMore, sameTrader, signedCompactUsd, tradeKey } from '@/utils/signal'

const PAGE_SIZE = 20

export default {
  name: 'SmartMoneyDetailPage',
  components: { SignalPageBar, SmartMoneyTradeCard },
  data() {
    return {
      summary: {},
      avatar: '',
      following: false,
      followBusy: false,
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
  computed: {
    chain() {
      return String(this.$route.params.chain || '')
    },
    address() {
      return apiAddress(this.$route.params.address || '')
    },
    chainLogo() {
      return chainIcon(this.chain)
    },
    chainName() {
      return chainLabel(this.chain)
    },
    letter() {
      return this.address ? this.address[0] : '?'
    },
    title() {
      const queryName = typeof this.$route.query.name === 'string' ? this.$route.query.name.trim() : ''
      return queryName || (this.summary.name || '').trim() || maskedAddress(this.address) || '--'
    },
    pnlText() {
      if (this.summary.pnl_30d === undefined || this.summary.pnl_30d === null || this.summary.pnl_30d === '') return '--'
      return signedCompactUsd(this.summary.pnl_30d)
    },
    pnlClass() {
      const n = Number(this.summary.pnl_30d)
      if (!isFinite(n) || n === 0) return ''
      return n < 0 ? 'is-down' : 'is-up'
    },
    winRateText() {
      const raw = this.summary.win_rate != null && this.summary.win_rate !== '' ? this.summary.win_rate : this.summary.win_rate_30d
      if (raw === undefined || raw === null || raw === '') return '--'
      const n = Number(raw)
      if (!isFinite(n) || n <= 0) return '0%'
      return `${Number(n.toFixed(2))}%`
    }
  },
  watch: {
    '$route.fullPath'() {
      this.boot()
    }
  },
  mounted() {
    this.boot()
    this.timer = setInterval(() => {
      this.now = Date.now()
    }, 30000)
  },
  beforeUnmount() {
    clearInterval(this.timer)
  },
  methods: {
    shortAddress,
    statText(value) {
      if (value === undefined || value === null || value === '') return '--'
      return String(value)
    },
    boot() {
      this.summary = {}
      this.avatar = ''
      this.following = false
      this.list = []
      this.loadSummary()
      this.loadFollow()
      this.loadFeed(true)
    },
    async onRefresh() {
      this.refreshing = true
      try {
        await Promise.all([this.loadSummary(), this.loadFollow(), this.loadFeed(true)])
      } finally {
        this.refreshing = false
      }
    },
    onLoadMore() {
      if (this.busy || this.finished || !this.list.length) {
        this.loadingMore = false
        return
      }
      this.loadFeed(false)
    },
    async loadSummary() {
      try {
        const res = await getTraderSummary(
          { chain: this.chain, trader_address: this.address },
          { silent: true }
        )
        if (!res || !res.ok || !res.data) return
        this.summary = res.data
        this.avatar = res.data.avatar || this.avatar
      } catch (e) {
        // Stats stay as --; the feed still loads.
      }
    },
    async loadFollow() {
      if (!getToken()) {
        this.following = false
        return
      }
      try {
        const res = await getSmartMoneyFollows({ silent: true })
        if (!res || !res.ok) return
        const me = { chain: this.chain, address: this.address }
        this.following = asList(res.data).some((item) => sameTrader(item, me))
      } catch (e) {
        this.following = false
      }
    },
    async loadFeed(reset) {
      if (!reset && (this.busy || this.finished)) {
        this.loadingMore = false
        return
      }
      const seq = reset ? ++this.seq : this.seq
      const chain = this.chain
      const address = this.address
      this.busy = true
      if (reset) {
        this.loading = this.list.length === 0
        this.error = false
        this.moreError = false
        this.finished = false
        this.page = 0
      }
      try {
        const res = await getSmartSignal(
          { chain, trader_address: address, offset: this.page, limit: PAGE_SIZE },
          { silent: true }
        )
        if (seq !== this.seq) return
        if (!res || !res.ok) throw new Error('load failed')
        const data = res.data || {}
        const raw = asList(data)
        const items = raw.map((row) => mapSmartTrade(row, chain))
        if (!this.avatar) {
          const withAvatar = items.find((item) => item.traderAvatar)
          if (withAvatar) this.avatar = withAvatar.traderAvatar
        }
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
    async toggleFollow() {
      if (this.followBusy) return
      if (!getToken()) {
        this.$router.push({ path: '/login', query: { redirect: this.$route.fullPath } })
        return
      }
      const next = !this.following
      this.followBusy = true
      this.following = next
      try {
        const payload = { chain: this.chain, address: this.address }
        const res = next
          ? await followSmartMoney(payload, { silent: true })
          : await unfollowSmartMoney(payload, { silent: true })
        if (!res || res.ok === false) throw new Error('follow failed')
      } catch (e) {
        this.following = !next
        if (!getToken()) {
          this.$router.push({ path: '/login', query: { redirect: this.$route.fullPath } })
        } else {
          showToast(this.$t('signal.actionFailed'))
        }
      } finally {
        this.followBusy = false
      }
    },
    async copyAddress() {
      const ok = await copyText(this.address)
      showToast(ok ? this.$t('common.copySuccess') : this.$t('common.copyFailed'))
    }
  }
}
</script>

<style lang="scss" scoped>
.page-trader {
  min-height: 100vh;
  padding-top: var(--safe-top);
  background: var(--bg);
  &__chain {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    img {
      width: 32px;
      height: 32px;
      margin-right: 8px;
      border-radius: 50%;
    }
  }
  &__refresh.van-pull-refresh {
    min-height: calc(100vh - 96px - var(--safe-top));
    overflow: visible;
  }
  &__hero {
    padding: 16px 32px 8px;
  }
  &__who {
    display: flex;
    align-items: center;
  }
  &__avatar,
  &__letter {
    flex-shrink: 0;
    width: 80px;
    height: 80px;
    border-radius: 50%;
  }
  &__avatar {
    object-fit: cover;
    background: var(--bg-elevated);
  }
  &__letter {
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 32px;
    font-style: normal;
    background: var(--bg-elevated);
  }
  &__name {
    flex: 1;
    min-width: 0;
    margin: 0 16px;
    b {
      display: block;
      overflow: hidden;
      font-size: 32px;
      font-weight: 600;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    button {
      margin-top: 6px;
      font-size: 22px;
      color: var(--text-tertiary);
    }
  }
  &__follow {
    flex-shrink: 0;
    height: 56px;
    padding: 0 24px;
    font-size: 24px;
    font-weight: 500;
    color: #fff;
    background: var(--accent);
    border-radius: 999px;
    &.is-on {
      color: var(--text-tertiary);
      background: var(--bg-card);
    }
    &:disabled {
      opacity: 0.6;
    }
  }
  &__pnl {
    margin-top: 28px;
    font-size: 56px;
    font-weight: 600;
    line-height: 72px;
    &.is-up { color: var(--up); }
    &.is-down { color: var(--down); }
  }
  &__pnl-label {
    margin-top: 8px;
    font-size: 24px;
    color: var(--text-tertiary);
  }
  &__stats {
    display: flex;
    gap: 16px;
    margin-top: 24px;
    div {
      flex: 1;
      min-width: 0;
      padding: 20px;
      background: var(--bg-card);
      border-radius: 16px;
    }
    span {
      display: block;
      font-size: 22px;
      line-height: 30px;
      color: var(--text-tertiary);
    }
    b {
      display: block;
      margin-top: 12px;
      font-size: 26px;
      font-weight: 500;
    }
  }
  &__feed {
    padding: 28px 32px 12px;
    font-size: 32px;
    font-weight: 600;
  }
  &__list {
    display: flex;
    flex-direction: column;
    gap: 24px;
    padding: 0 32px 32px;
  }
  &__state {
    padding: 80px 48px 120px;
    text-align: center;
    p {
      font-size: 26px;
      color: var(--text-tertiary);
    }
    button {
      min-width: 180px;
      height: 68px;
      margin-top: 24px;
      padding: 0 32px;
      font-size: 26px;
      color: #fff;
      background: var(--accent);
      border-radius: 999px;
    }
  }
}
</style>
