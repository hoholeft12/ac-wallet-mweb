/**
 * Privy Passkey client for AstraCore H5 (Vue 3, zero React dependency).
 * Uses @privy-io/js-sdk-core dynamically so the main bundle stays light.
 *
 * IMPORTANT:
 * - WebAuthn RP ID MUST be the current page hostname (or its eTLD+1 parent).
 * - For https://dex.astracorewallet.app the RP id is `dex.astracorewallet.app`.
 * - Flutter App uses `https://api.ququ.bid` via Digital Asset Links — that RP cannot
 *   be used from this H5 origin; Privy App ID still unifies the backend verify path.
 */

let privyInstance = null

function getPrivyConfig() {
  const appId = (typeof process !== 'undefined' && process.env && process.env.VUE_APP_PRIVY_APP_ID) || ''
  const clientId = (typeof process !== 'undefined' && process.env && process.env.VUE_APP_PRIVY_CLIENT_ID) || ''
  // Prefer explicit env; otherwise current hostname (required for WebAuthn on this origin).
  const envRp = (typeof process !== 'undefined' && process.env && process.env.VUE_APP_PRIVY_RP_ID) || ''
  const host = typeof window !== 'undefined' ? window.location.hostname : ''
  const rpId = envRp || host
  const relyingParty = rpId ? (rpId.startsWith('http') ? rpId.replace(/\/+$/, '') : `https://${rpId}`) : undefined
  return { appId, clientId, rpId: rpId.replace(/^https?:\/\//, '').replace(/\/+$/, ''), relyingParty }
}

export function isPasskeySupported() {
  return (
    typeof window !== 'undefined' &&
    window.isSecureContext &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    !!navigator.credentials &&
    typeof navigator.credentials.create === 'function'
  )
}

function base64UrlToBuffer(base64url) {
  const str = String(base64url || '')
    .replace(/-/g, '+')
    .replace(/_/g, '/')
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4))
  const binary = atob(str + pad)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return bytes.buffer
}

function bufferToBase64Url(buffer) {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i])
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

async function getPrivyClient() {
  if (privyInstance) return privyInstance
  const { appId, clientId } = getPrivyConfig()
  if (!appId) {
    const err = new Error('Privy App ID not configured')
    err.code = 'PRIVY_CONFIG'
    throw err
  }
  const mod = await import('@privy-io/js-sdk-core')
  const Privy = mod.default || mod.Privy
  const LocalStorage = mod.LocalStorage
  const client = new Privy({
    appId,
    clientId: clientId || undefined,
    storage: new LocalStorage()
  })
  await client.initialize()
  privyInstance = client
  return client
}

function unwrapOptions(raw) {
  return (raw && (raw.publicKey || raw.options || raw)) || {}
}

function normalizeCreateOptions(raw, fallbackRpId) {
  const opts = unwrapOptions(raw)
  const rp = opts.rp || { name: 'AstraCore', id: fallbackRpId }
  const user = opts.user || {}
  // Force RP id to current hostname — browser rejects cross-origin RP ids.
  const rpId = fallbackRpId || rp.id
  return {
    ...opts,
    rp: { name: rp.name || 'AstraCore', id: rpId },
    challenge: base64UrlToBuffer(opts.challenge),
    user: {
      ...user,
      id: typeof user.id === 'string' ? base64UrlToBuffer(user.id) : user.id
    },
    excludeCredentials: (opts.excludeCredentials || []).map((c) => ({
      ...c,
      id: typeof c.id === 'string' ? base64UrlToBuffer(c.id) : c.id
    }))
  }
}

function normalizeGetOptions(raw, fallbackRpId) {
  const opts = unwrapOptions(raw)
  return {
    ...opts,
    rpId: fallbackRpId || opts.rpId,
    challenge: base64UrlToBuffer(opts.challenge),
    allowCredentials: (opts.allowCredentials || []).map((c) => ({
      ...c,
      id: typeof c.id === 'string' ? base64UrlToBuffer(c.id) : c.id
    }))
  }
}

function serializeRegistration(cred) {
  const res = cred.response
  const transports = typeof res.getTransports === 'function' ? res.getTransports() : undefined
  const out = {
    id: cred.id,
    rawId: bufferToBase64Url(cred.rawId),
    type: cred.type,
    response: {
      clientDataJSON: bufferToBase64Url(res.clientDataJSON),
      attestationObject: bufferToBase64Url(res.attestationObject)
    },
    clientExtensionResults:
      typeof cred.getClientExtensionResults === 'function' ? cred.getClientExtensionResults() : {}
  }
  if (transports) out.response.transports = transports
  if (cred.authenticatorAttachment) out.authenticatorAttachment = cred.authenticatorAttachment
  return out
}

