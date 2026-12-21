<template>
  <div class="kline" :class="{ 'is-compact': compact, 'is-fullscreen': fullscreen }">
    <div class="kline__toolbar">
      <button v-if="fullscreen" type="button" class="kline__fs-close" aria-label="close" @click="fullscreen = false">×</button>
      <div class="kline__intervals">
        <span
          v-for="item in visibleIntervals"
          :key="item.value"
          class="kline__interval"
          :class="{ 'is-active': item.value === interval }"
          @click="selectInterval(item.value)"
        >
          {{ item.label }}
        </span>
        <span
          v-if="!compact && !fullscreen"
          class="kline__interval kline__more"
          :class="{ 'is-active': !toolbarValues.includes(interval) }"
          @click="moreOpen = true"
        >
          {{ toolbarValues.includes(interval) ? lt('more') : intervalLabel(interval) }}
          <i>⌄</i>
        </span>
      </div>
      <span v-if="!compact" class="kline__mode" @click="modeOpen = true">
        {{ priceMode ? $t('trade.price') : $t('trade.mcap') }}
        <i>⌄</i>
      </span>
      <button v-if="fullscreen" type="button" class="kline__fs-close" aria-label="exit fullscreen" @click="fullscreen = false">
        <img :src="fullscreenIcon" alt="" />
      </button>
    </div>
    <div class="kline__stage">
      <div class="kline__body">
        <div ref="chart" class="kline__chart" />
        <div v-if="compact" class="kline__brand" aria-hidden="true">AstraCore</div>
        <div v-else-if="!fullscreen" class="kline__fs-entry">
          <button type="button" aria-label="fullscreen" @click="fullscreen = true"><img :src="fullscreenIcon" alt="" /></button>
          <span aria-hidden="true">AstraCore</span>
        </div>
        <div v-if="mainLegend.length" class="kline__legend">
          <div v-for="(row, ri) in mainLegend" :key="ri" class="kline__legend-row">
            <span v-for="(cell, ci) in row" :key="ci" :style="{ color: cell.color }">{{ cell.text }}</span>
          </div>
        </div>
        <template v-if="inspect.on">
          <i class="kline__cross-v" :style="{ left: inspect.x + 'px' }" />
          <i class="kline__cross-h" :style="{ top: inspect.y + 'px' }" />
          <span v-if="inspect.priceText" class="kline__cross-price" :style="{ top: inspect.y + 'px' }">{{ inspect.priceText }}</span>
          <span v-if="inspect.timeText" class="kline__cross-time" :style="{ left: inspect.x + 'px' }">{{ inspect.timeText }}</span>
          <div
            v-if="inspect.rows.length"
            ref="tip"
            class="kline__tip"
            :style="{ left: inspect.tipLeft + 'px', top: inspect.tipTop + 'px' }"
          >
            <div v-for="row in inspect.rows" :key="row.k" class="kline__tip-row">
              <span>{{ row.k }}</span>
              <b :style="row.color ? { color: row.color } : null">{{ row.v }}</b>
            </div>
          </div>
        </template>
        <button v-if="showLatest" type="button" class="kline__latest" aria-label="latest" @click.stop="scrollToLatest">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="9 6 15 12 9 18" />
          </svg>
        </button>
        <div v-if="loading && !hasBars" class="kline__mask">
          <van-loading size="24" color="#8C8C8C" />
        </div>
        <div v-else-if="!hasBars" class="kline__mask">
          <span class="kline__empty">{{ error ? lt('failed') : lt('empty') }}</span>
          <span v-if="error" class="kline__retry" @click="retry">{{ $t('common.retry') }}</span>
        </div>
      </div>
      <div v-for="name in activeSubs" :key="name" class="kline__sub">
        <div class="kline__sub-chart" :data-sub-chart="name" />
        <div class="kline__sub-legend">
          <span v-for="(cell, ci) in subLegends[name] || []" :key="ci" :style="{ color: cell.color }">{{ cell.text }}</span>
        </div>
      </div>
    </div>
    <van-popup v-model:show="moreOpen" position="bottom" round teleport="body" class="kline-sheet">
      <div class="kline-sheet__handle" />
      <div class="kline-sheet__title">{{ lt('period') }}</div>
      <div class="kline-sheet__grid">
        <button
          v-for="value in moreValues"
          :key="value"
          type="button"
          :class="{ 'is-active': value === interval }"
          @click="pickMore(value)"
        >{{ intervalLabel(value) }}</button>
      </div>
    </van-popup>

    <van-popup v-model:show="modeOpen" position="bottom" round teleport="body" class="kline-sheet">
      <div class="kline-sheet__handle" />
      <button type="button" class="kline-sheet__option" @click="pickMode(true)">
        <span>{{ $t('trade.price') }}</span><i v-if="priceMode">✓</i>
      </button>
      <button type="button" class="kline-sheet__option" @click="pickMode(false)">
        <span>{{ $t('trade.mcap') }}</span><i v-if="!priceMode">✓</i>
      </button>
    </van-popup>

    <div v-if="!compact" class="kline__studies">
      <span
        v-for="name in mainStudyNames"
        :key="'m-' + name"
        class="kline__study"
        :class="{ 'is-active': mainStudies.includes(name) }"
        @click="toggleStudy(name, true)"
      >{{ name }}</span>
      <i class="kline__study-split" />
      <span
        v-for="name in subStudyNames"
        :key="'s-' + name"
        class="kline__study"
        :class="{ 'is-active': subStudies.includes(name) }"
        @click="toggleStudy(name, false)"
      >{{ name }}</span>
    </div>
  </div>
</template>

<script>
import { Popup } from 'vant'
import { getKline } from '@/api/token'
import fullscreenIcon from '@/assets/images/token-detail/kline_fullscreen.svg'
import { formatPrice, formatAmount } from '@/utils/format'
import { klineTopicOf } from '@/utils/tokenRealtime'
import wsClient from '@/utils/ws'
import {
  MAIN_STUDIES,
  SUB_STUDIES,
  STUDY_COLORS,
  computeStudies,
  linePoints
} from '@/utils/klineStudies'

