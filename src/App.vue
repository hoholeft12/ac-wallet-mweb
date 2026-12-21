<template>
  <van-config-provider theme="dark" class="app-root">
    <router-view />
    <open-in-app-pill />
    <profile-hub />
  </van-config-provider>
</template>

<script>
import OpenInAppPill from '@/components/OpenInAppPill.vue'
import ProfileHub from '@/components/profile/ProfileHub.vue'
import { ensureTradePush } from '@/utils/tradePush'

export default {
  name: 'App',
  components: { OpenInAppPill, ProfileHub },
  created() {
    ensureTradePush()
  }
}
</script>

<style lang="scss">
@import '@/assets/style/variables.scss';

html, body, #app, .app-root {
  min-height: 100vh;
  background: var(--bg);
  color: var(--text-primary);
}
html, body {
  overscroll-behavior: none;
  -webkit-touch-callout: none;
}
:root:root {
  --van-toast-font-size: 28px;
  --van-toast-line-height: 40px;
}
</style>
