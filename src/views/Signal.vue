<template>
  <div class="page-signal">
    <!-- section tabs: 市场 | 扫链 (Flutter AppSectionTabs plain) -->
    <nav class="page-signal__tabs">
      <div
        v-for="(s, i) in sections"
        :key="s.key"
        class="page-signal__tab"
        :class="{ 'is-active': i === section }"
        @click="select(i)"
      >
        {{ s.label }}
      </div>
    </nav>

    <!-- opened sections stay mounted (scan filters / lists survive switching) -->
    <signal-market-panel v-if="built.includes(0)" v-show="section === 0" @token="openToken" />
    <scan-chain-panel
      v-if="built.includes(1)"
      v-show="section === 1"
      :active="section === 1"
      @token="openToken"
      @trade="quickTrade"
    />
  </div>
</template>

<script>
import SignalMarketPanel from '@/components/signal/SignalMarketPanel.vue'
import ScanChainPanel from '@/components/signal/ScanChainPanel.vue'

const SECTIONS = [
  { key: 'market', labelKey: 'signal.market' },
  { key: 'scan', labelKey: 'signal.scan' }
]
const DEFAULT_SECTION = 1

const indexFromQuery = (q) => {
  const i = SECTIONS.findIndex((s) => s.key === q)
  return i >= 0 ? i : DEFAULT_SECTION
}

export default {
  name: 'Signal',
  components: { SignalMarketPanel, ScanChainPanel },
  data() {
    const section = indexFromQuery(this.$route.query.section)
    return { section, built: [section] }
  },
  computed: {
    sections() {
      return SECTIONS.map((s) => ({ key: s.key, label: this.$t(s.labelKey) }))
    }
  },
  watch: {
    // e.g. home "扫链" quick nav can deep-link with ?section=scan
    '$route.query.section'(v) {
      if (v) this.select(indexFromQuery(v), false)
    }
  },
  methods: {
    select(i, syncRoute = true) {
      this.section = i
      if (!this.built.includes(i)) this.built.push(i)
      if (syncRoute) {
        this.$router.replace({ query: { ...this.$route.query, section: SECTIONS[i].key } })
      }
    },
    openToken(token, side) {
      if (!token || !token.chain || !token.address) return
      if (side) {
        this.$router.push({ path: '/trade', query: { chain: token.chain, address: token.address, side } })
        return
      }
      this.$router.push(`/token/${encodeURIComponent(token.chain)}/${encodeURIComponent(token.address)}`)
    },
    quickTrade(token) {
      this.openToken(token, 'buy')
    }
  }
}
</script>

<style lang="scss" scoped>
.page-signal {
  min-height: 100vh;
  background: var(--bg);

  &__tabs {
    position: sticky;
    top: 0;
    z-index: 20;
    box-sizing: content-box;
    display: flex;
    align-items: center;
    gap: 48px;
    height: 96px;
    padding: var(--safe-top) 32px 0;
    background: var(--bg);
  }
  &__tab {
    font-size: 32px;
    font-weight: 500;
    color: var(--text-tertiary);
    &.is-active {
      font-weight: 600;
      color: var(--text-primary);
    }
  }
}
</style>
