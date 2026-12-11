/**
 * Temporary store for the create-wallet → mnemonic backup flow.
 * Kept in sessionStorage so a refresh mid-flow can resume; cleared after backup done / skip.
 */

const MNEMONIC_KEY = 'ac_pending_mnemonic'
const META_KEY = 'ac_pending_wallet_meta'
const BACKUP_DONE_KEY = 'ac_mnemonic_backup_done'

export function savePendingMnemonic(mnemonic, meta = {}) {
  try {
    sessionStorage.setItem(MNEMONIC_KEY, String(mnemonic || '').trim())
    sessionStorage.setItem(META_KEY, JSON.stringify(meta || {}))
  } catch (e) {
    // private mode
  }
}

export function readPendingMnemonic() {
  try {
    return sessionStorage.getItem(MNEMONIC_KEY) || ''
  } catch (e) {
    return ''
  }
}

export function readPendingWalletMeta() {
  try {
    return JSON.parse(sessionStorage.getItem(META_KEY) || '{}') || {}
  } catch (e) {
    return {}
  }
}

export function clearPendingMnemonic() {
  try {
    sessionStorage.removeItem(MNEMONIC_KEY)
    sessionStorage.removeItem(META_KEY)
  } catch (e) {
    // ignore
  }
}

export function markMnemonicBackupDone() {
  try {
    localStorage.setItem(BACKUP_DONE_KEY, '1')
  } catch (e) {
    // ignore
  }
  clearPendingMnemonic()
}

export function isMnemonicBackupDone() {
  try {
    return localStorage.getItem(BACKUP_DONE_KEY) === '1'
  } catch (e) {
    return false
  }
}

export function clearMnemonicBackupDone() {
  try {
    localStorage.removeItem(BACKUP_DONE_KEY)
  } catch (e) {
    // ignore
  }
}
