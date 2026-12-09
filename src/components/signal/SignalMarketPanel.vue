<template>
  <section class="market">
    <div class="market__entries">
      <div v-for="e in entries" :key="e.key" class="market__entry" @click="onEntry(e)">
        <span class="market__entry-icon" :class="`is-${e.key}`" v-html="e.icon" />
        <span class="market__entry-label">{{ e.label }}</span>
      </div>
    </div>

    <home-board-panel ref="board" :sticky-top="96" @token="$emit('token', $event)" />

    <signal-preview-sheet v-model:show="sheetShow" :type="sheetType" @token="onSheetToken" />
    <us-stocks-sheet v-model:show="usStocksShow" />
  </section>
</template>

<script>
import HomeBoardPanel from '@/components/home/HomeBoardPanel.vue'
import SignalPreviewSheet from './SignalPreviewSheet.vue'
import UsStocksSheet from './UsStocksSheet.vue'

const ICONS = {
  resonance:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="2.2"/><path d="M7.6 7.6a6.2 6.2 0 0 0 0 8.8M16.4 7.6a6.2 6.2 0 0 1 0 8.8M4.6 4.6a10.4 10.4 0 0 0 0 14.8M19.4 4.6a10.4 10.4 0 0 1 0 14.8"/></svg>',
  smart:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.5 6.8 19.2l1-5.9L3.5 9.2l5.9-.8z"/></svg>',
  stock:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l5-5 4 4 8-9"/><path d="M15 7h5v5"/></svg>'
}

export default {
  name: 'SignalMarketPanel',
  components: { HomeBoardPanel, SignalPreviewSheet, UsStocksSheet },
  emits: ['token'],
  data() {
    return {
      sheetShow: false,
      sheetType: 'resonance',
      usStocksShow: false
    }
  },
  computed: {
    entries() {
      return [
        { key: 'resonance', label: this.$t('signal.resonance'), icon: ICONS.resonance },
        { key: 'smart', label: this.$t('signal.smartMoney'), icon: ICONS.smart },
        { key: 'stock', label: this.$t('signal.usStocks'), icon: ICONS.stock }
      ]
    }
  },
  methods: {
    onEntry(e) {
      if (e.key === 'stock') {
        this.usStocksShow = true
        return
      }
      this.sheetType = e.key
      this.sheetShow = true
    },
    onSheetToken(t) {
      if (!t || !t.chain || !t.address) return
      this.sheetShow = false
      this.$emit('token', t)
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
    display: flex;
    flex-shrink: 0;
    width: 40px;
    height: 40px;
    margin-right: 10px;
    color: var(--accent);
    &.is-smart {
      color: #fa9d3b;
    }
    &.is-stock {
      color: #5b8def;
    }
    :deep(svg) {
      width: 100%;
      height: 100%;
    }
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
