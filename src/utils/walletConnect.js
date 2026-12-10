/**
 * Unified EVM wallet connection helper supporting:
 * 1. Injected EIP-1193 wallets (MetaMask / OKX / Trust / TokenPocket / Coinbase / Rabby)
 * 2. WalletConnect v2 (@walletconnect/ethereum-provider) with QR modal + mobile deep links
 */

const DEFAULT_WC_PROJECT_ID = '8a8bd62e92165ec060544b90b597f9be'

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

export async function connectInjectedWallet() {
  if (!hasInjectedWallet()) {
    const err = new Error('NO_INJECTED_WALLET')
    err.code = 'NO_INJECTED_WALLET'
    throw err
  }
  const provider = window.ethereum
  const accounts = await provider.request({ method: 'eth_requestAccounts' })
  const address = String((accounts && accounts[0]) || '').toLowerCase()
  if (!address) throw new Error('No account returned')
  const rawChainId = await provider.request({ method: 'eth_chainId' }).catch(() => '')
  const numericChainId = typeof rawChainId === 'number' ? rawChainId : parseInt(String(rawChainId || ''), 16)
  return {
    provider,
    address,
    chain: CHAIN_BY_ID[numericChainId] || 'ethereum',
    productName: getInjectedWalletName(provider) || 'Browser Wallet',
    disconnect: async () => {}
  }
}

export async function connectWalletConnect() {
  const projectId =
    (typeof process !== 'undefined' && process.env && process.env.VUE_APP_WC_PROJECT_ID) || DEFAULT_WC_PROJECT_ID
  const mod = await import('@walletconnect/ethereum-provider')
  const EthereumProvider = mod.EthereumProvider || mod.default
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://astracorewallet.app'

  const provider = await EthereumProvider.init({
    projectId,
    chains: [1],
    optionalChains: [56, 8453, 42161, 137, 10],
    showQrModal: true,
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

  const accounts = await provider.enable()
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
