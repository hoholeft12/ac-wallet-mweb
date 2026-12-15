<template>
  <div class="page-follows">
    <signal-page-bar :title="$t('signal.follows')" />
    <signal-chain-chips :model-value="chain" @update:model-value="chain = $event" />

    <section v-if="!loggedIn" class="page-follows__guest">
      <p>{{ $t('signal.followsLogin') }}</p>
      <button type="button" @click="goLogin">{{ $t('trade.loginAction') }}</button>
    </section>

    <van-pull-refresh
      v-else
      v-model="refreshing"
      class="page-follows__refresh"
      :success-text="$t('common.refreshSuccess')"
      @refresh="onRefresh"
    >
      <div v-if="loading && !items.length" class="page-follows__state">{{ $t('common.loading') }}</div>
      <div v-else-if="error && !items.length" class="page-follows__state">
        <p>{{ $t('home.loadFailed') }}</p>
        <button type="button" @click="load">{{ $t('common.retry') }}</button>
      </div>
      <div v-else-if="!visible.length" class="page-follows__state">
        <p>{{ $t('signal.followsEmpty') }}</p>
        <span>{{ $t('signal.followsEmptyHint') }}</span>
      </div>
      <div v-else class="page-follows__list">
        <article v-for="item in visible" :key="`${item.chain}:${item.address}`" class="follow-card">
          <button type="button" class="follow-card__main" @click="open(item)">
            <img v-if="avatarOf(item)" :src="avatarOf(item)" alt="" @error="hideImg" />
            <i v-else>{{ letter(item) }}</i>
            <span>
              <b>{{ titleOf(item) }}</b>
              <em>{{ pnlOf(item) }}</em>
            </span>
          </button>
          <button class="follow-card__chip" type="button" :disabled="item.busy" @click="unfollow(item)">
            {{ $t('signal.following') }}
          </button>
        </article>
      </div>
    </van-pull-refresh>
  </div>
</template>

<script>
import { showToast } from 'vant'
import SignalChainChips from '@/components/signal/SignalChainChips.vue'
import SignalPageBar from '@/components/signal/SignalPageBar.vue'
import { getSmartMoneyFollows, unfollowSmartMoney } from '@/api/signal'
import { getToken } from '@/utils/request'
import { SMART_MONEY_DEFAULT_CHAIN, apiAddress, asList, maskedAddress, signedCompactUsd } from '@/utils/signal'

export default {
  name: 'SmartMoneyFollowsPage',
  components: { SignalChainChips, SignalPageBar },
  data() {
    return {
      chain: SMART_MONEY_DEFAULT_CHAIN,
      loggedIn: !!getToken(),
      items: [],
      loading: false,
      refreshing: false,
      error: false
    }
  },
  computed: {
    visible() {
      const chain = this.chain.toLowerCase()
      return this.items.filter((item) => String(item.chain || '').toLowerCase() === chain)
    }
  },
  mounted() {
    if (this.loggedIn) this.load()
  },
  activated() {
    const now = !!getToken()
    this.loggedIn = now
    if (now) this.load()
  },
  methods: {
    goLogin() {
      this.$router.push({ path: '/login', query: { redirect: this.$route.fullPath } })
    },
    async onRefresh() {
      this.refreshing = true
      try {
        await this.load()
      } finally {
        this.refreshing = false
      }
    },
    async load() {
      this.loggedIn = !!getToken()
      if (!this.loggedIn) return
      this.loading = this.items.length === 0
      this.error = false
      try {
        const res = await getSmartMoneyFollows({ silent: true })
        if (!res || !res.ok) throw new Error('load failed')
        this.items = asList(res.data).map((item) => ({ ...item, busy: false }))
      } catch (e) {
        if (!getToken()) this.loggedIn = false
        else if (!this.items.length) this.error = true
      } finally {
        this.loading = false
      }
    },
    avatarOf(item) {
      return item.avatar || item.trader_avatar || ''
    },
    letter(item) {
      const addr = String(item.address || '').trim()
      return addr ? addr[0] : '?'
    },
    titleOf(item) {
      return (item.note || '').trim() || (item.name || '').trim() || maskedAddress(item.address) || '--'
    },
    pnlOf(item) {
      if (item.pnl_30d === undefined || item.pnl_30d === null || item.pnl_30d === '') return '--'
      return signedCompactUsd(item.pnl_30d)
    },
    open(item) {
      this.$router.push({
        path: `/signal/smart-money/${encodeURIComponent(item.chain)}/${encodeURIComponent(apiAddress(item.address))}`,
        query: this.titleOf(item) && this.titleOf(item) !== maskedAddress(item.address) ? { name: this.titleOf(item) } : {}
      })
    },
    async unfollow(item) {
      if (item.busy) return
      const prev = this.items.slice()
      item.busy = true
      this.items = this.items.filter((row) => row !== item)
      try {
        const res = await unfollowSmartMoney(
          { chain: item.chain, address: apiAddress(item.address) },
          { silent: true }
        )
        if (!res || res.ok === false) throw new Error('unfollow failed')
      } catch (e) {
        item.busy = false
        this.items = prev
        showToast(this.$t('signal.actionFailed'))
      }
    },
    hideImg(e) {
      e.target.style.display = 'none'
    }
  }
}
</script>

<style lang="scss" scoped>
.page-follows {
  min-height: 100vh;
  padding-top: var(--safe-top);
  background: var(--bg);
  &__refresh.van-pull-refresh {
    min-height: calc(100vh - 176px - var(--safe-top));
    overflow: visible;
  }
  &__guest,
  &__state {
    padding: 160px 48px;
    text-align: center;
    p, span {
      font-size: 28px;
      color: var(--text-tertiary);
    }
    span {
      display: block;
      margin-top: 12px;
      font-size: 24px;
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
  &__list {
    display: flex;
    flex-direction: column;
    gap: 20px;
    padding: 8px 32px 32px;
  }
}

.follow-card {
  display: flex;
  align-items: center;
  padding: 24px;
  background: var(--bg-card);
  border-radius: 32px;
  &__main {
    display: flex;
    flex: 1;
    align-items: center;
    min-width: 0;
    text-align: left;
    img, i {
      flex-shrink: 0;
      width: 72px;
      height: 72px;
      margin-right: 16px;
      border-radius: 50%;
    }
    img {
      object-fit: cover;
      background: var(--bg-elevated);
    }
    i {
      display: flex;
      align-items: center;
      justify-content: center;
      font-style: normal;
      background: var(--bg-elevated);
    }
    span {
      min-width: 0;
    }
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
  }
  &__chip {
    flex-shrink: 0;
    height: 56px;
    margin-left: 12px;
    padding: 0 20px;
    font-size: 24px;
    color: var(--text-tertiary);
    background: var(--bg);
    border-radius: 999px;
  }
}
</style>
