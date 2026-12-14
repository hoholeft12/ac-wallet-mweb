const C1 = '#D5B74A'
const C2 = '#C56BB7'
const C3 = '#7F72B7'

export const MAIN_STUDIES = ['MA', 'EMA', 'BOLL', 'SAR']
export const SUB_STUDIES = ['VOL', 'MACD', 'KDJ', 'RSI', 'OBV']
export const STUDY_COLORS = { C1, C2, C3 }

const finite = (v) => v != null && Number.isFinite(Number(v))

export function sma(values, period) {
  const out = []
  let sum = 0
  for (let i = 0; i < values.length; i++) {
    sum += values[i]
    if (i >= period) sum -= values[i - period]
    out.push(i >= period - 1 ? sum / period : null)
  }
  return out
}

export function ema(period, values) {
  const out = new Array(values.length).fill(null)
  if (values.length < period) return out
  const k = 2 / (period + 1)
  let seed = 0
  for (let i = 0; i < period; i++) seed += Number(values[i]) || 0
  let prev = seed / period
  out[period - 1] = prev
  for (let i = period; i < values.length; i++) {
    prev = (Number(values[i]) || 0) * k + prev * (1 - k)
    out[i] = prev
  }
  return out
}

function std(values, period) {
  const out = []
  for (let i = 0; i < values.length; i++) {
    if (i < period - 1) {
      out.push(null)
      continue
    }
    const slice = values.slice(i - period + 1, i + 1)
    const mean = slice.reduce((a, b) => a + b, 0) / period
    const variance = slice.reduce((a, b) => a + (b - mean) ** 2, 0) / period
    out.push(Math.sqrt(variance))
  }
  return out
}

/** Wilder parabolic SAR: AF starts at 0.02, steps 0.02, caps at 0.2 */
export function computeSAR(highs, lows) {
  const n = highs.length
  const out = new Array(n).fill(null)
  if (n < 2) return out
  const afStep = 0.02
  const afMax = 0.2
  let uptrend = highs[1] >= highs[0]
  let af = afStep
  let ep = uptrend ? highs[0] : lows[0]
  let sar = uptrend ? lows[0] : highs[0]
  out[0] = sar
  for (let i = 1; i < n; i++) {
    const prevSar = sar
    sar = prevSar + af * (ep - prevSar)
    if (uptrend) {
      sar = Math.min(sar, lows[i - 1], i >= 2 ? lows[i - 2] : lows[i - 1])
      if (lows[i] < sar) {
        uptrend = false
        sar = ep
        ep = lows[i]
        af = afStep
      } else if (highs[i] > ep) {
        ep = highs[i]
        af = Math.min(af + afStep, afMax)
      }
    } else {
      sar = Math.max(sar, highs[i - 1], i >= 2 ? highs[i - 2] : highs[i - 1])
      if (highs[i] > sar) {
        uptrend = true
        sar = ep
        ep = highs[i]
        af = afStep
      } else if (lows[i] < ep) {
        ep = lows[i]
        af = Math.min(af + afStep, afMax)
      }
    }
    out[i] = sar
  }
  return out
}

export function computeStudies(bars) {
  const closes = bars.map((b) => b.close)
  const highs = bars.map((b) => b.high)
  const lows = bars.map((b) => b.low)
  const vols = bars.map((b) => b.vol || 0)
  const times = bars.map((b) => b.time)

  const ma5 = sma(closes, 5)
  const ma10 = sma(closes, 10)
  const ma20 = sma(closes, 20)
  const ema5 = ema(5, closes)
  const ema10 = ema(10, closes)
  const ema20 = ema(20, closes)
  const mid = sma(closes, 20)
  const dev = std(closes, 20)
  const bollUp = mid.map((m, i) => (m == null ? null : m + 2 * dev[i]))
  const bollDn = mid.map((m, i) => (m == null ? null : m - 2 * dev[i]))
  const sar = computeSAR(highs, lows)

  const volMa5 = sma(vols, 5)
  const volMa10 = sma(vols, 10)

  const ema12 = ema(12, closes)
  const ema26 = ema(26, closes)
  const dif = ema12.map((v, i) => (v == null || ema26[i] == null ? null : v - ema26[i]))
  const dea = ema(9, dif.map((v) => (v == null ? 0 : v))).map((v, i) => (dif[i] == null || i < 33 ? null : v))
  const macd = dif.map((v, i) => (v == null || dea[i] == null ? null : (v - dea[i]) * 2))

  const kdjK = []
  const kdjD = []
  const kdjJ = []
  let kv = 50
  let dv = 50
  for (let i = 0; i < closes.length; i++) {
    const from = Math.max(0, i - 8)
    let hh = -Infinity
    let ll = Infinity
    for (let j = from; j <= i; j++) {
      if (highs[j] > hh) hh = highs[j]
      if (lows[j] < ll) ll = lows[j]
    }
    const rsv = hh === ll ? 50 : ((closes[i] - ll) / (hh - ll)) * 100
    kv = (2 * kv + rsv) / 3
    dv = (2 * dv + kv) / 3
    kdjK.push(kv)
    kdjD.push(dv)
    kdjJ.push(3 * kv - 2 * dv)
  }

  const gains = [0]
  const losses = [0]
  for (let i = 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1]
    gains.push(Math.max(0, diff))
    losses.push(Math.max(0, -diff))
  }
  const avgGain = sma(gains, 14)
  const avgLoss = sma(losses, 14)
  const rsi = avgGain.map((g, i) => {
    const loss = avgLoss[i]
    if (g == null || loss == null) return null
    if (loss === 0) return 100
    return 100 - 100 / (1 + g / loss)
  })

  const obv = [0]
  for (let i = 1; i < closes.length; i++) {
    const v = vols[i] || 0
    if (closes[i] > closes[i - 1]) obv.push(obv[i - 1] + v)
    else if (closes[i] < closes[i - 1]) obv.push(obv[i - 1] - v)
    else obv.push(obv[i - 1])
  }

  return {
    times,
    ma5,
    ma10,
    ma20,
    ema5,
    ema10,
    ema20,
    bollUp,
    bollMid: mid,
    bollDn,
    sar,
    vols,
    volMa5,
    volMa10,
    dif,
    dea,
    macd,
    kdjK,
    kdjD,
    kdjJ,
    rsi,
    obv
  }
}

export function linePoints(times, values) {
  const out = []
  for (let i = 0; i < times.length; i++) {
    if (!finite(values[i])) continue
    out.push({ time: times[i], value: Number(values[i]) })
  }
  return out
}
