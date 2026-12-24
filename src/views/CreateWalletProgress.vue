<template>
  <div class="create-progress">
    <header class="create-progress__bar">
      <button class="create-progress__icon-btn" type="button" :aria-label="$t('common.back')" :disabled="running" @click="goBack">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M15 18l-6-6 6-6" />
        </svg>
      </button>
    </header>

    <main class="create-progress__main">
      <div class="create-progress__hero" :class="{ 'is-failed': failed }">
        <van-loading v-if="running" size="36" color="#03C376" />
        <span v-else-if="failed" class="create-progress__hero-mark create-progress__hero-mark--fail">!</span>
        <span v-else class="create-progress__hero-mark">✓</span>
      </div>
      <h1 class="create-progress__title">{{ title }}</h1>
      <p class="create-progress__sub">{{ subtitle }}</p>

      <ol class="create-progress__steps">
        <li
          v-for="(label, i) in steps"
          :key="i"
          class="create-progress__step"
          :class="{
            'is-done': activeStep > i,
            'is-active': activeStep === i && running,
            'is-failed': failed && activeStep === i
          }"
        >
          <span class="create-progress__step-idx">{{ i + 1 }}</span>
          <span class="create-progress__step-label">{{ label }}</span>
          <span class="create-progress__step-status">{{ statusLabel(i) }}</span>
        </li>
      </ol>

      <!-- Turnstile 注册人机验证：平时不可见，可疑时在这里出现勾选框 -->
      <div ref="turnstileBox" class="create-progress__turnstile"></div>

      <p v-if="errorMessage" class="create-progress__error">{{ errorMessage }}</p>
    </main>

    <footer v-if="failed" class="create-progress__footer">
      <button class="create-progress__btn create-progress__btn--primary" type="button" @click="start">
        {{ isEn ? 'Retry' : '重试' }}
      </button>
      <button v-if="offerOtherLogin" class="create-progress__btn create-progress__btn--ghost" type="button" @click="goLogin">
        {{ isEn ? 'Other sign-in methods' : '换其他登录方式' }}
      </button>
    </footer>
  </div>
</template>

<script>
import { showToast } from 'vant'
import { errorMessage, quickRegister } from '@/api/auth'
import { fetchDecryptedMnemonic, getWallets, pickWalletGroup } from '@/api/wallet'
import { isPasskeySupported, obtainPrivyIdentityToken } from '@/utils/privy'
import { clearPendingMnemonic, savePendingMnemonic } from '@/utils/mnemonicStore'
import { takeLoginRedirect } from '@/utils/loginRedirect'
import { createTurnstile, turnstileHeaders } from '@/utils/turnstile'

const DEFAULT_WALLET_NAME = 'Wallet 1'
// export-mnemonic reasons meaning "no backup possible on this page" (business api/reasons wallet.go / account.go)
const BACKUP_UNAVAILABLE_REASONS = [
  'wallet.mnemonic_unavailable',
  'wallet.mnemonic_exported',
  'account.security_password_required',
  'account.security_password_not_set'
]

