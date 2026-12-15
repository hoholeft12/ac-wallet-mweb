<template>
  <div class="page-res">
    <signal-page-bar :title="$t('signal.resonance')" />
    <signal-chain-chips :model-value="chain" @update:model-value="selectChain" />

    <van-pull-refresh
      v-model="refreshing"
      class="page-res__refresh"
      :success-text="$t('common.refreshSuccess')"
      @refresh="onRefresh"
    >
      <div v-if="ranks.length" class="page-res__ranks">
        <button
          v-for="item in ranks"
          :key="`${item.chain}:${item.address}:${item.rank}`"
          type="button"
          class="page-res__rank"
          :class="`is-${(item.rank - 1) % 4}`"
          @click="openToken(item)"
        >
          <span class="page-res__rank-logo">
            <img :src="item.logo || placeholder" alt="" @error="onLogoError" />
            <i>{{ item.rank }}</i>
          </span>
          <b>{{ item.symbol }}</b>
          <em v-if="item.multiple">{{ item.multiple }}</em>
        </button>
      </div>
      <div v-else-if="rankLoading" class="page-res__rank-sk" />

      <div v-if="loading && !list.length" class="page-res__sk">
        <i v-for="n in 3" :key="n" />
      </div>
      <div v-else-if="error && !list.length" class="page-res__state">
        <p>{{ $t('home.loadFailed') }}</p>
        <button type="button" @click="load(true)">{{ $t('common.retry') }}</button>
      </div>
      <div v-else-if="!list.length" class="page-res__state">
        <p>{{ $t('signal.emptyResonance') }}</p>
        <span>{{ $t('signal.emptyResonanceHint') }}</span>
      </div>
      <van-list
        v-else
        v-model:loading="loadingMore"
        v-model:error="moreError"
        :finished="finished"
        :immediate-check="true"
        :offset="160"
        :finished-text="$t('signal.noMore')"
        :error-text="$t('signal.loadMoreError')"
        :loading-text="$t('common.loading')"
        @load="onLoadMore"
      >
        <article v-for="row in list" :key="resonanceKey(row) || row.address" class="res-card" @click="openToken(row)">
          <div class="res-card__glow" />
          <div class="res-card__head">
            <span class="res-card__logo-wrap">
              <img class="res-card__logo" :src="row.logo || placeholder" alt="" @error="onLogoError" />
              <img v-if="chainIcon(row.chain)" class="res-card__chain" :src="chainIcon(row.chain)" alt="" />
            </span>
            <div class="res-card__id">
              <div class="res-card__symbol">
                <b>{{ row.symbol }}</b>
                <span class="res-card__proto">
                  <svg viewBox="0 0 16 16" fill="none">
                    <circle cx="8" cy="8" r="7" stroke="currentColor" stroke-width="1.4" />
                    <path d="M5 8.2l2 2 4-4.4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                  <img v-if="row.protocolLogo" :src="row.protocolLogo" alt="" @error="hideImg" />
                </span>
              </div>
              <div class="res-card__sub">
                <span v-if="ago(row.firstAt)">{{ ago(row.firstAt) }}</span>
                <i v-if="ago(row.firstAt)" />
                <button type="button" @click.stop="copyAddress(row.address)">{{ shortAddress(row.address) }}</button>
              </div>
            </div>
            <div v-if="row.multiple" class="res-card__mult" :class="{ 'is-down': row.multiple.startsWith('-') }">
              {{ row.multiple }}
            </div>
          </div>

          <div class="res-card__chart">
            <svg v-if="chart(row)" viewBox="0 0 280 88" preserveAspectRatio="none">
              <path :d="chart(row).fill" :fill="chartColor(row)" opacity="0.16" />
              <path :d="chart(row).line" fill="none" :stroke="chartColor(row)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
              <circle :cx="chart(row).tip.x" :cy="chart(row).tip.y" r="3.5" :fill="chartColor(row)" />
            </svg>
            <span v-else>{{ $t('signal.noChart') }}</span>
            <em v-if="row.sequence > 0">{{ $t('signal.pushCount').replace('{n}', row.sequence) }}</em>
          </div>

          <div class="res-card__stats">
            <span>{{ $t('trade.mcap') }}</span>
            <b>{{ dashAmount(row.marketCap) }}</b>
            <em v-if="capText(row)" :class="capClass(row)">{{ capText(row) }}</em>
            <i />
            <span>{{ $t('trade.holders') }}</span>
            <b>{{ holderLabel(row.holders) }}</b>
          </div>

          <div class="res-card__buy">
            <p>{{ smartBuy(row) }}</p>
            <span>{{ ago(row.createdAt) }}</span>
          </div>
        </article>
      </van-list>
    </van-pull-refresh>
  </div>
