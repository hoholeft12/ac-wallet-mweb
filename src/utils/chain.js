import anubis from '@/assets/images/chains/anubis.png'
import arbitrum from '@/assets/images/chains/arbitrum.png'
import base from '@/assets/images/chains/base.png'
import bsc from '@/assets/images/chains/bsc.png'
import eth from '@/assets/images/chains/eth.png'
import polygon from '@/assets/images/chains/polygon.png'
import robinhood from '@/assets/images/chains/robinhood.png'
import solana from '@/assets/images/chains/solana.png'

const ICONS = { anubis, arbitrum, base, bsc, eth, ethereum: eth, polygon, robinhood, solana, sol: solana }

const LABELS = {
  bsc: 'BSC',
  solana: 'SOL',
  sol: 'SOL',
  base: 'Base',
  polygon: 'Polygon',
  arbitrum: 'Arbitrum',
  anubis: 'Anubis',
  robinhood: 'Robinhood',
  eth: 'ETH',
  ethereum: 'ETH'
}

/** Chains shown when a board tab has no `chains` */
export const DEFAULT_BOARD_CHAINS = ['solana', 'bsc', 'base', 'anubis', 'robinhood']

export const chainIcon = (chain) => ICONS[String(chain || '').toLowerCase()] || ''

export const chainLabel = (chain) => {
  if (!chain) return '全部'
  return LABELS[String(chain).toLowerCase()] || chain
}

/** DEX protocol enum -> label: PANCAKE_SWAP_V3 -> Pancake Swap V3 */
export const dexLabel = (protocol) =>
  String(protocol || '')
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((w) => (/^v\d+$/.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)))
    .join(' ')
