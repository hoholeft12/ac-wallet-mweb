/**
 * Home announcement / activity popups: parsing, frequency caps and CTA routing.
 * Mirrors Flutter `home_announcement_flow.dart` + `home_activity_flow.dart`.
 *
 * - Announcement: session once (a failed request doesn't use up the session); "View details" dismisses its id forever.
 * - Activity: session once after a successful fetch; `pop_type=first` once per id forever;
 *   `display_cycle=scheduled` only inside [start_at, end_at] and once per calendar day.
 */
import { stripHtml } from './sanitizeHtml'

/**
 * Site origin for relative `/h5/...` activity links (same as Flutter AppConfig.baseUrl).
 * The H5 pages are only served from the API host (the mweb host has no /h5), so this is not
 * `location.origin`; override with VUE_APP_SITE_ORIGIN if that ever moves.
 */
export const SITE_ORIGIN = process.env.VUE_APP_SITE_ORIGIN || 'https://api.ququ.bid'

const KEY_ANNOUNCEMENT_DISMISSED = 'astracore_home_announcement_dismissed'
const KEY_ACTIVITY_DISMISSED = 'astracore_home_activity_dismissed'
const KEY_ACTIVITY_FIRST_SHOWN = 'astracore_home_activity_first_shown'
const KEY_ACTIVITY_SHOWN_DAY = 'astracore_home_activity_shown_day'
const KEY_ACTIVITY_SHOWN_TODAY = 'astracore_home_activity_shown_today'
const SESSION_ANNOUNCEMENT = 'astracore_home_announcement_session'
const SESSION_ACTIVITY = 'astracore_home_activity_session'

export const POPUP_STYLES = ['card', 'irregular', 'multi']
export const JUMP_TYPES = ['page', 'perp', 'token', 'invite', 'dapp', 'link', 'none']

// ---------------------------------------------------------------------------
// Storage

function readSet(key) {
  try {
    const list = JSON.parse(localStorage.getItem(key) || '[]')
    return new Set(Array.isArray(list) ? list.map(String) : [])
  } catch (e) {
    return new Set()
  }
}

function writeSet(key, set) {
  try {
    localStorage.setItem(key, JSON.stringify(Array.from(set)))
  } catch (e) {
    // storage full / private mode
  }
}

function addToSet(key, ids) {
  const set = readSet(key)
  ids.forEach((id) => id && set.add(String(id)))
  writeSet(key, set)
}

const memorySession = {}

function sessionGet(key) {
  try {
    return sessionStorage.getItem(key) === '1' || !!memorySession[key]
  } catch (e) {
    return !!memorySession[key]
  }
}

function sessionSet(key, value) {
  memorySession[key] = value
  try {
    if (value) sessionStorage.setItem(key, '1')
    else sessionStorage.removeItem(key)
  } catch (e) {
    // memory flag still applies
  }
}

export const announcementSessionAttempted = () => sessionGet(SESSION_ANNOUNCEMENT)
export const markAnnouncementSessionAttempted = () => sessionSet(SESSION_ANNOUNCEMENT, true)
export const activitySessionAttempted = () => sessionGet(SESSION_ACTIVITY)
export const markActivitySessionAttempted = () => sessionSet(SESSION_ACTIVITY, true)

/** Clear session flags on sign in / sign out so the popups can run again in this tab. */
export function resetHomePopupSessions() {
  sessionSet(SESSION_ANNOUNCEMENT, false)
  sessionSet(SESSION_ACTIVITY, false)
}

export const announcementDismissedIds = () => readSet(KEY_ANNOUNCEMENT_DISMISSED)
export const dismissAnnouncement = (id) => addToSet(KEY_ANNOUNCEMENT_DISMISSED, [id])
export const activityDismissedIds = () => readSet(KEY_ACTIVITY_DISMISSED)
export const dismissActivity = (id) => addToSet(KEY_ACTIVITY_DISMISSED, [id])
export const activityFirstShownIds = () => readSet(KEY_ACTIVITY_FIRST_SHOWN)

