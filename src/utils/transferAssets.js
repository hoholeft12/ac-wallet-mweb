/**
 * Build send/receive asset lists aligned with Flutter portfolio overview:
 * balances (incl. 0-amount base tokens) + /native-coin-info natives & stables
 * for every wallet chain the user has.
 */
import { getNativeCoinInfo } from '@/api/trade'
import { chainLabel } from '@/utils/chain'
import { ZERO_ADDRESS, WSOL_MINT } from '@/utils/trade'
import { flattenWalletRows } from '@/utils/walletRows'

const SOL_SYSTEM = '11111111111111111111111111111111'

const FALLBACK_NATIVE = {
  solana: { symbol: 'SOL', decimals: 9, address: SOL_SYSTEM, wrapped: WSOL_MINT },
  bsc: { symbol: 'BNB', decimals: 18, address: ZERO_ADDRESS },
  base: { symbol: 'ETH', decimals: 18, address: ZERO_ADDRESS },
  ethereum: { symbol: 'ETH', decimals: 18, address: ZERO_ADDRESS },
  arbitrum: { symbol: 'ETH', decimals: 18, address: ZERO_ADDRESS },
  robinhood: { symbol: 'ETH', decimals: 18, address: ZERO_ADDRESS },
  polygon: { symbol: 'POL', decimals: 18, address: ZERO_ADDRESS },
  anubis: { symbol: 'DAI', decimals: 18, address: ZERO_ADDRESS }
}

