<template>
  <header class="sig-bar">
    <button class="sig-bar__back" type="button" :aria-label="$t('common.back')" @click="onBack">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M15 18l-6-6 6-6" />
      </svg>
    </button>
    <h1 class="sig-bar__title">
      <slot>{{ title }}</slot>
    </h1>
    <div class="sig-bar__side">
      <slot name="side" />
    </div>
  </header>
</template>

<script>
export default {
  name: 'SignalPageBar',
  props: {
    title: { type: String, default: '' }
  },
  methods: {
    onBack() {
      if (window.history.length > 1) this.$router.back()
      else this.$router.replace('/signal')
    }
  }
}
</script>

<style lang="scss" scoped>
.sig-bar {
  display: grid;
  grid-template-columns: 64px 1fr 64px;
  align-items: center;
  height: 96px;
  padding: 0 16px;
  &__back {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 64px;
    height: 64px;
    color: var(--text-primary);
    svg {
      width: 44px;
      height: 44px;
    }
    &:active {
      background: var(--bg-card);
      border-radius: 50%;
    }
  }
  &__title {
    min-width: 0;
    overflow: hidden;
    font-size: 32px;
    font-weight: 600;
    line-height: 44px;
    color: var(--text-primary);
    text-align: center;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__side {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    min-width: 64px;
  }
}
</style>
