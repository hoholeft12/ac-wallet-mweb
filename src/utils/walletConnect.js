/**
 * Unified EVM wallet connection helper supporting:
 * 1. Injected EIP-1193 wallets (MetaMask / OKX / Trust / TokenPocket / Coinbase / Rabby)
 * 2. WalletConnect v2 (@walletconnect/ethereum-provider) with QR modal + mobile deep links
 */

const DEFAULT_WC_PROJECT_ID = '8a8bd62e92165ec060544b90b597f9be'

/** WalletConnect Explorer listing id for AstraCore Wallet. Same id Flutter features first. */
export const ASTRACORE_WALLET_ID = '1ed0788773b6e621f205b5d1338fe8aec6247031024679f799d0b2d3dd72b363'

const announcedProviders = []
let watchingProviders = false

function looksLikeAstraCore(value) {
  return /astracore/i.test(String(value || ''))
}

function isAstraCoreProvider(provider, info) {
  if (provider && (provider.isAstraCore || provider.isAstraCoreWallet)) return true
  if (info && (looksLikeAstraCore(info.name) || looksLikeAstraCore(info.rdns))) return true
  if (provider && (looksLikeAstraCore(provider.name) || looksLikeAstraCore(provider.walletName))) return true
  return false
}

export function watchAstraCoreProviders() {
  if (typeof window === 'undefined' || watchingProviders) return
  watchingProviders = true
  window.addEventListener('eip6963:announceProvider', (event) => {
    if (event && event.detail) announcedProviders.push(event.detail)
  })
  window.dispatchEvent(new Event('eip6963:requestProvider'))
}

export function getAstraCoreInjectedProvider() {
  if (typeof window === 'undefined') return null
  watchAstraCoreProviders()
  const eth = window.ethereum
  if (eth && isAstraCoreProvider(eth)) return eth
  if (eth && Array.isArray(eth.providers)) {
    const found = eth.providers.find((provider) => isAstraCoreProvider(provider))
    if (found) return found
  }
  const announced = announcedProviders.find((item) => isAstraCoreProvider(item && item.provider, item && item.info))
  return announced && announced.provider ? announced.provider : null
}

export function hasLocalAstraCoreWallet() {
  if (getAstraCoreInjectedProvider()) return true
  if (typeof navigator !== 'undefined' && looksLikeAstraCore(navigator.userAgent)) return true
  return false
}

function isMobileBrowser() {
  return typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '')
}

/** Prefer AstraCore first when it is available locally, matching Flutter featured ordering. */
export function shouldPreferAstraCoreWallet() {
  if (hasLocalAstraCoreWallet()) return true
  return isMobileBrowser()
}

export function hasOtherInjectedWallet() {
  if (!hasInjectedWallet()) return false
  const eth = window.ethereum
  if (Array.isArray(eth.providers) && eth.providers.length) {
    return eth.providers.some((provider) => !isAstraCoreProvider(provider))
  }
  return !isAstraCoreProvider(eth)
}

function collectRoots(root, out) {
  if (!root) return
  out.push(root)
  const nodes = root.querySelectorAll ? root.querySelectorAll('*') : []
  nodes.forEach((node) => {
    if (node.shadowRoot) collectRoots(node.shadowRoot, out)
  })
}

function promoteAstraCoreWallet() {
  if (typeof document === 'undefined') return
  const roots = []
  collectRoots(document, roots)
  roots.forEach((root) => {
    if (!root.querySelectorAll) return
    const nodes = root.querySelectorAll('button, wui-list-wallet, w3m-list-wallet, [name]')
    nodes.forEach((node) => {
      const label = `${node.getAttribute && node.getAttribute('name') ? node.getAttribute('name') : ''} ${node.textContent || ''}`.trim()
      if (!looksLikeAstraCore(label) || label.length > 80) return
      const parent = node.parentElement
      if (!parent || parent.firstElementChild === node) return
      parent.insertBefore(node, parent.firstElementChild)
    })
  })
}

export function watchAstraCoreWalletOrder() {
  if (typeof window === 'undefined' || typeof MutationObserver === 'undefined') return () => {}
  if (!shouldPreferAstraCoreWallet()) return () => {}
  const run = () => promoteAstraCoreWallet()
  const observer = new MutationObserver(run)
  observer.observe(document.documentElement, { childList: true, subtree: true })
  const timer = window.setInterval(run, 250)
  const stop = () => {
    observer.disconnect()
    window.clearInterval(timer)
  }
  window.setTimeout(stop, 120000)
  run()
  return stop
}

