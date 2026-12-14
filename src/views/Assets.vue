<template>
  <div class="page-assets">
    <van-pull-refresh
      v-model="refreshing"
      class="page-assets__refresh"
      :success-text="$t('common.refreshSuccess')"
      :disabled="!loggedIn"
      @refresh="onRefresh"
    >
      <!-- top bar: avatar (account menu) · network filter -->
      <header class="page-assets__top">
        <div class="page-assets__avatar" :class="{ 'is-online': loggedIn }" @click="onAvatar">
          <img
            v-if="showUserAvatar"
            class="page-assets__avatar-img"
            :src="userAvatar"
            alt=""
            @error="avatarBroken = true"
          />
          <img v-else :src="avatarIcon" alt="" />
        </div>
        <div class="page-assets__net" @click="showChains = true">
          <img v-if="chainFilter && chainLogo(chainFilter)" :src="chainLogo(chainFilter)" alt="" />
          <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
            <circle cx="12" cy="12" r="9" />
            <path d="M3 12h18M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.3 6.4-3.9 9c-2.6-2.6-3.9-5.6-3.9-9S9.4 5.6 12 3z" />
          </svg>
        </div>
      </header>

      <!-- wallet name row -->
      <section class="page-assets__head">
        <div class="page-assets__wallet-row">
          <div class="page-assets__wallet" @click="onWalletSwitch">
            <span class="page-assets__wallet-name">{{ walletTitle }}</span>
            <img class="page-assets__chevron" :src="chevronIcon" alt="" />
          </div>
          <svg
            v-if="loggedIn"
            class="page-assets__eye"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            @click="hideBalance = !hideBalance"
          >
            <template v-if="!hideBalance">
              <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" />
              <circle cx="12" cy="12" r="3" />
            </template>
            <template v-else>
              <path d="M3 3l18 18M10.6 5.7A9.6 9.6 0 0112 5.5c6.4 0 10 6.5 10 6.5a17 17 0 01-3.2 3.9M6.4 7.4A17 17 0 002 12s3.6 6.5 10 6.5c1.5 0 2.9-.4 4.1-.9" />
            </template>
          </svg>
          <img v-if="loggedIn" class="page-assets__copy" :src="copyIcon" alt="" @click="onCopy" />
        </div>

        <div class="page-assets__total">
          <span class="page-assets__int">{{ totalParts.int }}</span>
          <span v-if="totalParts.frac" class="page-assets__frac">{{ totalParts.frac }}</span>
        </div>

        <div v-if="loggedIn" class="page-assets__change" :class="{ 'is-clickable': canChart }" @click="canChart && (showChart = !showChart)">
          <span class="page-assets__change-val" :class="changeTrend">{{ hideBalance ? '****' : changeText }}</span>
          <span class="page-assets__change-label">{{ $t('assets.today') }}</span>
          <img v-if="canChart" class="page-assets__change-arrow" :class="{ 'is-open': showChart }" :src="chevronIcon" alt="" />
        </div>
        <div v-else class="page-assets__change">
          <span class="page-assets__change-hint">{{ $t('assets.guestHint') }}</span>
        </div>

        <assets-curve v-if="loggedIn && showChart && canChart" class="page-assets__curve" :points="curve" :up="changeTrend !== 'down'" />
      </section>

      <!-- actions -->
      <section class="page-assets__actions">
        <div v-for="a in actions" :key="a.key" class="page-assets__action" @click="onAction(a)">
          <span class="page-assets__action-ball">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" v-html="a.icon" />
          </span>
          <span class="page-assets__action-label">{{ a.label }}</span>
        </div>
      </section>

      <!-- guest -->
      <section v-if="!loggedIn" class="page-assets__guest">
        <div class="page-assets__guest-card">
          <div class="page-assets__guest-title">{{ $t('assets.guestTitle') }}</div>
          <div class="page-assets__guest-desc">{{ $t('assets.guestDesc') }}</div>
          <button class="page-assets__cta" type="button" @click="goLogin">{{ $t('assets.guestCta') }}</button>
        </div>
      </section>

      <!-- logged in -->
      <template v-else>
        <div class="page-assets__tabs-wrap">
          <div class="page-assets__tabs">
            <span
              v-for="t in tabs"
              :key="t.key"
              class="page-assets__tab"
              :class="{ 'is-active': tab === t.key }"
              @click="tab = t.key"
            >
              {{ t.label }}
              <i v-if="tab === t.key" />
            </span>
          </div>
          <svg class="page-assets__search" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" @click="toggleSearch">
            <circle cx="11" cy="11" r="6.5" />
            <path d="M16 16l4.5 4.5" />
          </svg>
        </div>

        <div v-if="showSearch" class="page-assets__searchbar">
          <input v-model.trim="keyword" type="text" :placeholder="$t('assets.searchPlaceholder')" />
        </div>

        <div class="page-assets__filter" @click="hideSmall = !hideSmall">
          <i class="page-assets__check" :class="{ 'is-on': hideSmall }" />
          <span>{{ $t('assets.hideSmall') }} (&lt;$1)</span>
        </div>

        <div v-if="loading && !loaded" class="page-assets__state">
          <van-loading size="24" color="#8C8C8C">{{ $t('common.loading') }}</van-loading>
        </div>
        <div v-else-if="loadError && !rows.length" class="page-assets__state">
          <p>{{ tr('assets.loadFailed') }}</p>
          <button class="page-assets__retry" type="button" @click="load">{{ $t('common.retry') }}</button>
        </div>
        <div v-else-if="!rows.length" class="page-assets__state">
          <p>{{ tab === 'token' ? $t('assets.noTokens') : $t('assets.noPositions') }}</p>
          <p class="page-assets__state-sub">{{ keyword || hideSmall ? tr('assets.emptyFilterHint') : tr('assets.emptyHint') }}</p>
        </div>
        <div v-else class="page-assets__list">
          <asset-row
            v-for="t in rows"
            :key="t.key"
            :token="t"
            :mode="tab === 'token' ? 'token' : 'position'"
            :hidden="hideBalance"
            @select="onTokenSelect"
          />
        </div>
      </template>
    </van-pull-refresh>

    <van-action-sheet
      v-model:show="showChains"
      :title="$t('assets.selectNetwork')"
      :actions="chainActions"
      :cancel-text="$t('common.cancel')"
      close-on-click-action
      teleport="body"
      @select="onChainSelect"
    />
    <van-action-sheet
      v-model:show="showWallets"
      :title="$t('assets.selectWallet')"
      :actions="walletActions"
      :cancel-text="$t('common.cancel')"
      close-on-click-action
      teleport="body"
      @select="onWalletSelect"
    />
    <van-action-sheet
      v-model:show="showAccount"
      :actions="accountActions"
      :cancel-text="$t('common.cancel')"
      close-on-click-action
      teleport="body"
      @select="onAccountSelect"
    />
  </div>
