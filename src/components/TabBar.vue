<template>
  <nav class="app-tabbar" role="tablist">
    <div
      v-for="t in tabs"
      :key="t.to"
      class="app-tabbar__item"
      :class="{ 'is-active': isActive(t) }"
      role="tab"
      :aria-selected="isActive(t)"
      @click="go(t)"
    >
      <span class="app-tabbar__icon">
        <img :src="isActive(t) ? t.iconOn : t.iconOff" alt="" />
      </span>
      <span class="app-tabbar__label">{{ t.label }}</span>
    </div>
  </nav>
</template>

<script>
import homeOn from '@/assets/images/nav/home_selected.svg'
import homeOff from '@/assets/images/nav/home_unselected.svg'
import signalOn from '@/assets/images/nav/signal_selected.svg'
import signalOff from '@/assets/images/nav/signal_unselected.svg'
import tradeOn from '@/assets/images/nav/trade_selected.svg'
import tradeOff from '@/assets/images/nav/trade_unselected.svg'
import walletOn from '@/assets/images/nav/wallet_selected.svg'
import walletOff from '@/assets/images/nav/wallet_unselected.svg'

/** Floating capsule bottom bar; mirrors Flutter AppBottomBar (docs/flutter-home-ui-spec.md §1). */
export default {
  name: 'TabBar',
  computed: {
    tabs() {
      return [
        { label: this.$t('tab.home'), to: '/', iconOn: homeOn, iconOff: homeOff },
        { label: this.$t('tab.signal'), to: '/signal', iconOn: signalOn, iconOff: signalOff },
        { label: this.$t('tab.trade'), to: '/trade', iconOn: tradeOn, iconOff: tradeOff },
        { label: this.$t('tab.assets'), to: '/assets', iconOn: walletOn, iconOff: walletOff }
      ]
    }
  },
  methods: {
    isActive(tab) {
      const path = this.$route.path
      return tab.to === '/' ? path === '/' : path === tab.to || path.startsWith(`${tab.to}/`)
    },
    go(tab) {
      if (!this.isActive(tab)) this.$router.replace(tab.to)
    }
  }
}
</script>

<style lang="scss" scoped>
.app-tabbar {
  position: fixed;
  right: 32px;
  bottom: var(--safe-bottom);
  left: 32px;
  z-index: 100;
  display: flex;
  align-items: center;
  box-sizing: border-box;
  height: 100px;
  padding: 0 48px;
  border: 1px solid #333333;
  border-radius: 999px;
  background: rgba(30, 30, 30, 0.8);
  box-shadow: 0 12px 60px 10px rgba(71, 85, 105, 0.1);
  backdrop-filter: blur(5px);
  -webkit-backdrop-filter: blur(5px);

  &__item {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-width: 0;
    color: var(--text-tertiary);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;

    &.is-active {
      color: var(--text-primary);
      .app-tabbar__label {
        font-weight: 500;
      }
    }
  }
  &__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
  }
  &__label {
    margin-top: 8px;
    font-size: 20px;
    font-weight: 400;
    line-height: 28px;
    white-space: nowrap;
  }
}
</style>
