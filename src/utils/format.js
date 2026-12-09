const SUB = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉']

const toNum = (v) => {
  if (v === null || v === undefined || v === '') return NaN
  return Number(v)
}

const subscript = (n) => String(n).split('').map((c) => SUB[Number(c)]).join('')

/** Add thousands separators to an integer-part string */
const withComma = (intStr) => intStr.replace(/\B(?=(\d{3})+(?!\d))/g, ',')

/**
 * Format token price. Tiny prices collapse leading zeros: 0.0000001234 -> $0.0₆1234
 */
export function formatPrice(value, { prefix = '$', sig = 4 } = {}) {
  const n = toNum(value)
  if (isNaN(n)) return '--'
  if (n === 0) return `${prefix}0`
  const abs = Math.abs(n)
  const sign = n < 0 ? '-' : ''
  if (abs >= 1) {
    const [i, d = ''] = abs.toFixed(abs >= 1000 ? 2 : 4).split('.')
    const dec = d.replace(/0+$/, '')
    return `${sign}${prefix}${withComma(i)}${dec ? '.' + dec : ''}`
  }
  const fixed = abs.toFixed(20)
  const decimals = fixed.split('.')[1]
  const zeros = decimals.match(/^0*/)[0].length
  if (zeros >= 4) {
    const rest = decimals.slice(zeros, zeros + sig).replace(/0+$/, '') || '0'
    return `${sign}${prefix}0.0${subscript(zeros)}${rest}`
  }
  const dec = decimals.slice(0, zeros + sig).replace(/0+$/, '')
  return `${sign}${prefix}0.${dec}`
}

/**
 * Compact amount: 1.23K / 4.56M / 7.89B / 1.2T
 */
export function formatAmount(value, { prefix = '$', digits = 2 } = {}) {
  const n = toNum(value)
  if (isNaN(n)) return '--'
  const abs = Math.abs(n)
  const sign = n < 0 ? '-' : ''
  const units = [
    [1e12, 'T'],
    [1e9, 'B'],
    [1e6, 'M'],
    [1e3, 'K']
  ]
  for (const [base, unit] of units) {
    if (abs >= base) {
      return `${sign}${prefix}${(abs / base).toFixed(digits).replace(/\.?0+$/, '')}${unit}`
    }
  }
  return `${sign}${prefix}${abs.toFixed(digits).replace(/\.?0+$/, '') || '0'}`
}

/**
 * Full amount with thousands separators: 12,345.67
 */
export function formatNumber(value, digits = 2) {
  const n = toNum(value)
  if (isNaN(n)) return '--'
  const [i, d] = Math.abs(n).toFixed(digits).split('.')
  return `${n < 0 ? '-' : ''}${withComma(i)}${d ? '.' + d : ''}`
}

/**
 * Percent from API (already in percent units, "2.15" => +2.15%)
 */
export function formatPercent(value, { sign = true, digits = 2 } = {}) {
  const n = toNum(value)
  if (isNaN(n)) return '--'
  const s = Math.abs(n) >= 1000 ? formatAmount(Math.abs(n), { prefix: '', digits: 1 }) : Math.abs(n).toFixed(digits)
  const prefix = n > 0 && sign ? '+' : n < 0 ? '-' : ''
  return `${prefix}${s}%`
}

/**
 * Signed percent without abbreviation: "+12.34%", "-5.10%", zero -> "0%"
 */
export function formatSignedPercent(value, digits = 2) {
  const n = toNum(value)
  if (isNaN(n)) return '--'
  if (n === 0) return '0%'
  const [i, d] = Math.abs(n).toFixed(digits).split('.')
  return `${n > 0 ? '+' : '-'}${withComma(i)}${d ? '.' + d : ''}%`
}

/** Portfolio USD: $1,234.56; positive dust shows "<$0.01"; empty -> "--" */
export function formatAssetUsd(value) {
  const n = toNum(value)
  if (isNaN(n)) return '--'
  if (n > 0 && n < 0.01) return '<$0.01'
  return `${n < 0 ? '-' : ''}$${formatNumber(Math.abs(n), 2)}`
}

/** Signed USD: +$12.34 / -$5.00 / $0.00 */
export function formatSignedUsd(value) {
  const n = toNum(value)
  if (isNaN(n)) return '--'
  if (n === 0) return '$0.00'
  return `${n > 0 ? '+' : '-'}$${formatNumber(Math.abs(n), 2)}`
}

/** 'up' | 'down' | 'flat' for color classes */
export function trendOf(value) {
  const n = toNum(value)
  if (isNaN(n) || n === 0) return 'flat'
  return n > 0 ? 'up' : 'down'
}

/** Shorten address: 0x1234...abcd */
export function shortAddress(addr, head = 4, tail = 4) {
  if (!addr) return ''
  if (addr.length <= head + tail + 3) return addr
  return `${addr.slice(0, head)}...${addr.slice(-tail)}`
}

const pad2 = (n) => String(n).padStart(2, '0')

/**
 * Relative time for RFC3339 / Unix seconds / Unix ms: 12秒前 / 5分钟前 / 3小时前; older -> MM-DD HH:mm
 */
export function formatTimeAgo(value) {
  if (value === null || value === undefined || value === '') return '--'
  let ms
  if (typeof value === 'number' || /^\d+$/.test(String(value))) {
    const n = Number(value)
    ms = String(Math.trunc(n)).length >= 13 ? n : n * 1000
  } else {
    ms = Date.parse(value)
  }
  if (isNaN(ms)) return '--'
  const diff = Math.max(0, Math.floor((Date.now() - ms) / 1000))
  if (diff < 60) return `${diff}秒前`
  if (diff < 3600) return `${Math.floor(diff / 60)}分钟前`
  if (diff < 86400) return `${Math.floor(diff / 3600)}小时前`
  const d = new Date(ms)
  return `${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

export default {
  formatPrice,
  formatAmount,
  formatNumber,
  formatPercent,
  formatSignedPercent,
  trendOf,
  shortAddress,
  formatTimeAgo
}
