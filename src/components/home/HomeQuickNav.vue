<template>
  <section class="home-nav" :class="{ 'is-full': items.length >= 5 || showSkeleton }">
    <template v-if="showSkeleton">
      <div v-for="i in 5" :key="i" class="home-nav__item">
        <div class="home-nav__icon home-nav__skeleton" />
        <div class="home-nav__label-skeleton home-nav__skeleton" />
      </div>
    </template>
    <div v-for="nav in items" v-else :key="nav.titleCn + nav.sortOrder" class="home-nav__item" @click="$emit('select', nav)">
      <div class="home-nav__icon">
        <img v-if="nav.iconUrlDark || nav.iconUrlLight" :src="nav.iconUrlDark || nav.iconUrlLight" alt="" />
      </div>
      <div class="home-nav__label">{{ nav.titleCn || nav.titleEn }}</div>
    </div>
  </section>
</template>

<script>
const isMore = (nav) => {
  const title = `${nav.titleCn || ''}|${nav.titleEn || ''}`.toLowerCase()
  const target = String(nav.targetUrl || '').toLowerCase()
  return nav.titleCn === '更多' || title.includes('more') || target.includes('more')
}

export default {
  name: 'HomeQuickNav',
  props: {
    navs: { type: Array, default: () => [] },
    loading: { type: Boolean, default: false }
  },
  emits: ['select'],
  computed: {
    items() {
      return this.navs
        .filter((nav) => nav && nav.enable !== false && !isMore(nav))
        .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
        .slice(0, 5)
    },
    showSkeleton() {
      return this.loading && !this.items.length
    }
  }
}
</script>

<style lang="scss" scoped>
.home-nav {
  display: flex;
  gap: 40px;
  padding: 0 32px;

  &.is-full {
    justify-content: space-between;
    gap: 0;
  }

  &__item {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 88px;
  }
  &__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 88px;
    height: 88px;
    border-radius: 16px;
    background: var(--bg-card);
    img {
      width: 48px;
      height: 48px;
      object-fit: contain;
    }
  }
  &__label {
    width: 120px;
    margin-top: 12px;
    overflow: hidden;
    font-size: 20px;
    line-height: 1.4;
    color: var(--text-primary);
    text-align: center;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  &__label-skeleton {
    width: 72px;
    height: 20px;
    margin-top: 12px;
    border-radius: 8px;
  }
  &__skeleton {
    background: var(--bg-card);
    animation: home-pulse 0.9s ease-in-out infinite alternate;
  }
}

@keyframes home-pulse {
  from { opacity: 0.45; }
  to { opacity: 1; }
}
</style>
