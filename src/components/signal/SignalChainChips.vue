<template>
  <div class="sig-chains">
    <button
      v-for="c in chains"
      :key="c"
      type="button"
      class="sig-chains__chip"
      :class="{ 'is-active': c === modelValue }"
      @click="onSelect(c)"
    >
      <img v-if="icon(c)" class="sig-chains__icon" :src="icon(c)" alt="" />
      <span>{{ label(c) }}</span>
    </button>
  </div>
</template>

<script>
import { chainIcon, chainLabel } from '@/utils/chain'
import { SIGNAL_CHAINS } from '@/utils/signal'

export default {
  name: 'SignalChainChips',
  props: {
    modelValue: { type: String, default: '' },
    chains: { type: Array, default: () => SIGNAL_CHAINS }
  },
  emits: ['update:modelValue'],
  methods: {
    icon: chainIcon,
    label: chainLabel,
    onSelect(chain) {
      if (chain !== this.modelValue) this.$emit('update:modelValue', chain)
    }
  }
}
</script>

<style lang="scss" scoped>
.sig-chains {
  display: flex;
  gap: 16px;
  padding: 8px 32px 16px;
  overflow-x: auto;
  scrollbar-width: none;
  &::-webkit-scrollbar {
    display: none;
  }
  &__chip {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    height: 56px;
    padding: 0 20px;
    font-size: 24px;
    font-weight: 500;
    color: var(--text-tertiary);
    background: var(--bg-elevated);
    border-radius: 999px;
    &.is-active {
      color: #fff;
      background: var(--accent);
    }
  }
  &__icon {
    width: 28px;
    height: 28px;
    margin-right: 8px;
    border-radius: 50%;
    object-fit: cover;
  }
}
</style>
