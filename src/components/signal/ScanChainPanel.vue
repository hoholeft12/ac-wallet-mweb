<template>
  <section class="scan">
    <!-- toolbar (sticky under the section tabs) -->
    <div class="scan__toolbar">
      <div class="scan__row scan__row--tabs">
        <div class="scan__subtabs">
          <div
            v-for="t in tabs"
            :key="t.key"
            class="scan__subtab"
            :class="{ 'is-active': t.key === tabKey }"
            @click="selectTab(t.key)"
          >
            {{ t.label }}
          </div>
        </div>
        <div class="scan__chain" @click="chainPopup = true">
          <img v-if="chainLogo(chain)" class="scan__chain-icon" :src="chainLogo(chain)" alt="" />
          <span>{{ chainTicker(chain) }}</span>
          <scan-icon name="chevron" class="scan__chain-caret" />
        </div>
      </div>

      <div class="scan__row scan__row--tools">
        <div class="scan__platform" @click="openPlatforms">
          <template v-if="displayProtocols.length">
            <span class="scan__logos" :style="{ width: `${(20 + (shownProtocols.length - 1) * 24) / 75}rem` }">
              <img
                v-for="(p, i) in shownProtocols"
                :key="p.protocol"
                :src="p.logo_thumb || p.logo_url"
                alt=""
                :style="{ left: `${(i * 24) / 75}rem` }"
              />
            </span>
            <span v-if="extraProtocols > 0" class="scan__plus">+{{ extraProtocols }}</span>
          </template>
          <span v-else>{{ lt('launchpad') }}</span>
          <scan-icon name="chevron" class="scan__platform-caret" />
        </div>

        <div class="scan__spacer" />

        <div class="scan__listen" :class="{ 'is-on': listening }" @click="toggleListening">
          <svg class="scan__listen-ring" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round">
            <path d="M16.5 10a6.5 6.5 0 1 1-2-4.7" />
            <path d="M14.8 2.6v3h-3" />
          </svg>
          <scan-icon :name="listening ? 'pause' : 'play'" class="scan__listen-icon" />
        </div>
        <div class="scan__preset" @click="onPreset">
          <span>P1</span><i /><b>{{ presetLabel }}</b>
        </div>
      </div>
    </div>

    <van-pull-refresh v-model="refreshing" class="scan__refresh" :success-text="$t('common.refreshSuccess')" @refresh="onPullRefresh">
      <div v-if="items.length" class="scan__list">
        <van-list
          ref="list"
          v-model:loading="loadingMore"
          :finished="finished"
          :immediate-check="false"
          :offset="300"
          :finished-text="lt('noMore')"
          :error-text="lt('loadMoreError')"
          v-model:error="loadMoreError"
          @load="loadMore"
        >
          <scan-token-card
            v-for="token in items"
            :key="tokenKey(token)"
            :token="token"
            :tab="tabKey"
            @select="openToken"
            @copy="copyAddress"
            @trade="onTrade"
          />
        </van-list>
      </div>

      <div v-else-if="loading" class="scan__skeletons">
        <div v-for="i in 6" :key="i" class="scan__sk">
          <i class="sk sk--avatar" />
          <div class="scan__sk-main">
            <i class="sk sk--l1" />
            <i class="sk sk--l2" />
            <i class="sk sk--l3" />
          </div>
        </div>
      </div>

      <div v-else-if="failed" class="scan__state">
        <div class="scan__state-title">{{ $t('home.loadFailed') }}</div>
        <div class="scan__state-sub">{{ lt('checkNetwork') }}</div>
        <button class="scan__retry" type="button" @click="reload()">{{ $t('common.retry') }}</button>
      </div>

      <div v-else class="scan__state">
        <div class="scan__state-title">{{ $t('common.noData') }}</div>
        <div class="scan__state-sub">{{ lt('emptySub') }}</div>
      </div>
    </van-pull-refresh>

    <!-- chain picker -->
    <van-popup v-model:show="chainPopup" position="bottom" round teleport="body" class="scan-sheet">
      <div class="scan-sheet__title">{{ $t('signal.selectChain') }}</div>
      <div
        v-for="c in chains"
        :key="c"
        class="scan-sheet__item"
        :class="{ 'is-active': c === chain }"
        @click="selectChain(c)"
      >
        <img v-if="chainLogo(c)" class="scan-sheet__icon" :src="chainLogo(c)" alt="" />
        <span class="scan-sheet__name">{{ chainTicker(c) }}</span>
        <van-icon v-if="c === chain" name="success" class="scan-sheet__check" />
      </div>
      <div class="scan-sheet__gap" />
      <div class="scan-sheet__cancel" @click="chainPopup = false">{{ $t('common.cancel') }}</div>
    </van-popup>

    <!-- launchpad picker -->
    <van-popup v-model:show="platformPopup" position="bottom" round teleport="body" class="scan-sheet">
      <div class="scan-sheet__title">{{ $t('signal.selectLaunchpad') }}</div>
      <div class="scan-sheet__bar">
        <span class="scan-sheet__all" @click="togglePickAll">{{ allPicked ? lt('unselectAll') : lt('selectAll') }}</span>
      </div>
      <div class="scan-sheet__scroll">
        <div v-for="p in enabledProtocols" :key="p.protocol" class="scan-sheet__item" @click="togglePick(p.protocol)">
          <img v-if="p.logo_thumb || p.logo_url" class="scan-sheet__icon is-small" :src="p.logo_thumb || p.logo_url" alt="" />
          <span v-else class="scan-sheet__icon is-small is-letter">{{ (p.symbol || p.protocol).charAt(0).toUpperCase() }}</span>
          <span class="scan-sheet__name">{{ p.symbol || p.protocol }}</span>
          <span class="scan-sheet__radio" :class="{ 'is-on': picked.includes(p.protocol) }">
            <scan-icon v-if="picked.includes(p.protocol)" name="check" />
          </span>
        </div>
      </div>
      <div class="scan-sheet__footer">
        <button class="scan-sheet__confirm" type="button" :disabled="!picked.length" @click="confirmPlatforms">{{ $t('common.confirm') }}</button>
      </div>
    </van-popup>

    <trade-preset-sheet v-model:show="presetShow" :chain="chain || 'bsc'" @saved="onPresetSaved" />
  </section>
