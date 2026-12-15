<template>
  <div class="page-home">
    <home-top-bar
      :avatar-url="userAvatar"
      @avatar="onAvatar"
      @search="$router.push('/search')"
      @wallet="$router.push('/assets')"
    />

    <van-pull-refresh
      v-model="refreshing"
      class="page-home__refresh"
      :success-text="$t('common.refreshSuccess')"
      :loading-text="$t('common.loading')"
      @refresh="onRefresh"
    >
      <home-banner v-if="banners.length" class="page-home__banner" :list="banners" @select="onBannerSelect" />

      <home-scan-cards class="page-home__block" :summary="summary" @scan="goScan" @token="goTrade" />

      <home-board-panel ref="board" class="page-home__block" :sticky-top="110" @token="goTrade" />
    </van-pull-refresh>

    <home-popups-host />
  </div>
</template>

<script>
import { showToast } from 'vant'
import HomeTopBar from '@/components/home/HomeTopBar.vue'
import HomeBanner from '@/components/home/HomeBanner.vue'
import HomeScanCards from '@/components/home/HomeScanCards.vue'
import HomeBoardPanel from '@/components/home/HomeBoardPanel.vue'
import HomePopupsHost from '@/components/home/HomePopupsHost.vue'
import { getBanners, getMemeSummary } from '@/api/home'
import { openProfileHub } from '@/utils/profileHub'
import { getToken } from '@/utils/request'
import { loadUserProfile, userProfileState } from '@/utils/userProfile'

const BANNER_THEME = 'dark'

export default {
  name: 'Home',
  components: {
    HomeTopBar,
    HomeBanner,
    HomeScanCards,
    HomeBoardPanel,
    HomePopupsHost
  },
  data() {
    return {
      refreshing: false,
      /** Alive dark banners in every language; HomeBanner picks the current locale. */
      banners: [],
      summary: null
    }
  },
  computed: {
    userAvatar() {
      return getToken() ? userProfileState.avatar : ''
    }
  },
  created() {
    this.loadBanners()
    this.loadSummary()
    loadUserProfile()
  },
  activated() {
    loadUserProfile()
  },
  methods: {
    async loadBanners() {
      try {
        const res = await getBanners(undefined, { silent: true })
        if (!res || !res.ok || !Array.isArray(res.data)) return
        const now = Date.now()
        this.banners = res.data.filter(
          (b) => b && b.img && b.category === BANNER_THEME && (!b.end_at || Date.parse(b.end_at) > now)
        )
      } catch (e) {
        // keep previous banners
      }
    },

    async loadSummary() {
      try {
        const res = await getMemeSummary(undefined, { silent: true })
        if (res && res.ok && res.data) this.summary = res.data
      } catch (e) {
        // keep previous summary
      }
    },

    async onRefresh() {
      const board = this.$refs.board
      await Promise.allSettled([
        this.loadBanners(),
        this.loadSummary(),
        loadUserProfile(true),
        board ? board.refresh() : Promise.resolve()
      ])
      this.refreshing = false
    },

    onAvatar() {
      openProfileHub()
    },

    onBannerSelect(banner) {
      if (banner.url_type === 'link' && banner.url) {
        window.open(banner.url, '_blank')
      }
    },

    goScan() {
      this.$router.push('/signal?section=scan')
    },

    goTrade(token) {
      if (!token || !token.chain || !token.address) return showToast(this.$t('home.missingToken'))
      this.$router.push(`/token/${encodeURIComponent(token.chain)}/${encodeURIComponent(token.address)}`)
    }
  }
}
</script>

<style lang="scss" scoped>
.page-home {
  min-height: 100vh;
  background: var(--bg);

  // van-pull-refresh defaults to overflow:hidden, which would break the sticky board bar.
  &__refresh.van-pull-refresh {
    overflow: visible;
  }
  &__banner {
    margin-top: 8px;
  }
  &__block {
    margin-top: 32px;
  }
}
</style>
