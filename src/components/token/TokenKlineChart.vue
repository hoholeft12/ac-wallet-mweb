<template>
  <div class="kline">
    <div class="kline__toolbar">
      <span
        v-for="item in intervals"
        :key="item.value"
        class="kline__interval"
        :class="{ 'is-active': item.value === interval }"
        @click="selectInterval(item.value)"
      >
        {{ item.label }}
      </span>
    </div>
    <div class="kline__body">
      <div ref="chart" class="kline__chart" />
      <div v-if="legend" class="kline__legend">
        <span>{{ lt('open') }} <b :class="legend.cls">{{ legend.open }}</b></span>
        <span>{{ lt('high') }} <b :class="legend.cls">{{ legend.high }}</b></span>
        <span>{{ lt('low') }} <b :class="legend.cls">{{ legend.low }}</b></span>
        <span>{{ lt('close') }} <b :class="legend.cls">{{ legend.close }}</b></span>
      </div>
      <div v-if="loading && !hasBars" class="kline__mask">
        <van-loading size="24" color="#8C8C8C" />
      </div>
      <div v-else-if="!hasBars" class="kline__mask">
        <span class="kline__empty">{{ error ? lt('failed') : lt('empty') }}</span>
        <span v-if="error" class="kline__retry" @click="retry">{{ $t('common.retry') }}</span>
      </div>
    </div>
  </div>
</template>

<script>
import { getKline } from '@/api/token'
import { formatPrice, formatAmount } from '@/utils/format'
import { klineTopicOf } from '@/utils/tokenRealtime'
import wsClient from '@/utils/ws'

const UP = '#03C376'
const DOWN = '#FA5151'
const LIMIT = 300
const POLL_MS = 10000

const INTERVALS = ['1m', '5m', '15m', '1h', '4h', '1d', '1w']

const LOCAL = {
  zh: { open: '开', high: '高', low: '低', close: '收', failed: 'K 线加载失败', empty: '暂无 K 线数据' },
  en: { open: 'O', high: 'H', low: 'L', close: 'C', failed: 'Failed to load chart', empty: 'No chart data' }
}

const pad2 = (n) => String(n).padStart(2, '0')

/** lightweight-charts (~160KB) is split out of the Trade chunk; Trade.vue starts this download early. */
export const loadChartLib = () => import(/* webpackChunkName: "charts" */ 'lightweight-charts')

/** API bars are newest-first strings; chart wants ascending, unique, numeric */
const normalizeBars = (list) => {
  const seen = new Set()
  return (Array.isArray(list) ? list : [])
    .map((b) => ({
      time: Number(b.datetime),
      open: Number(b.open),
      high: Number(b.high),
      low: Number(b.low),
      close: Number(b.close),
      vol: Number(b.vol) || 0
    }))
    .filter((b) => b.time > 0 && b.close > 0 && !seen.has(b.time) && seen.add(b.time))
    .sort((a, b) => a.time - b.time)
}

const volumePoint = (b) => ({
  time: b.time,
  value: b.vol,
  color: b.close >= b.open ? 'rgba(3, 195, 118, 0.35)' : 'rgba(250, 81, 81, 0.35)'
})

