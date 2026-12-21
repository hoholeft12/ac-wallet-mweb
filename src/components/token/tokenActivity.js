import followIcon from '@/assets/images/token-detail/trade_tags/tag_follow.svg'
import smartIcon from '@/assets/images/token-detail/trade_tags/tag_smart.svg'
import crownIcon from '@/assets/images/token-detail/trade_tags/tag_crown.svg'
import sniperIcon from '@/assets/images/token-detail/trade_tags/tag_sniper.svg'
import deployerIcon from '@/assets/images/token-detail/trade_tags/tag_deployer.svg'
import insiderIcon from '@/assets/images/token-detail/trade_tags/tag_insider.svg'
import botIcon from '@/assets/images/token-detail/trade_tags/tag_bot.svg'
import bscTxn from '@/assets/images/token-detail/txn/ic_bsc_hash_dark.svg'
import baseTxn from '@/assets/images/token-detail/txn/ic_base_hash_dark.svg'
import solTxn from '@/assets/images/token-detail/txn/ic_solana_hash_dark.svg'
import linkTxn from '@/assets/images/token-detail/trade_tags/txn_link.svg'
import emptyDoc from '@/assets/images/illustrations/kline_empty_doc_dark.svg'
import emptyBadge from '@/assets/images/illustrations/kline_empty_badge_dark.svg'

export { emptyDoc, emptyBadge }

export const ACTIVITY_TAGS = [
  { key: 'all', zh: '全部', en: 'All' },
  { key: 'follow', zh: '关注', en: 'Following' },
  { key: 'smart', zh: '聪明钱', en: 'Smart money' },
  { key: 'deployer', zh: '开发者', en: 'Developer' },
  { key: 'bot', zh: '机器人', en: 'Bot' },
  { key: 'sniper', zh: '狙击者', en: 'Sniper' },
  { key: 'insider', zh: '老鼠仓', en: 'Insider' }
]

const TAG_ORDER = ['follow', 'smart', 'top10', 'sniper', 'deployer', 'insider', 'bot']
const TAG_ICONS = {
  follow: followIcon,
  smart: smartIcon,
  top10: crownIcon,
  sniper: sniperIcon,
  deployer: deployerIcon,
  insider: insiderIcon,
  bot: botIcon
}

function normalizeTag(tag) {
  const t = String(tag || '').trim().toLowerCase()
  if (t === 'follow' || t === 'watch') return 'follow'
  if (t === 'smart' || t === 'smart_money') return 'smart'
  if (t === 'top' || t === 'top10' || t === 'wallet') return 'top10'
  if (t === 'deployer' || t === 'dev') return 'deployer'
  if (['sniper', 'insider', 'bot'].includes(t)) return t
  return ''
}

export function tagIcons(tags) {
  const keys = new Set((Array.isArray(tags) ? tags : []).map(normalizeTag).filter(Boolean))
  return TAG_ORDER.filter((key) => keys.has(key)).map((key) => ({ key, icon: TAG_ICONS[key] }))
}

export function txnIcon(chain) {
  const c = String(chain || '').toLowerCase()
  if (c === 'bsc' || c === 'bnb') return bscTxn
  if (c === 'base') return baseTxn
  if (c === 'solana' || c === 'sol') return solTxn
  return linkTxn
}

export function txExplorerUrl(chain, hash, explorerUrl) {
  const tx = String(hash || '').trim()
  if (!tx) return ''
  const base = String(explorerUrl || '').trim()
  if (base) {
    const root = base.replace(/\/$/, '')
    return root.endsWith('/tx') ? `${root}/${tx}` : `${root}/tx/${tx}`
  }
  const c = String(chain || '').toLowerCase()
  const hosts = {
    sol: 'https://solscan.io/tx/',
    solana: 'https://solscan.io/tx/',
    bsc: 'https://bscscan.com/tx/',
    bnb: 'https://bscscan.com/tx/',
    base: 'https://basescan.org/tx/',
    polygon: 'https://polygonscan.com/tx/',
    arbitrum: 'https://arbiscan.io/tx/',
    ethereum: 'https://etherscan.io/tx/',
    robinhood: 'https://robinhoodchain.blockscout.com/tx/',
    anubis: 'https://anubisscan.io/tx/'
  }
  return hosts[c] ? `${hosts[c]}${tx}` : ''
}

export function fullDateTime(raw, withYear = true) {
  if (raw === undefined || raw === null || raw === '') return '--'
  const text = String(raw).trim()
  const date = /^\d+$/.test(text)
    ? new Date(Number(text) > 20000000000 ? Number(text) : Number(text) * 1000)
    : new Date(text)
  if (Number.isNaN(date.getTime())) return text
  const p = (n) => String(n).padStart(2, '0')
  const day = `${p(date.getMonth() + 1)}/${p(date.getDate())}`
  const time = `${p(date.getHours())}:${p(date.getMinutes())}:${p(date.getSeconds())}`
  return `${withYear ? `${date.getFullYear()}/` : ''}${day} ${time}`
}

export function shortAddr(addr, head = 6, tail = 4) {
  const a = String(addr || '')
  if (!a) return '--'
  if (a.length <= head + tail) return a
  return `${a.slice(0, head)}...${a.slice(-tail)}`
}

export function holderPercent(raw) {
  let text = String(raw ?? '').trim()
  if (text.endsWith('%')) text = text.slice(0, -1).trim()
  if (!text) return '--'
  const value = Number(text)
  if (Number.isFinite(value) && value < 0.01 && value > 0) return '<0.01%'
  return `${text}%`
}