</template>

<script>
import { ActionSheet, showConfirmDialog, showToast } from 'vant'
import AssetRow from '@/components/assets/AssetRow.vue'
import AssetsCurve from '@/components/assets/AssetsCurve.vue'
import { getBalances, getCurveRecords, getPositions, getWallets } from '@/api/assets'
import { buildTransferAssets, isPortfolioBaseToken, showPortfolioAsset } from '@/utils/transferAssets'
import { logout } from '@/api/auth'
import { getToken } from '@/utils/request'
import { clearUserProfile, loadUserProfile, userProfileState } from '@/utils/userProfile'
import { copyText } from '@/utils/clipboard'
import { chainIcon, chainLabel } from '@/utils/chain'
import { formatNumber, formatPercent, formatSignedUsd, shortAddress, trendOf } from '@/utils/format'
import avatarIcon from '@/assets/images/home/avatar_ac_dark.svg'
import chevronIcon from '@/assets/images/home/chevron_left.svg'
import copyIcon from '@/assets/images/home/copy.svg'

const DAY_MS = 24 * 3600 * 1000

const ACTIONS = [
  { key: 'send', icon: '<path d="M12 19V5M6 11l6-6 6 6"/>' },
  { key: 'receive', icon: '<path d="M12 5v14M6 13l6 6 6-6"/>' },
  { key: 'history', icon: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>' }
]

// Used only until these keys land in src/i18n/index.js; `$t` wins once they exist.
const FALLBACK = {
  zh: {
    'assets.loadFailed': '资产加载失败',
    'assets.emptyFilterHint': '换个筛选条件试试',
    'assets.emptyHint': '充值或买入代币后会显示在这里',
    'assets.addressCopied': '地址已复制',
    'assets.noAddress': '暂无地址',
    'assets.sessionExpired': '登录已失效，请重新登录'
  },
  en: {
    'assets.loadFailed': 'Failed to load assets',
    'assets.emptyFilterHint': 'Try a different filter',
    'assets.emptyHint': 'Deposit or buy tokens to see them here',
    'assets.addressCopied': 'Address copied',
    'assets.noAddress': 'No address',
    'assets.sessionExpired': 'Session expired, please sign in again'
  }
}

const emptyBook = () => ({ wallets: [], tokens: [] })

const num = (v) => {
  const n = Number(v)
  return isNaN(n) ? 0 : n
}

/**
 * Flatten `{ [group_id]: [walletChain, ...] }` into a flat token list.
 * Each token keeps its chain / wallet so rows can open /token/:chain/:address.
 */
function flatten(map) {
  const wallets = []
  const tokens = []
  Object.keys(map || {}).forEach((groupId) => {
    const entries = map[groupId] || []
    entries.forEach((w) => {
      wallets.push({
        id: w.id,
        group_id: w.group_id || groupId,
        name: w.name,
        chain: w.chain,
        address: w.address,
        total: num(w.total)
      })
      const assets = w.assets || []
      assets.forEach((a, i) => {
        tokens.push({
          ...a,
          chain: w.chain,
          group_id: w.group_id || groupId,
          wallet_name: w.name,
          wallet_address: w.address,
          key: `${w.chain}|${String(a.address || '').toLowerCase()}|${a.symbol}|${i}`
        })
      })
    })
  })
  return { wallets, tokens }
}

export default {
  name: 'Assets',
  components: { AssetRow, AssetsCurve, [ActionSheet.name]: ActionSheet },
  data() {
    return {
      avatarIcon,
      chevronIcon,
      copyIcon,
      avatarBroken: false,
      loggedIn: !!getToken(),
      tab: 'token',
      refreshing: false,
      loading: false,
      loaded: false,
      loadError: false,
      hideBalance: false,
      hideSmall: false,
      showSearch: false,
      keyword: '',
      showChart: false,
      showChains: false,
      showWallets: false,
      showAccount: false,
      chainFilter: '',
      groupFilter: '',
      walletList: [], // GET /wallet
      balances: emptyBook(),
      positions: emptyBook(),
      curve: []
    }
  },
  computed: {
    actions() {
      return ACTIONS.map((a) => ({ ...a, label: this.$t(`assets.${a.key}`) }))
    },
    tabs() {
      return [
        { key: 'token', label: this.$t('assets.tabTokens') },
        { key: 'position', label: this.$t('assets.tabPositions') }
      ]
    },
    accountActions() {
      const nextLang = this.$i18n.locale === 'zh' ? this.$t('common.enLabel') : this.$t('common.zhLabel')
      return [
        { name: `${this.$t('common.language')} · ${nextLang}`, value: 'language' },
        { name: this.$t('assets.logout'), value: 'logout', color: 'var(--down)' }
      ]
    },
    // wallets / tokens after group + chain filter
    scopedWallets() {
      return this.balances.wallets.filter((w) => this.inScope(w))
    },
    scopedTokens() {
      const src = this.tab === 'token' ? this.balances.tokens : this.positions.tokens
      return src.filter((t) => this.inScope(t))
    },
    rows() {
      const kw = this.keyword.toLowerCase()
      return this.scopedTokens
        .filter((t) => {
          if (this.tab === 'token') {
            if (!showPortfolioAsset(t)) return false
          } else if (t.is_hidden || !(num(t.amount) > 0)) {
            return false
          }
          if (kw && !`${t.symbol} ${t.name} ${t.address} ${t.chain}`.toLowerCase().includes(kw)) return false
          if (this.hideSmall && this.tab === 'token' && !isPortfolioBaseToken(t) && !(num(t.usd_amount) > 1)) return false
          if (this.hideSmall && this.tab !== 'token' && !(num(t.usd_amount) > 1)) return false
          return true
        })
        .sort((a, b) => num(b.usd_amount) - num(a.usd_amount))
    },
    totalUsd() {
      return this.scopedWallets.reduce((sum, w) => sum + w.total, 0)
    },
    totalParts() {
      const text = this.loggedIn && this.hideBalance ? '****' : `$${formatNumber(this.loggedIn ? this.totalUsd : 0, 2)}`
      const dot = text.indexOf('.')
      return dot < 0 ? { int: text, frac: '' } : { int: text.slice(0, dot), frac: text.slice(dot) }
    },
    // Flutter: (current total - first curve point). Curve is account-wide, so only valid without a chain/group filter.
    change() {
      if (this.chainFilter || this.groupFilter || !this.curve.length) return null
      const first = num(this.curve[0].amount)
      const usd = this.totalUsd - first
      const pct = first > 0 ? (usd / first) * 100 : this.totalUsd > 0 ? 100 : 0
      return { usd, pct }
    },
    changeTrend() {
      return this.change ? trendOf(this.change.usd) : 'flat'
    },
    changeText() {
      if (!this.change) return '--'
      return `${formatSignedUsd(this.change.usd)} (${formatPercent(this.change.pct)})`
    },
    canChart() {
      return !!this.change && this.curve.some((p) => num(p.amount) > 0)
    },
    currentWallet() {
      const list = this.walletList.length ? this.walletList : this.balances.wallets
      return list.find((w) => !this.groupFilter || String(w.group_id) === String(this.groupFilter)) || null
    },
    walletTitle() {
      if (!this.loggedIn) return this.$t('assets.notLoggedIn')
      return (this.currentWallet && this.currentWallet.name) || this.$t('assets.defaultWallet')
    },
    groups() {
      const seen = {}
      const list = this.walletList.length ? this.walletList : this.balances.wallets
      list.forEach((w) => {
        if (!seen[w.group_id]) seen[w.group_id] = { group_id: w.group_id, name: w.name, address: w.address }
      })
      return Object.values(seen)
    },
    chains() {
      const set = []
      this.balances.wallets.forEach((w) => w.chain && !set.includes(w.chain) && set.push(w.chain))
      return set
    },
    chainActions() {
      return [{ name: this.$t('assets.allNetworks'), value: '' }].concat(this.chains.map((c) => ({ name: chainLabel(c), value: c })))
    },
    walletActions() {
      return this.groups.map((g) => ({ name: `${g.name || this.$t('assets.defaultWallet')}  ${shortAddress(g.address)}`, value: g.group_id }))
    },
    userAvatar() {
      return this.loggedIn ? userProfileState.avatar : ''
    },
    showUserAvatar() {
      return !!this.userAvatar && !this.avatarBroken
    }
  },
  watch: {
    userAvatar() {
      this.avatarBroken = false
    }
  },
  created() {
    if (this.loggedIn) {
      this.load()
      loadUserProfile()
    }
  },
  activated() {
    // keep-alive safe: re-check login state when returning from /login
    this.syncLogin()
    if (this.loggedIn) loadUserProfile()
  },
  methods: {
    chainLogo: chainIcon,

    tr(key) {
      const v = this.$t(key)
      if (v !== key) return v
      return (FALLBACK[this.$i18n.locale] || FALLBACK.zh)[key] || key
    },

    inScope(item) {
      if (this.groupFilter && String(item.group_id) !== String(this.groupFilter)) return false
      if (this.chainFilter && item.chain !== this.chainFilter) return false
      return true
    },

    syncLogin() {
      const now = !!getToken()
      if (now !== this.loggedIn) {
        if (now) {
          this.load()
          loadUserProfile(true)
        } else {
          this.resetAccount()
        }
      }
    },

    resetAccount() {
      clearUserProfile()
      this.loggedIn = false
      this.loading = false
      this.loaded = false
      this.loadError = false
      this.showChart = false
      this.showSearch = false
      this.keyword = ''
      this.chainFilter = ''
      this.groupFilter = ''
      this.walletList = []
      this.balances = emptyBook()
      this.positions = emptyBook()
      this.curve = []
    },

    async load() {
      if (!getToken()) {
        this.loggedIn = false
        return
      }
      this.loggedIn = true
      this.loading = true
      this.loadError = false
      const silent = { silent: true }
      const end = Date.now()
      const [bal, pos, wal, cur] = await Promise.allSettled([
        getBalances(silent),
        getPositions(silent),
        getWallets(silent),
        getCurveRecords({ startTime: end - DAY_MS, endTime: end }, silent)
      ])
      const ok = (r) => r.status === 'fulfilled' && r.value && r.value.ok
      // token expired / invalid: request.js already cleared it
      if (!getToken()) {
        this.resetAccount()
        showToast(this.tr('assets.sessionExpired'))
        return
      }
      if (ok(bal)) {
        const flat = flatten(bal.value.data)
        try {
          const book = await buildTransferAssets(bal.value.data, ok(wal) ? wal.value.data : [])
          if (book.tokens.length) flat.tokens = book.tokens
        } catch (e) {
          // Keep the raw balance rows if native/stable seeding fails.
        }
        this.balances = flat
      } else this.loadError = true
      if (ok(pos)) this.positions = flatten(pos.value.data)
      if (ok(wal) && Array.isArray(wal.value.data)) this.walletList = wal.value.data
      this.curve = ok(cur) && Array.isArray(cur.value.data) ? cur.value.data : []
      this.loaded = true
      this.loading = false
    },

    async onRefresh() {
      await this.load()
      this.refreshing = false
    },

    goLogin() {
      this.$router.push({ path: '/login', query: { redirect: '/assets' } })
    },

    needLogin() {
      if (this.loggedIn) return false
      showToast(this.$t('common.loginFirst'))
      return true
    },

    onAvatar() {
      if (!this.loggedIn) return this.goLogin()
      this.showAccount = true
    },

    onAccountSelect(item) {
      if (item.value === 'language') this.$toggleLocale()
      else if (item.value === 'logout') this.onLogout()
    },

    async onLogout() {
      try {
        await showConfirmDialog({
          message: this.$t('assets.logoutConfirm'),
          confirmButtonText: this.$t('assets.logout'),
          cancelButtonText: this.$t('common.cancel')
        })
      } catch (e) {
        return // cancelled
      }
      await logout()
      this.resetAccount()
      showToast(this.$t('assets.loggedOut'))
    },

    onWalletSwitch() {
      if (!this.loggedIn) return this.goLogin()
      if (!this.groups.length) return showToast(this.$t('common.noData'))
      this.showWallets = true // stub: single wallet group today, selection only filters locally
    },

    onWalletSelect(item) {
      this.groupFilter = this.groups.length > 1 ? item.value : ''
    },

    onChainSelect(item) {
      this.chainFilter = item.value
    },

    async onCopy() {
      const w = this.currentWallet
      const addr = this.chainFilter
        ? (this.scopedWallets[0] || {}).address
        : (w && w.address) || ''
      showToast((await copyText(addr)) ? this.tr('assets.addressCopied') : this.tr('assets.noAddress'))
    },

    onAction(a) {
      if (this.needLogin()) return
      const routes = { send: '/send', receive: '/receive', history: '/history' }
      if (routes[a.key]) this.$router.push(routes[a.key])
    },

    toggleSearch() {
      this.showSearch = !this.showSearch
      if (!this.showSearch) this.keyword = ''
    },

    onTokenSelect(row) {
      if (!row.chain || !row.address) return showToast(this.$t('home.missingToken'))
      this.$router.push(`/token/${encodeURIComponent(row.chain)}/${encodeURIComponent(row.address)}`)
    }
  }
}
</script>

<style lang="scss" scoped>
.page-assets {
  min-height: 100vh;
  background: var(--bg);
  color: var(--text-primary);

  // keep the sticky-friendly behaviour used on Home
  &__refresh.van-pull-refresh {
    overflow: visible;
    min-height: 100vh;
  }

  &__top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 96px;
    padding: 0 32px;
  }
  &__avatar {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 64px;
    height: 64px;
    border-radius: 50%;
    background: var(--bg-card);
    img {
      width: 32px;
    }
    img.page-assets__avatar-img {
      width: 100%;
      height: 100%;
      border-radius: 50%;
      object-fit: cover;
    }
    &.is-online::after {
      content: '';
      position: absolute;
      right: 0;
      bottom: 0;
      width: 16px;
      height: 16px;
      border: 3px solid var(--bg);
      border-radius: 50%;
      background: var(--accent);
    }
    &:active {
      background: var(--bg-elevated);
    }
  }
  &__net {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 68px;
    height: 68px;
    border-radius: 50%;
    background: var(--bg-card);
    color: var(--text-primary);
    svg {
      width: 40px;
      height: 40px;
    }
    img {
      width: 44px;
      height: 44px;
      border-radius: 50%;
    }
  }

  &__head {
    padding: 32px 32px 0;
  }
  &__wallet-row {
    display: flex;
    align-items: center;
    height: 48px;
  }
  &__wallet {
    display: flex;
    align-items: center;
    min-width: 0;
  }
  &__wallet-name {
    overflow: hidden;
    font-size: 28px;
    font-weight: 500;
    line-height: 40px;
    color: var(--text-secondary);
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  &__chevron {
    width: 24px;
    height: 24px;
    margin-left: 12px;
    transform: rotate(270deg);
  }
  &__eye {
    width: 36px;
    height: 36px;
    margin-left: 16px;
    color: var(--text-tertiary);
  }
  &__copy {
    width: 32px;
    height: 32px;
    margin-left: auto;
    padding: 8px 0 8px 8px;
    box-sizing: content-box;
  }

  &__total {
    margin-top: 16px;
    overflow: hidden;
    font-weight: 600;
    line-height: 88px;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  &__int {
    font-size: 72px;
  }
  &__frac {
    font-size: 44px;
  }

  &__change {
    display: flex;
    align-items: center;
    margin-top: 4px;
    font-size: 24px;
    line-height: 36px;
    &-val.up {
      color: var(--up);
    }
    &-val.down {
      color: var(--down);
    }
    &-val.flat {
      color: var(--text-secondary);
    }
    &-label {
      margin-left: 16px;
      color: var(--text-tertiary);
    }
    &-hint {
      color: var(--text-tertiary);
    }
    &-arrow {
      width: 24px;
      height: 24px;
      margin-left: 8px;
      transform: rotate(270deg);
      transition: transform 0.2s;
      &.is-open {
        transform: rotate(90deg);
      }
    }
  }
  &__curve {
    margin-top: 16px;
  }

  &__actions {
    display: flex;
    justify-content: space-between;
    padding: 40px 64px 32px;
  }
  &__action {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 160px;
  }
  &__action-ball {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 88px;
    height: 88px;
    border-radius: 50%;
    background: var(--bg-card);
    color: var(--accent);
    svg {
      width: 40px;
      height: 40px;
    }
  }
  &__action:active &__action-ball {
    background: var(--bg-elevated);
  }
  &__action-label {
    margin-top: 12px;
    font-size: 24px;
    line-height: 32px;
    color: var(--text-primary);
  }

  &__guest {
    padding: 8px 32px 0;
  }
  &__guest-card {
    padding: 40px 32px;
    border-radius: 24px;
    background: rgba(3, 195, 118, 0.08);
  }
  &__guest-title {
    font-size: 30px;
    font-weight: 600;
    line-height: 42px;
  }
  &__guest-desc {
    margin-top: 8px;
    font-size: 24px;
    line-height: 36px;
    color: var(--text-secondary);
  }
  &__cta {
    display: block;
    width: 100%;
    height: 88px;
    margin-top: 32px;
    border: 0;
    border-radius: 44px;
    background: var(--accent);
    font-size: 28px;
    font-weight: 600;
    color: #000;
    &:active {
      background: var(--accent-pressed);
    }
  }

  &__tabs-wrap {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 32px 0;
  }
  &__tabs {
    display: flex;
  }
  &__tab {
    position: relative;
    margin-right: 48px;
    padding-bottom: 16px;
    font-size: 32px;
    font-weight: 500;
    line-height: 44px;
    color: var(--text-tertiary);
    &.is-active {
      font-weight: 600;
      color: var(--text-primary);
    }
    i {
      position: absolute;
      left: 50%;
      bottom: 0;
      width: 32px;
      height: 6px;
      margin-left: -16px;
      border-radius: 3px;
      background: var(--accent);
    }
  }
  &__search {
    width: 40px;
    height: 40px;
    margin-bottom: 12px;
    color: var(--text-secondary);
  }
  &__searchbar {
    padding: 8px 32px 0;
    input {
      width: 100%;
      height: 68px;
      padding: 0 24px;
      border: 0;
      border-radius: 16px;
      outline: 0;
      background: var(--bg-card);
      font-size: 26px;
      color: var(--text-primary);
      &::placeholder {
        color: var(--text-tertiary);
      }
    }
  }

  &__filter {
    display: flex;
    align-items: center;
    padding: 24px 32px 8px;
    font-size: 24px;
    line-height: 32px;
    color: var(--text-tertiary);
  }
  &__check {
    position: relative;
    width: 32px;
    height: 32px;
    margin-right: 12px;
    border: 2px solid var(--text-tertiary);
    border-radius: 8px;
    box-sizing: border-box;
    &.is-on {
      border-color: var(--accent);
      background: var(--accent);
      &::after {
        content: '';
        position: absolute;
        left: 9px;
        top: 3px;
        width: 8px;
        height: 15px;
        border: solid #000;
        border-width: 0 3px 3px 0;
        transform: rotate(45deg);
      }
    }
  }

  &__state {
    padding: 120px 32px;
    text-align: center;
    font-size: 28px;
    color: var(--text-secondary);
    &-sub {
      margin-top: 12px;
      font-size: 24px;
      color: var(--text-tertiary);
    }
  }
  &__retry {
    margin-top: 24px;
    height: 72px;
    padding: 0 48px;
    border: 0;
    border-radius: 36px;
    background: var(--bg-elevated);
    font-size: 26px;
    color: var(--text-primary);
  }
}
</style>