</template>

<script>
import { showToast } from 'vant'
import ScanTokenCard from './ScanTokenCard.vue'
import ScanIcon from './ScanIcon.vue'
import TradePresetSheet from '@/components/trade/TradePresetSheet.vue'
import { getGlobalConfig, getMemeBoard, MEME_TABS } from '@/api/scan'
import { chainIcon, chainLabel } from '@/utils/chain'
import { copyText } from '@/utils/clipboard'
import { tokenKey } from '@/utils/scan'
import wsClient from '@/utils/ws'

const PAGE_SIZE = 20
const MAX_LIVE = 100
const WS_IDLE_FALLBACK_MS = 12000
const PRESET_STORAGE_KEY = 'ac_trade_preset'
const FALLBACK_CHAINS = ['anubis', 'bsc', 'robinhood', 'solana', 'base']
const TAB_LABEL_KEYS = { newly: 'signal.newTokens', aboutFilled: 'signal.filling', filled: 'signal.migrated' }

function readSavedSlippage() {
  try {
    const raw = JSON.parse(localStorage.getItem(PRESET_STORAGE_KEY) || 'null')
    if (raw && Number(raw.slippage) > 0) return Number(raw.slippage)
  } catch (e) {
    // ignore storage errors
  }
  return null
}

function inTabRange(curve, tab) {
  const n = Number(curve)
  if (isNaN(n)) return false
  if (tab.key === 'filled') return n >= 100
  if (tab.key === 'aboutFilled') return n >= tab.begin && n < 100
  return n >= tab.begin && n < tab.end
}

const LOCAL = {
  zh: {
    launchpad: '发射平台',
    notSet: '请设置',
    noMore: '没有更多了',
    loadMoreError: '加载失败，点击重试',
    checkNetwork: '请检查网络后重试',
    emptySub: '当前链 / 发射平台暂无代币',
    selectAll: '全选',
    unselectAll: '取消全选',
    liveOn: '已开启实时刷新',
    liveOff: '已暂停实时刷新'
  },
  en: {
    launchpad: 'Launchpad',
    notSet: 'Not set',
    noMore: 'No more',
    loadMoreError: 'Failed to load, tap to retry',
    checkNetwork: 'Check your network and retry',
    emptySub: 'No tokens for this chain / launchpad',
    selectAll: 'Select all',
    unselectAll: 'Deselect all',
    liveOn: 'Live refresh on',
    liveOff: 'Live refresh paused'
  }
}

