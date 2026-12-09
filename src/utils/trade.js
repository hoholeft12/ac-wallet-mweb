import { getWallets } from '@/api/trade'
import { getToken } from '@/utils/request'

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

/* ---------- wallets (logged-in) ---------- */

let walletsPromise = null
let walletsToken = ''

/** Custodial wallets, cached per login token */
export function loadWallets() {
  const token = getToken()
  if (!token) return Promise.resolve([])
  if (walletsPromise && walletsToken === token) return walletsPromise
  walletsToken = token
  walletsPromise = getWallets({ silent: true })
    .then((res) => (res && res.ok && Array.isArray(res.data) ? res.data : []))
    .catch(() => [])
    .then((list) => {
      if (!list.length) walletsPromise = null
      return list
    })
  return walletsPromise
}

/** Wallet address for a chain; EVM chains share one address so fall back to any EVM wallet */
export function walletFor(wallets, chain) {
  const c = String(chain || '').toLowerCase()
  const exact = wallets.find((w) => w.chain === c)
  if (exact) return exact.address
  if (c === 'solana') return ''
  const evm = wallets.find((w) => w.chain !== 'solana' && /^0x/i.test(w.address || ''))
  return evm ? evm.address : ''
}