export default {
  name: 'TokenKlineChart',
  props: {
    chain: { type: String, required: true },
    address: { type: String, required: true },
    /** inner_pool,outer_pool from detail; merged into token bars by the API */
    pools: { type: String, default: '' },
    /** GET /token topics object — used for kline WS subscribe */
    topics: { type: Object, default: null }
  },
  emits: ['tick', 'bars'],
  data() {
    return {
      interval: '1m',
      loading: true,
      error: false,
      hasBars: false,
      legend: null
    }
  },
  computed: {
    intervals() {
      return INTERVALS.map((value) => ({ value, label: this.$t(`trade.interval${value}`) }))
    },
    detailProxy() {
      return this.topics ? { topics: this.topics } : null
    }
  },
  watch: {
    address() {
      this.load()
    },
    topics: {
      deep: true,
      handler() {
        this.syncWs()
      }
    }
  },
  mounted() {
    document.addEventListener('visibilitychange', this.onVisibility)
    this.setup()
  },
  beforeUnmount() {
    this.destroyed = true
    this.stopPoll()
    this.unsubWs()
    document.removeEventListener('visibilitychange', this.onVisibility)
    if (this.chart) this.chart.remove()
    this.chart = null
  },
  methods: {
    lt(key) {
      return (LOCAL[this.$i18n.locale] || LOCAL.zh)[key]
    },
    async setup() {
      this.loading = true
      this.error = false
      let lib
      try {
        lib = await loadChartLib()
      } catch (e) {
        if (!this.destroyed) {
          this.loading = false
          this.error = true
        }
        return
      }
      if (this.destroyed) return
      this.initChart(lib)
      this.load()
    },
    retry() {
      if (this.chart) this.load()
      else this.setup()
    },
    initChart({ createChart, CandlestickSeries, HistogramSeries, CrosshairMode }) {
      const priceFormatter = (p) => formatPrice(p, { prefix: '' })
      this.chart = createChart(this.$refs.chart, {
        autoSize: true,
        layout: {
          background: { type: 'solid', color: '#111111' },
          textColor: '#8C8C8C',
          fontSize: 10
        },
        grid: {
          vertLines: { color: '#1E1E1E' },
          horzLines: { color: '#1E1E1E' }
        },
        rightPriceScale: {
          borderVisible: false,
          scaleMargins: { top: 0.12, bottom: 0.24 }
        },
        timeScale: {
          borderVisible: false,
          timeVisible: true,
          secondsVisible: false,
          rightOffset: 3,
          barSpacing: 6,
          tickMarkFormatter: (time, type) => {
            const d = new Date(time * 1000)
            if (type === 0) return String(d.getFullYear())
            if (type === 1 || type === 2) return `${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
            return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
          }
        },
        crosshair: { mode: CrosshairMode.Normal },
        // let the page scroll vertically over the chart
        handleScroll: { vertTouchDrag: false },
        localization: {
          priceFormatter,
          timeFormatter: (time) => {
            const d = new Date(time * 1000)
            return `${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`
          }
        }
      })
      this.candles = this.chart.addSeries(CandlestickSeries, {
        upColor: UP,
        downColor: DOWN,
        wickUpColor: UP,
        wickDownColor: DOWN,
        borderVisible: false,
        priceFormat: { type: 'custom', formatter: priceFormatter, minMove: 1e-12 }
      })
      this.volume = this.chart.addSeries(HistogramSeries, {
        priceScaleId: '',
        priceFormat: { type: 'custom', formatter: (v) => formatAmount(v, { prefix: '' }) },
        lastValueVisible: false,
        priceLineVisible: false
      })
      this.volume.priceScale().applyOptions({ scaleMargins: { top: 0.8, bottom: 0 } })
      this.chart.subscribeCrosshairMove(this.onCrosshair)
    },
    selectInterval(value) {
      if (value === this.interval) return
      this.interval = value
      this.load()
    },
    syncWs() {
      this.unsubWs()
      const topic = klineTopicOf(this.detailProxy, this.interval, this.address)
      if (!topic) return
      this._wsOff = wsClient.subscribe(topic, (payload) => {
        if (!payload || !this.chart) return
        const bar = {
          time: Number(payload.datetime),
          open: Number(payload.open),
          high: Number(payload.high),
          low: Number(payload.low),
          close: Number(payload.close),
          vol: Number(payload.vol) || 0
        }
        if (!(bar.time > 0) || !(bar.close > 0)) return
        if (this.lastBar && bar.time < this.lastBar.time) return
        this.candles.update(bar)
        this.volume.update(volumePoint(bar))
        this.lastBar = bar
        this.hasBars = true
        this.$emit('tick', bar.close)
      })
    },
    unsubWs() {
      if (this._wsOff) {
        this._wsOff()
        this._wsOff = null
      }
    },
    params(limit) {
      const p = {
        token_address: this.address,
        chain_name: this.chain,
        end_time: Math.floor(Date.now() / 1000),
        limit,
        interval: this.interval
      }
      if (this.pools) p.pools = this.pools
      return p
    },
    async load() {
      this.stopPoll()
      const seq = (this.seq = (this.seq || 0) + 1)
      this.loading = true
      this.error = false
      try {
        const res = await getKline(this.params(LIMIT), { silent: true })
        if (seq !== this.seq || !this.chart) return
        if (!res || !res.ok) throw new Error('kline')
        const bars = normalizeBars(res.data)
        this.candles.setData(bars)
        this.volume.setData(bars.map(volumePoint))
        this.hasBars = bars.length > 0
        this.lastBar = bars[bars.length - 1] || null
        if (bars.length > 90) {
          this.chart.timeScale().setVisibleLogicalRange({ from: bars.length - 90, to: bars.length + 2 })
        } else {
          this.chart.timeScale().fitContent()
        }
        if (this.lastBar) this.$emit('tick', this.lastBar.close)
        this.$emit(
          'bars',
          bars.slice(-48).map((b) => b.close)
        )
        this.syncWs()
        this.startPoll()
      } catch (e) {
        if (seq !== this.seq) return
        this.error = true
        this.hasBars = false
        if (this.candles) this.candles.setData([])
        if (this.volume) this.volume.setData([])
      } finally {
        if (seq === this.seq) this.loading = false
      }
    },
    async refreshTail() {
      const seq = this.seq
      try {
        const res = await getKline(this.params(2), { silent: true })
        if (seq !== this.seq || !this.chart || !res || !res.ok) return
        normalizeBars(res.data).forEach((b) => {
          if (this.lastBar && b.time < this.lastBar.time) return
          this.candles.update(b)
          this.volume.update(volumePoint(b))
          this.lastBar = b
        })
        if (this.lastBar) this.$emit('tick', this.lastBar.close)
      } catch (e) {
        // keep current bars on transient errors
      }
    },
    startPoll() {
      this.stopPoll()
      if (document.hidden) return
      this.pollTimer = setInterval(this.refreshTail, POLL_MS)
    },
    stopPoll() {
      if (this.pollTimer) clearInterval(this.pollTimer)
      this.pollTimer = null
    },
    onVisibility() {
      if (document.hidden) this.stopPoll()
      else if (this.hasBars) {
        this.refreshTail()
        this.startPoll()
      }
    },
    onCrosshair(param) {
      const bar = param && param.time ? param.seriesData.get(this.candles) : null
      if (!bar) {
        this.legend = null
        return
      }
      const f = (v) => formatPrice(v, { prefix: '' })
      this.legend = {
        open: f(bar.open),
        high: f(bar.high),
        low: f(bar.low),
        close: f(bar.close),
        cls: bar.close >= bar.open ? 'up' : 'down'
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.kline {
  &__toolbar {
    display: flex;
    align-items: center;
    height: 68px;
    padding: 0 24px;
    border-top: 1px solid var(--border);
    border-bottom: 1px solid var(--border);
    overflow-x: auto;
    &::-webkit-scrollbar {
      display: none;
    }
  }
  &__interval {
    flex-shrink: 0;
    padding: 0 16px;
    font-size: 24px;
    line-height: 68px;
    color: var(--text-tertiary);
    &.is-active {
      font-weight: 500;
      color: var(--text-primary);
    }
  }
  &__body {
    position: relative;
    height: 640px;
  }
  &__chart {
    width: 100%;
    height: 100%;
  }
  &__legend {
    position: absolute;
    left: 24px;
    top: 8px;
    z-index: 3;
    display: flex;
    gap: 16px;
    font-size: 20px;
    line-height: 28px;
    color: var(--text-tertiary);
    pointer-events: none;
    b {
      font-weight: 500;
    }
  }
  &__mask {
    position: absolute;
    inset: 0;
    z-index: 4;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background: var(--bg);
  }
  &__empty {
    font-size: 24px;
    color: var(--text-tertiary);
  }
  &__retry {
    margin-top: 20px;
    padding: 8px 32px;
    border-radius: 999px;
    background: var(--bg-elevated);
    font-size: 24px;
    color: var(--text-primary);
  }
}
</style>
