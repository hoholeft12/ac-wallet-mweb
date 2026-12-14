/**
 * GeeTest GT4 slider verification for email login / register.
 * Flutter sends the returned pass_token as API `challenge`.
 * Wallet connect does not use this flow.
 */

const GEETEST_SRC = 'https://static.geetest.com/v4/gt4.js'
const GEETEST_IDS = [
  process.env.VUE_APP_GEETEST_ID,
  '151b8918cd0f786313ed7c8ba31a0832',
  '7b8e3edefa22f8b64da71f440ca2323e'
].filter(Boolean)

let scriptPromise = null

function loadGeetest() {
  if (typeof window === 'undefined') return Promise.reject(new Error('captcha unavailable'))
  if (typeof window.initGeetest4 === 'function') return Promise.resolve()
  if (scriptPromise) return scriptPromise
  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = GEETEST_SRC
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      scriptPromise = null
      reject(new Error('captcha load failed'))
    }
    document.head.appendChild(script)
  })
  return scriptPromise
}

function cancelledError() {
  const err = new Error('captcha cancelled')
  err.code = 'CAPTCHA_CANCELLED'
  return err
}

function runCaptcha(captchaId, language) {
  return new Promise((resolve, reject) => {
    let settled = false
    const finish = (fn, value) => {
      if (settled) return
      settled = true
      fn(value)
    }

    try {
      window.initGeetest4(
        {
          captchaId,
          product: 'bind',
          language,
          protocol: 'https://'
        },
        (captcha) => {
          captcha.onReady(() => {
            captcha.showCaptcha()
          })
          captcha.onSuccess(() => {
            const result = captcha.getValidate() || {}
            const token = result.pass_token || ''
            if (!token) {
              finish(reject, new Error('captcha verify failed'))
              return
            }
            finish(resolve, token)
          })
          captcha.onError(() => {
            finish(reject, new Error('captcha error'))
          })
          captcha.onClose(() => {
            finish(reject, cancelledError())
          })
        }
      )
    } catch (err) {
      finish(reject, err)
    }
  })
}

/** Show the slider and resolve with GeeTest `pass_token`. */
export async function verifyCaptcha({ language = 'zho' } = {}) {
  await loadGeetest()
  let lastError = null
  for (let i = 0; i < GEETEST_IDS.length; i += 1) {
    try {
      return await runCaptcha(GEETEST_IDS[i], language)
    } catch (err) {
      if (err && err.code === 'CAPTCHA_CANCELLED') throw err
      lastError = err
    }
  }
  throw lastError || new Error('captcha verify failed')
}

export function isCaptchaCancelled(err) {
  return !!(err && err.code === 'CAPTCHA_CANCELLED')
}
