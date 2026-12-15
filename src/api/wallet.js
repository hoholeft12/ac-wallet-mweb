import request from '@/utils/request'
import { decryptMnemonic, generateMnemonicEphemeralKeyPair } from '@/utils/mnemonicCrypto'
import { flattenWalletRows } from '@/utils/walletRows'

/**
 * 托管钱包列表。
 * `data` 可能是钱包数组，也可能是按组聚合的 `{ [group_id]: wallet[] }`。
 */
export const getWallets = (config = {}) => request({ url: '/wallet', method: 'GET', ...config })

/**
 * 导出加密助记词：POST /wallet/:groupId/mnemonic
 * Body: { public_key } — 客户端临时 P-256 公钥（标准 Base64）
 */
export const exportMnemonicCipher = (groupId, publicKey, config = {}) =>
  request({
    url: `/wallet/${groupId}/mnemonic`,
    method: 'POST',
    data: { public_key: publicKey },
    ...config
  })

/**
 * 拉取并解密托管钱包助记词（对齐 Flutter fetchDecryptedMnemonic）。
 * @returns {Promise<string>} 12 个英文单词，空格分隔
 */
export async function fetchDecryptedMnemonic(groupId, config = {}) {
  if (!groupId) throw new Error('groupId required')
  const pair = await generateMnemonicEphemeralKeyPair()
  const res = await exportMnemonicCipher(groupId, pair.publicKeyBase64, config)
  if (!res || !res.ok || !res.data) {
    const err = new Error((res && res.error && res.error.message) || 'mnemonic export failed')
    err.reason = res && res.error && res.error.reason
    err.response = res
    throw err
  }
  const { ephemeral_public_key: ephemeralPublicKey, nonce, ciphertext } = res.data
  return decryptMnemonic({
    privateKey: pair.privateKey,
    ephemeralPublicKeyBase64: ephemeralPublicKey,
    nonceBase64: nonce,
    ciphertextBase64: ciphertext
  })
}

/**
 * 从 GET /wallet 列表里挑出用于导出助记词的 group_id 与主地址。
 * `list` 可以是钱包数组，或 `{ [group_id]: wallet[] }`。
 */
export function pickWalletGroup(list) {
  const rows = flattenWalletRows(list)
  if (!rows.length) return null
  const first = rows.find((w) => w.group_id && w.address) || rows.find((w) => w.group_id) || rows[0]
  const groupId = first.group_id || first.id
  const same = groupId ? rows.filter((w) => String(w.group_id || w.id) === String(groupId)) : rows
  const withAddress = same.find((w) => w.address) || first
  const address = withAddress.address || ''
  const name = first.name || 'Wallet 1'
  return groupId ? { groupId, address, name, rows } : null
}