function serializeAuthentication(cred) {
  const res = cred.response
  const out = {
    id: cred.id,
    rawId: bufferToBase64Url(cred.rawId),
    type: cred.type,
    response: {
      clientDataJSON: bufferToBase64Url(res.clientDataJSON),
      authenticatorData: bufferToBase64Url(res.authenticatorData),
      signature: bufferToBase64Url(res.signature)
    },
    clientExtensionResults:
      typeof cred.getClientExtensionResults === 'function' ? cred.getClientExtensionResults() : {}
  }
  if (res.userHandle) out.response.userHandle = bufferToBase64Url(res.userHandle)
  if (cred.authenticatorAttachment) out.authenticatorAttachment = cred.authenticatorAttachment
  return out
}

function mapWebAuthnError(err) {
  if (!err) return err
  if (err.name === 'NotAllowedError' || err.name === 'AbortError') {
    const e = new Error('PASSKEY_CANCELLED')
    e.code = 'PASSKEY_CANCELLED'
    e.cause = err
    return e
  }
  if (err.name === 'InvalidStateError') {
    const e = new Error('Passkey already registered')
    e.code = 'PASSKEY_ALREADY'
    e.cause = err
    return e
  }
  if (err.name === 'NotSupportedError' || err.name === 'SecurityError') {
    const e = new Error(err.message || 'PASSKEY_UNSUPPORTED')
    e.code = 'PASSKEY_UNSUPPORTED'
    e.cause = err
    return e
  }
  return err
}

/**
 * Create a new Passkey account via Privy and return the Privy `identity_token`.
 * This WILL trigger the browser/OS account picker + biometric prompt.
 */
export async function signupWithPrivyPasskey() {
  if (!isPasskeySupported()) {
    const err = new Error('PASSKEY_UNSUPPORTED')
    err.code = 'PASSKEY_UNSUPPORTED'
    throw err
  }
  const client = await getPrivyClient()
  const { rpId, relyingParty } = getPrivyConfig()
  const initRes = await client.auth.passkey.generateSignupOptions(relyingParty)
  const publicKey = normalizeCreateOptions(initRes, rpId)
  let credential
  try {
    credential = await navigator.credentials.create({ publicKey })
  } catch (err) {
    throw mapWebAuthnError(err)
  }
  if (!credential) {
    const err = new Error('PASSKEY_CANCELLED')
    err.code = 'PASSKEY_CANCELLED'
    throw err
  }
  const authRes = await client.auth.passkey.signupWithPasskey(serializeRegistration(credential), relyingParty)
  const identityToken = (authRes && authRes.identity_token) || (await client.getIdentityToken())
  if (!identityToken) throw new Error('Privy identity token missing')
  return identityToken
}

/**
 * Sign in with an existing Passkey via Privy and return the Privy `identity_token`.
 * This WILL trigger the browser/OS biometric / passkey picker.
 */
export async function loginWithPrivyPasskey() {
  if (!isPasskeySupported()) {
    const err = new Error('PASSKEY_UNSUPPORTED')
    err.code = 'PASSKEY_UNSUPPORTED'
    throw err
  }
  const client = await getPrivyClient()
  const { rpId, relyingParty } = getPrivyConfig()
  const initRes = await client.auth.passkey.generateAuthenticationOptions(relyingParty)
  const challenge =
    (initRes && (initRes.challenge || (initRes.options && initRes.options.challenge) || unwrapOptions(initRes).challenge)) ||
    ''
  const publicKey = normalizeGetOptions(initRes, rpId)
  let credential
  try {
    credential = await navigator.credentials.get({ publicKey })
  } catch (err) {
    throw mapWebAuthnError(err)
  }
  if (!credential) {
    const err = new Error('PASSKEY_CANCELLED')
    err.code = 'PASSKEY_CANCELLED'
    throw err
  }
  const authRes = await client.auth.passkey.loginWithPasskey(
    serializeAuthentication(credential),
    challenge,
    relyingParty
  )
  const identityToken = (authRes && authRes.identity_token) || (await client.getIdentityToken())
  if (!identityToken) throw new Error('Privy identity token missing')
  return identityToken
}

function shouldFallbackToLogin(err) {
  if (!err) return false
  if (err.code === 'PASSKEY_ALREADY' || err.name === 'InvalidStateError') return true
  const msg = String(err.message || '').toLowerCase()
  return (
    msg.includes('already') ||
    msg.includes('already exists') ||
    msg.includes('already registered') ||
    msg.includes('user already') ||
    msg.includes('account already')
  )
}

/**
 * Matches Flutter PrivyPasskeyClient.obtainIdentityToken():
 * Try passkey signup first; only fall back to passkey login when the credential already exists.
 */
export async function obtainPrivyIdentityToken() {
  try {
    return await signupWithPrivyPasskey()
  } catch (err) {
    if (!shouldFallbackToLogin(err)) throw err
    return loginWithPrivyPasskey()
  }
}
