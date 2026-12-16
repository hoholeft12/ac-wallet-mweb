/**
 * Spot holdings helpers — mirror Flutter exchange_holdings.dart.
 * Source of truth for the Trade 持仓 tab is GET /user/positions (not balances).
 */

const STABLE_LABELS = new Set([
  'USDT',
  'USDC',
  'USD1',
  'USDG',
  'USDCE',
  'USDTE',
  'USDCOIN',
  'TETHER',
  'TETHERUSD',
  'DAI',
  'WDAI',
  'GASDAI'
])

const NATIVE_ALIASES = {
  solana: ['SOL', 'WSOL'],
  bsc: ['BNB', 'WBNB'],
  base: ['ETH', 'WETH'],
  eth: ['ETH', 'WETH'],
  ethereum: ['ETH', 'WETH'],
  polygon: ['POL', 'MATIC', 'WPOL', 'WMATIC'],
  arbitrum: ['ETH', 'WETH'],
  anubis: ['DAI', 'WDAI', 'GASDAI'],
  robinhood: ['ETH', 'WETH'],
  monad: ['MON', 'WMON'],
  xone: ['XONE', 'WXONE'],
  xlayer: ['OKB', 'WOKB']
}

const compact = (s) => String(s || '').replace(/[\s._-]/g, '').toUpperCase()

function isStableLabel(label) {
  const c = compact(label)
  if (!c) return false
  if (STABLE_LABELS.has(c)) return true
  return c.startsWith('USDCOIN')
}

function isNativeLabel(chain, label) {
  const c = compact(label)
  if (!c) return false
  const aliases = NATIVE_ALIASES[String(chain || '').toLowerCase()] || []
  if (aliases.some((a) => compact(a) === c)) return true
  return ['POL', 'WPOL', 'MATIC', 'WMATIC'].includes(c)
}

/** True for native / wrapped native / stables that must not appear in 持仓. */
export function isHoldingQuoteAsset(token) {
  if (!token) return true
  if (token.is_base_token || token.baseTokenFlag || token.base_token) return true
  const chain = String(token.chain || '').toLowerCase()
  if (isNativeLabel(chain, token.symbol) || isNativeLabel(chain, token.name)) return true
  if (isStableLabel(token.symbol) || isStableLabel(token.name)) return true
  return false
}

/**
 * Flatten GET /user/positions grouped map into asset rows.
 * Keeps wallet address on each row for sell-all / TP-SL `from`.
 */
export function flattenPositions(map) {
  const tokens = []
  Object.keys(map || {}).forEach((groupId) => {
    const raw = map[groupId]
    const entries = Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? [raw] : []
    entries.forEach((w) => {
      if (!w || typeof w !== 'object') return
      const chain = String(w.chain || '').toLowerCase()
      const assets = Array.isArray(w.assets) ? w.assets : []
      assets.forEach((a, i) => {
        if (!a || typeof a !== 'object') return
        const amount = a.amount || a.formatted_amount || a.balance || a.balance_amount || a.holding_amount || '0'
        const pos = a.position && typeof a.position === 'object' ? a.position : {}
        const pnl = pos.pnl && typeof pos.pnl === 'object' ? pos.pnl : {}
        tokens.push({
          ...a,
          chain,
          address: a.address || '',
          symbol: a.symbol || '',
          name: a.name || a.symbol || '',
          decimals: Number(a.decimals) || (chain === 'solana' ? 9 : 18),
          logo_url: a.logo_url || '',
          amount: String(amount),
          usd_amount: a.usd_amount || '0',
          last_price_usd: a.last_price_usd || '0',
          total_supply: a.total_supply || '',
          avg_buy: a.avg_buy || a.avg_buy_cost || pos.average_cost || '',
          avg_buy_cost: a.avg_buy_cost || a.avg_buy || pos.average_cost || '',
          total_buy: a.total_buy || pos.total_buy || '0',
          total_buy_usd: a.total_buy_usd || pos.total_buy_usd || '0',
          total_sell: a.total_sell || pos.total_sell || '0',
          total_sell_usd: a.total_sell_usd || pos.total_sell_usd || '0',
          unrealized_pnl: pnl.unrealized_pnl || pos.unrealized_pnl || a.unrealized_pnl || '0',
          unrealized_pnl_percent: pnl.unrealized_pnl_percent || pos.unrealized_pnl_percent || a.unrealized_pnl_percent || '0',
          total_cost_basis: pos.total_cost_basis || a.total_cost_basis || '',
          is_base_token: !!(a.is_base_token || a.baseTokenFlag || a.base_token),
          wallet_address: w.address || '',
          wallet_name: w.name || '',
          group_id: w.group_id || groupId,
          key: `${chain}|${String(a.address || '').toLowerCase()}|${a.symbol || ''}|${i}`
        })
      })
    })
  })
  return tokens
}

export function filterHoldings(tokens, { chain = '', address = '', onlyCurrent = false } = {}) {
  const list = (tokens || []).filter((t) => !isHoldingQuoteAsset(t) && Number(t.amount) > 0)
  if (!onlyCurrent || !chain || !address) return list
  const wantChain = String(chain).toLowerCase()
  const wantAddr = String(address).toLowerCase()
  return list.filter((t) => {
    if (String(t.chain || '').toLowerCase() !== wantChain) return false
    return String(t.address || '').toLowerCase() === wantAddr
  })
}

/** Display USD for a holding = amount * last_price_usd (Flutter card). */
export function holdingUsdValue(token) {
  const amount = Number(token && token.amount)
  const price = Number(token && token.last_price_usd)
  if (!Number.isFinite(amount) || !Number.isFinite(price)) return 0
  return amount * price
}

export function holdingAvgBuy(token) {
  if (!token) return ''
  if (token.avg_buy || token.avg_buy_cost) return token.avg_buy || token.avg_buy_cost
  const amount = Number(token.amount)
  const basis = Number(token.total_cost_basis)
  if (Number.isFinite(amount) && amount > 0 && Number.isFinite(basis) && basis > 0) {
    return String(basis / amount)
  }
  return token.last_price_usd || ''
}
