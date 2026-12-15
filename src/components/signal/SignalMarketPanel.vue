<template>
  <section class="market">
    <div class="market__entries">
      <div v-for="e in entries" :key="e.key" class="market__entry" @click="onEntry(e)">
        <img class="market__entry-icon" :src="e.icon" alt="" />
        <span class="market__entry-label">{{ e.label }}</span>
      </div>
    </div>

    <home-board-panel ref="board" :sticky-top="96" @token="$emit('token', $event)" />
  </section>
</template>

<script>
import HomeBoardPanel from '@/components/home/HomeBoardPanel.vue'
import iconResonance from '@/assets/images/signal/entry_signal_dark.svg'
import iconSmart from '@/assets/images/signal/entry_smart_money_dark.svg'
import iconStock from '@/assets/images/signal/entry_us_stock_dark.svg'

export default {
  name: 'SignalMarketPanel',
  components: { HomeBoardPanel },
  emits: ['token'],
  computed: {
    entries() {
      return [
        { key: 'resonance', label: this.$t('signal.resonance'), icon: iconResonance },
        { key: 'smart', label: this.$t('signal.smartMoney'), icon: iconSmart },
        { key: 'stock', label: this.$t('signal.usStocks'), icon: iconStock }
      ]
    }
  },
  methods: {
    onEntry(e) {
      const path = {
        resonance: '/signal/resonance',
        smart: '/signal/smart-money',
        stock: '/us-stocks'
      }[e.key]
      if (path) this.$router.push(path)
    },
    refresh() {
      const b = this.$refs.board
      return b && b.refresh ? b.refresh() : Promise.resolve()
    }
  }
}
</script>

<style lang="scss" scoped>
.market {
  &__entries {
    display: flex;
    gap: 24px;
    padding: 16px 32px 8px;
  }
  &__entry {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    min-width: 0;
    height: 112px;
    padding: 0 12px;
    background: var(--bg-card);
    border-radius: 32px;
  }
  &__entry-icon {
    flex-shrink: 0;
    width: 40px;
    height: 40px;
    margin-right: 10px;
    object-fit: contain;
  }
  &__entry-label {
    overflow: hidden;
    font-size: 24px;
    font-weight: 500;
    color: var(--text-primary);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>
