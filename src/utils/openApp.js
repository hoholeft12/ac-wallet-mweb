const APP_SCHEME = 'astracore://'
const DOWNLOAD_URL = 'https://invite.astracorewallet.app/h5/download'
const OPEN_WAIT_MS = 1800

function isMobileBrowser() {
  if (typeof navigator === 'undefined') return false
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '')
}

function openDownloadPage() {
  window.location.href = DOWNLOAD_URL
}

/**
 * Open the installed AstraCore app through `astracore://`.
 * If the page is still visible afterwards, the app is treated as missing and the download page opens.
 */
export function openAstraCoreApp() {
  if (typeof window === 'undefined') return

  if (!isMobileBrowser()) {
    window.open(DOWNLOAD_URL, '_blank', 'noopener')
    return
  }

  let leftPage = false
  const markLeft = () => {
    leftPage = true
  }
  const onVisibility = () => {
    if (document.hidden || document.webkitHidden) leftPage = true
  }

  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('pagehide', markLeft)
  window.addEventListener('blur', markLeft)

  window.location.href = APP_SCHEME

  window.setTimeout(() => {
    document.removeEventListener('visibilitychange', onVisibility)
    window.removeEventListener('pagehide', markLeft)
    window.removeEventListener('blur', markLeft)
    if (leftPage || document.hidden) return
    openDownloadPage()
  }, OPEN_WAIT_MS)
}

export { APP_SCHEME, DOWNLOAD_URL }
