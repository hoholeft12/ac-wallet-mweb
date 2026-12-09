<template>
  <div class="home-search" @click="$emit('click')">
    <div class="home-search__bar">
      <img class="home-search__icon" :src="searchIcon" alt="" />
      <span class="home-search__placeholder">{{ placeholder }}</span>
    </div>
  </div>
</template>

<script>
import searchIcon from '@/assets/images/home/search.svg'

export default {
  name: 'HomeSearchBar',
  props: {
    placeholder: { type: String, default: '搜索代币' }
  },
  emits: ['click'],
  data() {
    return { searchIcon }
  }
}
</script>

<style lang="scss" scoped>
.home-search {
  padding: 14px 32px;

  &__bar {
    display: flex;
    align-items: center;
    height: 68px;
    padding: 0 24px;
    border-radius: 999px;
    background: var(--bg-card);
  }
  &__icon {
    width: 40px;
    height: 40px;
    margin-right: 12px;
  }
  &__placeholder {
    font-size: 28px;
    line-height: 40px;
    color: var(--text-tertiary);
  }
}
</style>