const UP = '#03C376'
const DOWN = '#FA5151'
const LIMIT = 300
const PAGE = 200
const POLL_MS = 10000
const TARGET_SPACING = 6
const ZOOM_SPACING = 14
const MIN_SPACING = 1.5
const MAX_SPACING = 24
const MARGIN_TOP = 0.08
const MARGIN_BOT = 0.04

const INTERVALS = ['1m', '5m', '15m', '1h', '4h', '1d', '1w']
const TOOLBAR = ['1m', '5m', '15m', '1h', '4h', '1d']
const ALL_INTERVALS = ['1m', '5m', '15m', '30m', '1h', '2h', '4h', '6h', '8h', '1d']
const INTERVAL_LABELS = {
  zh: { '1m': '1分', '5m': '5分', '15m': '15分', '30m': '30分', '1h': '1时', '2h': '2时', '4h': '4时', '6h': '6时', '8h': '8时', '1d': '1天', '1w': '1周' },
  en: { '1m': '1m', '5m': '5m', '15m': '15m', '30m': '30m', '1h': '1h', '2h': '2h', '4h': '4h', '6h': '6h', '8h': '8h', '1d': '1d', '1w': '1w' }
}

const LOCAL = {
  zh: {
    open: '开',
    high: '高',
    low: '低',
    close: '收',
    time: '时间',
    chg: '涨跌幅',
    vol: '成交量',
    failed: 'K 线加载失败',
    empty: '暂无 K 线数据',
    more: '更多',
    period: '选择周期'
  },
  en: {
    more: 'More',
    period: 'Period',
    open: 'Open',
    high: 'High',
    low: 'Low',
    close: 'Close',
    time: 'Time',
    chg: 'Change',
    vol: 'Volume',
    failed: 'Failed to load chart',
    empty: 'No chart data'
  }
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

const fmtPrice = (v) => formatPrice(v, { prefix: '' })

const fmtVol = (v) => {
  if (v == null || !Number.isFinite(Number(v))) return '--'
  return Math.round(Number(v)).toLocaleString()
}

const fmtOsc = (v) => {
  if (v == null || !Number.isFinite(Number(v))) return '--'
  const n = Number(v)
  const a = Math.abs(n)
  if (a >= 1000) return n.toFixed(2)
  if (a >= 1) return n.toFixed(4)
  return n.toFixed(6)
}

const fmtCell = (v) => (v == null || !Number.isFinite(Number(v)) ? '--' : fmtPrice(v))

const fmtAxisTime = (sec) => {
  const d = new Date(sec * 1000)
  return `${pad2(d.getMonth() + 1)}/${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

export default {
  name: 'TokenKlineChart',
  components: { [Popup.name]: Popup },
  props: {
    chain: { type: String, required: true },
    address: { type: String, required: true },
    compact: { type: Boolean, default: false },
    priceMode: { type: Boolean, default: true },
    supply: { type: [Number, String], default: 0 },
    /** inner_pool,outer_pool from detail; merged into token bars by the API */
    pools: { type: String, default: '' },
    /** GET /token topics object — used for kline WS subscribe */
    topics: { type: Object, default: null }
  },
  emits: ['tick', 'bars', 'price-mode'],
  data() {
    return {
      fullscreenIcon,
      fullscreen: false,
      moreOpen: false,
      modeOpen: false,
      toolbarValues: TOOLBAR,
      interval: '1m',
      loading: true,
      error: false,
      hasBars: false,
      mainStudyNames: MAIN_STUDIES,
      subStudyNames: SUB_STUDIES,
      mainStudies: [],
      subStudies: [],
      mainLegend: [],
      subLegends: {},
      showLatest: false,
      inspect: {
        on: false,
        x: 0,
        y: 0,
        tipLeft: 8,
        tipTop: 8,
        priceText: '',
        timeText: '',
        rows: [],
        index: -1
      }
    }
  },
  computed: {
    intervals() {
      return INTERVALS.map((value) => ({ value, label: this.$t(`trade.interval${value}`) }))
    },
    visibleIntervals() {
      const values = this.compact ? INTERVALS : TOOLBAR
      return values.map((value) => ({ value, label: this.compact ? this.$t(`trade.interval${value}`) : this.intervalLabel(value) }))
    },
    moreValues() {
      return ALL_INTERVALS.filter((value) => !TOOLBAR.includes(value))
    },
    scale() {
      if (this.priceMode || this.compact) return 1
      const supply = Number(this.supply)
      return supply > 0 ? supply : 1
    },
    detailProxy() {
      return this.topics ? { topics: this.topics } : null
    },
    activeSubs() {
      return SUB_STUDIES.filter((name) => this.subStudies.includes(name))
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
    },
    scale() {
      this.paintBars()
    },
    fullscreen() {
      this.$nextTick(() => {
        if (this.chart) this.chart.timeScale().fitContent()
      })
    }
  },
  mounted() {
    document.addEventListener('visibilitychange', this.onVisibility)
    this.bars = []
    this.mainSeriesList = []
    this.subCharts = []
    this.marginTop = MARGIN_TOP
    this.marginBot = MARGIN_BOT
    this.doubleTapZoomed = false
    this.historyDone = false
    this.setup()
  },
  beforeUnmount() {
    this.destroyed = true
    this.stopPoll()
    this.unsubWs()
    this.unbindGestures()
    this.clearLongPress()
    document.removeEventListener('visibilitychange', this.onVisibility)
    this.destroySubs()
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
      this.lib = lib
      this.initChart(lib)
      this.bindGestures()
      this.load()
    },
    retry() {
      if (this.chart) this.load()
      else this.setup()
    },
    chartOptions() {
      const priceFormatter = (p) => formatPrice(p, { prefix: '' })
      return {
        autoSize: true,
        layout: {
          background: { type: 'solid', color: '#111111' },
          textColor: '#8C8C8C',
          fontSize: 10,
          attributionLogo: false
        },
        grid: {
          vertLines: { color: '#1E1E1E' },
          horzLines: { color: '#1E1E1E' }
        },
        rightPriceScale: {
          borderVisible: false,
          scaleMargins: { top: this.marginTop, bottom: this.marginBot }
        },
        timeScale: {
          borderVisible: false,
          timeVisible: true,
          secondsVisible: false,
          rightOffset: 3,
          barSpacing: TARGET_SPACING,
          minBarSpacing: MIN_SPACING,
          tickMarkFormatter: (time, type) => {
            const d = new Date(time * 1000)
            if (type === 0) return String(d.getFullYear())
            if (type === 1 || type === 2) return `${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
            return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
          }
        },
        crosshair: {
          mode: this.lib.CrosshairMode.Normal,
          vertLine: { visible: false, labelVisible: false },
          horzLine: { visible: false, labelVisible: false }
        },
        kineticScroll: { touch: true, mouse: false },
        trackingMode: { exitMode: this.lib.TrackingModeExitMode.OnTouchEnd },
        handleScroll: {
          mouseWheel: true,
          pressedMouseMove: true,
          horzTouchDrag: true,
          vertTouchDrag: false
        },
        handleScale: {
          axisPressedMouseMove: { time: true, price: true },
          mouseWheel: true,
          pinch: true
        },
        localization: {
          priceFormatter,
          timeFormatter: (time) => {
            const d = new Date(time * 1000)
            return `${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`
          }
        }
      }
    },
    initChart(lib) {
      const priceFormatter = (p) => formatPrice(p, { prefix: '' })
      this.chart = lib.createChart(this.$refs.chart, this.chartOptions())
      this.candles = this.chart.addSeries(lib.CandlestickSeries, {
        upColor: UP,
        downColor: DOWN,
        wickUpColor: UP,
        wickDownColor: DOWN,
        borderVisible: false,
        priceFormat: { type: 'custom', formatter: priceFormatter, minMove: 1e-12 }
      })
      this.chart.timeScale().subscribeVisibleLogicalRangeChange(this.onRange)
    },
    bindGestures() {
      const el = this.$refs.chart
      if (!el) return
      this._gestureEl = el
      el.addEventListener('pointerdown', this.onPointerDown, true)
      el.addEventListener('pointermove', this.onPointerMove, true)
      el.addEventListener('pointerup', this.onPointerUp, true)
      el.addEventListener('pointercancel', this.onPointerCancel, true)
      el.addEventListener('pointerleave', this.onPointerCancel, true)
    },
    unbindGestures() {
      const el = this._gestureEl
      if (!el) return
      el.removeEventListener('pointerdown', this.onPointerDown, true)
      el.removeEventListener('pointermove', this.onPointerMove, true)
      el.removeEventListener('pointerup', this.onPointerUp, true)
      el.removeEventListener('pointercancel', this.onPointerCancel, true)
      el.removeEventListener('pointerleave', this.onPointerCancel, true)
      this._gestureEl = null
    },
    localPoint(ev) {
      const rect = this.$refs.chart.getBoundingClientRect()
      return { x: ev.clientX - rect.left, y: ev.clientY - rect.top, w: rect.width, h: rect.height }
    },
    axisAt(pt) {
      let scaleW = 52
      try {
        scaleW = this.chart.priceScale('right').width() || scaleW
      } catch (e) {
        // keep fallback width
      }
      if (pt.x >= pt.w - scaleW) return 'price'
      if (pt.y >= pt.h - 28) return 'time'
      return ''
    },
    clearLongPress() {
      if (this.longPressTimer) {
        clearTimeout(this.longPressTimer)
        this.longPressTimer = null
      }
    },
    onPointerDown(ev) {
      if (!this.chart || ev.button) return
      if (this.gesture && this.gesture.id !== ev.pointerId) {
        this.pinch = true
        this.clearLongPress()
        return
      }
      const pt = this.localPoint(ev)
      this.pinch = false
      this.gesture = {
        id: ev.pointerId,
        x: pt.x,
        y: pt.y,
        moved: false,
        axis: this.axisAt(pt),
        inspectWasOn: this.inspect.on,
        draggingInspect: false,
        last: pt
      }
      try {
        ev.currentTarget.setPointerCapture(ev.pointerId)
      } catch (e) {
        // capture is optional
      }
      this.clearLongPress()
      if (this.gesture.axis) {
        this.setPanEnabled(false)
        return
      }
      this.longPressTimer = setTimeout(() => {
        this.longPressTimer = null
        if (!this.gesture || this.gesture.moved || this.pinch) return
        this.gesture.draggingInspect = true
        this.setPanEnabled(false)
        this.showInspectAt(this.gesture.x, this.gesture.y)
      }, 300)
    },
    onPointerMove(ev) {
      const g = this.gesture
      if (!g || g.id !== ev.pointerId || this.pinch) return
      const pt = this.localPoint(ev)
      if (g.axis === 'price') {
        const dy = pt.y - g.last.y
        g.last = pt
        const h = Math.max(1, pt.h)
        const delta = (dy / h) * 2.4
        this.marginTop = Math.min(0.45, Math.max(0.02, this.marginTop + delta))
        this.marginBot = Math.min(0.45, Math.max(0.02, this.marginBot + delta))
        this.applyMargins()
        this.doubleTapZoomed = false
        return
      }
      if (g.axis === 'time') {
        const dx = pt.x - g.last.x
        g.last = pt
        const plotW = Math.max(1, pt.w - 52)
        let cur = TARGET_SPACING
        try {
          cur = Number(this.chart.timeScale().options().barSpacing) || TARGET_SPACING
        } catch (e) {
          // keep current spacing
        }
        this.applyBarSpacing(cur * (1 + dx / plotW))
        return
      }
      if (!g.moved && (Math.abs(pt.x - g.x) > 6 || Math.abs(pt.y - g.y) > 6)) {
        g.moved = true
        this.clearLongPress()
        if (g.inspectWasOn && this.inspect.on && !g.draggingInspect) this.hideInspect()
      }
      if (g.draggingInspect && this.inspect.on) {
        this.showInspectAt(pt.x, pt.y)
        ev.preventDefault()
        ev.stopPropagation()
      }
    },
    onPointerUp(ev) {
      const g = this.gesture
      if (!g || (ev && g.id !== ev.pointerId)) return
      this.clearLongPress()
      this.gesture = null
      if (g.axis) {
        this.setPanEnabled(true)
        const now = Date.now()
        const pt = ev ? this.localPoint(ev) : g
        if (this.lastAxisTap && now - this.lastAxisTap.at < 280 && this.lastAxisTap.axis === g.axis) {
          if (g.axis === 'price') this.resetMargins()
          else {
            this.applyBarSpacing(TARGET_SPACING)
            this.scrollToLatest()
          }
          this.lastAxisTap = null
        } else {
          this.lastAxisTap = { at: now, axis: g.axis }
        }
        void pt
        return
      }
      if (g.draggingInspect) {
        this.restorePan()
        return
      }
      if (g.moved || this.pinch) return
      const pt = ev ? this.localPoint(ev) : { x: g.x, y: g.y }
      const now = Date.now()
      const isDouble =
        this.lastTap &&
        now - this.lastTap.at < 280 &&
        Math.hypot(pt.x - this.lastTap.x, pt.y - this.lastTap.y) < 28
      this.lastTap = { at: now, x: pt.x, y: pt.y }
      if (isDouble) {
        if (this.inspect.on) this.hideInspect()
        this.toggleDoubleTapZoom(pt)
        this.lastTap = null
        return
      }
      if (g.inspectWasOn) this.hideInspect()
      else this.showInspectAt(pt.x, pt.y)
    },
    onPointerCancel() {
      this.clearLongPress()
      if (this.gesture && (this.gesture.axis || this.gesture.draggingInspect)) this.restorePan()
      this.gesture = null
    },
    restorePan() {
      this.setPanEnabled(true)
      if (!this.chart) return
      try {
        this.chart.applyOptions({ kineticScroll: { touch: true, mouse: false } })
      } catch (e) {
        // chart may be tearing down
      }
    },
    setPanEnabled(enabled) {
      if (!this.chart) return
      const handleScroll = {
        mouseWheel: enabled,
        pressedMouseMove: enabled,
        horzTouchDrag: enabled,
        vertTouchDrag: false
      }
      this.chart.applyOptions({ handleScroll })
      this.subCharts.forEach((item) => {
        try {
          item.chart.applyOptions({ handleScroll })
        } catch (e) {
          // sub chart may already be removed
        }
      })
    },
    applyMargins() {
      if (!this.chart) return
      const opts = { autoScale: true, scaleMargins: { top: this.marginTop, bottom: this.marginBot } }
      try {
        this.chart.priceScale('right').applyOptions(opts)
      } catch (e) {
        // chart may be tearing down
      }
      if (this.inspect.on) this.placeInspect()
    },
    resetMargins() {
      this.marginTop = MARGIN_TOP
      this.marginBot = MARGIN_BOT
      this.applyMargins()
    },
    applyBarSpacing(spacing) {
      const next = Math.min(MAX_SPACING, Math.max(MIN_SPACING, spacing))
      if (!this.chart) return next
      this.chart.timeScale().applyOptions({ barSpacing: next })
      this.subCharts.forEach((item) => {
        try {
          item.chart.timeScale().applyOptions({ barSpacing: next })
        } catch (e) {
          // ignore removed sub chart
        }
      })
      this.syncSubs()
      return next
    },
    estimateSpacing() {
      if (!this.chart || !this.$refs.chart) return TARGET_SPACING
      const range = this.chart.timeScale().getVisibleLogicalRange()
      const w = this.$refs.chart.clientWidth || 1
      if (!range) return TARGET_SPACING
      return w / Math.max(1, range.to - range.from)
    },
    isDefaultZoom() {
      if (Math.abs(this.estimateSpacing() - TARGET_SPACING) > 1.2) return false
      if (Math.abs(this.marginTop - MARGIN_TOP) > 0.015 || Math.abs(this.marginBot - MARGIN_BOT) > 0.015) return false
      return true
    },
    toggleDoubleTapZoom(pt) {
      if (!this.chart) return
      if (!this.isDefaultZoom() || this.doubleTapZoomed) {
        this.doubleTapZoomed = false
        this.applyBarSpacing(TARGET_SPACING)
        this.resetMargins()
        this.scrollToLatest()
        return
      }
      this.doubleTapZoomed = true
      let anchor = null
      try {
        anchor = this.chart.timeScale().coordinateToTime(pt.x)
      } catch (e) {
        anchor = null
      }
      this.applyBarSpacing(ZOOM_SPACING)
      if (anchor != null) {
        try {
          const x = this.chart.timeScale().timeToCoordinate(anchor)
          const range = this.chart.timeScale().getVisibleLogicalRange()
          const plotW = this.$refs.chart.clientWidth || 1
          if (range && x != null) {
            const shift = (x - plotW / 2) / ZOOM_SPACING
            if (Number.isFinite(shift)) {
              this.chart.timeScale().setVisibleLogicalRange({ from: range.from + shift, to: range.to + shift })
              this.syncSubs()
            }
          }
        } catch (e) {
          // keep zoomed range if anchor fails
        }
      }
    },
    indexOfTime(sec) {
      const bars = this.bars || []
      if (!bars.length) return -1
      let best = 0
      let diff = Infinity
      for (let i = 0; i < bars.length; i++) {
        const d = Math.abs(bars[i].time - sec)
        if (d < diff) {
          diff = d
          best = i
        }
      }
      return best
    },
    showInspectAt(x, y) {
      if (!this.chart || !this.bars || !this.bars.length) return
      let time = null
      try {
        time = this.chart.timeScale().coordinateToTime(x)
      } catch (e) {
        time = null
      }
      if (time == null) return
      const sec = typeof time === 'object' ? Number(time.timestamp) : Number(time)
      const index = this.indexOfTime(sec)
      if (index < 0) return
      let price = null
      try {
        price = this.candles.coordinateToPrice(y)
      } catch (e) {
        price = null
      }
      const bar = this.scaledBar(this.bars[index])
      if (price == null || !Number.isFinite(Number(price))) price = bar.close
      this.inspect.on = true
      this.inspect.index = index
      this.inspect.x = x
      this.inspect.y = y
      this.inspect.priceText = this.scale === 1 ? fmtPrice(price) : formatAmount(price, { prefix: '' })
      this.inspect.timeText = fmtAxisTime(bar.time)
      this.inspect.rows = this.inspectRows(bar)
      this.refreshLegend(index)
      this.$nextTick(() => this.placeInspect())
    },
    inspectRows(bar) {
      const chg = bar.open ? ((bar.close - bar.open) / bar.open) * 100 : 0
      const color = bar.close >= bar.open ? UP : DOWN
      const chgTxt = `${chg >= 0 ? '+' : ''}${chg.toFixed(2)}%`
      const fp = this.scale === 1 ? fmtPrice : (v) => formatAmount(v, { prefix: '' })
      return [
        { k: this.lt('time'), v: fmtAxisTime(bar.time) },
        { k: this.lt('open'), v: fp(bar.open) },
        { k: this.lt('high'), v: fp(bar.high) },
        { k: this.lt('low'), v: fp(bar.low) },
        { k: this.lt('close'), v: fp(bar.close), color },
        { k: this.lt('chg'), v: chgTxt, color },
        { k: this.lt('vol'), v: fmtVol(bar.vol) }
      ]
    },
    placeInspect() {
      const host = this.$refs.chart
      const tip = this.$refs.tip
      if (!host || !this.inspect.on) return
      const w = host.clientWidth
      const h = host.clientHeight
      const tipW = (tip && tip.offsetWidth) || 120
      const tipH = (tip && tip.offsetHeight) || 140
      let left = this.inspect.x < w / 2 ? this.inspect.x + 14 : this.inspect.x - tipW - 14
      left = Math.max(8, Math.min(left, w - tipW - 8))
      let top = this.inspect.y - tipH / 2
      if (top < 8) top = 8
      if (top + tipH > h - 8) top = Math.max(8, h - tipH - 8)
      this.inspect.tipLeft = Math.round(left)
      this.inspect.tipTop = Math.round(top)
    },
    hideInspect() {
      if (!this.inspect.on) return
      this.inspect.on = false
      this.inspect.rows = []
      this.inspect.index = -1
      this.refreshLegend(this.rightEdgeIndex())
    },
    rightEdgeIndex() {
      const bars = this.bars || []
      if (!bars.length || !this.chart) return Math.max(0, bars.length - 1)
      try {
        const range = this.chart.timeScale().getVisibleLogicalRange()
        if (!range) return bars.length - 1
        return Math.max(0, Math.min(bars.length - 1, Math.round(range.to)))
      } catch (e) {
        return bars.length - 1
      }
    },
    refreshLegend(index) {
      const studies = this.studyData
      const bars = this.bars || []
      if (!studies || !bars.length) {
        this.mainLegend = []
        this.subLegends = {}
        return
      }
      const i = Math.max(0, Math.min(bars.length - 1, index == null ? bars.length - 1 : index))
      const { C1, C2, C3 } = STUDY_COLORS
      const rows = []
      if (this.mainStudies.includes('MA')) {
        rows.push([
          { color: C1, text: `MA(5):${fmtCell(studies.ma5[i])}` },
          { color: C2, text: `MA(10):${fmtCell(studies.ma10[i])}` },
          { color: C3, text: `MA(20):${fmtCell(studies.ma20[i])}` }
        ])
      }
      if (this.mainStudies.includes('EMA')) {
        rows.push([
          { color: C1, text: `EMA(5):${fmtCell(studies.ema5[i])}` },
          { color: C2, text: `EMA(10):${fmtCell(studies.ema10[i])}` },
          { color: C3, text: `EMA(20):${fmtCell(studies.ema20[i])}` }
        ])
      }
      if (this.mainStudies.includes('BOLL')) {
        rows.push([
          { color: C1, text: `UP:${fmtCell(studies.bollUp[i])}` },
          { color: C2, text: `MID:${fmtCell(studies.bollMid[i])}` },
          { color: C3, text: `DN:${fmtCell(studies.bollDn[i])}` }
        ])
      }
      if (this.mainStudies.includes('SAR')) {
        rows.push([{ color: C1, text: `SAR:${fmtCell(studies.sar[i])}` }])
      }
      this.mainLegend = rows
      const legends = {}
      if (this.subStudies.includes('VOL')) {
        legends.VOL = [
          { color: '#bbbbbb', text: `Vol: ${fmtVol(studies.vols[i])}` },
          { color: C1, text: `MA(5): ${fmtVol(studies.volMa5[i])}` },
          { color: C2, text: `MA(10): ${fmtVol(studies.volMa10[i])}` }
        ]
      }
      if (this.subStudies.includes('MACD')) {
        legends.MACD = [
          { color: C1, text: `DIF:${fmtOsc(studies.dif[i])}` },
          { color: C2, text: `DEA:${fmtOsc(studies.dea[i])}` },
          { color: C3, text: `MACD:${fmtOsc(studies.macd[i])}` }
        ]
      }
      if (this.subStudies.includes('KDJ')) {
        legends.KDJ = [
          { color: C1, text: `K:${fmtOsc(studies.kdjK[i])}` },
          { color: C2, text: `D:${fmtOsc(studies.kdjD[i])}` },
          { color: C3, text: `J:${fmtOsc(studies.kdjJ[i])}` }
        ]
      }
      if (this.subStudies.includes('RSI')) {
        legends.RSI = [{ color: C1, text: `RSI(14):${fmtOsc(studies.rsi[i])}` }]
      }
      if (this.subStudies.includes('OBV')) {
        legends.OBV = [{ color: C3, text: `OBV:${fmtVol(studies.obv[i])}` }]
      }
      this.subLegends = legends
    },
    toggleStudy(name, isMain) {
      const list = isMain ? this.mainStudies : this.subStudies
      const i = list.indexOf(name)
      if (i >= 0) list.splice(i, 1)
      else list.push(name)
      if (isMain) this.applyMainStudies()
      else this.$nextTick(() => this.rebuildSubs())
      this.refreshLegend(this.inspect.on ? this.inspect.index : this.rightEdgeIndex())
    },
    applyMainStudies() {
      if (!this.chart || !this.lib) return
      this.mainSeriesList.forEach((series) => {
        try {
          this.chart.removeSeries(series)
        } catch (e) {
          // series already gone
        }
      })
      this.mainSeriesList = []
      const studies = this.studyData
      if (!studies) return
      const { C1, C2, C3 } = STUDY_COLORS
      const addLine = (color, values) => {
        const series = this.chart.addSeries(this.lib.LineSeries, {
          color,
          lineWidth: 1,
          priceScaleId: 'right',
          lastValueVisible: false,
          priceLineVisible: false,
          crosshairMarkerVisible: false
        })
        series.setData(linePoints(studies.times, values))
        this.mainSeriesList.push(series)
      }
      if (this.mainStudies.includes('MA')) {
        addLine(C1, studies.ma5)
        addLine(C2, studies.ma10)
        addLine(C3, studies.ma20)
      }
      if (this.mainStudies.includes('EMA')) {
        addLine(C1, studies.ema5)
        addLine(C2, studies.ema10)
        addLine(C3, studies.ema20)
      }
      if (this.mainStudies.includes('BOLL')) {
        addLine(C1, studies.bollUp)
        addLine(C2, studies.bollMid)
        addLine(C3, studies.bollDn)
      }
      if (this.mainStudies.includes('SAR')) {
        const series = this.chart.addSeries(this.lib.LineSeries, {
          color: C1,
          priceScaleId: 'right',
          lineVisible: false,
          pointMarkersVisible: true,
          pointMarkersRadius: 1.2,
          lastValueVisible: false,
          priceLineVisible: false,
          crosshairMarkerVisible: false
        })
        series.setData(linePoints(studies.times, studies.sar))
        this.mainSeriesList.push(series)
      }
    },
    destroySubs() {
      this.subCharts.forEach((item) => {
        try {
          item.chart.remove()
        } catch (e) {
          // already removed
        }
      })
      this.subCharts = []
    },
    rebuildSubs() {
      this.destroySubs()
      if (!this.lib || !this.$el) return
      const studies = this.studyData
      this.activeSubs.forEach((name) => {
        const el = this.$el.querySelector(`[data-sub-chart="${name}"]`)
        if (!el) return
        const chart = this.lib.createChart(el, {
          autoSize: true,
          layout: {
            background: { type: 'solid', color: '#111111' },
            textColor: '#8C8C8C',
            fontSize: 10,
            attributionLogo: false
          },
          grid: { vertLines: { visible: false }, horzLines: { visible: false } },
          timeScale: { visible: false, barSpacing: TARGET_SPACING, minBarSpacing: MIN_SPACING },
          rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.08, bottom: 0.08 } },
          crosshair: {
            vertLine: { visible: false, labelVisible: false },
            horzLine: { visible: false, labelVisible: false }
          },
          handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false },
          handleScale: { mouseWheel: true, pinch: true }
        })
        const item = { name, chart }
        if (studies) this.fillSub(item, studies)
        this.subCharts.push(item)
      })
      this.syncSubs()
    },
    fillSub(item, studies) {
      const { chart, name } = item
      const { C1, C2, C3 } = STUDY_COLORS
      const line = (color, values) => {
        const series = chart.addSeries(this.lib.LineSeries, {
          color,
          lineWidth: 1,
          lastValueVisible: false,
          priceLineVisible: false,
          crosshairMarkerVisible: false
        })
        series.setData(linePoints(studies.times, values))
      }
      if (name === 'VOL') {
        const series = chart.addSeries(this.lib.HistogramSeries, {
          lastValueVisible: false,
          priceLineVisible: false,
          priceFormat: { type: 'custom', formatter: (v) => formatAmount(v, { prefix: '' }) }
        })
        series.setData(
          (this.bars || []).map((b) => ({
            time: b.time,
            value: b.vol,
            color: b.close >= b.open ? 'rgba(3, 195, 118, 0.55)' : 'rgba(250, 81, 81, 0.55)'
          }))
        )
        return
      }
      if (name === 'MACD') {
        const hist = chart.addSeries(this.lib.HistogramSeries, {
          lastValueVisible: false,
          priceLineVisible: false
        })
        hist.setData(
          studies.times
            .map((time, i) => ({
              time,
              value: studies.macd[i],
              color: studies.macd[i] >= 0 ? 'rgba(1,175,112,0.55)' : 'rgba(218,41,3,0.55)'
            }))
            .filter((p) => p.value != null && Number.isFinite(p.value))
        )
        line(C1, studies.dif)
        line(C2, studies.dea)
        return
      }
      if (name === 'KDJ') {
        line(C1, studies.kdjK)
        line(C2, studies.kdjD)
        line(C3, studies.kdjJ)
        return
      }
      if (name === 'RSI') {
        line(C1, studies.rsi)
        return
      }
      if (name === 'OBV') line(C3, studies.obv)
    },
    syncSubs() {
      if (!this.chart || this.syncing) return
      let range = null
      try {
        range = this.chart.timeScale().getVisibleLogicalRange()
      } catch (e) {
        return
      }
      if (!range) return
      this.syncing = true
      this.subCharts.forEach((item) => {
        try {
          item.chart.timeScale().setVisibleLogicalRange(range)
        } catch (e) {
          // sub chart may not have data yet
        }
      })
      this.syncing = false
    },
    intervalLabel(value) {
      const labels = INTERVAL_LABELS[this.$i18n.locale === 'en' ? 'en' : 'zh']
      return labels[value] || value
    },
    pickMore(value) {
      this.moreOpen = false
      this.selectInterval(value)
    },
    pickMode(mode) {
      this.modeOpen = false
      if (mode !== this.priceMode) this.$emit('price-mode', mode)
    },
    scaledBars() {
      const bars = this.bars || []
      const s = this.scale
      if (s === 1) return bars
      return bars.map((b) => ({ ...b, open: b.open * s, high: b.high * s, low: b.low * s, close: b.close * s }))
    },
    scaledBar(bar) {
      const s = this.scale
      if (s === 1 || !bar) return bar
      return { ...bar, open: bar.open * s, high: bar.high * s, low: bar.low * s, close: bar.close * s }
    },
    paintBars() {
      if (!this.candles) return
      const bars = this.scaledBars()
      this.candles.setData(bars)
      this.studyData = computeStudies(bars)
      this.applyMainStudies()
      this.$nextTick(() => this.rebuildSubs())
      this.refreshLegend(this.inspect.on ? this.inspect.index : this.rightEdgeIndex())
    },
    applyLiveBar(bar) {
      if (!this.candles || !bar) return
      this.candles.update(this.scaledBar(bar))
      const bars = this.bars || []
      const last = bars[bars.length - 1]
      if (last && last.time === bar.time) bars[bars.length - 1] = bar
      else if (!last || bar.time > last.time) bars.push(bar)
      this.bars = bars
      this.studyData = computeStudies(this.scaledBars())
      this.applyMainStudies()
      this.subCharts.forEach((item) => {
        try {
          item.chart.remove()
        } catch (e) {
          // ignore
        }
      })
      this.subCharts = []
      this.$nextTick(() => this.rebuildSubs())
      this.hasBars = bars.length > 0
      this.lastBar = bar
      if (this.inspect.on) this.showInspectAt(this.inspect.x, this.inspect.y)
      else this.refreshLegend(this.rightEdgeIndex())
      this.$emit('tick', bar.close)
    },
    selectInterval(value) {
      if (value === this.interval) return
      this.interval = value
      this.hideInspect()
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
        this.applyLiveBar(bar)
      })
    },
    unsubWs() {
      if (this._wsOff) {
        this._wsOff()
        this._wsOff = null
      }
    },
    params(limit, endTime) {
      const p = {
        token_address: this.address,
        chain_name: this.chain,
        end_time: endTime || Math.floor(Date.now() / 1000),
        limit,
        interval: this.interval
      }
      if (this.pools) p.pools = this.pools
      return p
    },
    fitInitial(bars) {
      if (!this.chart) return
      if (bars.length > 90) {
        this.chart.timeScale().setVisibleLogicalRange({ from: bars.length - 90, to: bars.length + 2 })
      } else {
        this.chart.timeScale().fitContent()
      }
      this.syncSubs()
    },
    async load() {
      this.stopPoll()
      const seq = (this.seq = (this.seq || 0) + 1)
      this.loading = true
      this.error = false
      this.historyDone = false
      this.loadingMore = false
      try {
        const res = await getKline(this.params(LIMIT), { silent: true })
        if (seq !== this.seq || !this.chart) return
        if (!res || !res.ok) throw new Error('kline')
        const bars = normalizeBars(res.data)
        this.bars = bars
        this.hasBars = bars.length > 0
        this.lastBar = bars[bars.length - 1] || null
        this.historyDone = bars.length < LIMIT
        this.paintBars()
        this.fitInitial(bars)
        this.updateFollow()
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
        this.bars = []
        if (this.candles) this.candles.setData([])
        this.applyMainStudies()
        this.destroySubs()
      } finally {
        if (seq === this.seq) this.loading = false
      }
    },
    async loadMore() {
      if (this.loadingMore || this.historyDone || !this.bars || !this.bars.length || !this.chart) return
      this.loadingMore = true
      const seq = this.seq
      const oldest = this.bars[0].time
      const before = this.bars.length
      let range = null
      try {
        range = this.chart.timeScale().getVisibleLogicalRange()
      } catch (e) {
        range = null
      }
      try {
        const res = await getKline(this.params(PAGE, oldest - 1), { silent: true })
        if (seq !== this.seq || !this.chart) return
        if (!res || !res.ok) return
        const older = normalizeBars(res.data).filter((b) => b.time < oldest)
        if (!older.length) {
          this.historyDone = true
          return
        }
        const seen = new Set(this.bars.map((b) => b.time))
        const merged = older.filter((b) => !seen.has(b.time)).concat(this.bars)
        if (merged.length <= before) {
          this.historyDone = true
          return
        }
        this.bars = merged
        this.historyDone = older.length < PAGE
        this.paintBars()
        const added = merged.length - before
        if (range) {
          this.chart.timeScale().setVisibleLogicalRange({ from: range.from + added, to: range.to + added })
          this.syncSubs()
        }
      } catch (e) {
        // keep current history on transient errors
      } finally {
        if (seq === this.seq) this.loadingMore = false
      }
    },
    onRange(range) {
      this.syncSubs()
      this.updateFollow()
      if (!this.inspect.on) this.refreshLegend(this.rightEdgeIndex())
      if (!range || !this.bars || !this.bars.length) return
      const span = Math.max(1, range.to - range.from)
      if (range.from > span * 3) return
      const now = Date.now()
      if (this.lastLoadMoreAt && now - this.lastLoadMoreAt < 350) return
      this.lastLoadMoreAt = now
      this.loadMore()
    },
    updateFollow() {
      if (!this.chart || !this.bars || !this.bars.length) {
        this.showLatest = false
        return
      }
      let range = null
      try {
        range = this.chart.timeScale().getVisibleLogicalRange()
      } catch (e) {
        range = null
      }
      const follow = !range || range.to >= this.bars.length - 1.2
      this.showLatest = !follow
      try {
        this.chart.timeScale().applyOptions({ shiftVisibleRangeOnNewBar: follow })
      } catch (e) {
        // option may be unsupported during teardown
      }
    },
    scrollToLatest() {
      if (!this.chart) return
      try {
        this.chart.timeScale().scrollToRealTime()
      } catch (e) {
        this.fitInitial(this.bars || [])
      }
      this.resetMargins()
      this.syncSubs()
      this.updateFollow()
    },
    async refreshTail() {
      const seq = this.seq
      try {
        const res = await getKline(this.params(2), { silent: true })
        if (seq !== this.seq || !this.chart || !res || !res.ok) return
        normalizeBars(res.data).forEach((b) => {
          if (this.lastBar && b.time < this.lastBar.time) return
          this.applyLiveBar(b)
        })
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
  &__intervals {
    display: flex;
    align-items: center;
    flex: 1;
    min-width: 0;
    overflow-x: auto;
    padding-left: 8px;
    &::-webkit-scrollbar {
      display: none;
    }
  }
  &__more,
  &__mode {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    i {
      font-style: normal;
      font-size: 28px;
      line-height: 1;
      margin-top: -6px;
    }
  }
  &__mode {
    flex-shrink: 0;
    padding: 0 8px 0 16px;
    font-size: 24px;
    color: var(--text-tertiary);
  }
  &__fs-entry {
    position: absolute;
    left: 32px;
    bottom: 56px;
    z-index: 3;
    display: flex;
    align-items: center;
    gap: 20px;
    button {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 48px;
      height: 48px;
      padding: 0;
      border: 0;
      border-radius: 12px;
      background: rgba(17, 17, 17, 0.85);
    }
    img {
      width: 48px;
      height: 48px;
    }
    span {
      font-size: 40px;
      line-height: 48px;
      font-weight: 700;
      letter-spacing: 1px;
      color: rgba(255, 255, 255, 0.1);
      pointer-events: none;
    }
  }
  &__fs-close {
    flex-shrink: 0;
    width: 64px;
    height: 64px;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--text-primary);
    font-size: 44px;
    line-height: 64px;
    img {
      width: 40px;
      height: 40px;
    }
  }
  &.is-fullscreen {
    position: fixed;
    z-index: 3000;
    top: 50%;
    left: 50%;
    width: 100vh;
    height: 100vw;
    overflow: hidden;
    background: #111111;
    transform: translate(-50%, -50%) rotate(90deg);
    display: flex;
    flex-direction: column;
    .kline__stage {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
    }
    .kline__body {
      flex: 1;
      height: auto;
      min-height: 0;
    }
    .kline__toolbar,
    .kline__interval,
    .kline__mode {
      font-size: 12px;
    }
    .kline__toolbar {
      height: 40px;
    }
    .kline__fs-close {
      width: 36px;
      height: 36px;
      font-size: 24px;
      line-height: 36px;
      img {
        width: 22px;
        height: 22px;
      }
    }
    .kline__studies {
      height: 34px;
      gap: 16px;
    }
    .kline__study {
      font-size: 10px;
      line-height: 34px;
    }
    .kline__sub-chart {
      height: 60px;
    }
    .kline__legend,
    .kline__tip,
    .kline__tip-row {
      font-size: 10px;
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
    touch-action: pan-y;
  }
  &__chart {
    width: 100%;
    height: 100%;
    touch-action: pan-y;
    :deep(a#tv-attr-logo),
    :deep(a[href*='tradingview.com']) {
      display: none !important;
    }
  }
  &__brand {
    position: absolute;
    left: 32px;
    bottom: 56px;
    z-index: 2;
    font-size: 40px;
    line-height: 48px;
    font-weight: 700;
    letter-spacing: 1px;
    color: rgba(255, 255, 255, 0.1);
    pointer-events: none;
    user-select: none;
    white-space: nowrap;
  }
  &__legend {
    position: absolute;
    left: 16px;
    top: 8px;
    z-index: 3;
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 20px;
    line-height: 28px;
    pointer-events: none;
  }
  &__legend-row {
    display: flex;
    gap: 12px;
    white-space: nowrap;
  }
  &__cross-v,
  &__cross-h {
    position: absolute;
    z-index: 5;
    pointer-events: none;
  }
  &__cross-v {
    top: 0;
    bottom: 28px;
    width: 0;
    border-left: 1px dashed rgba(255, 255, 255, 0.55);
  }
  &__cross-h {
    left: 0;
    right: 56px;
    height: 0;
    border-top: 1px dashed rgba(255, 255, 255, 0.55);
  }
  &__cross-price {
    position: absolute;
    right: 8px;
    z-index: 6;
    padding: 2px 8px;
    border-radius: 6px;
    background: #8c8c8c;
    color: #000;
    font-size: 20px;
    line-height: 26px;
    transform: translateY(-50%);
    pointer-events: none;
    white-space: nowrap;
  }
  &__cross-time {
    position: absolute;
    bottom: 4px;
    z-index: 6;
    padding: 0 8px;
    border-radius: 6px;
    background: #8c8c8c;
    color: #000;
    font-size: 20px;
    line-height: 28px;
    transform: translateX(-50%);
    pointer-events: none;
    white-space: nowrap;
  }
  &__tip {
    position: absolute;
    z-index: 8;
    min-width: 224px;
    padding: 12px 16px;
    border-radius: 16px;
    background: rgba(28, 28, 28, 0.88);
    border: 1px solid rgba(255, 255, 255, 0.12);
    box-shadow: 0 12px 36px rgba(0, 0, 0, 0.18);
    backdrop-filter: blur(8px);
    color: #f2f2f2;
    font-size: 22px;
    line-height: 36px;
    pointer-events: none;
  }
  &__tip-row {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    span {
      opacity: 0.65;
    }
    b {
      font-weight: 500;
      font-variant-numeric: tabular-nums;
    }
  }
  &__latest {
    position: absolute;
    right: 72px;
    bottom: 16px;
    z-index: 7;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 56px;
    height: 56px;
    padding: 0;
    border: 0;
    border-radius: 28px;
    background: rgba(30, 30, 30, 0.92);
    color: #eee;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.18);
    svg {
      width: 28px;
      height: 28px;
    }
  }
  &__sub {
    border-top: 1px solid rgba(255, 255, 255, 0.1);
    touch-action: pan-y;
  }
  &__sub-chart {
    width: 100%;
    height: 152px;
    :deep(a#tv-attr-logo),
    :deep(a[href*='tradingview.com']) {
      display: none !important;
    }
  }
  &__sub-legend {
    min-height: 44px;
    padding: 4px 16px 12px;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    font-size: 16px;
    line-height: 28px;
    color: #bbbbbb;
    span + span {
      margin-left: 12px;
    }
  }
  &__studies {
    display: flex;
    align-items: center;
    gap: 32px;
    height: 68px;
    padding: 0 32px;
    overflow-x: auto;
    border-bottom: 1px solid var(--border);
    &::-webkit-scrollbar {
      display: none;
    }
  }
  &__study {
    flex-shrink: 0;
    font-size: 20px;
    line-height: 68px;
    color: var(--text-tertiary);
    &.is-active {
      color: var(--text-primary);
    }
  }
  &__study-split {
    flex-shrink: 0;
    width: 1px;
    height: 24px;
    background: var(--border);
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

.kline-sheet {
  background: #1e1e1e;
  padding-bottom: calc(32px + env(safe-area-inset-bottom));
  &__handle {
    width: 72px;
    height: 8px;
    margin: 16px auto 8px;
    border-radius: 8px;
    background: #3a3a3a;
  }
  &__title {
    padding: 24px 32px 16px;
    font-size: 32px;
    font-weight: 600;
    color: #fff;
  }
  &__grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 20px;
    padding: 16px 32px;
    button {
      height: 72px;
      border: 1px solid transparent;
      border-radius: 12px;
      background: #272727;
      color: #fff;
      font-size: 26px;
      &.is-active {
        border-color: #fff;
      }
    }
  }
  &__option {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    height: 96px;
    padding: 0 32px;
    border: 0;
    background: transparent;
    color: #fff;
    font-size: 30px;
    i {
      font-style: normal;
      color: #03c376;
    }
  }
}
</style>
