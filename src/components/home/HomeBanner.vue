<template>
  <section v-if="items.length" class="home-banner">
    <van-swipe
      :key="lang"
      class="home-banner__swipe"
      :autoplay="5000"
      :duration="800"
      :loop="items.length > 1"
      :touchable="items.length > 1"
      :show-indicators="false"
      @change="current = $event"
    >
      <van-swipe-item v-for="(item, i) in items" :key="item.img + i" @click="$emit('select', item)">
        <img class="home-banner__img" :src="item.img" alt="" />
      </van-swipe-item>
    </van-swipe>
    <div v-if="items.length > 1" class="home-banner__dots">
      <i v-for="(item, i) in items" :key="i" class="home-banner__dot" :class="{ 'is-active': i === current }" />
    </div>
  </section>
</template>

<script>
export default {
  name: 'HomeBanner',
  props: {
    /** Alive dark-theme banners, all languages; language filtering happens here. */
    list: { type: Array, default: () => [] }
  },
  emits: ['select'],
  data() {
    return { current: 0 }
  },
  computed: {
    lang() {
      return this.$i18n.locale === 'en' ? 'en' : 'cn'
    },
    items() {
      const byLang = this.list.filter((b) => b.language === this.lang)
      return (byLang.length ? byLang : this.list).slice().sort((a, b) => (a.sort || 0) - (b.sort || 0))
    }
  },
  watch: {
    list() {
      this.current = 0
    },
    '$i18n.locale'() {
      this.current = 0
    }
  }
}
</script>

<style lang="scss" scoped>
.home-banner {
  position: relative;
  margin: 0 32px;
  border-radius: 24px;
  background: var(--bg-card);
  overflow: hidden;
  transform: translateZ(0);

  &__swipe {
    height: 168px;
    background: var(--bg-card);
  }
  &__img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center;
  }
  &__dots {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 16px;
    display: flex;
    justify-content: center;
    gap: 10px;
    pointer-events: none;
  }
  &__dot {
    width: 16px;
    height: 8px;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.35);
    transition: width 0.2s;
    &.is-active {
      width: 16px;
      background: var(--accent);
    }
  }
}
</style>