</template>

<script>
import { showToast } from 'vant'
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import SignalChainChips from '@/components/signal/SignalChainChips.vue'
import SignalPageBar from '@/components/signal/SignalPageBar.vue'
import { getResonance, getResonanceRank } from '@/api/signal'
import { chainIcon } from '@/utils/chain'
import { copyText } from '@/utils/clipboard'
import { formatSignedPercent, shortAddress } from '@/utils/format'
import {
  RESONANCE_DEFAULT_CHAIN,
  agoText,
  asList,
  dashAmount,
  holderLabel,
  mapRank,
  mapResonance,
  mergeByKey,
  pageHasMore,
  resonanceKey,
  sparklineGeometry,
  tokenPath
} from '@/utils/signal'

const PAGE_SIZE = 20

export default {
  name: 'ResonanceSignalPage',
  components: { SignalChainChips, SignalPageBar },
  data() {
    return {
      placeholder,
      chain: RESONANCE_DEFAULT_CHAIN,
      list: [],
      ranks: [],
      page: 0,
      loading: false,
      loadingMore: false,
      refreshing: false,
      rankLoading: false,
      error: false,
      moreError: false,
      finished: false,
      busy: false,
      seq: 0,
      rankSeq: 0,
      now: Date.now()
    }
  },
  mounted() {
    this.load(true)
    this.loadRank()
    this.timer = setInterval(() => {
      this.now = Date.now()
    }, 30000)
  },
  beforeUnmount() {
    clearInterval(this.timer)
  },
  methods: {
    chainIcon,
    shortAddress,
    dashAmount,
    holderLabel,
    resonanceKey,
    selectChain(chain) {
      this.chain = chain
      this.list = []
      this.ranks = []
      this.load(true)
      this.loadRank()
    },
    async onRefresh() {
      this.refreshing = true
      try {
        await Promise.all([this.load(true), this.loadRank()])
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
        const res = await getResonance(
          { chain, offset: this.page, limit: PAGE_SIZE, order_by: 'created_at.desc' },
          { silent: true }
        )
        if (seq !== this.seq || chain !== this.chain) return
        if (!res || !res.ok) throw new Error('load failed')
        const data = res.data || {}
        const items = asList(data).map(mapResonance)
        this.list = reset ? items : mergeByKey(this.list, items, resonanceKey)
        this.page += 1
        this.finished = !pageHasMore(data, items, this.list.length, PAGE_SIZE)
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
    async loadRank() {
      const seq = ++this.rankSeq
      const chain = this.chain
      this.rankLoading = this.ranks.length === 0
      try {
        const res = await getResonanceRank({ chain }, { silent: true })
        if (seq !== this.rankSeq || chain !== this.chain) return
        if (!res || !res.ok) throw new Error('rank failed')
        this.ranks = asList(res.data).map(mapRank).filter((item) => item.address)
      } catch (e) {
        if (seq === this.rankSeq && chain === this.chain && !this.ranks.length) this.ranks = []
      } finally {
        if (seq === this.rankSeq) this.rankLoading = false
      }
    },
    chart(row) {
      return sparklineGeometry(row.closes)
    },
    chartColor(row) {
      return row.capChange != null && row.capChange < 0 ? '#FA5151' : '#03C376'
    },
    capText(row) {
      if (row.capChange == null) return ''
      const text = formatSignedPercent(row.capChange)
      if (!text || text === '0%' || text === '--') return ''
      return text.startsWith('+') ? text.slice(1) : text
    },
    capClass(row) {
      return row.capChange < 0 ? 'is-down' : 'is-up'
    },
    ago(iso) {
      return agoText(iso, this.$t('signal.ago'), this.now)
    },
    smartBuy(row) {
      return this.$t('signal.smartBuy')
        .replace('{count}', row.count)
        .replace('{amount}', dashAmount(row.avgBuy))
    },
    openToken(row) {
      const path = tokenPath(row.chain, row.address)
      if (!path) {
        showToast(this.$t('home.missingToken'))
        return
      }
      this.$router.push(path)
    },
    async copyAddress(address) {
      if (!address) return
      const ok = await copyText(address)
      showToast(ok ? this.$t('common.copySuccess') : this.$t('common.copyFailed'))
    },
    onLogoError(e) {
      if (e.target.src !== this.placeholder) e.target.src = this.placeholder
    },
    hideImg(e) {
      e.target.style.display = 'none'
    }
  }
}
</script>

<style lang="scss" scoped>
.page-res {
  min-height: 100vh;
  padding-top: var(--safe-top);
  background: var(--bg);
  &__refresh.van-pull-refresh {
    min-height: calc(100vh - 176px - var(--safe-top));
    overflow: visible;
  }
  &__ranks {
    display: flex;
    gap: 16px;
    padding: 8px 32px 8px;
    overflow-x: auto;
    scrollbar-width: none;
    &::-webkit-scrollbar {
      display: none;
    }
  }
  &__rank {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    height: 76px;
    padding: 8px 20px 8px 8px;
    color: var(--text-primary);
    border-radius: 999px;
    b {
      max-width: 160px;
      margin-left: 10px;
      overflow: hidden;
      font-size: 24px;
      font-weight: 600;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    em {
      margin-left: 8px;
      font-size: 22px;
      font-style: normal;
      font-weight: 600;
      color: var(--accent);
    }
    &.is-0 { background: linear-gradient(90deg, transparent, #ffeaaa); color: #1a1408; em { color: #1a1408; } }
    &.is-1 { background: linear-gradient(90deg, transparent, #ebf2f8); color: #1a1408; em { color: #1a1408; } }
    &.is-2 { background: linear-gradient(90deg, transparent, #ffeae2); color: #1a1408; em { color: #1a1408; } }
    &.is-3 { background: linear-gradient(90deg, transparent, #3a3a3a); }
  }
  &__rank-logo {
    position: relative;
    width: 56px;
    height: 56px;
    img {
      width: 56px;
      height: 56px;
      object-fit: cover;
      background: var(--bg-elevated);
      border: 1px solid #fff;
      border-radius: 50%;
    }
    i {
      position: absolute;
      right: -2px;
      bottom: -2px;
      width: 24px;
      height: 24px;
      font-size: 16px;
      font-style: normal;
      line-height: 24px;
      color: #fff;
      text-align: center;
      background: var(--accent);
      border-radius: 50%;
    }
  }
  &__rank-sk {
    height: 76px;
    margin: 8px 32px;
    background: var(--bg-elevated);
    border-radius: 999px;
  }
  &__sk i {
    display: block;
    height: 280px;
    margin: 16px 32px;
    background: var(--bg-card);
    border-radius: 32px;
    animation: res-pulse 0.9s ease-in-out infinite alternate;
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

.res-card {
  position: relative;
  margin: 16px 32px 24px;
  padding: 32px;
  overflow: hidden;
  background: var(--bg-card);
  border-radius: 32px;
  &__glow {
    position: absolute;
    top: 0;
    right: 0;
    left: 0;
    height: 240px;
    background: linear-gradient(180deg, rgba(3, 195, 118, 0.12), transparent);
    pointer-events: none;
  }
  &__head,
  &__chart,
  &__stats,
  &__buy {
    position: relative;
  }
  &__head {
    display: flex;
    align-items: flex-start;
  }
  &__logo-wrap {
    position: relative;
    flex-shrink: 0;
    width: 64px;
    height: 64px;
  }
  &__logo {
    width: 64px;
    height: 64px;
    object-fit: cover;
    background: var(--bg-elevated);
    border-radius: 50%;
  }
  &__chain {
    position: absolute;
    right: -4px;
    bottom: -4px;
    width: 24px;
    height: 24px;
    background: var(--bg-card);
    border: 2px solid var(--bg-card);
    border-radius: 50%;
  }
  &__id {
    flex: 1;
    min-width: 0;
    margin-left: 20px;
  }
  &__symbol {
    display: flex;
    align-items: center;
    min-width: 0;
    b {
      overflow: hidden;
      font-size: 28px;
      font-weight: 600;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
  &__proto {
    position: relative;
    flex-shrink: 0;
    width: 28px;
    height: 28px;
    margin-left: 8px;
    color: var(--accent);
    svg, img {
      width: 28px;
      height: 28px;
    }
    img {
      position: absolute;
      top: 0;
      left: 0;
      border-radius: 50%;
      object-fit: cover;
    }
  }
  &__sub {
    display: flex;
    align-items: center;
    margin-top: 8px;
    font-size: 22px;
    color: var(--text-tertiary);
    button {
      color: var(--text-tertiary);
    }
    i {
      width: 1px;
      height: 18px;
      margin: 0 10px;
      background: var(--border);
    }
  }
  &__mult {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    min-width: 120px;
    height: 56px;
    margin-left: 12px;
    padding: 0 16px;
    font-size: 26px;
    font-weight: 600;
    color: var(--accent);
    background: rgba(3, 195, 118, 0.12);
    border-radius: 999px;
    &.is-down {
      color: var(--down);
      background: rgba(250, 81, 81, 0.12);
    }
  }
  &__chart {
    position: relative;
    height: 176px;
    margin-top: 20px;
    svg {
      width: 100%;
      height: 176px;
    }
    > span {
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100%;
      font-size: 24px;
      color: var(--text-tertiary);
    }
    em {
      position: absolute;
      top: 12px;
      right: 0;
      padding: 6px 14px;
      font-size: 22px;
      font-style: normal;
      font-weight: 500;
      color: var(--text-primary);
      background: var(--bg);
      border-radius: 12px;
    }
  }
  &__stats {
    display: flex;
    align-items: center;
    margin-top: 16px;
    font-size: 22px;
    color: var(--text-tertiary);
    b {
      margin-left: 8px;
      font-weight: 500;
      color: var(--text-primary);
    }
    em {
      margin-left: 8px;
      font-style: normal;
      &.is-up { color: var(--up); }
      &.is-down { color: var(--down); }
    }
    i {
      width: 1px;
      height: 18px;
      margin: 0 16px;
      background: var(--border);
    }
    span + b + em + i + span,
    span + b + i + span {
      margin-left: 0;
    }
  }
  &__buy {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    margin-top: 20px;
    padding: 20px 24px;
    background: rgba(17, 17, 17, 0.55);
    border-radius: 24px;
    p {
      flex: 1;
      min-width: 0;
      font-size: 22px;
      line-height: 32px;
      color: var(--text-primary);
    }
    span {
      flex-shrink: 0;
      font-size: 22px;
      color: var(--text-tertiary);
    }
  }
}

@keyframes res-pulse {
  from { opacity: 0.45; }
  to { opacity: 1; }
}
</style>
