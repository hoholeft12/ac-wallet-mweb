<template>
  <div class="main-layout">
    <div class="main-layout__content" :class="{ 'has-tabbar': showTabBar }">
      <router-view v-slot="{ Component }">
        <keep-alive :include="cachedTabs">
          <component :is="Component" />
        </keep-alive>
      </router-view>
    </div>
    <tab-bar v-if="showTabBar" />
  </div>
</template>

<script>
import TabBar from '@/components/TabBar.vue'

export default {
  name: 'MainLayout',
  components: { TabBar },
  data() {
    // Keep tab pages mounted so WS / lists / activated hooks stay alive across tab switches.
    return { cachedTabs: ['Home', 'Signal', 'Trade', 'Assets'] }
  },
  computed: {
    // routes can opt out of the bottom bar via meta.hideTabBar
    showTabBar() {
      return !this.$route.meta.hideTabBar
    }
  }
}
</script>

<style lang="scss" scoped>
.main-layout {
  min-height: 100vh;
  background: var(--bg);
  &__content {
    min-height: 100vh;
    &.has-tabbar {
      padding-bottom: calc(var(--tabbar-height) + var(--safe-bottom));
    }
  }
}
</style>
