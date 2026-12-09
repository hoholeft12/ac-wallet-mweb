<template>
  <svg class="assets-curve" :viewBox="`0 0 ${W} ${H}`" preserveAspectRatio="none">
    <defs>
      <linearGradient id="assets-curve-fill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" :stop-color="color" stop-opacity="0.28" />
        <stop offset="1" :stop-color="color" stop-opacity="0" />
      </linearGradient>
    </defs>
    <path v-if="area" :d="area" fill="url(#assets-curve-fill)" />
    <path v-if="line" :d="line" fill="none" :stroke="color" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
  </svg>
</template>

<script>
const W = 300
const H = 80

/** Minimal 24h asset curve; points: [{ amount }] */
export default {
  name: 'AssetsCurve',
  props: {
    points: { type: Array, default: () => [] },
    up: { type: Boolean, default: true }
  },
  data() {
    return { W, H }
  },
  computed: {
    color() {
      return this.up ? '#03C376' : '#FA5151'
    },
    coords() {
      const vals = this.points.map((p) => Number(p.amount)).filter((n) => !isNaN(n))
      if (vals.length < 2) return []
      const min = Math.min(...vals)
      const max = Math.max(...vals)
      const span = max - min || 1
      return vals.map((v, i) => [(i / (vals.length - 1)) * W, H - 6 - ((v - min) / span) * (H - 12)])
    },
    line() {
      if (!this.coords.length) return ''
      return this.coords.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
    },
    area() {
      return this.line ? `${this.line} L${W} ${H} L0 ${H} Z` : ''
    }
  }
}
</script>

<style scoped>
.assets-curve {
  display: block;
  width: 100%;
  height: 160px;
}
</style>