export const CHAIN_BY_ID = {
  1: 'ethereum',
  56: 'bsc',
  137: 'polygon',
  42161: 'arbitrum',
  8453: 'base',
  10: 'optimism'
}

export function hasInjectedWallet() {
  return typeof window !== 'undefined' && !!window.ethereum && typeof window.ethereum.request === 'function'
}

export function getInjectedWalletName(eth) {
  if (!eth) return ''
  if (isAstraCoreProvider(eth)) return 'AstraCore Wallet'
  if (eth.isOkxWallet) return 'OKX Wallet'
  if (eth.isBitKeep) return 'Bitget Wallet'
  if (eth.isTokenPocket) return 'TokenPocket'
  if (eth.isTrust) return 'Trust Wallet'
  if (eth.isCoinbaseWallet) return 'Coinbase Wallet'
  if (eth.isRabby) return 'Rabby'
  if (eth.isMetaMask) return 'MetaMask'
  return ''
}

export function utf8ToHex(str) {
  return `0x${Array.from(new TextEncoder().encode(str), (b) => b.toString(16).padStart(2, '0')).join('')}`
}

async function connectWithProvider(provider, fallbackName) {
  const accounts = await provider.request({ method: 'eth_requestAccounts' })
  const address = String((accounts && accounts[0]) || '').toLowerCase()
  if (!address) throw new Error('No account returned')
  const rawChainId = await provider.request({ method: 'eth_chainId' }).catch(() => '')
  const numericChainId = typeof rawChainId === 'number' ? rawChainId : parseInt(String(rawChainId || ''), 16)
  return {
    provider,
    address,
    chain: CHAIN_BY_ID[numericChainId] || 'ethereum',
    productName: getInjectedWalletName(provider) || fallbackName,
    disconnect: async () => {}
  }
}

export async function connectInjectedWallet() {
  if (!hasInjectedWallet()) {
    const err = new Error('NO_INJECTED_WALLET')
    err.code = 'NO_INJECTED_WALLET'
    throw err
  }
  return connectWithProvider(window.ethereum, 'Browser Wallet')
}

export async function connectAstraCoreWallet() {
  const inAstraCoreBrowser = typeof navigator !== 'undefined' && looksLikeAstraCore(navigator.userAgent)
  const provider =
    getAstraCoreInjectedProvider() ||
    (inAstraCoreBrowser && hasInjectedWallet() && !hasOtherInjectedWallet() ? window.ethereum : null)
  if (provider && typeof provider.request === 'function') {
    return connectWithProvider(provider, 'AstraCore Wallet')
  }
  return connectWalletConnect()
}

export async function connectWalletConnect() {
  const projectId =
    (typeof process !== 'undefined' && process.env && process.env.VUE_APP_WC_PROJECT_ID) || DEFAULT_WC_PROJECT_ID
  const mod = await import('@walletconnect/ethereum-provider')
  const EthereumProvider = mod.EthereumProvider || mod.default
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://astracorewallet.app'

  const stopOrderWatch = watchAstraCoreWalletOrder()
  const provider = await EthereumProvider.init({
    projectId,
    chains: [1],
    optionalChains: [56, 8453, 42161, 137, 10],
    showQrModal: true,
    qrModalOptions: shouldPreferAstraCoreWallet()
      ? { explorerRecommendedWalletIds: [ASTRACORE_WALLET_ID] }
      : undefined,
    methods: ['personal_sign', 'eth_sendTransaction', 'eth_signTypedData'],
    metadata: {
      name: 'AstraCore',
      description: 'AstraCore Web3 Wallet & On-Chain Trading',
      url: origin,
      icons: ['https://invite.astracorewallet.app/favicon.ico']
    }
  })

  // Clear any stale disconnected session before prompting fresh pairing
  if (provider.session && (!provider.accounts || !provider.accounts.length)) {
    await provider.disconnect().catch(() => {})
  }

  let accounts
  try {
    accounts = await provider.enable()
  } finally {
    stopOrderWatch()
  }
  const address = String((accounts && accounts[0]) || '').toLowerCase()
  if (!address) throw new Error('No account returned')

  const rawChainId = provider.chainId || (await provider.request({ method: 'eth_chainId' }).catch(() => 1))
  const numericChainId = typeof rawChainId === 'number' ? rawChainId : parseInt(String(rawChainId || ''), 16)
  const peerName =
    provider.session &&
    provider.session.peer &&
    provider.session.peer.metadata &&
    provider.session.peer.metadata.name

  return {
    provider,
    address,
    chain: CHAIN_BY_ID[numericChainId] || 'ethereum',
    productName: peerName || 'WalletConnect',
    disconnect: () => provider.disconnect().catch(() => {})
  }
}
