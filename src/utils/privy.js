/**
 * Privy Passkey client for AstraCore H5 (Vue 3, zero React dependency).
 * Uses @privy-io/js-sdk-core dynamically so the main bundle stays light.
 *
 * Flow matches Flutter FusionxPrivyConfig + backend POST /user/register/quick:
 * 1. Generate Passkey challenge via Privy PasskeyApi
 * 2. Perform browser WebAuthn ceremony (navigator.credentials.create / get)
 * 3. Submit assertion/attestation to Privy and return the Privy `identity_token`
 */

let privyInstance = null

function getPrivyConfig() {
  const appId = (typeof process !== 'undefined' && process.env && process.env.VUE_APP_PRIVY_APP_ID) || ''
  const clientId = (typeof process !== 'undefined' && process.env && process.env.VUE_APP_PRIVY_CLIENT_ID) || ''
  const rpId =
    (typeof process !== 'undefined' && process.env && process.env.VUE_APP_PRIVY_RP_ID) ||
    (typeof window !== 'undefined' ? window.location.hostname : '')
  return { appId, clientId, rpId }
}

export function isPasskeySupported() {
  return (
    typeof window !== 'undefined' &&
    window.isSecureContext &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    !!navigator.credentials
  )
}

function base64UrlToBuffer(base64url) {
  const str = String(base64url || '').replace(/-/g, '+').replace(/_/g, '/')
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4))
  const binary = atob(str + pad)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes.buffer
}

function bufferToBase64Url(buffer) {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

async function getPrivyClient() {
  if (privyInstance) return privyInstance
  const { appId, clientId } = getPrivyConfig()
  if (!appId) throw new Error('Privy App ID not configured')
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

function normalizeCreateOptions(raw, fallbackRpId) {
  const opts = (raw && (raw.publicKey || raw.options || raw)) || {}
  const rp = opts.rp || { name: 'AstraCore', id: fallbackRpId }
  const user = opts.user || {}
  return {
    ...opts,
    rp: { name: rp.name || 'AstraCore', id: rp.id || fallbackRpId },
    challenge: base64UrlToBuffer(opts.challenge),
    user: {
      ...user,
      id: base64UrlToBuffer(user.id)
    },
    excludeCredentials: (opts.excludeCredentials || []).map((c) => ({
      ...c,
      id: base64UrlToBuffer(c.id)
    }))
  }
}

function normalizeGetOptions(raw, fallbackRpId) {
  const opts = (raw && (raw.publicKey || raw.options || raw)) || {}
  return {
    ...opts,
    rpId: opts.rpId || fallbackRpId,
    challenge: base64UrlToBuffer(opts.challenge),
    allowCredentials: (opts.allowCredentials || []).map((c) => ({
      ...c,
      id: base64UrlToBuffer(c.id)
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
    clientExtensionResults: typeof cred.getClientExtensionResults === 'function' ? cred.getClientExtensionResults() : {}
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
    clientExtensionResults: typeof cred.getClientExtensionResults === 'function' ? cred.getClientExtensionResults() : {}
  }
  if (res.userHandle) out.response.userHandle = bufferToBase64Url(res.userHandle)
  if (cred.authenticatorAttachment) out.authenticatorAttachment = cred.authenticatorAttachment
  return out
}

/**
 * Create a new Passkey account via Privy and return the Privy `identity_token`.
 */
export async function signupWithPrivyPasskey() {
  if (!isPasskeySupported()) {
    const err = new Error('PASSKEY_UNSUPPORTED')
    err.code = 'PASSKEY_UNSUPPORTED'
    throw err
  }
  const client = await getPrivyClient()
  const { rpId } = getPrivyConfig()
  const relyingParty = rpId || undefined
  const initRes = await client.auth.passkey.generateSignupOptions(relyingParty)
  const publicKey = normalizeCreateOptions(initRes, rpId)
  const credential = await navigator.credentials.create({ publicKey })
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
 */
export async function loginWithPrivyPasskey() {
  if (!isPasskeySupported()) {
    const err = new Error('PASSKEY_UNSUPPORTED')
    err.code = 'PASSKEY_UNSUPPORTED'
    throw err
  }
  const client = await getPrivyClient()
  const { rpId } = getPrivyConfig()
  const relyingParty = rpId || undefined
  const initRes = await client.auth.passkey.generateAuthenticationOptions(relyingParty)
  const challenge = (initRes && (initRes.challenge || (initRes.options && initRes.options.challenge))) || ''
  const publicKey = normalizeGetOptions(initRes, rpId)
  const credential = await navigator.credentials.get({ publicKey })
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
  const msg = String((err && err.message) || '').toLowerCase()
  return (
    msg.includes('already') ||
    msg.includes('already exists') ||
    msg.includes('already registered') ||
    msg.includes('user already') ||
    msg.includes('account already') ||
    (err && err.name === 'InvalidStateError')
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
