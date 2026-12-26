import { getTradeSettings, getWallets } from '@/api/trade'
import { getToken } from '@/utils/request'
import { flattenWalletRows } from '@/utils/walletRows'

export const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000'
export const WSOL_MINT = 'So11111111111111111111111111111111111111112'

/** Default spot pair when the route has none: WBNB on BSC (paid in USDT) */
export const DEFAULT_PAIR = { chain: 'bsc', address: '0xbb4cdb9cbd36b01bd1cbaebf2de08d9173bc095c' }

/** Default slippage 5% (500 bps), same as the order API default */
export const DEFAULT_SLIPPAGE_BPS = 500

/** Platform fee for meme trades: Anubis 0.5%, other chains 1% (quote.platform_fee_bps) */
export const platformFeeBps = (chain) => (chain === 'anubis' ? 50 : 100)

/** Stable quote assets per chain (Flutter spot_quote_mint.dart `_knownQuoteAssets`) */
const STABLES = {
  solana: [
    { symbol: 'USDT', address: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', decimals: 6 },
    { symbol: 'USDC', address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', decimals: 6 }
  ],
  ethereum: [
    { symbol: 'USDT', address: '0xdac17f958d2ee523a2206206994597c13d831ec7', decimals: 6 },
    { symbol: 'USDC', address: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48', decimals: 6 }
  ],
  bsc: [
    { symbol: 'USDT', address: '0x55d398326f99059ff775485246999027b3197955', decimals: 18 },
    { symbol: 'USDC', address: '0x8ac76a51cc950d9822d68b83fe1ad97b32cd580d', decimals: 18 },
    { symbol: 'USD1', address: '0x8d0d000ee44948fc98c9b98a4fa4921476f08b0d', decimals: 18 }
  ],
  base: [
    { symbol: 'USDC', address: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913', decimals: 6 },
    { symbol: 'USDT', address: '0xfde4c96c8593536e31f229ea8f37b2ada2699bb2', decimals: 6 }
  ],
  polygon: [
    { symbol: 'USDC', address: '0x3c499c542cef5e3811e1192ce70d8cc03d5c3359', decimals: 6 },
    { symbol: 'USDT', address: '0xc2132d05d31c914a87c6611c10748aeb04b58e8f', decimals: 6 }
  ],
  arbitrum: [
    { symbol: 'USDC', address: '0xaf88d065e77c8cc2239327c5edb3a432268e5831', decimals: 6 },
    { symbol: 'USDT', address: '0xfd086bc7cd5c481dcc9c85ebe478a1c0b69fcbb9', decimals: 6 }
  ],
  robinhood: [{ symbol: 'USDG', address: '0x5fc5360d0400a0fd4f2af552add042d716f1d168', decimals: 6 }],
  anubis: [
    { symbol: 'USDT', address: '0xdfb6a28bc6dc51fed17c27c880f2c66cdd040a3e', decimals: 6 },
    { symbol: 'USDC', address: '0x7dd9c7cbc32df500fa3c06fd60cd62c4e97b2eef', decimals: 6 }
  ]
}

const NATIVE_SYMBOL = {
  solana: 'SOL',
  bsc: 'BNB',
  base: 'ETH',
  ethereum: 'ETH',
  arbitrum: 'ETH',
  robinhood: 'ETH',
  polygon: 'POL',
  anubis: 'DAI'
}

const sameAddr = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase()

/**
 * Pay / receive assets for a spot pair: stables first, then the chain native.
 * `natives` is GET /native-coin-info data. Anubis' native "DAI" is an ERC20, so it keeps its contract.
 * The traded token itself is excluded (e.g. trading WBNB can't be paid with BNB).
 */
export function quoteAssetsFor(chain, natives = [], tokenAddress = '') {
  const c = String(chain || '').toLowerCase()
  const nativeRow = natives.find((n) => n.chain === c && n.type !== 'stable')
  const stableRows = natives.filter((n) => n.chain === c && n.type === 'stable')
  const list = (STABLES[c] || []).map((s) => ({ ...s, price: '1', logo: '' }))
  stableRows.forEach((s) => {
    if (!list.some((x) => sameAddr(x.address, s.coin_address))) {
      list.push({ symbol: s.coin_symbol, address: s.coin_address, decimals: 18, price: s.coin_price || '1', logo: s.coin_logo })
    }
  })
  const nativeSymbol = (nativeRow && nativeRow.coin_symbol) || NATIVE_SYMBOL[c]
  if (nativeSymbol) {
    const wrapped = (nativeRow && nativeRow.coin_address) || ''
    let mint = ZERO_ADDRESS
    if (c === 'solana') mint = WSOL_MINT
    else if (c === 'anubis') mint = wrapped || ZERO_ADDRESS
    list.push({
      symbol: nativeSymbol,
      address: mint,
      wrapped,
      decimals: c === 'solana' ? 9 : 18,
      price: (nativeRow && nativeRow.coin_price) || '',
      logo: (nativeRow && nativeRow.coin_logo) || '',
      native: true
    })
  }
  return list.filter((a) => !sameAddr(a.address, tokenAddress) && !sameAddr(a.wrapped, tokenAddress))
}

/* ---------- decimal strings (no float rounding on wei amounts) ---------- */

const DECIMAL_RE = /^\d*\.?\d*$/

/** Keep digits and a single dot, cap fractional digits: "01.2345" -> "1.23" (decimals 2) */
export function sanitizeAmount(input, decimals = 18) {
  let s = String(input || '').replace(/[^\d.]/g, '')
  const dot = s.indexOf('.')
  if (dot >= 0) s = s.slice(0, dot + 1) + s.slice(dot + 1).replace(/\./g, '')
  if (s.startsWith('.')) s = '0' + s
  s = s.replace(/^0+(?=\d)/, '')
  const [i, f] = s.split('.')
  if (f !== undefined && decimals >= 0) return `${i}.${f.slice(0, decimals)}`
  return s
}

/** "1.5", 18 -> "1500000000000000000" */
export function toBaseUnits(amount, decimals) {
  const s = String(amount || '').trim()
  if (!s || !DECIMAL_RE.test(s)) return '0'
  const [i = '', f = ''] = s.split('.')
  const raw = `${i}${f.padEnd(decimals, '0').slice(0, decimals)}`.replace(/^0+/, '')
  return raw || '0'
}

/** "1500000000000000000", 18 -> "1.5" */
export function fromBaseUnits(raw, decimals) {
  const s = String(raw === null || raw === undefined ? '' : raw).trim()
  if (!/^\d+$/.test(s)) return ''
  if (!decimals) return s.replace(/^0+(?=\d)/, '')
  const padded = s.padStart(decimals + 1, '0')
  const i = padded.slice(0, -decimals).replace(/^0+(?=\d)/, '')
  const f = padded.slice(-decimals).replace(/0+$/, '')
  return f ? `${i}.${f}` : i
}

/** Readable amount for display, capped at `digits` significant fractional digits */
export function displayAmount(value, digits = 6) {
  const n = Number(value)
  if (!isFinite(n) || value === '' || value === null || value === undefined) return '--'
  if (n === 0) return '0'
  if (Math.abs(n) >= 1) {
    return n.toLocaleString('en-US', { maximumFractionDigits: Math.min(digits, Math.abs(n) >= 1000 ? 2 : 4) })
  }
  return Number(n.toPrecision(digits)).toString()
}

/** Plain decimal string for a float, never exponent notation: 1e-7 -> "0.0000001" */
export function plainDecimal(n, decimals = 18) {
  if (!isFinite(n) || n <= 0) return '0'
  const fixed = n.toFixed(Math.min(decimals, 20))
  return fixed.includes('.') ? fixed.replace(/\.?0+$/, '') : fixed
}

const splitDec = (value) => {
  const raw = String(value === null || value === undefined || value === '' ? '0' : value).trim()
  const neg = raw.startsWith('-')
  const body = neg ? raw.slice(1) : raw
  const [i = '0', f = ''] = body.split('.')
  return { neg, i: i.replace(/^0+(?=\d)/, '') || '0', f: f.replace(/0+$/, '') }
}

const padFrac = (a, b) => {
  const n = Math.max(a.length, b.length)
  return [a.padEnd(n, '0'), b.padEnd(n, '0'), n]
}

/** Compare decimal strings: 1 if a > b, -1 if a < b, 0 if equal */
export function compareDecimal(a, b) {
  const left = splitDec(a)
  const right = splitDec(b)
  if (left.neg !== right.neg) return left.neg ? -1 : 1
  const sign = left.neg ? -1 : 1
  if (left.i.length !== right.i.length) return left.i.length > right.i.length ? sign : -sign
  if (left.i !== right.i) return left.i > right.i ? sign : -sign
  const [lf, rf] = padFrac(left.f, right.f)
  if (lf === rf) return 0
  return lf > rf ? sign : -sign
}

const digitsOf = (value) => String(value || '0').replace(/^0+(?=\d)/, '') || '0'

const cmpDigits = (a, b) => {
  const left = digitsOf(a)
  const right = digitsOf(b)
  if (left.length !== right.length) return left.length > right.length ? 1 : -1
  if (left === right) return 0
  return left > right ? 1 : -1
}

const addDigits = (a, b) => {
  let carry = 0
  let out = ''
  const left = digitsOf(a)
  const right = digitsOf(b)
  const n = Math.max(left.length, right.length)
  const aa = left.padStart(n, '0')
  const bb = right.padStart(n, '0')
  for (let i = n - 1; i >= 0; i--) {
    const sum = Number(aa[i]) + Number(bb[i]) + carry
    out = String(sum % 10) + out
    carry = sum >= 10 ? 1 : 0
  }
  if (carry) out = '1' + out
  return digitsOf(out)
}

const subDigits = (a, b) => {
  let borrow = 0
  let out = ''
  const left = digitsOf(a)
  const right = digitsOf(b).padStart(left.length, '0')
  for (let i = left.length - 1; i >= 0; i--) {
    let diff = Number(left[i]) - Number(right[i] || '0') - borrow
    if (diff < 0) {
      diff += 10
      borrow = 1
    } else {
      borrow = 0
    }
    out = String(diff) + out
  }
  return digitsOf(out)
}

const mulDigits = (a, b) => {
  const left = digitsOf(a)
  const right = digitsOf(b)
  if (left === '0' || right === '0') return '0'
  const out = new Array(left.length + right.length).fill(0)
  for (let i = left.length - 1; i >= 0; i--) {
    for (let j = right.length - 1; j >= 0; j--) {
      const prod = Number(left[i]) * Number(right[j]) + out[i + j + 1]
      out[i + j + 1] = prod % 10
      out[i + j] += Math.floor(prod / 10)
    }
  }
  return digitsOf(out.join(''))
}

const divDigits = (a, b) => {
  const divisor = digitsOf(b)
  let rem = '0'
  let out = ''
  const src = digitsOf(a)
  for (let i = 0; i < src.length; i++) {
    rem = digitsOf(rem + src[i])
    let q = 0
    while (cmpDigits(rem, divisor) >= 0) {
      rem = subDigits(rem, divisor)
      q += 1
    }
    out += String(q)
  }
  return digitsOf(out)
}

const toScaled = (value, scale) => {
  const { neg, i, f } = splitDec(value)
  const frac = (f + '0'.repeat(scale)).slice(0, scale)
  return { neg, digits: digitsOf(`${i}${frac}`) }
}

const fromScaled = (value, scale) => {
  const neg = value.neg && value.digits !== '0'
  let digits = value.digits
  if (scale <= 0) return `${neg ? '-' : ''}${digits}`
  digits = digits.padStart(scale + 1, '0')
  const i = digits.slice(0, -scale).replace(/^0+(?=\d)/, '')
  const f = digits.slice(-scale).replace(/0+$/, '')
  return `${neg ? '-' : ''}${f ? `${i}.${f}` : i}`
}

const addScaled = (a, b) => {
  if (!a.neg && !b.neg) return { neg: false, digits: addDigits(a.digits, b.digits) }
  if (a.neg && b.neg) return { neg: true, digits: addDigits(a.digits, b.digits) }
  const cmp = cmpDigits(a.digits, b.digits)
  if (cmp === 0) return { neg: false, digits: '0' }
  if (cmp > 0) return { neg: a.neg, digits: subDigits(a.digits, b.digits) }
  return { neg: b.neg, digits: subDigits(b.digits, a.digits) }
}

export function addDecimal(a, b) {
  const scale = Math.max(splitDec(a).f.length, splitDec(b).f.length, 0)
  return fromScaled(addScaled(toScaled(a, scale), toScaled(b, scale)), scale)
}

export function subDecimal(a, b) {
  const right = splitDec(b)
  const flipped = `${right.neg ? '' : '-'}${right.i}${right.f ? `.${right.f}` : ''}`
  return addDecimal(a, flipped === '-0' ? '0' : flipped)
}

/** amount * percent / 100, truncated toward zero to `decimals` places */
export function percentOf(amount, percent, decimals = 18) {
  const scale = Math.max(decimals, 0)
  const scaled = toScaled(amount, scale + 4)
  const pct = String(Math.max(0, Math.floor(Number(percent) || 0)))
  const raw = divDigits(mulDigits(scaled.digits, pct), '100')
  const cut = raw.length > 4 ? raw.slice(0, -4) || '0' : '0'
  return fromScaled({ neg: scaled.neg, digits: digitsOf(cut) }, scale)
}

export function amountMeetsMinUnit(amount, decimals) {
  if (compareDecimal(amount, '0') <= 0) return false
  if (!(decimals >= 0)) return true
  return toBaseUnits(amount, decimals) !== '0'
}

export function amountExceedsAvailable(amount, available, decimals) {
  if (compareDecimal(amount, '0') <= 0) return false
  const bal = available === null || available === undefined || available === '' ? '0' : available
  if (!(decimals > 0)) return compareDecimal(amount, bal) > 0
  return cmpDigits(toBaseUnits(amount, decimals) || '0', toBaseUnits(bal, decimals) || '0') > 0
}

/** Flutter spotLimitOrderCondition: trigger above last price uses >=, otherwise <= */
export function limitOrderCondition(triggerPrice, lastPrice) {
  return compareDecimal(triggerPrice, lastPrice || triggerPrice) > 0 ? 3 : 4
}

const WRAPPED_NATIVE = {
  ethereum: ['0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2'],
  bsc: ['0xbb4cdb9cbd36b01bd1cbaebf2de08d9173bc095c'],
  base: ['0x4200000000000000000000000000000000000006'],
  robinhood: ['0x0bd7d308f8e1639fab988df18a8011f41eacad73'],
  polygon: ['0x0d500b1d8e8ef31e21c99d1db9a6444d3adf1270', '0x0000000000000000000000000000000000001010'],
  arbitrum: ['0x82af49447d8a07e3bd95bd0d56f35241523fbab1'],
  anubis: ['0x83fd06f0846d9d90b3016bf670efe2e0b11cde14']
}

export function indexBalances(data, chain, walletAddress) {
  const byAddress = {}
  const bySymbol = {}
  const c = String(chain || '').toLowerCase()
  const want = String(walletAddress || '').toLowerCase()
  const rows = Object.values(data || {})
    .flatMap((group) => (Array.isArray(group) ? group : [group]))
    .filter((w) => w && String(w.chain || '').toLowerCase() === c)
  const matched = want ? rows.filter((w) => String(w.address || '').toLowerCase() === want) : rows
  const source = matched.length || rows.length !== 1 ? matched : rows
  source
    .flatMap((w) => w.assets || [])
    .forEach((a) => {
      const addr = String(a.address || '').toLowerCase()
      if (addr) byAddress[addr] = a.amount || '0'
      if (a.symbol) bySymbol[String(a.symbol).toUpperCase()] = a.amount || '0'
    })
  return { byAddress, bySymbol }
}

export function balanceOf(balances, asset) {
  if (!balances || !asset) return null
  const key = String(asset.address || '').toLowerCase()
  if (key && balances.byAddress[key] !== undefined && balances.byAddress[key] !== null && balances.byAddress[key] !== '') {
    return balances.byAddress[key]
  }
  if (asset.wrapped) {
    const wrapped = String(asset.wrapped).toLowerCase()
    if (balances.byAddress[wrapped] !== undefined && balances.byAddress[wrapped] !== null && balances.byAddress[wrapped] !== '') {
      return balances.byAddress[wrapped]
    }
  }
  if (asset.native && asset.symbol) {
    const sym = String(asset.symbol).toUpperCase()
    if (balances.bySymbol[sym] !== undefined && balances.bySymbol[sym] !== null && balances.bySymbol[sym] !== '') {
      return balances.bySymbol[sym]
    }
  }
  if (asset.native && String(asset.symbol || '').toUpperCase() === 'DAI') {
    const dai = balances.byAddress['0x83fd06f0846d9d90b3016bf670efe2e0b11cde14']
    if (dai !== undefined && dai !== null && dai !== '') return dai
  }
  return '0'
}

export function nativeBalanceOf(balances, payAssets, chain) {
  const native = (payAssets || []).find((a) => a.native)
  if (native) return balanceOf(balances, native) || '0'
  if (String(chain || '').toLowerCase() === 'anubis' && balances) {
    return balances.byAddress['0x83fd06f0846d9d90b3016bf670efe2e0b11cde14'] || balances.bySymbol.DAI || '0'
  }
  return '0'
}

export function recordGasFromError(chain, err, preset) {
  const reason = String((err && err.reason) || '')
  if (reason !== 'trade.insufficient_balance' && reason !== 'trade.insufficient_gas') return
  const meta = (err && (err.metadata || err.meta)) || {}
  recordGasReserve(chain, meta.gas_reserve, preset)
}

export function snapshotSetting(item) {
  if (!item) return null
  return {
    id: item.id || '',
    name: item.name || '',
    slippageBps: Number(item.slippage_bps) > 0 ? Number(item.slippage_bps) : 0,
    autoSlippage: item.auto_slippage_bps === true || item.auto_slippage_bps === 1,
    mev: Boolean(item.mev),
    priorityFee: [0, 1, 2].includes(Number(item.priority_fee)) ? Number(item.priority_fee) : 0,
    slots: Array.isArray(item.slots) ? item.slots.map((s) => String(s)) : [],
    tradeType: item.trade_type
  }
}

export async function loadTradeSetting(chain, address) {
  if (!getToken() || !address) return null
  try {
    // EVM 几条链共用一个地址，每条链买卖各一行起，20 行装不下
    const res = await getTradeSettings({ address, offset: 0, limit: 100 }, { silent: true })
    const list = (res && res.ok && res.data && res.data.list) || []
    const c = String(chain || '').toLowerCase()
    const same = list.filter((it) => it && String(it.chain || '').toLowerCase() === c)
    const owned = same.filter((it) => String(it.address || '').toLowerCase() === String(address).toLowerCase())
    const pool = owned.length ? owned : same
    const isSell = (it) => Number(it.trade_type) === 3 || Number(it.trade_type) === 1 || String(it.trade_type || '').includes('SELL')
    const item = pool.find((it) => !isSell(it)) || pool[0] || null
    const sell = pool.find((it) => isSell(it))
    const snap = snapshotSetting(item)
    if (snap) {
      snap.sellSlots = sell && Array.isArray(sell.slots) ? sell.slots.map((s) => String(s)) : []
      // 买卖各有自己的一行；同名多行时和后端 preferTradeSetting 取同一行：较新的优先，自定义滑点优先于自动
      const name = orderPresetName(item.name) || item.name
      const pick = (side) =>
        snapshotSetting(
          pool
            .filter((it) => isSell(it) === side && (orderPresetName(it.name) || it.name) === name)
            .sort(
              (a, b) =>
                (Date.parse(b.updated_at) || 0) - (Date.parse(a.updated_at) || 0) ||
                Number(Boolean(a.auto_slippage_bps)) - Number(Boolean(b.auto_slippage_bps))
            )[0]
        )
      snap.buy = pick(false)
      snap.sell = pick(true)
    }
    return snap
  } catch (e) {
    return null
  }
}

/**
 * 这个方向下单用的滑点 / 网络费 / 防夹设置。没有这个方向的预设时用后端的默认（自动滑点），
 * 不拿另一个方向的顶替：下单带了 slippage_bps 后端就按它执行。没登录或没取到预设返回 null。
 */
export function settingForSide(setting, isBuy) {
  if (!setting) return null
  return (isBuy ? setting.buy : setting.sell) || snapshotSetting({ auto_slippage_bps: true })
}

export function resolveOrderPreset(setting) {
  return orderPresetName(setting && setting.name) || ''
}

export function visibleSlippageBps(setting) {
  if (!setting || setting.autoSlippage) return null
  return setting.slippageBps > 0 ? setting.slippageBps : null
}

const STABLE_SLOT_KEY = 'exchangeUsdtBuySlots'

export function oneClickBuySlots(paySymbol, nativeSlots) {
  const upper = String(paySymbol || '').toUpperCase()
  if (upper === 'USDT' || upper === 'USDC' || upper === 'USD1' || upper === 'USDG') {
    try {
      const cached = JSON.parse(localStorage.getItem(STABLE_SLOT_KEY) || 'null')
      if (Array.isArray(cached) && cached.some((s) => String(s).trim())) {
        return cached.map((s) => String(s).trim()).filter(Boolean)
      }
    } catch (e) {
      // use defaults
    }
    return ['50', '200', '500', '1000']
  }
  const native = (nativeSlots || []).map((s) => String(s).trim()).filter(Boolean)
  return native.length ? native : ['0.1', '0.2', '0.5', '1']
}

export function oneClickSellSlots(raw) {
  const source = !raw || !raw.length ? ['25', '50', '70', '100'] : raw
  return source.map((slot) => {
    const text = String(slot || '').trim()
    if (!text) return text
    return text.endsWith('%') ? text : `${text}%`
  })
}

export function sellSlotPercent(label) {
  const n = Number(String(label || '').replace('%', '').trim())
  return n > 0 ? n : 0
}

export function gasBlockMessage(blocked, isEn) {
  if (!blocked) return ''
  if (blocked.payIsNative) {
    return isEn
      ? `Insufficient ${blocked.nativeSymbol}: need ${blocked.shortfall} more to cover gas reserve ${blocked.gasReserve}. Max buy ${blocked.maxAmount} ${blocked.nativeSymbol}`
      : `${blocked.nativeSymbol} 不足：还需 ${blocked.shortfall} 以覆盖网络费预留 ${blocked.gasReserve}，最多可买 ${blocked.maxAmount} ${blocked.nativeSymbol}`
  }
  return isEn
    ? `${blocked.nativeSymbol} is not enough for network fee ${blocked.gasReserve}. Shortfall ${blocked.shortfall}`
    : `${blocked.nativeSymbol} 不足以支付网络费 ${blocked.gasReserve}，还差 ${blocked.shortfall}`
}

export function isNativeTradeAsset(chain, address) {
  const c = String(chain || '').toLowerCase()
  const value = String(address || '').trim().toLowerCase()
  if (!value) return false
  if (/^0x0{40}$/.test(value) || value === '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee') return true
  if (value === WSOL_MINT.toLowerCase()) return true
  return (WRAPPED_NATIVE[c] || []).includes(value)
}

export function isSameTradeAsset(chain, a, b) {
  const left = String(a || '').trim().toLowerCase()
  const right = String(b || '').trim().toLowerCase()
  if (!left || !right) return false
  if (left === right) return true
  return isNativeTradeAsset(chain, a) && isNativeTradeAsset(chain, b)
}

export function orderPresetName(raw) {
  const name = String(raw || '').trim()
  if (!name) return ''
  if (['P1', 'P2', 'P3'].includes(name)) return name
  const match = /^(?:preset|p)[-_\s]?([1-3])$/i.exec(name)
  return match ? `P${match[1]}` : ''
}

const GAS_TTL_MS = 60000
const gasReserves = {}

export function recordGasReserve(chain, reserve, preset) {
  const value = String(reserve || '').trim()
  if (!value || compareDecimal(value, '0') <= 0) return
  const key = `${String(chain || '').toLowerCase()}|${String(preset || '').trim().toUpperCase()}`
  gasReserves[key] = { value, at: Date.now() }
}

export function gasReserveOf(chain, preset) {
  const key = `${String(chain || '').toLowerCase()}|${String(preset || '').trim().toUpperCase()}`
  const hit = gasReserves[key]
  if (!hit || Date.now() - hit.at >= GAS_TTL_MS) return null
  return hit.value
}

export function forgetGasReserve(chain) {
  const prefix = `${String(chain || '').toLowerCase()}|`
  Object.keys(gasReserves).forEach((key) => {
    if (key.startsWith(prefix)) delete gasReserves[key]
  })
}

export function spendableAfterGas(balance, reserve) {
  const left = subDecimal(balance || '0', reserve || '0')
  return compareDecimal(left, '0') > 0 ? left : '0'
}

/** Returns a block reason, or null when gas is sufficient / reserve unknown */
export function buyGasBlock({ payIsNative, inputAmount, nativeBalance, gasReserve, nativeSymbol }) {
  const reserve = String(gasReserve || '').trim()
  if (!reserve || compareDecimal(reserve, '0') <= 0) return null
  const balance = nativeBalance || '0'
  if (payIsNative) {
    const need = addDecimal(inputAmount || '0', reserve)
    if (compareDecimal(balance, need) >= 0) return null
    return {
      payIsNative: true,
      gasReserve: reserve,
      shortfall: subDecimal(need, balance),
      maxAmount: spendableAfterGas(balance, reserve),
      nativeSymbol
    }
  }
  if (compareDecimal(balance, reserve) >= 0) return null
  return {
    payIsNative: false,
    gasReserve: reserve,
    shortfall: subDecimal(reserve, balance),
    maxAmount: '0',
    nativeSymbol
  }
}

export function isSecurityStepUp(err) {
  const reason = String((err && (err.reason || err.code)) || '').toLowerCase()
  return (
    reason === 'account.security_password_required' ||
    reason === 'account.biometric_ticket' ||
    reason.includes('security_password_required') ||
    reason.includes('biometric_ticket')
  )
}

export function isSecurityPasswordFailure(err) {
  const reason = String((err && (err.reason || err.code)) || '').toLowerCase()
  return reason.includes('security_password') && !reason.includes('required')
}

/** 该弹（或重弹）安全密码框的错误：需要验证，或密码输错。被锁、没设密码再输也没用，不算 */
export function shouldAskSecurityPassword(err) {
  return isSecurityStepUp(err) || String((err && err.reason) || '') === 'account.wrong_security_password'
}

/** 安全密码 / 谷歌验证码类错误的说明。后端这类错误多数只有 reason 没有 message；不是这类返回空串 */
export function verifyErrorText(err, isEn) {
  const text = {
    'account.security_password_required': ['请输入安全密码', 'Enter your security password'],
    'account.wrong_security_password': ['安全密码错误', 'Security password incorrect'],
    'account.security_password_locked': ['安全密码错误次数过多，请稍后再试', 'Too many wrong security passwords. Try again later.'],
    'account.security_password_not_set': ['请先设置安全密码', 'Set a security password first'],
    'account.2fa_required': ['请输入谷歌验证码', 'Enter the Google Authenticator code'],
    'account.wrong_2fa': ['谷歌验证码错误，请重新输入', 'Incorrect Google Authenticator code'],
    'account.2fa_not_set': ['请先绑定谷歌验证器', 'Link Google Authenticator first']
  }[String((err && err.reason) || '')]
  return text ? text[isEn ? 1 : 0] : ''
}

export function quoteOutDecimals({ isBuy, pairDecimals, receiveDecimals, quoteDecimals }) {
  if (isBuy) return pairDecimals > 0 ? pairDecimals : quoteDecimals > 0 ? quoteDecimals : 18
  if (receiveDecimals > 0) return receiveDecimals
  if (quoteDecimals > 0) return quoteDecimals
  return 18
}

export function buildFollowUpOrders({ isBuy, enabled, mode, rules }) {
  if (!isBuy || !enabled) return null
  if (mode === 'doubleOut') {
    return [{ price_multiplier: '2', sell_percent: '0.5', condition: 3, sell_all: false }]
  }
  if (mode !== 'custom') return null
  const list = Array.isArray(rules) ? rules : []
  const seen = { tp: new Set(), sl: new Set() }
  const out = []
  list.forEach((rule) => {
    const trigger = Number(rule.trigger)
    const sell = Number(rule.sell)
    if (!(trigger > 0) || !(sell > 0)) return
    const kind = rule.kind === 'sl' ? 'sl' : 'tp'
    if (seen[kind].has(trigger)) return
    seen[kind].add(trigger)
    const multiplier = kind === 'tp' ? 1 + trigger / 100 : Math.max(0.01, 1 - trigger / 100)
    out.push({
      price_multiplier: String(Number(multiplier.toFixed(4))),
      sell_percent: String(sell / 100),
      condition: kind === 'tp' ? 3 : 4,
      sell_all: sell >= 100
    })
  })
  return out.length ? out : null
}

export function tpslRulesIssue(rules) {
  const list = Array.isArray(rules) ? rules : []
  if (!list.length) return 'incomplete'
  const seen = { tp: new Set(), sl: new Set() }
  const sums = { tp: 0, sl: 0 }
  for (const rule of list) {
    const trigger = Number(rule.trigger)
    const sell = Number(rule.sell)
    if (!(trigger > 0) || !(sell > 0)) return 'incomplete'
    const kind = rule.kind === 'sl' ? 'sl' : 'tp'
    if (seen[kind].has(trigger)) return kind === 'tp' ? 'duplicateTakeProfit' : 'duplicateStopLoss'
    seen[kind].add(trigger)
    sums[kind] += sell
  }
  if (sums.tp > 100) return 'takeProfitSellOver100'
  if (sums.sl > 100) return 'stopLossSellOver100'
  return ''
}

/* ---------- wallets (logged-in) ---------- */

let walletsPromise = null
let walletsToken = ''

/** Drop the in-memory GET /wallet cache so the next loadWallets() hits the network. */
export function forgetWalletsCache() {
  walletsPromise = null
  walletsToken = ''
}

/**
 * Custodial wallets, cached per login token.
 * GET /wallet `data` may be a flat array or `{ [group_id]: wallet[] }`; both become a flat list.
 * An empty result clears the cache so a later retry is not stuck on [].
 */
export function loadWallets() {
  const token = getToken()
  if (!token) {
    forgetWalletsCache()
    return Promise.resolve([])
  }
  if (walletsPromise && walletsToken === token) return walletsPromise
  walletsToken = token
  const pending = getWallets({ silent: true })
    .then((res) => (res && res.ok ? flattenWalletRows(res.data) : []))
    .catch(() => [])
    .then((list) => {
      if ((!list || !list.length) && walletsPromise === pending) forgetWalletsCache()
      return list || []
    })
  walletsPromise = pending
  return pending
}

/**
 * Wallet address for a chain. EVM chains share one address, so a blank chain with a 0x address
 * still counts as an EVM wallet. A blank chain with a non-0x address is only used for Solana.
 */
export function walletFor(wallets, chain) {
  const list = flattenWalletRows(wallets)
  const c = String(chain || '').trim().toLowerCase()
  if (!c) return ''
  const exact = list.find((w) => w.address && String(w.chain || '').trim().toLowerCase() === c)
  if (exact) return exact.address
  if (c === 'solana') {
    const blank = list.find((w) => w.address && !String(w.chain || '').trim() && !/^0x/i.test(w.address))
    return blank ? blank.address : ''
  }
  const evm = list.find((w) => {
    if (!w.address || !/^0x/i.test(w.address)) return false
    return String(w.chain || '').trim().toLowerCase() !== 'solana'
  })
  return evm ? evm.address : ''
}
