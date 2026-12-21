<template>
  <div
    class="amount-slider"
    @pointerdown="onDown"
    @pointermove="onMove"
    @pointerup="onUp"
    @pointercancel="onUp"
  >
    <div class="amount-slider__track" />
    <div class="amount-slider__fill" :style="{ width: `calc((100% - 15px) * ${pct / 100})` }" />
    <span
      v-for="step in steps"
      :key="step"
      class="amount-slider__dot"
      :class="{ 'is-passed': pct >= step - 0.01 }"
      :style="{ left: `calc(7.5px + (100% - 15px) * ${step / 100})` }"
    />
    <span class="amount-slider__thumb" :style="{ left: `calc(7.5px + (100% - 15px) * ${pct / 100})` }" />
    <span
      v-if="bubble && pct > 0.5"
      class="amount-slider__bubble"
      :style="{ left: `calc(7.5px + (100% - 15px) * ${pct / 100})` }"
    >{{ Math.round(pct) }}%</span>
  </div>
</template>

<script>
export default {
  name: 'AmountSlider',
  props: {
    value: { type: Number, default: 0 }
  },
  emits: ['input'],
  data() {
    return {
      steps: [0, 25, 50, 75, 100],
      dragging: false,
      bubble: false,
      hideTimer: null
    }
  },
  computed: {
    pct() {
      const n = Number(this.value)
      if (!Number.isFinite(n)) return 0
      return Math.min(100, Math.max(0, n))
    }
  },
  beforeUnmount() {
    clearTimeout(this.hideTimer)
  },
  methods: {
    emitAt(clientX) {
      const rect = this.$el.getBoundingClientRect()
      const inset = (7.5 / 75) * parseFloat(getComputedStyle(document.documentElement).fontSize || '37.5')
      const span = Math.max(1, rect.width - inset * 2)
      const raw = ((clientX - rect.left - inset) / span) * 100
      const pct = Math.round(Math.min(100, Math.max(0, raw)))
      this.$emit('input', pct)
    },
    onDown(e) {
      this.dragging = true
      this.bubble = true
      clearTimeout(this.hideTimer)
      if (e.currentTarget.setPointerCapture) e.currentTarget.setPointerCapture(e.pointerId)
      this.emitAt(e.clientX)
    },
    onMove(e) {
      if (!this.dragging) return
      this.emitAt(e.clientX)
    },
    onUp() {
      if (!this.dragging) return
      this.dragging = false
      clearTimeout(this.hideTimer)
      this.hideTimer = setTimeout(() => {
        this.bubble = false
      }, 600)
    }
  }
}
</script>

<style lang="scss" scoped>
.amount-slider {
  position: relative;
  height: 40px;
  margin: 20px 0;
  touch-action: none;
  cursor: pointer;
  &__track,
  &__fill {
    position: absolute;
    top: 18px;
    height: 4px;
    border-radius: 2px;
  }
  &__track {
    left: 7.5px;
    right: 7.5px;
    background: var(--bg-card);
  }
  &__fill {
    left: 7.5px;
    background: var(--text-primary);
  }
  &__dot {
    position: absolute;
    top: 14.5px;
    width: 11px;
    height: 11px;
    margin-left: -5.5px;
    border-radius: 50%;
    border: 3px solid var(--border);
    background: var(--bg);
    box-sizing: border-box;
    &.is-passed {
      top: 14px;
      width: 12px;
      height: 12px;
      margin-left: -6px;
      border: 0;
      background: var(--text-primary);
    }
  }
  &__thumb {
    position: absolute;
    top: 12.5px;
    width: 15px;
    height: 15px;
    margin-left: -7.5px;
    border-radius: 50%;
    border: 3px solid var(--text-primary);
    background: var(--bg-card);
    box-sizing: border-box;
  }
  &__bubble {
    position: absolute;
    bottom: 36px;
    transform: translateX(-50%);
    padding: 4px 12px;
    border-radius: 8px;
    background: #f2f2f2;
    color: #111;
    font-size: 24px;
    line-height: 32px;
    white-space: nowrap;
  }
}
</style>