export default {
  name: 'CreateWalletProgress',
  data() {
    return {
      activeStep: 0,
      running: false,
      failed: false,
      offerOtherLogin: false,
      errorMessage: '',
      created: false,
      // No WebAuthn here (in-app browsers / non-HTTPS): fall back to device quick create, still with mnemonic backup
      deviceMode: !isPasskeySupported()
    }
  },
  computed: {
    isEn() {
      return this.$i18n.locale === 'en'
    },
    steps() {
      if (this.deviceMode) {
        return this.isEn
          ? ['Quick create on this device', 'Create custodial wallet', 'Secure this device']
          : ['本设备快捷创建', '创建托管钱包地址', '完成本机设备保护']
      }
      return this.isEn
        ? ['Verify Passkey identity', 'Create custodial wallet', 'Secure this device']
        : ['验证 Passkey 身份', '创建托管钱包地址', '完成本机设备保护']
    },
    title() {
      if (this.failed) return this.isEn ? 'Creation failed' : '创建失败'
      if (!this.running && this.activeStep >= 3) return this.isEn ? 'Wallet ready' : '钱包已就绪'
      return this.isEn ? 'Creating your wallet' : '正在创建钱包'
    },
    subtitle() {
      if (this.failed) return this.isEn ? 'Please retry or choose another sign-in method' : '请重试或选择其他登录方式'
      if (this.deviceMode) {
        return this.isEn
          ? 'Passkey is not available in this browser; creating a wallet bound to this device. Back up your recovery phrase next.'
          : '当前浏览器不支持 Passkey，将创建绑定本设备的钱包，接下来请务必备份助记词'
      }
      return this.isEn
        ? 'Complete the system Passkey prompt to continue'
        : '请在系统弹窗中完成 Passkey / 生物识别验证'
    }
  },
  mounted() {
    this.turnstile = createTurnstile(() => this.$refs.turnstileBox)
    this.turnstile.prepare()
    this.start()
  },
  beforeUnmount() {
    if (this.turnstile) this.turnstile.destroy()
  },
  methods: {
    statusLabel(i) {
      if (this.failed && this.activeStep === i) return this.isEn ? 'Failed' : '失败'
      if (this.activeStep > i) return this.isEn ? 'Done' : '完成'
      if (this.activeStep === i && this.running) return this.isEn ? 'In progress' : '进行中'
      return ''
    },
    goBack() {
      if (this.running) return
      this.$router.replace('/login')
    },
    goLogin() {
      this.$router.replace('/login')
    },
    async finishToAssets() {
      clearPendingMnemonic()
      await this.paintStep(2)
      await new Promise((r) => setTimeout(r, 280))
      this.running = false
      this.activeStep = 3
      this.$router.replace(takeLoginRedirect('/assets'))
    },
    async paintStep(step) {
      this.activeStep = step
      await new Promise((r) => setTimeout(r, 420))
    },
    async start() {
      if (this.running) return
      this.running = true
      this.failed = false
      this.offerOtherLogin = false
      this.errorMessage = ''
      this.activeStep = 0
      this.created = false

      try {
        // Step 1 — Privy Passkey (MUST show OS biometric / account picker)
        await this.paintStep(0)
        // Device mode: register/quick without identity_token (business QuickRegister device-id path)
        const identityToken = this.deviceMode ? '' : await obtainPrivyIdentityToken()

        // Step 2 — register/quick + pull mnemonic
        await this.paintStep(1)
        const body = { wallet_name: DEFAULT_WALLET_NAME }
        if (identityToken) body.identity_token = identityToken
        // Turnstile: wait at most ~8s; no token → send without the header (backend decides)
        const tsToken = this.turnstile ? await this.turnstile.getToken() : ''
        let res
        try {
          res = await quickRegister(body, { silent: true, headers: turnstileHeaders(tsToken) })
        } finally {
          if (tsToken && this.turnstile) this.turnstile.reset()
        }
        if (!res || !res.ok) {
          throw new Error((res && res.error && res.error.message) || (this.isEn ? 'Register failed' : '注册失败'))
        }
        // The device path never returns `created`; always try the backup there — an already exported phrase
        // comes back as wallet.mnemonic_exported and goes straight home below.
        this.created = this.deviceMode || !!(res.data && res.data.created)

        // Each phrase can be exported only once (backend). Only a wallet created just now gets the backup flow;
        // an existing account (re-login via Passkey) goes straight home without spending that one export.
        if (!this.created) {
          await this.finishToAssets()
          return
        }

        const walletsRes = await getWallets({ silent: true })
        const group = pickWalletGroup(walletsRes && walletsRes.ok ? walletsRes.data : [])
        if (!group) throw new Error(this.isEn ? 'Wallet list empty' : '钱包列表为空')

        let mnemonic = ''
        try {
          mnemonic = await fetchDecryptedMnemonic(group.groupId, { silent: true })
        } catch (mnErr) {
          // 4xx → axios error (reason in response.data.error); 200 + ok:false → err.reason
          const body = mnErr && mnErr.response && mnErr.response.data
          const reason = (mnErr && mnErr.reason) || (body && body.error && body.error.reason)
          if (BACKUP_UNAVAILABLE_REASONS.includes(reason)) {
            // No phrase / already exported / needs security password: can't back up here — already signed in
            await this.finishToAssets()
            return
          }
          throw mnErr
        }

        savePendingMnemonic(mnemonic, {
          groupId: group.groupId,
          address: group.address,
          name: group.name,
          created: this.created
        })

        await this.paintStep(2)
        await new Promise((r) => setTimeout(r, 500))
        this.activeStep = 3
        this.running = false

        await new Promise((r) => setTimeout(r, 280))
        this.$router.replace('/create-wallet/success')
      } catch (err) {
        this.running = false
        this.failed = true
        const code = err && err.code
        this.offerOtherLogin =
          code === 'PASSKEY_UNSUPPORTED' ||
          code === 'PASSKEY_CANCELLED' ||
          code === 'PRIVY_CONFIG' ||
          /passkey|privy|origin|webauthn/i.test(String((err && err.message) || ''))
        if (code === 'PASSKEY_CANCELLED' || (err && err.name === 'NotAllowedError')) {
          this.errorMessage = this.isEn ? 'Passkey verification cancelled' : '已取消 Passkey 验证'
        } else {
          this.errorMessage = errorMessage(err, this.isEn ? 'Create wallet failed' : '创建钱包失败')
        }
        showToast(this.errorMessage)
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.create-progress {
  min-height: 100vh;
  background: #111;
  color: #fff;
  display: flex;
  flex-direction: column;
  &__bar {
    height: 88px;
    display: flex;
    align-items: center;
    padding: 0 24px;
  }
  &__icon-btn {
    width: 64px;
    height: 64px;
    border: 0;
    background: transparent;
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    svg {
      width: 40px;
      height: 40px;
    }
  }
  &__main {
    flex: 1;
    padding: 24px 48px 48px;
  }
  &__hero {
    width: 120px;
    height: 120px;
    margin: 24px auto 48px;
    border-radius: 50%;
    background: rgba(3, 195, 118, 0.12);
    display: flex;
    align-items: center;
    justify-content: center;
    &.is-failed {
      background: rgba(250, 81, 81, 0.12);
    }
  }
  &__hero-mark {
    font-size: 48px;
    color: #03c376;
    font-weight: 600;
    &--fail {
      color: #fa5151;
    }
  }
  &__title {
    margin: 0;
    font-size: 44px;
    font-weight: 600;
    text-align: center;
    line-height: 1.3;
  }
  &__sub {
    margin: 16px 0 0;
    font-size: 24px;
    color: #8c8c8c;
    text-align: center;
    line-height: 1.4;
  }
  &__steps {
    list-style: none;
    margin: 80px 0 0;
    padding: 0;
  }
  &__step {
    display: flex;
    align-items: center;
    gap: 20px;
    min-height: 72px;
    & + & {
      margin-top: 40px;
    }
  }
  &__step-idx {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    border: 2px solid #3a3a3a;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 24px;
    color: #8c8c8c;
    flex-shrink: 0;
  }
  &__step-label {
    flex: 1;
    font-size: 28px;
    color: #8c8c8c;
  }
  &__step-status {
    font-size: 22px;
    color: #8c8c8c;
  }
  .is-active .create-progress__step-idx,
  .is-done .create-progress__step-idx {
    border-color: #03c376;
    color: #03c376;
  }
  .is-active .create-progress__step-label,
  .is-done .create-progress__step-label {
    color: #fff;
  }
  .is-done .create-progress__step-status {
    color: #03c376;
  }
  .is-failed .create-progress__step-idx {
    border-color: #fa5151;
    color: #fa5151;
  }
  .is-failed .create-progress__step-label,
  .is-failed .create-progress__step-status {
    color: #fa5151;
  }
  &__turnstile {
    display: flex;
    justify-content: center;
    margin-top: 32px;
    &:empty {
      display: none;
    }
  }
  &__error {
    margin-top: 48px;
    font-size: 26px;
    color: #fa5151;
    text-align: center;
    line-height: 1.4;
  }
  &__footer {
    padding: 24px 48px calc(24px + env(safe-area-inset-bottom));
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  &__btn {
    height: 96px;
    border-radius: 999px;
    border: 0;
    font-size: 30px;
    font-weight: 500;
    &--primary {
      background: #03c376;
      color: #fff;
    }
    &--ghost {
      background: #1e1e1e;
      color: #fff;
    }
  }
}
</style>