const FALLBACK_STABLES = {
  solana: [
    { symbol: 'USDT', address: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', decimals: 6 },
    { symbol: 'USDC', address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', decimals: 6 }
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
  ethereum: [
    { symbol: 'USDT', address: '0xdac17f958d2ee523a2206206994597c13d831ec7', decimals: 6 },
    { symbol: 'USDC', address: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48', decimals: 6 }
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

const num = (v) => {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

const normAddr = (chain, address) => {
  const a = String(address || '').trim()
  if (!a) return ''
  return String(chain || '').toLowerCase() === 'solana' ? a : a.toLowerCase()
}

const tokenKey = (chain, address, symbol) =>
  `${String(chain || '').toLowerCase()}|${normAddr(chain, address)}|${String(symbol || '').toUpperCase()}`

const isZeroAddr = (a) => {
  const v = String(a || '').toLowerCase()
  return !v || v === ZERO_ADDRESS || /^0x0+$/.test(v)
}

const isNativeLike = (chain, address, symbol, flags = {}) => {
  if (flags.is_base_token || flags.base_token || flags.baseTokenFlag) return true
  const c = String(chain || '').toLowerCase()
  const sym = String(symbol || '').toUpperCase()
  const addr = normAddr(chain, address)
  const native = FALLBACK_NATIVE[c]
  if (!native) return false
  if (sym && sym === native.symbol) {
    if (c === 'solana') return addr === SOL_SYSTEM || addr === WSOL_MINT.toLowerCase() || !addr
    return isZeroAddr(addr) || !addr
  }
  if (c === 'solana') return addr === SOL_SYSTEM
  return isZeroAddr(addr)
}

/**
 * Flatten GET /user/balances map into wallet rows + asset rows.
 * Keeps 0-balance assets (Flutter send/receive need base tokens & stables).
 */
export function flattenBalanceBook(map) {
  const wallets = []
  const assets = []
  Object.keys(map || {}).forEach((groupId) => {
    const raw = map[groupId]
    const group = Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? [raw] : []
    group.forEach((w) => {
      if (!w || typeof w !== 'object') return
      const chain = String(w.chain || '').toLowerCase()
      if (!chain || !w.address) return
      wallets.push({
        id: w.id,
        group_id: w.group_id || groupId,
        name: w.name || '',
        chain,
        address: w.address
      })
      const list = w.assets || []
      list.forEach((a, i) => {
        const address = a.address || ''
        const symbol = a.symbol || ''
        const base = isNativeLike(chain, address, symbol, a)
        // Hidden dust can stay out; base tokens always stay.
        if (a.is_hidden && !base) return
        assets.push({
          ...a,
          chain,
          address,
          symbol,
          name: a.name || symbol,
          amount: a.amount || '0',
          usd_amount: a.usd_amount || '0',
          last_price_usd: a.last_price_usd || '0',
          decimals: Number(a.decimals) || (chain === 'solana' ? 9 : 18),
          logo_url: a.logo_url || '',
          is_base_token: base,
          is_stable: false,
          wallet_address: w.address,
          wallet_name: w.name || '',
          group_id: w.group_id || groupId,
          key: tokenKey(chain, address, symbol) || `${chain}|${i}`
        })
      })
    })
  })
  return { wallets, assets }
}

/** Flatten GET /wallet (array or `{ [group_id]: wallet[] }`) into unique chain wallets. */
export function flattenWallets(list) {
  const seen = {}
  const wallets = []
  flattenWalletRows(list).forEach((w) => {
    const chain = String(w.chain || '').toLowerCase()
    if (!chain || !w.address || seen[chain]) return
    seen[chain] = true
    wallets.push({
      id: w.id,
      group_id: w.group_id,
      name: w.name || '',
      chain,
      address: w.address
    })
  })
  return wallets
}

function seedFromNativeInfo(natives, wallets) {
  const byChain = {}
  wallets.forEach((w) => {
    byChain[w.chain] = w
  })
  const seeds = []

  Object.keys(byChain).forEach((chain) => {
    const wallet = byChain[chain]
    const rows = (natives || []).filter((n) => String(n.chain || '').toLowerCase() === chain)
    const nativeRows = rows.filter((n) => n.type !== 'stable')
    const stableRows = rows.filter((n) => n.type === 'stable')

    const pushNative = (row) => {
      const fallback = FALLBACK_NATIVE[chain]
      const symbol = (row && row.coin_symbol) || (fallback && fallback.symbol) || chainLabel(chain)
      let address = (fallback && fallback.address) || ZERO_ADDRESS
      if (chain === 'solana') address = SOL_SYSTEM
      else if (chain === 'anubis' && row && row.coin_address) address = row.coin_address
      seeds.push({
        chain,
        address,
        symbol,
        name: symbol,
        amount: '0',
        usd_amount: '0',
        last_price_usd: (row && row.coin_price) || '',
        decimals: (fallback && fallback.decimals) || 18,
        logo_url: (row && row.coin_logo) || '',
        is_base_token: true,
        is_stable: false,
        wallet_address: wallet.address,
        wallet_name: wallet.name || '',
        group_id: wallet.group_id,
        key: tokenKey(chain, address, symbol)
      })
    }

    if (nativeRows.length) nativeRows.forEach(pushNative)
    else if (FALLBACK_NATIVE[chain]) pushNative(null)

    const stables = stableRows.length
      ? stableRows.map((s) => ({
          symbol: s.coin_symbol,
          address: s.coin_address,
          decimals: 18,
          logo: s.coin_logo,
          price: s.coin_price || '1'
        }))
      : FALLBACK_STABLES[chain] || []

    stables.forEach((s) => {
      if (!s.symbol || !s.address) return
      seeds.push({
        chain,
        address: s.address,
        symbol: s.symbol,
        name: s.symbol,
        amount: '0',
        usd_amount: '0',
        last_price_usd: s.price || '1',
        decimals: s.decimals || 18,
        logo_url: s.logo || '',
        is_base_token: false,
        is_stable: true,
        wallet_address: wallet.address,
        wallet_name: wallet.name || '',
        group_id: wallet.group_id,
        key: tokenKey(chain, s.address, s.symbol)
      })
    })
  })

  return seeds
}

function mergeAssets(existing, seeds) {
  const map = new Map()
  existing.forEach((a) => {
    map.set(a.key, a)
  })
  seeds.forEach((s) => {
    const prev = map.get(s.key)
    if (!prev) {
      map.set(s.key, s)
      return
    }
    // Prefer live balance row; fill missing logo/price from seed.
    map.set(s.key, {
      ...s,
      ...prev,
      logo_url: prev.logo_url || s.logo_url,
      last_price_usd: prev.last_price_usd || s.last_price_usd,
      is_base_token: prev.is_base_token || s.is_base_token,
      is_stable: prev.is_stable || s.is_stable,
      wallet_address: prev.wallet_address || s.wallet_address,
      wallet_name: prev.wallet_name || s.wallet_name
    })
  })
  return Array.from(map.values())
}

function sortTransferAssets(list) {
  return list.slice().sort((a, b) => {
    const usd = num(b.usd_amount) - num(a.usd_amount)
    if (usd !== 0) return usd
    const amt = num(b.amount) - num(a.amount)
    if (amt !== 0) return amt
    if (a.is_base_token !== b.is_base_token) return a.is_base_token ? -1 : 1
    if (a.is_stable !== b.is_stable) return a.is_stable ? -1 : 1
    return String(a.symbol || '').localeCompare(String(b.symbol || ''))
  })
}

let nativeCache = null
let nativeCacheAt = 0
const NATIVE_TTL = 5 * 60 * 1000

export async function loadNativeCoinInfo(force = false) {
  if (!force && nativeCache && Date.now() - nativeCacheAt < NATIVE_TTL) return nativeCache
  try {
    const res = await getNativeCoinInfo({ silent: true })
    nativeCache = res && res.ok && Array.isArray(res.data) ? res.data : []
  } catch (e) {
    nativeCache = nativeCache || []
  }
  nativeCacheAt = Date.now()
  return nativeCache
}

/**
 * Build the send/receive selectable token list.
 * @param {object} balanceMap GET /user/balances data
 * @param {Array} [walletList] optional GET /wallet rows (used when balances empty)
 */
export async function buildTransferAssets(balanceMap, walletList) {
  const book = flattenBalanceBook(balanceMap)
  let wallets = book.wallets
  if (!wallets.length) wallets = flattenWallets(walletList)
  const natives = await loadNativeCoinInfo()
  const seeds = seedFromNativeInfo(natives, wallets)
  const merged = mergeAssets(book.assets, seeds)
  // Attach wallet address for assets that somehow missed it
  const walletByChain = {}
  wallets.forEach((w) => {
    walletByChain[w.chain] = w
  })
  merged.forEach((a) => {
    if (!a.wallet_address && walletByChain[a.chain]) {
      a.wallet_address = walletByChain[a.chain].address
      a.wallet_name = walletByChain[a.chain].name || a.wallet_name
    }
  })
  return {
    wallets,
    tokens: sortTransferAssets(merged.filter((t) => t.wallet_address))
  }
}

/** Flutter receive_logic: group by symbol; multi-chain → one row with chains[]. */
export function buildReceiveRows(tokens) {
  const groups = {}
  const order = []
  tokens.forEach((t) => {
    const key = String(t.symbol || '').toUpperCase()
    if (!key) return
    if (!groups[key]) {
      groups[key] = []
      order.push(key)
    }
    groups[key].push(t)
  })

  return order.map((key) => {
    const items = groups[key].slice().sort((a, b) => num(b.usd_amount) - num(a.usd_amount))
    if (items.length > 1) {
      let amount = 0
      let usd = 0
      items.forEach((i) => {
        amount += num(i.amount)
        usd += num(i.usd_amount)
      })
      return {
        symbol: items[0].symbol,
        multi: true,
        chain: null,
        chains: items,
        amount: String(amount),
        usd_amount: String(usd),
        logo_url: items[0].logo_url,
        key: `multi:${key}`
      }
    }
    const item = items[0]
    return {
      symbol: item.symbol,
      multi: false,
      chain: item.chain,
      chains: [item],
      amount: item.amount,
      usd_amount: item.usd_amount,
      logo_url: item.logo_url,
      key: item.key
    }
  })
}

const FIXED_STABLE_SYMBOLS = new Set(['USDT', 'USDC', 'USD1', 'USDG', 'BUSD', 'FDUSD', 'USDC.E', 'USDCE', 'DAI'])

/** Native / base coin, including zero-balance rows the assets list must keep. */
export function isPortfolioBaseToken(token) {
  if (!token) return false
  if (token.is_base_token || token.base_token || token.baseTokenFlag) return true
  return isNativeLike(token.chain, token.address, token.symbol, token)
}

/** Fixed chain stables shown even when the balance is zero. */
export function isFixedStableToken(token) {
  if (!token || isPortfolioBaseToken(token)) return false
  if (token.is_stable) return true
  return FIXED_STABLE_SYMBOLS.has(String(token.symbol || '').toUpperCase())
}

/**
 * Assets token list:
 * native coins stay visible at 0, fixed stables stay visible at 0,
 * other tokens only appear while they still have a balance.
 */
export function showPortfolioAsset(token) {
  if (!token) return false
  if (token.is_hidden && !isPortfolioBaseToken(token)) return false
  if (isPortfolioBaseToken(token) || isFixedStableToken(token)) return true
  return num(token.amount) > 0
}

export function matchTransferToken(token, query) {
  const q = String(query || '').trim().toLowerCase()
  if (!q) return true
  return (
    String(token.symbol || '')
      .toLowerCase()
      .includes(q) ||
    String(token.name || '')
      .toLowerCase()
      .includes(q) ||
    String(token.chain || '')
      .toLowerCase()
      .includes(q) ||
    String(token.address || '')
      .toLowerCase()
      .includes(q)
  )
}

export function matchReceiveRow(row, query) {
  const q = String(query || '').trim().toLowerCase()
  if (!q) return true
  if (String(row.symbol || '').toLowerCase().includes(q)) return true
  return (row.chains || []).some(
    (c) =>
      String(c.name || '')
        .toLowerCase()
        .includes(q) ||
      String(c.chain || '')
        .toLowerCase()
        .includes(q)
  )
}