export default {
  name: 'ScanChainPanel',
  components: { ScanTokenCard, ScanIcon, TradePresetSheet },
  props: {
    /** false when the section is hidden (polling paused) */
    active: { type: Boolean, default: true }
  },
  emits: ['token', 'trade'],
  data() {
    return {
      tabKey: 'newly',
      config: null,
      chain: '',
      /** per-chain launchpad selection; empty / missing = all enabled */
      selected: {},
      items: [],
      /** next page index for loadMore; /board/meme `offset` is a 0-based page number, not a row offset */
      page: 0,
      total: 0,
      loading: true,
      loadingMore: false,
      loadMoreError: false,
      failed: false,
      refreshing: false,
      listening: true,
      chainPopup: false,
      platformPopup: false,
      presetShow: false,
      presetSlippage: readSavedSlippage(),
      picked: [],
      seq: 0,
      timer: null,
      wsUnsubs: [],
      wsLastMsgAt: 0
    }
  },
  computed: {
    tabs() {
      return MEME_TABS.map((t) => ({ ...t, label: TAB_LABEL_KEYS[t.key] ? this.$t(TAB_LABEL_KEYS[t.key]) : t.label }))
    },
    currentTab() {
      return this.tabs.find((t) => t.key === this.tabKey) || this.tabs[0]
    },
    protocolsByChain() {
      return (this.config && this.config.meme_protocols) || {}
    },
    chains() {
      const support = (this.config && this.config.support_networks) || []
      const list = support.filter((c) => (this.protocolsByChain[c] || []).some((p) => p.enabled !== false))
      return list.length ? list : FALLBACK_CHAINS
    },
    enabledProtocols() {
      return (this.protocolsByChain[this.chain] || []).filter((p) => p.enabled !== false)
    },
    activeProtocols() {
      const sel = this.selected[this.chain] || []
      const all = this.enabledProtocols.map((p) => p.protocol)
      const chosen = all.filter((p) => sel.includes(p))
      return chosen.length ? chosen : all
    },
    displayProtocols() {
      const active = new Set(this.activeProtocols)
      return this.enabledProtocols.filter((p) => active.has(p.protocol))
    },
    shownProtocols() {
      return this.displayProtocols.slice(0, 3)
    },
    extraProtocols() {
      return Math.max(0, this.displayProtocols.length - 3)
    },
    allPicked() {
      return this.enabledProtocols.length > 0 && this.picked.length === this.enabledProtocols.length
    },
    finished() {
      return this.items.length >= this.total
    },
    presetLabel() {
      return this.presetSlippage ? `${this.presetSlippage}%` : this.lt('notSet')
    },
    wsSubscriptionKey() {
      if (!this.active || !this.listening || !this.chain) return ''
      return `${this.chain}|${this.activeProtocols.join(',')}`
    }
  },
  watch: {
    active(v) {
      if (v) this.reload(true)
      this.syncTimer()
    },
    listening() {
      this.syncTimer()
    },
    wsSubscriptionKey() {
      this.syncWs()
    }
  },
  async created() {
    await this.loadConfig()
    // left the page before global.json came back: don't start polling / WS on a dead component
    if (this.destroyed) return
    this.syncWs()
    this.syncTimer()
  },
  beforeUnmount() {
    this.destroyed = true
    clearInterval(this.timer)
    this.clearWs()
  },
  methods: {
    tokenKey,
    chainLogo: chainIcon,
    lt(key) {
      return (LOCAL[this.$i18n.locale] || LOCAL.zh)[key]
    },
    chainTicker(c) {
      return chainLabel(c)
    },

    async loadConfig() {
      try {
        // bare JSON (no { ok, data } envelope)
        const cfg = await getGlobalConfig({ silent: true })
        if (cfg && cfg.meme_protocols) this.config = cfg
      } catch (e) {
        // fall back to hard-coded chains; protocol list stays empty => request fails softly
      }
      if (!this.chain) this.chain = this.chains[0]
      await this.reload()
    },

    protocolParam() {
      return this.activeProtocols.join(',')
    },

    /**
     * Fetch the first page (silent keeps the current rows until data arrives and
     * re-requests as many rows as are already shown, up to MAX_LIVE).
     */
    async reload(silent = false) {
      const proto = this.protocolParam()
      if (!this.chain || !proto) {
        this.items = []
        this.total = 0
        this.loading = false
        this.failed = !this.enabledProtocols.length && !!this.config
        return
      }
      const seq = ++this.seq
      const chain = this.chain
      const tab = this.currentTab
      if (!silent) {
        this.loading = true
        this.failed = false
        this.items = []
        this.total = 0
        this.loadMoreError = false
      }
      const limit = silent ? Math.min(MAX_LIVE, Math.max(PAGE_SIZE, this.items.length)) : PAGE_SIZE
      try {
        const res = await getMemeBoard(
          {
            protocol: proto,
            chain,
            begin_bounding_curve: tab.begin,
            end_bounding_curve: tab.end,
            offset: 0,
            limit,
            trench: 1
          },
          { silent: true }
        )
        if (seq !== this.seq) return
        if (!res || !res.ok) throw new Error('load failed')
        const data = res.data || {}
        const list = (Array.isArray(data.list) ? data.list : []).filter((t) => !t.chain || t.chain === chain)
        this.items = list
        // rows already on screen cover floor(n / PAGE_SIZE) full pages; overlap is de-duplicated in loadMore
        this.page = Math.floor(list.length / PAGE_SIZE)
        this.total = Number(data.total) || list.length
        // a short first page means there is nothing more (avoid van-list spinning on filtered rows)
        if (list.length < limit) this.total = list.length
        this.failed = false
      } catch (e) {
        if (seq !== this.seq) return
        if (!silent) this.failed = true
      } finally {
        if (seq === this.seq) this.loading = false
      }
      // a short page may not fill the viewport; let van-list decide whether to pull more
      this.$nextTick(() => this.$refs.list && this.$refs.list.check && this.$refs.list.check())
    },

    async loadMore() {
      const seq = this.seq
      try {
        const res = await getMemeBoard(
          {
            protocol: this.protocolParam(),
            chain: this.chain,
            begin_bounding_curve: this.currentTab.begin,
            end_bounding_curve: this.currentTab.end,
            offset: this.page,
            limit: PAGE_SIZE,
            trench: 1
          },
          { silent: true }
        )
        if (seq !== this.seq) return
        if (!res || !res.ok) throw new Error('load failed')
        const data = res.data || {}
        const chain = this.chain
        const seen = new Set(this.items.map(tokenKey))
        const rows = Array.isArray(data.list) ? data.list : []
        const more = rows.filter((t) => (!t.chain || t.chain === chain) && !seen.has(tokenKey(t)))
        this.items = this.items.concat(more)
        this.page += 1
        this.total = rows.length < PAGE_SIZE ? this.items.length : Number(data.total) || this.items.length
      } catch (e) {
        if (seq === this.seq) this.loadMoreError = true
      } finally {
        if (seq === this.seq) this.loadingMore = false
      }
    },

    async onPullRefresh() {
      await this.reload()
      this.refreshing = false
    },

    /** Called by the parent (e.g. when the section is re-entered). */
    refresh() {
      return this.reload()
    },

    syncTimer() {
      clearInterval(this.timer)
      this.timer = null
      if (!this.active || !this.listening) return
      // 6s HTTP polling as fallback when WebSocket is disconnected or idle.
      this.timer = setInterval(() => {
        if (document.hidden || this.loading || this.loadingMore || this.refreshing) return
        const wsActive = wsClient.isConnected() && Date.now() - this.wsLastMsgAt < WS_IDLE_FALLBACK_MS
        if (wsActive && this.items.length > 0) return
        this.reload(true)
      }, 6000)
    },

    clearWs() {
      if (this.wsUnsubs.length) {
        this.wsUnsubs.forEach((unsub) => {
          try {
            unsub()
          } catch (e) {
            // ignore
          }
        })
        this.wsUnsubs = []
      }
    },

    syncWs() {
      this.clearWs()
      if (!this.active || !this.listening || !this.chain || !this.displayProtocols.length) return
      const chain = this.chain
      this.displayProtocols.forEach((p) => {
        const topics = p.topics || {}
        const createTopic = topics.pair_create || `pair_create_${p.protocol}`
        const boardTopic = topics.meme_board || `meme_board_${chain}_${p.protocol}`

        this.wsUnsubs.push(
          wsClient.subscribe(createTopic, (payload) => {
            this.onWsPairCreate(payload, p, chain)
          })
        )
        this.wsUnsubs.push(
          wsClient.subscribe(boardTopic, (payload) => {
            this.onWsMemeBoard(payload, chain)
          })
        )
      })
    },

    onWsPairCreate(payload, protoObj, expectedChain) {
      if (!payload || this.chain !== expectedChain) return
      this.wsLastMsgAt = Date.now()
      if (this.tabKey !== 'newly') return
      const address = payload.base_token_address || payload.address
      if (!address) return
      const itemChain = payload.chain || expectedChain
      if (itemChain !== this.chain) return
      const key = `${itemChain}:${address}`
      if (this.items.some((t) => tokenKey(t) === key)) return

      const createdAt =
        payload.created_at ||
        (payload.created_timestamp ? new Date(Number(payload.created_timestamp) * 1000).toISOString() : new Date().toISOString())
      const next = {
        chain: itemChain,
        address,
        symbol: payload.base_token_symbol || payload.symbol || '',
        name: payload.base_token_name || payload.name || '',
        decimals: payload.base_token_decimals,
        logo_url: payload.base_token_logo_url || payload.logo_url || '',
        total_supply: payload.base_token_total_supply || '',
        deployer_address: payload.deployer_address || '',
        protocol: payload.protocol || (protoObj && protoObj.protocol) || '',
        protocol_logo_url: (protoObj && (protoObj.logo_thumb || protoObj.logo_url)) || '',
        bonding_curve: '0',
        market_cap: '0',
        holder_count: 0,
        last_price_usd: '0',
        block_created_at: createdAt,
        created_at: createdAt,
        statistics: {
          tx_count: '0',
          total_vol: '0',
          total_vol_usd: '0',
          buy_vol_usd: '0',
          sell_vol_usd: '0'
        }
      }
      this.items = [next, ...this.items].slice(0, MAX_LIVE)
      this.page = Math.min(this.page, Math.floor(this.items.length / PAGE_SIZE))
      this.total = Math.max(this.total + 1, this.items.length)
    },

    onWsMemeBoard(payload, expectedChain) {
      if (!payload || !payload.address || this.chain !== expectedChain) return
      if (payload.chain && payload.chain !== this.chain) return
      this.wsLastMsgAt = Date.now()

      const targetAddr = String(payload.address).toLowerCase()
      const idx = this.items.findIndex((t) => t && t.address && String(t.address).toLowerCase() === targetAddr)
      if (idx < 0) return

      const curve = payload.bonding_curve !== undefined ? payload.bonding_curve : this.items[idx].bonding_curve
      if (payload.bonding_curve !== undefined && !inTabRange(curve, this.currentTab)) {
        const nextList = this.items.slice()
        nextList.splice(idx, 1)
        this.items = nextList
        return
      }

      const cur = this.items[idx]
      const prevStats = cur.statistics || {}
      const updated = {
        ...cur,
        bonding_curve: curve,
        market_cap: payload.market_cap !== undefined ? payload.market_cap : cur.market_cap,
        holder_count: payload.holders !== undefined ? payload.holders : cur.holder_count,
        statistics: {
          ...prevStats,
          tx_count: payload.tx_count !== undefined ? String(payload.tx_count) : prevStats.tx_count,
          total_vol: payload.volume !== undefined ? payload.volume : prevStats.total_vol,
          total_vol_usd: payload.volume_usd !== undefined ? payload.volume_usd : prevStats.total_vol_usd
        }
      }
      const nextList = this.items.slice()
      nextList.splice(idx, 1, updated)
      this.items = nextList
    },

    toggleListening() {
      this.listening = !this.listening
      showToast(this.listening ? this.lt('liveOn') : this.lt('liveOff'))
    },

    selectTab(key) {
      if (key === this.tabKey) return
      this.tabKey = key
      this.reload()
    },

    selectChain(c) {
      this.chainPopup = false
      if (c === this.chain) return
      this.chain = c
      this.reload()
    },

    openPlatforms() {
      if (!this.enabledProtocols.length) return
      this.picked = this.activeProtocols.slice()
      this.platformPopup = true
    },
    togglePick(p) {
      const i = this.picked.indexOf(p)
      if (i >= 0) this.picked.splice(i, 1)
      else this.picked.push(p)
    },
    togglePickAll() {
      this.picked = this.allPicked ? [] : this.enabledProtocols.map((p) => p.protocol)
    },
    confirmPlatforms() {
      this.platformPopup = false
      const all = this.enabledProtocols.map((p) => p.protocol)
      const ordered = all.filter((p) => this.picked.includes(p))
      const prev = this.activeProtocols.join(',')
      this.selected = { ...this.selected, [this.chain]: ordered.length === all.length ? [] : ordered }
      if (this.activeProtocols.join(',') !== prev) this.reload()
    },

    openToken(token) {
      if (!token.address || !token.chain) return
      this.$emit('token', token)
    },

    async copyAddress(token) {
      showToast((await copyText(token.address)) ? this.$t('common.copySuccess') : this.$t('common.copyFailed'))
    },

    onTrade(token) {
      if (!token.address || !token.chain) return
      this.$emit('trade', token)
    },
    onPreset() {
      this.presetShow = true
    },
    onPresetSaved(preset) {
      if (preset && Number(preset.slippage) > 0) {
        this.presetSlippage = Number(preset.slippage)
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.scan {
  &__toolbar {
    position: sticky;
    top: calc(96px + var(--safe-top));
    z-index: 10;
    background: var(--bg);
  }
  &__row {
    display: flex;
    align-items: center;
    padding: 0 28px;
    &--tabs {
      height: 96px;
    }
    &--tools {
      height: 80px;
    }
  }
  &__refresh.van-pull-refresh {
    overflow: visible;
  }

  // ---- sub tabs
  &__subtabs {
    display: flex;
    flex: 1;
    align-items: center;
    gap: 16px;
    min-width: 0;
    overflow-x: auto;
    scrollbar-width: none;
    &::-webkit-scrollbar {
      display: none;
    }
  }
  &__subtab {
    flex-shrink: 0;
    padding: 8px 12px;
    font-size: 24px;
    line-height: 1.2;
    color: var(--text-tertiary);
    white-space: nowrap;
    border-radius: 12px;
    &.is-active {
      padding: 12px 12px;
      color: var(--text-primary);
      background: var(--bg-card);
      border-radius: 40px;
    }
  }

  // ---- chain pill
  &__chain {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    height: 68px;
    padding: 0 16px;
    margin-left: 16px;
    font-size: 24px;
    font-weight: 500;
    color: var(--text-primary);
    background: var(--bg-card);
    border-radius: 999px;
  }
  &__chain-icon {
    width: 32px;
    height: 32px;
    margin-right: 8px;
    border-radius: 50%;
  }
  &__chain-caret {
    width: 36px;
    height: 36px;
  }

  // ---- tools row
  &__platform {
    display: flex;
    align-items: center;
    height: 56px;
    padding: 0 12px;
    font-size: 24px;
    color: var(--text-primary);
    background: var(--bg-card);
    border-radius: 16px;
  }
  &__logos {
    position: relative;
    height: 20px;
    img {
      position: absolute;
      top: 0;
      width: 20px;
      height: 20px;
      background: var(--bg-elevated);
      border: 2px solid var(--bg);
      border-radius: 50%;
      box-sizing: border-box;
      object-fit: cover;
    }
  }
  &__plus {
    margin-left: 8px;
  }
  &__platform-caret {
    width: 24px;
    height: 24px;
    margin-left: 8px;
  }
  &__spacer {
    flex: 1;
  }
  &__listen {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    margin-right: 12px;
    color: var(--text-primary);
  }
  &__listen-ring {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    color: var(--text-tertiary);
  }
  &__listen.is-on &__listen-ring {
    color: var(--accent);
    animation: scan-spin 1s linear infinite;
  }
  &__listen-icon {
    width: 24px;
    height: 24px;
  }
  &__preset {
    display: flex;
    align-items: center;
    height: 56px;
    padding: 0 20px;
    font-size: 24px;
    color: var(--text-primary);
    border: 1px solid var(--border);
    border-radius: 12px;
    box-sizing: border-box;
    i {
      width: 1px;
      height: 24px;
      margin: 0 10px;
      background: var(--border);
    }
    b {
      font-weight: 400;
      color: var(--text-tertiary);
    }
  }

  // ---- list / states
  &__list {
    padding-top: 24px;
  }
  &__skeletons {
    padding: 24px 32px 0;
  }
  &__sk {
    display: flex;
    gap: 24px;
    margin-bottom: 40px;
  }
  &__sk-main {
    flex: 1;
    padding-top: 6px;
  }
  &__state {
    padding: 160px 48px 0;
    text-align: center;
  }
  &__state-title {
    font-size: 30px;
    font-weight: 500;
    color: var(--text-primary);
  }
  &__state-sub {
    margin-top: 16px;
    font-size: 24px;
    color: var(--text-tertiary);
  }
  &__retry {
    min-width: 200px;
    height: 72px;
    margin-top: 40px;
    font-size: 28px;
    color: #fff;
    background: var(--accent);
    border: 0;
    border-radius: 36px;
  }
}

.sk {
  display: block;
  background: linear-gradient(90deg, #1e1e1e 25%, #2a2a2a 37%, #1e1e1e 63%);
  background-size: 400% 100%;
  border-radius: 8px;
  animation: scan-shimmer 1.4s ease infinite;
  &--avatar {
    flex-shrink: 0;
    width: 136px;
    height: 136px;
    border-radius: 16px;
  }
  &--l1 {
    width: 60%;
    height: 28px;
    margin-bottom: 20px;
  }
  &--l2 {
    width: 80%;
    height: 24px;
    margin-bottom: 20px;
  }
  &--l3 {
    width: 70%;
    height: 24px;
  }
}

@keyframes scan-shimmer {
  0% {
    background-position: 100% 50%;
  }
  100% {
    background-position: 0 50%;
  }
}
@keyframes scan-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>

<style lang="scss">
.scan-sheet.van-popup {
  padding-bottom: var(--safe-bottom);
  background: var(--bg-card);

  .scan-sheet__title {
    height: 104px;
    font-size: 32px;
    font-weight: 600;
    line-height: 104px;
    color: var(--text-primary);
    text-align: center;
  }
  .scan-sheet__bar {
    display: flex;
    justify-content: flex-end;
    padding: 0 32px 16px;
  }
  .scan-sheet__all {
    font-size: 24px;
    color: var(--accent);
  }
  .scan-sheet__scroll {
    max-height: 60vh;
    overflow-y: auto;
  }
  .scan-sheet__item {
    display: flex;
    align-items: center;
    height: 104px;
    padding: 0 32px;
    color: var(--text-primary);
  }
  .scan-sheet__icon {
    flex-shrink: 0;
    width: 48px;
    height: 48px;
    margin-right: 20px;
    object-fit: cover;
    border-radius: 50%;
    &.is-small {
      width: 40px;
      height: 40px;
      margin-right: 16px;
    }
    &.is-letter {
      font-size: 22px;
      line-height: 40px;
      color: var(--text-secondary);
      text-align: center;
      background: var(--bg-elevated);
    }
  }
  .scan-sheet__name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    font-size: 30px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .scan-sheet__item.is-active .scan-sheet__name {
    color: var(--accent);
  }
  .scan-sheet__check {
    font-size: 36px;
    color: var(--accent);
  }
  .scan-sheet__radio {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    color: #fff;
    border: 3px solid var(--bg-disable);
    border-radius: 50%;
    box-sizing: border-box;
    &.is-on {
      background: var(--accent);
      border-color: var(--accent);
    }
    .scan-icon {
      width: 28px;
      height: 28px;
    }
  }
  .scan-sheet__gap {
    height: 16px;
    background: var(--bg);
  }
  .scan-sheet__cancel {
    height: 104px;
    font-size: 30px;
    line-height: 104px;
    color: var(--text-primary);
    text-align: center;
  }
  .scan-sheet__footer {
    padding: 16px 32px 32px;
  }
  .scan-sheet__confirm {
    width: 100%;
    height: 88px;
    font-size: 30px;
    font-weight: 500;
    color: #fff;
    background: var(--accent);
    border: 0;
    border-radius: 44px;
    &:disabled {
      background: var(--accent-disable);
    }
  }
}
</style>
