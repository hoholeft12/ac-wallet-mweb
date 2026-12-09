import { formatAmount, formatPrice } from '@/utils/format'

/** 扫链卡片风险阈值（与 Flutter ScanRiskThresholds 一致）。 */
export const SCAN_RISK = { holdingPercent: 30, buyTaxPercent: 10, devCreatedCount: 20 }

const num = (v) => {
  if (v === null || v === undefined) return NaN
  const t = String(v).trim().replace(/%$/, '').trim()
  return t === '' ? NaN : Number(t)
}

const isZero = (v) => {
  const n = num(v)
  return isNaN(n) || n === 0
}

/** 百分数（可带 %）是否 >= threshold；空值不命中。 */
export const percentHit = (v, threshold) => {
  const n = num(v)
  return !isNaN(n) && n >= threshold
}

export const holdingHit = (v) => percentHit(v, SCAN_RISK.holdingPercent)
export const taxHit = (v) => percentHit(v, SCAN_RISK.buyTaxPercent)
export const devCreatedHit = (count) => count !== null && count !== undefined && count >= SCAN_RISK.devCreatedCount

/** 持仓占比：最多 2 位小数，去尾零；空 / 0 / 负 => 0%。 */
export function holdingPercent(v) {
  const n = num(v)
  if (isNaN(n) || n <= 0) return '0%'
  return `${Number(n.toFixed(2))}%`
}

/** 持仓占比；读不到显示 --（狙击 / 捆绑）。 */
export function holdersPercentLabel(v) {
  return v === null || v === undefined || String(v).trim() === '' ? '--' : holdingPercent(v)
}

/** 税率：空 / -- => 0%。 */
export function percentOrZero(v) {
  const n = num(v)
  if (isNaN(n)) return '0%'
  return `${Number(n.toFixed(2))}%`
}

/** 窗口涨跌：>=100 取整，其余 1 位小数；0 => 0%。 */
export function windowChangeLabel(v) {
  const n = num(v)
  if (isNaN(n) || n === 0) return '0%'
  const abs = Math.abs(n)
  const rounded = abs >= 100 ? Math.round(abs) : Number(abs.toFixed(1))
  if (rounded === 0) return '0%'
  return `${n < 0 ? '-' : '+'}${rounded}%`
}

export const changeSign = (v) => {
  const n = num(v)
  return isNaN(n) ? 0 : Math.sign(n)
}

/** 紧凑美元：$1.2k / $3.4M，0 / 空 => $0（Flutter 把 K 小写）。 */
export function scanUsd(v) {
  if (isZero(v)) return '$0'
  const text = formatAmount(v)
  return text.endsWith('K') ? `${text.slice(0, -1)}k` : text
}

/** 现价（无前缀），0 / 空 => 0。 */
export function scanPrice(v) {
  if (isZero(v)) return '0'
  return formatPrice(v, { prefix: '' })
}

/** 持有人数 / 笔数紧凑：>=1 万走 K/M/B。 */
export function compactCount(v) {
  const n = Number(v)
  if (isNaN(n)) return String(v === undefined || v === null ? 0 : v)
  const abs = Math.abs(n)
  if (abs < 10000) return String(n)
  const [unit, suffix] = abs < 1e6 ? [1e3, 'K'] : abs < 1e9 ? [1e6, 'M'] : [1e9, 'B']
  const scaled = abs / unit
  const text = scaled >= 100 ? String(Math.floor(scaled)) : String(Math.floor(scaled * 10) / 10)
  return `${n < 0 ? '-' : ''}${text}${suffix}`
}

/** 上线时长：Ns / Nm / Nh / Nd。 */
export function ageLabel(iso, now = Date.now()) {
  if (!iso) return ''
  const t = Date.parse(iso)
  if (isNaN(t)) return ''
  const secs = Math.floor((now - t) / 1000)
  if (secs < 60) return `${Math.min(59, Math.max(1, secs))}s`
  const mins = Math.floor(secs / 60)
  if (mins < 60) return `${mins}m`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h`
  return `${Math.floor(hours / 24)}d`
}

/** 内盘进度 0~1；已迁移栏恒为 1。 */
export function bondingFraction(raw, tab) {
  if (tab === 'filled') return 1
  const n = num(raw)
  if (isNaN(n) || n <= 0) return 0
  return Math.min(1, n / 100)
}

const SEC_HARD = [
  ['is_honeypot', '貔貅'],
  ['is_mintable', '可增发'],
  ['freezable', '可冻结'],
  ['is_proxy', '代理合约'],
  ['hidden_owner', '隐藏 Owner'],
  ['cannot_sell_all', '不能卖完']
]

/** 命中的硬风险项文案（安全项为真即风险）。 */
export function securityHits(security) {
  if (!security) return []
  return SEC_HARD.filter(([key]) => security[key] === true).map(([, label]) => label)
}

export const DEV_STATUS = {
  hold: { label: '', cls: 'is-hold' },
  add: { label: '加仓', cls: 'is-add' },
  reduce: { label: '减仓', cls: 'is-reduce' },
  close: { label: '清仓', cls: 'is-close' }
}

export const tokenKey = (t) => `${t.chain}:${t.address}`

/** trench.holder_change_1h（可空）=> number，缺失为 0。 */
export const holderChangeOf = (trench) => {
  const v = trench && trench.holder_change_1h
  const n = Number(v)
  return v === null || v === undefined || isNaN(n) ? 0 : n
}