export function dayKey(now = new Date()) {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Activities already prompted today; resets on a new local calendar day. */
export function activityShownTodayIds(now = new Date()) {
  try {
    if (localStorage.getItem(KEY_ACTIVITY_SHOWN_DAY) !== dayKey(now)) return new Set()
  } catch (e) {
    return new Set()
  }
  return readSet(KEY_ACTIVITY_SHOWN_TODAY)
}

/** After a batch dialog closes: burn `pop_type=first` ids and today's slot for scheduled ones. */
export function markActivityBatchShown(batch, now = new Date()) {
  const firstIds = batch.filter((a) => a.isFirstPop).map((a) => a.id)
  if (firstIds.length) addToSet(KEY_ACTIVITY_FIRST_SHOWN, firstIds)
  const dailyIds = batch.filter((a) => a.displayCycle === 'scheduled').map((a) => a.id)
  if (!dailyIds.length) return
  const today = dayKey(now)
  const current = activityShownTodayIds(now)
  dailyIds.forEach((id) => current.add(id))
  try {
    localStorage.setItem(KEY_ACTIVITY_SHOWN_DAY, today)
  } catch (e) {
    return
  }
  writeSet(KEY_ACTIVITY_SHOWN_TODAY, current)
}

// ---------------------------------------------------------------------------
// Parsing

function str(value) {
  if (value === null || value === undefined) return ''
  return String(value).trim()
}

function localized(json, primary, english, preferEnglish) {
  const zh = str(json[primary])
  const en = str(json[english])
  if (preferEnglish && en) return en
  return zh || en
}

function listOf(data) {
  if (Array.isArray(data)) return data
  if (data && Array.isArray(data.list)) return data.list
  return []
}

function firstPresent(json, keys) {
  for (const key of keys) {
    const value = json[key]
    if (value === null || value === undefined) continue
    if (typeof value === 'string' && !value.trim()) continue
    return value
  }
  return null
}

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/

/**
 * ISO string, `YYYY-MM-DD HH:mm:ss`, or second / millisecond epoch → Date.
 * A date-only `end` is treated as the end of that local day so the last day stays inside the window.
 */
export function parseTime(raw, { endOfDay = false } = {}) {
  if (raw === null || raw === undefined || raw === '') return null
  if (raw instanceof Date) return isNaN(raw.getTime()) ? null : raw
  const fromEpoch = (n) => {
    if (n <= 0) return null
    return new Date(n > 9999999999 ? n : n * 1000)
  }
  if (typeof raw === 'number') return fromEpoch(raw)
  const text = String(raw).trim()
  if (/^\d+$/.test(text)) return fromEpoch(Number(text))
  const dateOnly = DATE_ONLY.exec(text)
  if (dateOnly) {
    const [, y, m, d] = dateOnly.map(Number)
    return endOfDay ? new Date(y, m - 1, d, 23, 59, 59, 999) : new Date(y, m - 1, d)
  }
  // Safari can't parse `YYYY-MM-DD HH:mm:ss`; without a zone it's read as local time.
  const date = new Date(text.replace(/^(\d{4}-\d{2}-\d{2}) /, '$1T'))
  return isNaN(date.getTime()) ? null : date
}

function oneOf(raw, allowed, fallback) {
  const value = str(raw).toLowerCase()
  return allowed.includes(value) ? value : fallback
}

export function parseAnnouncement(json, preferEnglish) {
  if (!json || typeof json !== 'object') return null
  const id = str(json.id)
  if (!id) return null
  const title = localized(json, 'title', 'title_en', preferEnglish)
  const bodyHtml = localized(json, 'body', 'body_en', preferEnglish)
  const summary = stripHtml(localized(json, 'summary', 'summary_en', preferEnglish))
  const coverUrl = str(json.cover_url)
  if (!title && !bodyHtml && !summary && !coverUrl) return null
  return {
    kind: 'announcement',
    id,
    title,
    summary,
    // Empty body falls back to the summary so neither the popup nor the detail is blank.
    bodyHtml: bodyHtml || summary,
    coverUrl,
    linkUrl: str(json.link_url),
    popup: str(json.popup),
    publishedAt: parseTime(json.published_at || json.created_at),
    isPopupOn: str(json.popup).toLowerCase() === 'on'
  }
}

export function parseActivity(json, preferEnglish) {
  if (!json || typeof json !== 'object') return null
  const id = str(json.id)
  if (!id) return null
  const title = localized(json, 'title', 'title_en', preferEnglish)
  const summary = stripHtml(localized(json, 'summary', 'summary_en', preferEnglish))
  const bodyHtml = localized(json, 'body', 'body_en', preferEnglish)
  const coverUrl = str(json.cover_url)
  if (!title && !summary && !bodyHtml && !coverUrl) return null
  const popType = str(json.pop_type)
  return {
    kind: 'activity',
    id,
    title,
    summary,
    coverUrl,
    bodyHtml,
    linkUrl: str(json.link_url),
    popupStyle: oneOf(json.popup_style, POPUP_STYLES, 'card'),
    displayPosition: str(json.display_position),
    jumpType: oneOf(json.jump_type, JUMP_TYPES, 'none'),
    displayCycle: str(json.display_cycle).toLowerCase() === 'scheduled' ? 'scheduled' : 'permanent',
    startAt: parseTime(firstPresent(json, ['start_at', 'start_time', 'begin_at', 'startAt', 'startTime'])),
    endAt: parseTime(firstPresent(json, ['end_at', 'end_time', 'finish_at', 'endAt', 'endTime']), { endOfDay: true }),
    publishedAt: parseTime(json.published_at || json.created_at),
    popType,
    isFirstPop: popType.toLowerCase() === 'first',
    participationMethod: localized(json, 'participation_method', 'participation_method_en', preferEnglish),
    participationReward: localized(json, 'participation_reward', 'participation_reward_en', preferEnglish)
  }
}

export const parseAnnouncements = (data, preferEnglish) =>
  listOf(data)
    .map((item) => parseAnnouncement(item, preferEnglish))
    .filter(Boolean)

export const parseActivities = (data, preferEnglish) =>
  listOf(data)
    .map((item) => parseActivity(item, preferEnglish))
    .filter(Boolean)

// ---------------------------------------------------------------------------
// Filtering

export function announcementsToPrompt(items, dismissedIds = announcementDismissedIds()) {
  return items.filter((item) => item.isPopupOn && !dismissedIds.has(item.id))
}

function matchesHomePosition(position) {
  const value = str(position).toLowerCase()
  return !value || value === 'home'
}

function matchesSchedule(item, now) {
  if (item.displayCycle !== 'scheduled') return true
  if (item.startAt && now < item.startAt) return false
  if (item.endAt && now > item.endAt) return false
  return true
}

export function activitiesToPrompt(
  items,
  {
    now = new Date(),
    dismissedIds = activityDismissedIds(),
    firstShownIds = activityFirstShownIds(),
    shownTodayIds = activityShownTodayIds(now)
  } = {}
) {
  return items.filter(
    (item) =>
      matchesHomePosition(item.displayPosition) &&
      matchesSchedule(item, now) &&
      !dismissedIds.has(item.id) &&
      !(item.isFirstPop && firstShownIds.has(item.id)) &&
      !(item.displayCycle === 'scheduled' && shownTodayIds.has(item.id))
  )
}

/** Consecutive items with the same `popup_style` share one dialog (swiped horizontally). */
export function groupActivityPopups(items) {
  const groups = []
  for (const item of items) {
    const last = groups[groups.length - 1]
    if (last && last[0].popupStyle === item.popupStyle) last.push(item)
    else groups.push([item])
  }
  return groups
}

// ---------------------------------------------------------------------------
// Display helpers

const GREETINGS = ['尊敬的用户：', '尊敬的用户:', '尊敬的用戶：', '尊敬的用戶:', 'Dear user:', 'Dear User:']
const LEADING_EMPTY_BLOCKS = /^(?:\s*<(p|div)[^>]*>\s*(?:<br\s*\/?>)?\s*<\/\1>)+/i

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Drop a leading greeting from the body; the dialog already prints one on its own line. */
export function stripLeadingGreeting(raw, greeting) {
  let text = str(raw)
  if (!text) return text
  const candidates = Array.from(new Set([greeting, ...GREETINGS].filter(Boolean)))
  for (const g of candidates) {
    const plain = new RegExp(`^${escapeRegExp(g)}\\s*`, 'i')
    if (plain.test(text)) return text.replace(plain, '').trimStart()
    const html = new RegExp(`^((?:<[^>]+>\\s*)*)${escapeRegExp(g)}\\s*`, 'i')
    const match = html.exec(text)
    if (match) {
      return (match[1] + text.slice(match[0].length)).replace(LEADING_EMPTY_BLOCKS, '').trimStart()
    }
  }
  return text
}

/** `2026年9月20日` / `Sep 20, 2026` */
export function formatPublishedDate(date, locale) {
  if (!date) return ''
  if (locale === 'en') {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`
}

/** Message detail time: `09/20 12:00:00`. */
export function formatDetailTime(date) {
  if (!date) return '--'
  const pad = (n) => String(n).padStart(2, '0')
  return `${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

/** Activity window: `04.10 - 04.20`. */
export function formatActivityRange(start, end) {
  const fmt = (d) => `${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
  if (start && end) return `${fmt(start)} - ${fmt(end)}`
  if (start) return fmt(start)
  if (end) return fmt(end)
  return ''
}

// Amount + optional currency, e.g. `50,000 USDT` (Flutter `_HighlightedSummary`, brand.orange bold).
const AMOUNT = /\$?\d[\d,]*(?:\.\d+)?(?:\s*[A-Z]{2,10}\b)?/g

export function highlightAmounts(text) {
  const value = str(text)
  const parts = []
  let start = 0
  for (const match of value.matchAll(AMOUNT)) {
    if (match.index > start) parts.push({ text: value.slice(start, match.index), accent: false })
    parts.push({ text: match[0], accent: true })
    start = match.index + match[0].length
  }
  if (start < value.length) parts.push({ text: value.slice(start), accent: false })
  return parts
}

/** `page` + non-empty body → "View details"; otherwise "Join now". */
export const activityOpensDetail = (activity) => activity.jumpType === 'page' && !!str(activity.bodyHtml)

// ---------------------------------------------------------------------------
// Links

/** Relative site H5 path (`/h5/...`, `h5/...`) → absolute URL; anything else → null. */
export function siteH5Url(link) {
  const raw = str(link)
  const lower = raw.toLowerCase()
  if (lower.startsWith('/h5/') || lower.startsWith('/h5?')) return `${SITE_ORIGIN}${raw}`
  if (lower.startsWith('h5/') || lower.startsWith('h5?')) return `${SITE_ORIGIN}/${raw}`
  return null
}

function queryOf(link) {
  const index = link.indexOf('?')
  return new URLSearchParams(index >= 0 ? link.slice(index + 1) : '')
}

const tradeRoute = (chain, address) => ({
  route: `/token/${encodeURIComponent(chain)}/${encodeURIComponent(address)}`
})

/**
 * Where an activity / message link goes on web:
 * `{ url }` opens a new tab, `{ route }` is an in-app router location, null does nothing.
 */
export function resolveDestination(link) {
  const raw = str(link)
  if (!raw) return null
  const target = siteH5Url(raw) || raw
  if (/^https?:\/\//i.test(target)) return { url: target }
  if (!target.toLowerCase().startsWith('astracore://app')) return null
  const params = queryOf(target)
  const page = str(params.get('page')).toLowerCase()
  const chain = str(params.get('chain'))
  const address = str(params.get('address'))
  switch (page) {
    case 'detail':
    case 'trade':
    case 'perp':
      return chain && address ? tradeRoute(chain, address) : null
    case 'transferin':
    case 'transferout':
      return { route: { path: '/assets' } }
    default:
      return null
  }
}

/** `jump_type=token` link: native scheme, `?chain=&address=` query, or `chain:address` / `chain/address`. */
function tokenDestination(link) {
  const native = resolveDestination(link)
  if (native && native.route) return native
  const raw = str(link)
  const params = queryOf(raw)
  const chain = str(params.get('chain'))
  const address = str(params.get('address'))
  if (chain && address) return tradeRoute(chain, address)
  const pair = /^([a-z0-9_-]+)[:/]([A-Za-z0-9]{20,})$/i.exec(raw)
  if (pair) return tradeRoute(pair[1], pair[2])
  return native
}

/**
 * Primary CTA of an activity popup (Flutter `handleHomeActivityCta`):
 * `{ detail: true }` opens the content detail sheet; otherwise see [resolveDestination].
 */
export function activityCtaAction(activity) {
  const link = str(activity.linkUrl)
  if (activityOpensDetail(activity)) return { detail: true }
  if (link && activity.jumpType === 'none') return resolveDestination(link)
  if (!link) return null
  switch (activity.jumpType) {
    case 'dapp':
    case 'link': {
      const url = siteH5Url(link) || link
      return /^https?:\/\//i.test(url) ? { url } : resolveDestination(link)
    }
    case 'token':
      return tokenDestination(link)
    case 'perp':
    case 'page':
      return resolveDestination(link)
    default:
      return null
  }
}

// ---------------------------------------------------------------------------
// Debug preview (`#/?debug_popups=1`)

export const isDebugPopups = (query) => {
  const value = query && query.debug_popups
  return value === '1' || value === 'true'
}

function iso(offsetDays) {
  return new Date(Date.now() + offsetDays * 86400000).toISOString()
}

/** Raw API-shaped mocks, parsed by the same mappers as production data. */
export function debugPopupData(preferEnglish) {
  const announcements = [
    {
      id: 'debug-announcement-1',
      title: 'AstraCore 系统升级公告',
      title_en: 'AstraCore System Upgrade Notice',
      summary: 'AstraCore 将于 12月12日 02:00–04:00（UTC+8）进行系统升级。',
      summary_en: 'AstraCore will undergo a system upgrade on Dec 12, 02:00–04:00 (UTC+8).',
      body:
        '<p>尊敬的用户：</p><p>为提供更稳定、更流畅的交易体验，AstraCore 将于 <b>2026年12月12日 02:00–04:00（UTC+8）</b>进行系统升级。</p>' +
        '<p>升级期间充值、提现及链上交易将暂停，您的资产安全不受影响。升级完成后服务将自动恢复，无需任何操作。</p><p>感谢您的理解与支持！</p>',
      body_en:
        '<p>Dear user:</p><p>To deliver a more stable and smoother trading experience, AstraCore will undergo a system upgrade on <b>Dec 12, 2026, 02:00–04:00 (UTC+8)</b>.</p>' +
        '<p>Deposits, withdrawals and on-chain trading will be paused during the upgrade. Your assets remain safe, and services resume automatically afterwards.</p><p>Thank you for your understanding and support!</p>',
      cover_url: '',
      link_url: '',
      status: 'published',
      popup: 'on',
      published_at: iso(0)
    }
  ]
  const activities = [
    {
      id: 'debug-card-1',
      title: '新人专享 · 首笔交易返现',
      title_en: 'Newcomer Perk · First Trade Cashback',
      summary: '完成首笔链上交易，最高可得 100 USDT 返现',
      summary_en: 'Complete your first on-chain trade and get up to 100 USDT cashback',
      body:
        '<p>活动期间完成首笔链上交易，即可获得交易额 <b>10%</b> 的返现，最高 <b>100 USDT</b>。</p><ul><li>每位用户限参与一次</li><li>返现将在交易确认后 24 小时内到账</li></ul>',
      body_en:
        '<p>Complete your first on-chain trade during the campaign to receive <b>10%</b> cashback, up to <b>100 USDT</b>.</p><ul><li>One entry per user</li><li>Cashback arrives within 24 hours after confirmation</li></ul>',
      cover_url: '',
      link_url: '',
      popup_style: 'card',
      display_position: 'home',
      jump_type: 'page',
      display_cycle: 'permanent',
      published_at: iso(-1)
    },
    {
      id: 'debug-irregular-1',
      title: '限时交易赛 · 瓜分奖池',
      title_en: 'Limited Trading Contest',
      summary: '完成交易任务瓜分 50,000 USDT 奖池',
      summary_en: 'Complete trading tasks to share a 50,000 USDT prize pool',
      body:
        '<p>活动期间完成指定交易任务，按交易量排名瓜分 <b>50,000 USDT</b> 奖池。</p><p>排名越高，奖励越多，快来参与吧！</p>',
      body_en:
        '<p>Complete trading tasks during the contest and share a <b>50,000 USDT</b> prize pool by volume ranking.</p><p>The higher you rank, the more you earn!</p>',
      cover_url: '',
      link_url: '',
      popup_style: 'irregular',
      display_position: 'home',
      jump_type: 'page',
      display_cycle: 'scheduled',
      start_at: iso(-2),
      end_at: iso(10),
      published_at: iso(-2),
      participation_method: '完成任意代币交易任务',
      participation_method_en: 'Complete trading tasks on any token',
      participation_reward: '按交易量排名发放 USDT 奖励',
      participation_reward_en: 'USDT rewards ranked by trading volume'
    },
    {
      id: 'debug-irregular-2',
      title: '邀请好友 · 共享奖励',
      title_en: 'Invite Friends · Share Rewards',
      summary: '每成功邀请 1 位好友交易，双方各得 10 USDT',
      summary_en: 'Earn 10 USDT each for every friend who trades via your invite',
      body: '',
      body_en: '',
      cover_url: '',
      link_url: '/h5/reward-activity/?id=1',
      popup_style: 'irregular',
      display_position: 'home',
      jump_type: 'link',
      display_cycle: 'permanent',
      published_at: iso(-3),
      participation_method: '分享专属邀请链接给好友',
      participation_method_en: 'Share your invite link with friends',
      participation_reward: '阶梯奖励，上不封顶',
      participation_reward_en: 'Tiered rewards with no cap'
    }
  ]
  return {
    announcements: parseAnnouncements(announcements, preferEnglish),
    activities: parseActivities(activities, preferEnglish)
  }
}
