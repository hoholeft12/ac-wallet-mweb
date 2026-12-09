<template>
  <span>{{ text }}</span>
</template>

<script>
import { ageLabel } from '@/utils/scan'

/** 上线时长，墙钟推进：<60s 每秒、<1h 每 15s、其后每分钟。 */
export default {
  name: 'ScanAge',
  props: { at: { type: String, default: '' } },
  data() {
    return { now: Date.now(), timer: null }
  },
  computed: {
    text() {
      return ageLabel(this.at, this.now)
    }
  },
  mounted() {
    this.schedule()
  },
  beforeUnmount() {
    clearTimeout(this.timer)
  },
  methods: {
    schedule() {
      const t = Date.parse(this.at)
      const secs = isNaN(t) ? 3600 : Math.abs((Date.now() - t) / 1000)
      const ms = secs < 60 ? 1000 : secs < 3600 ? 15000 : 60000
      this.timer = setTimeout(() => {
        this.now = Date.now()
        this.schedule()
      }, ms)
    }
  }
}
</script>
