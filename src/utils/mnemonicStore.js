/**
 * Temporary store for the create-wallet → mnemonic backup flow.
 * The phrase lives only in memory (module scope): never written to sessionStorage / localStorage.
 * A refresh loses it, and the backend lets each phrase be exported only once, so it can't be shown again.
 * Cleared after backup done / skip / logout / leaving the backup flow pages.
 */

const LEGACY_MNEMONIC_KEY = 'ac_pending_mnemonic'
const LEGACY_META_KEY = 'ac_pending_wallet_meta'
const LEGACY_BACKUP_DONE_KEY = 'ac_mnemonic_backup_done'
const BACKUP_DONE_PREFIX = 'ac_mnemonic_backup_done:'

// Pages of the backup flow that still need the pending phrase when navigating between each other.
const FLOW_PATHS = ['/create-wallet/success', '/mnemonic/backup', '/mnemonic/verify']

let pending = null

// Older builds kept the plain phrase in sessionStorage — drop whatever is left there.
try {
  sessionStorage.removeItem(LEGACY_MNEMONIC_KEY)
  sessionStorage.removeItem(LEGACY_META_KEY)
  localStorage.removeItem(LEGACY_BACKUP_DONE_KEY)
} catch (e) {
  // ignore
}

export function savePendingMnemonic(mnemonic, meta = {}) {
  pending = { mnemonic: String(mnemonic || '').trim(), meta: { ...(meta || {}) } }
}

export function readPendingMnemonic() {
  return (pending && pending.mnemonic) || ''
}

export function readPendingWalletMeta() {
  return (pending && pending.meta) || {}
}

export function clearPendingMnemonic() {
  pending = null
}

/** For beforeRouteLeave of the flow pages: keep the phrase only while moving between them. */
export function clearPendingMnemonicOnLeave(to) {
  if (!to || !FLOW_PATHS.includes(to.path)) clearPendingMnemonic()
}

export function markMnemonicBackupDone(groupId) {
  try {
    if (groupId) localStorage.setItem(BACKUP_DONE_PREFIX + groupId, '1')
  } catch (e) {
    // ignore
  }
  clearPendingMnemonic()
}

export function isMnemonicBackupDone(groupId) {
  try {
    return !!groupId && localStorage.getItem(BACKUP_DONE_PREFIX + groupId) === '1'
  } catch (e) {
    return false
  }
}

export function clearMnemonicBackupDone(groupId) {
  try {
    if (groupId) localStorage.removeItem(BACKUP_DONE_PREFIX + groupId)
  } catch (e) {
    // ignore
  }
}
