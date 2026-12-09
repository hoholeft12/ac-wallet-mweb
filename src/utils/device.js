const DEVICE_KEY = 'device_id'

function randomHex32() {
  const bytes = new Uint8Array(16)
  if (window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256)
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Get persistent 32-hex device id (generated once, stored in localStorage) */
export function getDeviceId() {
  let id = ''
  try {
    id = localStorage.getItem(DEVICE_KEY) || ''
  } catch (e) {
    // localStorage unavailable (private mode)
  }
  if (!/^[0-9a-f]{32}$/.test(id)) {
    id = randomHex32()
    try {
      localStorage.setItem(DEVICE_KEY, id)
    } catch (e) {
      // ignore
    }
  }
  return id
}

export default { getDeviceId }
