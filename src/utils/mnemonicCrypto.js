/**
 * Passkey AI wallet mnemonic export crypto.
 * Protocol: POST /wallet/:group_id/mnemonic
 *   client ephemeral P-256 pubkey → server ECDH + HKDF-SHA256(info=fusionx.mnemonic.v1) + AES-256-GCM
 * Matches Flutter `MnemonicCrypto` in features/auth/data/mnemonic_crypto.dart.
 */

const HKDF_INFO = 'fusionx.mnemonic.v1'

function bytesToBase64(bytes) {
  let binary = ''
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  for (let i = 0; i < arr.length; i += 1) binary += String.fromCharCode(arr[i])
  return btoa(binary)
}

function base64ToBytes(b64) {
  const binary = atob(String(b64 || ''))
  const out = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i)
  return out
}

/**
 * Generate a one-shot P-256 ECDH key pair.
 * Public key is the 65-byte uncompressed point (0x04||X||Y) as standard Base64.
 */
export async function generateMnemonicEphemeralKeyPair() {
  if (!window.crypto || !window.crypto.subtle) {
    throw new Error('WebCrypto unavailable')
  }
  const keyPair = await window.crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, [
    'deriveBits',
    'deriveKey'
  ])
  const rawPub = new Uint8Array(await window.crypto.subtle.exportKey('raw', keyPair.publicKey))
  if (rawPub.length !== 65 || rawPub[0] !== 0x04) {
    throw new Error('Unexpected P-256 public key encoding')
  }
  return {
    privateKey: keyPair.privateKey,
    publicKeyBase64: bytesToBase64(rawPub)
  }
}

/**
 * Decrypt the mnemonic payload returned by POST /wallet/:id/mnemonic.
 */
export async function decryptMnemonic({ privateKey, ephemeralPublicKeyBase64, nonceBase64, ciphertextBase64 }) {
  if (!window.crypto || !window.crypto.subtle) {
    throw new Error('WebCrypto unavailable')
  }
  const peerRaw = base64ToBytes(ephemeralPublicKeyBase64)
  if (peerRaw.length !== 65 || peerRaw[0] !== 0x04) {
    throw new Error('ephemeral_public_key must be uncompressed P-256 point')
  }
  const nonce = base64ToBytes(nonceBase64)
  const ciphertext = base64ToBytes(ciphertextBase64)
  if (nonce.length !== 12) throw new Error('mnemonic nonce must be 12 bytes')
  if (ciphertext.length <= 16) throw new Error('mnemonic ciphertext too short')

  const peerKey = await window.crypto.subtle.importKey('raw', peerRaw, { name: 'ECDH', namedCurve: 'P-256' }, false, [])
  // P-256 ECDH shared secret = 32-byte X coordinate (same as Flutter MnemonicCrypto)
  const sharedBits = await window.crypto.subtle.deriveBits({ name: 'ECDH', public: peerKey }, privateKey, 256)

  const hkdfKey = await window.crypto.subtle.importKey('raw', sharedBits, 'HKDF', false, ['deriveKey'])
  const aesKey = await window.crypto.subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: new Uint8Array(0),
      info: new TextEncoder().encode(HKDF_INFO)
    },
    hkdfKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  )

  const plainBuf = await window.crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, aesKey, ciphertext)
  const text = new TextDecoder().decode(plainBuf).trim()
  if (!text) throw new Error('decrypted mnemonic empty')
  return text
}
