<template>
  <div class="page-login">
    <!-- Step 1 · Welcome (Flutter WelcomePage) -->
    <template v-if="step === 'welcome'">
      <header class="page-login__bar page-login__bar--welcome">
        <div class="page-login__bar-left">
          <button class="page-login__icon-btn" type="button" :aria-label="$t('common.back')" @click="goBack">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <span class="page-login__brand">
            <img :src="brandMark" alt="AC" />
          </span>
        </div>
        <button class="page-login__icon-btn" type="button" :aria-label="$t('common.language')" @click="showLang = true">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path
              fill-rule="evenodd"
              clip-rule="evenodd"
              d="M11.6699 21.4944C11.7772 21.5318 11.8893 21.5502 12.0013 21.55C12.1119 21.5498 12.2226 21.5314 12.3286 21.4944C17.3133 21.3246 21.3236 17.3145 21.4936 12.3297C21.5296 12.2265 21.5492 12.1156 21.5492 12C21.5492 11.8845 21.5296 11.7736 21.4936 11.6703C21.3236 6.68581 17.3136 2.67577 12.3291 2.50566C12.2229 2.46863 12.112 2.45015 12.0013 2.44995C11.8892 2.44969 11.7768 2.46817 11.6693 2.50566C6.6848 2.67575 2.67478 6.68584 2.50482 11.6704C2.4688 11.7736 2.44922 11.8846 2.44922 12C2.44922 12.1155 2.4688 12.2265 2.50482 12.3297C2.67479 17.3144 6.68508 21.3246 11.6699 21.4944ZM4.56529 13C4.9338 15.7659 6.80965 18.0552 9.33981 19.0149C8.10232 17.1931 7.39943 15.1141 7.23112 13H4.56529ZM9.23871 11C9.45018 8.77155 10.3704 6.5983 11.9992 4.85051C13.6281 6.5983 14.5483 8.77155 14.7597 11L9.23871 11ZM9.23872 13L14.7597 13C14.5482 15.2285 13.6281 17.4017 11.9992 19.1494C10.3704 17.4017 9.45023 15.2285 9.23872 13ZM16.7673 13C16.599 15.1141 15.8961 17.1931 14.6586 19.0149C17.1888 18.0551 19.0646 15.7658 19.4331 13H16.7673ZM19.4331 11C19.0646 8.23429 17.1889 5.94505 14.6588 4.98528C15.8962 6.80701 16.5991 8.88604 16.7673 11H19.4331ZM7.23111 11H4.56529C4.93379 8.23428 6.80958 5.94503 9.33965 4.98526C8.10223 6.807 7.39938 8.88603 7.23111 11Z"
            />
          </svg>
        </button>
      </header>

      <main class="page-login__hero">
        <h1 class="page-login__welcome-title">{{ $t('auth.welcomeTitle') }}</h1>
        <p class="page-login__welcome-sub">{{ $t('auth.welcomeSubtitle') }}</p>
        <img class="page-login__hero-img" :src="heroImg" alt="" />
      </main>

      <footer class="page-login__ctas">
        <button class="page-login__pill page-login__pill--primary" type="button" :disabled="!!busy" @click="goEmail">
          {{ $t('auth.emailSignIn') }}
        </button>
        <button class="page-login__pill page-login__pill--secondary" type="button" :disabled="!!busy" @click="onConnectWallet">
          <van-loading v-if="busy === 'wallet'" size="20" color="#fff" />
          <template v-else>{{ $t('auth.connectWallet') }}</template>
        </button>
        <!-- Turnstile 注册人机验证：平时不可见，可疑时在这里出现勾选框 -->
        <div ref="turnstileBox" class="page-login__turnstile"></div>
        <p class="page-login__legal">
          {{ $t('auth.legalPrefix') }}<button class="page-login__legal-link" type="button" @click="openLegal('terms')">{{ $t('auth.userAgreement') }}</button>{{ $t('auth.legalAnd') }}<button class="page-login__legal-link" type="button" @click="openLegal('privacy')">{{ $t('auth.privacyPolicy') }}</button>
        </p>
      </footer>
    </template>

    <!-- Step 2 · Email login (Flutter EmailLoginPage) -->
    <template v-else-if="step === 'email'">
      <header class="page-login__bar">
        <button class="page-login__icon-btn" type="button" :aria-label="$t('auth.backToWelcome')" @click="step = 'welcome'">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
      </header>

      <section class="page-login__body">
        <h1 class="page-login__title">{{ $t('auth.emailLoginTitle') }}</h1>
        <p class="page-login__desc">{{ tr('auth.emailLoginSubtitle') }}</p>

        <form class="page-login__form" @submit.prevent="onEmailPrimary">
          <label class="page-login__field">
            <input
              v-model.trim="email"
              type="email"
              inputmode="email"
              autocomplete="username"
              :placeholder="$t('auth.emailPlaceholder')"
              :disabled="!!busy || emailStep === 1"
              @input="onEmailInput"
            />
          </label>
          <label v-if="emailStep === 1" class="page-login__field">
            <input
              ref="password"
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="current-password"
              :placeholder="$t('auth.passwordPlaceholder')"
              :disabled="!!busy"
            />
            <svg
              class="page-login__eye"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
              @click.prevent="showPassword = !showPassword"
            >
              <template v-if="showPassword">
                <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" />
                <circle cx="12" cy="12" r="3" />
              </template>
              <path
                v-else
                d="M3 3l18 18M10.6 5.7A9.6 9.6 0 0112 5.5c6.4 0 10 6.5 10 6.5a17 17 0 01-3.2 3.9M6.4 7.4A17 17 0 002 12s3.6 6.5 10 6.5c1.5 0 2.9-.4 4.1-.9"
              />
            </svg>
          </label>

          <div v-if="emailStep === 1" class="page-login__form-meta">
            <span />
            <button class="page-login__link" type="button" @click="enterForgot">
              {{ $t('auth.forgotLink') }}
            </button>
          </div>

          <button class="page-login__pill page-login__pill--primary page-login__submit" type="submit" :disabled="!!busy || !canEmailSubmit">
            <van-loading v-if="busy === 'email'" size="20" color="#fff" />
            <template v-else>{{ emailStep === 0 ? $t('auth.nextStep') : $t('auth.loginBtn') }}</template>
          </button>
          <p class="page-login__switch">
            {{ $t('auth.noAccountPrefix') }}<button class="page-login__legal-link" type="button" @click="enterRegister">{{ $t('auth.goRegister') }}</button>
          </p>
        </form>
      </section>
    </template>

    <!-- Step 2b · Email Register -->
    <template v-else-if="step === 'register'">
      <header class="page-login__bar">
        <button class="page-login__icon-btn" type="button" :aria-label="$t('common.back')" @click="goLoginFromRegister">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
      </header>

      <section class="page-login__body">
        <h1 class="page-login__title">{{ $t('auth.emailRegisterTitle') }}</h1>
        <p class="page-login__desc">{{ $t('auth.emailRegisterSubtitle') }}</p>

        <form class="page-login__form" @submit.prevent="onRegisterNext">
          <label class="page-login__field">
            <input
              v-model.trim="email"
              type="email"
              inputmode="email"
              autocomplete="username"
              :placeholder="$t('auth.emailPlaceholder')"
              :disabled="!!busy"
            />
          </label>

          <label class="page-login__field">
            <input
              v-model.trim="inviteCode"
              type="text"
              maxlength="20"
              :placeholder="$t('auth.inviteCodePlaceholder')"
              :aria-label="$t('auth.inviteCodeOptional')"
              :disabled="!!busy"
            />
          </label>

          <p class="page-login__legal page-login__legal--inline">
            {{ $t('auth.legalPrefix') }}<button class="page-login__legal-link" type="button" @click="openLegal('terms')">{{ $t('auth.userAgreement') }}</button>{{ $t('auth.legalAnd') }}<button class="page-login__legal-link" type="button" @click="openLegal('privacy')">{{ $t('auth.privacyPolicy') }}</button>
          </p>

          <button class="page-login__pill page-login__pill--primary page-login__submit" type="submit" :disabled="!!busy || !emailValid">
            <van-loading v-if="busy === 'register'" size="20" color="#fff" />
            <template v-else>{{ $t('auth.nextStep') }}</template>
          </button>
          <p class="page-login__switch">
            {{ $t('auth.haveAccountPrefix') }}<button class="page-login__legal-link" type="button" @click="goLoginFromRegister">{{ $t('auth.goLogin') }}</button>
          </p>
        </form>
      </section>
    </template>

    <!-- Step 2b-2 · Register email code -->
    <template v-else-if="step === 'registerCode'">
      <header class="page-login__bar">
        <button class="page-login__icon-btn" type="button" :aria-label="$t('common.back')" @click="step = 'register'">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
      </header>

      <section class="page-login__body">
        <h1 class="page-login__title">{{ $t('auth.verifyCodeTitle') }}</h1>
        <p class="page-login__desc">{{ $t('auth.twoFactorDescEmail') }}</p>
        <p class="page-login__email-tag">{{ maskedEmail }}</p>

        <form class="page-login__form" @submit.prevent="onRegisterCodeComplete">
          <label class="page-login__otp" :class="{ 'is-focus': otpFocus }">
            <span
              v-for="i in 6"
              :key="i"
              class="page-login__otp-cell"
              :class="{ 'is-active': otpFocus && regCode.length === i - 1, 'is-filled': regCode.length >= i }"
            >{{ regCode[i - 1] || '' }}</span>
            <input
              ref="regOtp"
              :value="regCode"
              class="page-login__otp-input"
              type="text"
              inputmode="numeric"
              maxlength="6"
              autocomplete="one-time-code"
              :aria-label="$t('auth.otpPlaceholder')"
              :disabled="busy === 'register'"
              @input="onRegisterCodeInput"
              @focus="otpFocus = true"
              @blur="otpFocus = false"
            />
          </label>

          <div class="page-login__otp-meta">
            <span />
            <button
              class="page-login__link"
              type="button"
              :disabled="cooldown > 0 || sending"
              @click="resendRegisterCode"
            >{{ cooldown > 0 ? `${$t('auth.resendCode')} (${cooldown}s)` : $t('auth.resendCode') }}</button>
          </div>

          <button class="page-login__pill page-login__pill--primary page-login__submit" type="submit" :disabled="busy === 'register' || regCode.length !== 6">
            <van-loading v-if="busy === 'register'" size="20" color="#fff" />
            <template v-else>{{ $t('auth.nextStep') }}</template>
          </button>
        </form>
      </section>
    </template>

    <!-- Step 2b-3 · Register password -->
    <template v-else-if="step === 'registerPassword'">
      <header class="page-login__bar">
        <button class="page-login__icon-btn" type="button" :aria-label="$t('common.back')" @click="step = 'registerCode'">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
      </header>

      <section class="page-login__body">
        <h1 class="page-login__title">{{ $t('auth.emailRegisterTitle') }}</h1>
        <p class="page-login__desc">{{ $t('auth.emailRegisterSubtitle') }}</p>

        <form class="page-login__form" @submit.prevent="onRegisterSubmit">
          <label class="page-login__field">
            <input
              v-model="regPassword"
              :type="showRegPassword ? 'text' : 'password'"
              autocomplete="new-password"
              :placeholder="$t('auth.newPasswordPlaceholder')"
              :disabled="!!busy"
            />
            <svg
              class="page-login__eye"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
              @click.prevent="showRegPassword = !showRegPassword"
            >
              <template v-if="showRegPassword">
                <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" />
                <circle cx="12" cy="12" r="3" />
              </template>
              <path
                v-else
                d="M3 3l18 18M10.6 5.7A9.6 9.6 0 0112 5.5c6.4 0 10 6.5 10 6.5a17 17 0 01-3.2 3.9M6.4 7.4A17 17 0 002 12s3.6 6.5 10 6.5c1.5 0 2.9-.4 4.1-.9"
              />
            </svg>
          </label>

          <label class="page-login__field">
            <input
              v-model="regConfirmPassword"
              :type="showRegPassword ? 'text' : 'password'"
              autocomplete="new-password"
              :placeholder="$t('auth.confirmPasswordPlaceholder')"
              :disabled="!!busy"
            />
          </label>

          <button class="page-login__pill page-login__pill--primary page-login__submit" type="submit" :disabled="!!busy || !canRegisterSubmit">
            <van-loading v-if="busy === 'register'" size="20" color="#fff" />
            <template v-else>{{ $t('auth.registerBtn') }}</template>
          </button>
        </form>
      </section>
    </template>

    <!-- Step 2c · Forgot Password -->
    <template v-else-if="step === 'forgot'">
      <header class="page-login__bar">
        <button class="page-login__icon-btn" type="button" :aria-label="$t('common.back')" @click="step = 'email'">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
      </header>

      <section class="page-login__body">
        <h1 class="page-login__title">{{ $t('auth.forgotTitle') }}</h1>

        <form class="page-login__form" @submit.prevent="onForgotSubmit">
          <label class="page-login__field">
            <input
              v-model.trim="email"
              type="email"
              inputmode="email"
              autocomplete="username"
              :placeholder="$t('auth.emailPlaceholder')"
              :disabled="!!busy"
            />
          </label>

          <label class="page-login__field">
            <input
              v-model.trim="forgotCode"
              type="text"
              inputmode="numeric"
              maxlength="6"
              autocomplete="one-time-code"
              :placeholder="$t('auth.verifyCodePlaceholder')"
              :disabled="!!busy"
            />
            <button
              class="page-login__code-btn"
              type="button"
              :disabled="cooldown > 0 || sending || !emailValid"
              @click="sendCodeFor('forget_password')"
            >{{ cooldown > 0 ? `${cooldown}s` : $t('auth.sendCode') }}</button>
          </label>

          <label class="page-login__field">
            <input
              v-model="forgotPassword"
              :type="showForgotPassword ? 'text' : 'password'"
              autocomplete="new-password"
              :placeholder="$t('auth.newPasswordPlaceholder')"
              :disabled="!!busy"
            />
            <svg
              class="page-login__eye"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
              @click.prevent="showForgotPassword = !showForgotPassword"
            >
              <template v-if="showForgotPassword">
                <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" />
                <circle cx="12" cy="12" r="3" />
              </template>
              <path
                v-else
                d="M3 3l18 18M10.6 5.7A9.6 9.6 0 0112 5.5c6.4 0 10 6.5 10 6.5a17 17 0 01-3.2 3.9M6.4 7.4A17 17 0 002 12s3.6 6.5 10 6.5c1.5 0 2.9-.4 4.1-.9"
              />
            </svg>
          </label>

          <label class="page-login__field">
            <input
              v-model="forgotConfirmPassword"
              :type="showForgotPassword ? 'text' : 'password'"
              autocomplete="new-password"
              :placeholder="$t('auth.confirmPasswordPlaceholder')"
              :disabled="!!busy"
            />
          </label>

          <button class="page-login__pill page-login__pill--primary page-login__submit" type="submit" :disabled="!!busy || !canForgotSubmit">
            <van-loading v-if="busy === 'forgot'" size="20" color="#fff" />
            <template v-else>{{ $t('auth.resetPasswordBtn') }}</template>
          </button>
        </form>
      </section>
    </template>

    <!-- Step 3 · 2FA verification -->
    <template v-else>
      <header class="page-login__bar">
        <button class="page-login__icon-btn" type="button" :aria-label="$t('common.back')" @click="leaveTwoFactor">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
      </header>

      <section class="page-login__body">
        <h1 class="page-login__title">{{ $t('auth.twoFactorTitle') }}</h1>
        <p class="page-login__desc">
          {{ twoFactorMethod === 'otp' ? $t('auth.twoFactorDescEmail') : $t('auth.twoFactorDescTotp') }}
        </p>
        <p v-if="twoFactorMethod === 'otp'" class="page-login__email-tag">{{ maskedEmail }}</p>

        <form class="page-login__form" @submit.prevent="onVerify">
          <label class="page-login__otp" :class="{ 'is-focus': otpFocus }">
            <span
              v-for="i in 6"
              :key="i"
              class="page-login__otp-cell"
              :class="{ 'is-active': otpFocus && code.length === i - 1, 'is-filled': code.length >= i }"
            >{{ code[i - 1] || '' }}</span>
            <input
              ref="otp"
              :value="code"
              class="page-login__otp-input"
              type="text"
              inputmode="numeric"
              maxlength="6"
              autocomplete="one-time-code"
              :aria-label="$t('auth.otpPlaceholder')"
              :disabled="busy === 'verify'"
              @input="onCodeInput"
              @focus="otpFocus = true"
              @blur="otpFocus = false"
            />
          </label>

          <div class="page-login__otp-meta">
            <button
              v-if="canSwitchMethod"
              class="page-login__link"
              type="button"
              @click="switchMethod"
            >{{ twoFactorMethod === 'otp' ? tr('auth.useTotp') : tr('auth.useEmailCode') }}</button>
            <span v-else />
            <button
              v-if="twoFactorMethod === 'otp'"
              class="page-login__link"
              type="button"
              :disabled="cooldown > 0 || sending"
              @click="sendCode(true)"
            >{{ cooldown > 0 ? `${$t('auth.resendCode')} (${cooldown}s)` : $t('auth.resendCode') }}</button>
          </div>

          <button class="page-login__pill page-login__pill--primary page-login__submit" type="submit" :disabled="busy === 'verify' || code.length !== 6">
            <van-loading v-if="busy === 'verify'" size="20" color="#fff" />
            <template v-else>{{ $t('auth.verifyAndLogin') }}</template>
          </button>
        </form>
      </section>
    </template>

    <van-action-sheet
      v-model:show="showLang"
      :title="$t('common.language')"
      :actions="langActions"
      :cancel-text="$t('common.cancel')"
      close-on-click-action
      teleport="body"
      @select="onLangSelect"
    />

    <van-popup
      v-model:show="showLegal"
      position="bottom"
      round
      closeable
      teleport="body"
      class="page-login__legal-popup"
    >
      <div class="page-login__legal-sheet">
        <h2 class="page-login__legal-title">{{ legalTitle }}</h2>
        <div class="page-login__legal-body">
          <p v-for="(item, idx) in legalParagraphs" :key="idx">{{ item }}</p>
        </div>
      </div>
    </van-popup>

    <van-action-sheet
      v-model:show="showWalletSheet"
      :actions="walletSheetActions"
      :cancel-text="$t('common.cancel')"
      close-on-click-action
      @select="onSelectWalletMethod"
    />
  </div>
</template>

<script>
import { ActionSheet, Popup, showToast } from 'vant'
import request, { setToken } from '@/utils/request'
import { resetHomePopupSessions } from '@/utils/homePopups'
import {
  connectAstraCoreWallet,
  connectInjectedWallet,
  connectWalletConnect,
  hasLocalAstraCoreWallet,
  hasOtherInjectedWallet,
  utf8ToHex,
  watchAstraCoreProviders
} from '@/utils/walletConnect'
import {
  checkVerifyCode,
  errorMessage,
  forgetPassword as resetPasswordApi,
  isTwoFactorRequired,
  login,
  loginExists,
  registerEmail,
  sendVerifyCode
} from '@/api/auth'
import { isCaptchaCancelled, verifyCaptcha } from '@/utils/captcha'
import { createTurnstile, turnstileHeaders } from '@/utils/turnstile'
import { saveLoginRedirect, takeLoginRedirect } from '@/utils/loginRedirect'
import { getToken } from '@/utils/request'
import brandMark from '@/assets/images/auth/brand_mark.svg'
import heroImg from '@/assets/images/auth/welcome_hero_dark.png'

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const DEFAULT_WALLET_NAME = 'Wallet 1'

// Used only until these keys land in src/i18n/index.js; `$t` wins once they exist.
const FALLBACK = {
  zh: {
    'auth.emailLoginSubtitle': '输入邮箱以登录或注册 AstraCore 账户',
    'auth.codeSent': '验证码已发送',
    'auth.sendFailed': '验证码发送失败',
    'auth.loginFailed': '登录失败',
    'auth.createFailed': '创建钱包失败',
    'auth.useTotp': '使用谷歌验证器',
    'auth.useEmailCode': '使用邮箱验证码',
    'auth.passkeySignup': '使用 Passkey 创建钱包 (Privy)',
    'auth.passkeySignupSub': '支持跨设备与 App 互通',
    'auth.passkeyLogin': '使用已有 Passkey 登录 (Privy)',
    'auth.deviceQuickCreate': '本设备快捷创建',
    'auth.passkeyUnsupported': '当前环境不支持 Passkey（需 HTTPS），请选择设备快捷创建',
    'auth.passkeyCancelled': '已取消 Passkey 验证',
    'auth.browserWallet': '浏览器钱包 (MetaMask / OKX 等)',
    'auth.walletConnect': 'WalletConnect (扫码 / 唤起手机钱包)'
  },
  en: {
    'auth.emailLoginSubtitle': 'Enter your email to sign in or sign up for AstraCore',
    'auth.codeSent': 'Code sent',
    'auth.sendFailed': 'Failed to send code',
    'auth.loginFailed': 'Sign in failed',
    'auth.createFailed': 'Failed to create wallet',
    'auth.useTotp': 'Use authenticator app',
    'auth.useEmailCode': 'Use email code',
    'auth.passkeySignup': 'Create with Passkey (Privy)',
    'auth.passkeySignupSub': 'Cross-device & synced with App',
    'auth.passkeyLogin': 'Sign in with existing Passkey',
    'auth.deviceQuickCreate': 'Quick Create on This Device',
    'auth.passkeyUnsupported': 'Passkey requires HTTPS; please use quick create on this device',
    'auth.passkeyCancelled': 'Passkey verification cancelled',
    'auth.browserWallet': 'Browser Wallet (MetaMask / OKX)',
    'auth.walletConnect': 'WalletConnect (QR / Mobile Wallet)'
  }
}

const LEGAL_DOCS = {
  terms: {
    zh: [
      '欢迎使用 AstraCore。注册或使用 AstraCore 服务即表示您同意遵守本用户协议及相关业务规则。',
      '1. 账户与安全：您应妥善保管登录密码、邮箱验证码、谷歌验证器及钱包助记词，因保管不当导致的资产损失由您自行承担。',
      '2. 链上交易风险：数字资产价格波动较大，链上交易一经确认不可撤销。请您在交易、闪兑、划转前充分确认网络与地址信息。',
      '3. 合规使用：您承诺仅在遵守适用法律法规的前提下使用本平台，不从事任何违法违规或侵害他人合法权益的活动。'
    ],
    en: [
      'Welcome to AstraCore. By creating an account or using AstraCore services, you agree to be bound by these Terms of Service.',
      '1. Account Security: You are solely responsible for safeguarding your login password, verification codes, 2FA credentials, and wallet recovery phrases.',
      '2. On-Chain Risks: Digital asset prices are volatile and blockchain transactions are irreversible once confirmed. Always verify network and address details before confirming.',
      '3. Compliance: You agree to use AstraCore in compliance with all applicable laws and regulations and refrain from any unlawful or abusive activities.'
    ]
  },
  privacy: {
    zh: [
      'AstraCore 重视您的隐私保护，本隐私政策说明我们如何收集、使用和保护您的信息。',
      '1. 信息收集：我们仅收集提供账户登录、风控安全及钱包服务所需的必要信息（如邮箱地址、设备标识及登录日志）。',
      '2. 数据安全：我们采用加密传输、访问控制及安全审计等措施保护您的数据，不会向无关第三方出售您的个人信息。',
      '3. 您的权利：您可在安全中心查看登录记录、修改绑定信息或按指引申请注销账户。'
    ],
    en: [
      'AstraCore respects your privacy. This Privacy Policy explains how we collect, use, and protect your information.',
      '1. Data Collection: We collect only the information necessary to provide authentication, security protection, and wallet services (such as email address, device ID, and login logs).',
      '2. Data Protection: We apply encrypted transmission and strict access controls to protect your data and never sell your personal information to third parties.',
      '3. Your Rights: You may review login activity, update account details, or request account deletion in Security Center.'
    ]
  }
}

export default {
  name: 'Login',
  components: {
    [ActionSheet.name]: ActionSheet,
    [Popup.name]: Popup
  },
  data() {
    return {
      brandMark,
      heroImg,
      step: 'welcome', // welcome | email | register | registerCode | registerPassword | forgot | twofa
      emailStep: 0, // 0 = email only, 1 = password revealed (after /user/login/exists)
      email: '',
      password: '',
      showPassword: false,
      regCode: '',
      regPassword: '',
      regConfirmPassword: '',
      showRegPassword: false,
      inviteCode: '',
      registerChallenge: '',
      forgotChallenge: '',
      forgotCode: '',
      forgotPassword: '',
      forgotConfirmPassword: '',
      showForgotPassword: false,
      code: '',
      otpFocus: false,
      twoFactor: null, // { otp, totp, force_otp } from HTTP 428
      twoFactorMethod: 'otp',
      busy: '', // '' | create | wallet | email | register | forgot | verify
      sending: false,
      cooldown: 0,
      timer: null,
      showLang: false,
      showLegal: false,
      legalType: 'terms',
      showWalletSheet: false,
      walletSheetActions: []
    }
  },
  computed: {
    emailValid() {
      return EMAIL_RE.test(this.email)
    },
    canEmailSubmit() {
      if (!this.emailValid) return false
      return this.emailStep === 0 || !!this.password
    },
    canRegisterSubmit() {
      return this.emailValid && this.regCode.length === 6 && !!this.regPassword && !!this.regConfirmPassword
    },
    canForgotSubmit() {
      return this.emailValid && this.forgotCode.length === 6 && !!this.forgotPassword && !!this.forgotConfirmPassword
    },
    legalTitle() {
      return this.legalType === 'privacy' ? this.$t('auth.privacyPolicy') : this.$t('auth.userAgreement')
    },
    legalParagraphs() {
      const doc = LEGAL_DOCS[this.legalType] || LEGAL_DOCS.terms
      return doc[this.$i18n.locale] || doc.zh
    },
    canSwitchMethod() {
      const f = this.twoFactor
      return !!f && !!f.otp && !!f.totp && !f.force_otp
    },
    maskedEmail() {
      const [name, domain] = this.email.split('@')
      if (!domain) return this.email
      const head = name.slice(0, Math.min(2, name.length))
      return `${head}***@${domain}`
    },
    langActions() {
      const cur = this.$i18n.locale
      return [
        { name: this.$t('common.zhLabel'), value: 'zh', color: cur === 'zh' ? 'var(--accent)' : '' },
        { name: this.$t('common.enLabel'), value: 'en', color: cur === 'en' ? 'var(--accent)' : '' }
      ]
    }
  },
  created() {
    watchAstraCoreProviders()
    const redirect = this.$route.query.redirect
    if (typeof redirect === 'string') saveLoginRedirect(redirect)
    if (getToken()) {
      const redirect = this.$route.query.redirect
      const stored = takeLoginRedirect('')
      const target =
        (typeof redirect === 'string' && redirect.startsWith('/') && redirect) || stored || '/assets'
      this.$router.replace(target)
    }
  },
  watch: {
    step(v) {
      // the welcome footer (and its Turnstile box) is re-created when coming back from the email step
      if (v === 'welcome' && this.turnstile) this.$nextTick(() => this.turnstile.prepare())
    }
  },
  mounted() {
    this.turnstile = createTurnstile(() => this.$refs.turnstileBox)
    this.turnstile.prepare()
  },
  beforeUnmount() {
    clearInterval(this.timer)
    if (this.turnstile) this.turnstile.destroy()
  },
  methods: {
    tr(key) {
      const v = this.$t(key)
      if (v !== key) return v
      return (FALLBACK[this.$i18n.locale] || FALLBACK.zh)[key] || key
    },

    goBack() {
      if (window.history.length > 1) this.$router.back()
      else this.$router.replace('/assets')
    },

    onLangSelect(item) {
      this.$setLocale(item.value)
    },

    openLegal(type) {
      this.legalType = type
      this.showLegal = true
    },

    onLoggedIn(message) {
      resetHomePopupSessions()
      showToast(message || this.$t('auth.loginSuccess'))
      const redirect = this.$route.query.redirect
      const stored = takeLoginRedirect('')
      const target =
        (typeof redirect === 'string' && redirect.startsWith('/') && redirect) || stored || '/assets'
      this.$router.replace(target)
    },

    // ---- Step 1 · welcome CTAs ----

    goEmail() {
      this.step = 'email'
    },

    buildWalletActions() {
      const actions = []
      if (hasLocalAstraCoreWallet()) {
        actions.push({ name: 'AstraCore Wallet', value: 'astracore' })
      }
      if (hasOtherInjectedWallet()) {
        actions.push({ name: this.tr('auth.browserWallet'), value: 'injected' })
      }
      actions.push({ name: this.tr('auth.walletConnect'), value: 'walletconnect' })
      return actions
    },

    onConnectWallet() {
      if (this.busy) return
      if (hasLocalAstraCoreWallet() || hasOtherInjectedWallet()) {
        this.walletSheetActions = this.buildWalletActions()
        this.showWalletSheet = true
      } else {
        this.runWalletConnectFlow('walletconnect')
      }
    },

    onSelectWalletMethod(action) {
      if (!action || this.busy) return
      this.runWalletConnectFlow(action.value)
    },

    async runWalletConnectFlow(mode) {
      if (this.busy) return
      this.busy = 'wallet'
      let session = null
      try {
        if (mode === 'astracore') session = await connectAstraCoreWallet()
        else if (mode === 'injected') session = await connectInjectedWallet()
        else session = await connectWalletConnect()
        const { provider, address, chain, productName } = session

        const nonce = await request({ url: '/user/wallet/nonce', method: 'POST', data: { chain, address }, silent: true })
        const message = nonce && nonce.ok && nonce.data && nonce.data.message
        if (!message) {
          return showToast((nonce && nonce.error && nonce.error.message) || this.$t('auth.walletLoginFailed'))
        }

        // message must be submitted verbatim; only the signing payload is hex-encoded
        const signature = await provider.request({ method: 'personal_sign', params: [utf8ToHex(message), address] })
        // Wallet login skips slider captcha, matching the current Flutter flow.
        const data = { chain, address, message, signature, wallet_name: DEFAULT_WALLET_NAME }
        if (productName) data.external_wallet = productName
        // Turnstile: wait at most ~8s; no token → send without the header (backend decides)
        const tsToken = this.turnstile ? await this.turnstile.getToken() : ''
        let res
        try {
          res = await request({ url: '/user/register/wallet', method: 'POST', data, headers: turnstileHeaders(tsToken), silent: true })
        } finally {
          if (tsToken && this.turnstile) this.turnstile.reset()
        }
        if (res && res.ok && res.data && res.data.token) {
          setToken(res.data.token)
          return this.onLoggedIn()
        }
        showToast((res && res.error && res.error.message) || this.$t('auth.walletLoginFailed'))
      } catch (err) {
        const msg = String((err && err.message) || '')
        if (
          err &&
          (err.code === 4001 || err.code === 'ACTION_REJECTED' || /user rejected|closed modal|cancelled/i.test(msg))
        ) {
          showToast(this.$t('auth.walletConnectCancelled'))
        } else {
          showToast(errorMessage(err, this.$t('auth.walletLoginFailed')))
        }
      } finally {
        if (session && typeof session.disconnect === 'function') session.disconnect()
        this.busy = ''
      }
    },

    // ---- Step 2 · email ----

    onEmailInput() {
      if (this.emailStep === 1) {
        this.emailStep = 0
        this.password = ''
      }
    },

    async onEmailPrimary() {
      if (this.busy || !this.canEmailSubmit) return
      if (!this.emailValid) return showToast(this.$t('auth.invalidEmail'))
      if (this.emailStep === 0) return this.probeEmail()
      return this.submitLogin()
    },

    captchaLanguage() {
      return this.$i18n.locale === 'en' ? 'eng' : 'zho'
    },

    async runCaptcha() {
      return verifyCaptcha({ language: this.captchaLanguage() })
    },

    handleCaptchaError(err) {
      if (isCaptchaCancelled(err)) {
        showToast(this.$t('auth.userCancelled'))
        return
      }
      showToast(this.$t('auth.captchaFailed'))
    },

    accountMissingMessage(source, fallback) {
      const err =
        (source && source.error) ||
        (source && source.response && source.response.data && source.response.data.error) ||
        null
      const reason = (err && err.reason) || ''
      if (reason === 'account.not_exists' || reason === 'account_not_exists') {
        return this.$t('auth.accountNotFound')
      }
      return (err && err.message) || fallback
    },

    async probeEmail() {
      this.busy = 'email'
      try {
        const res = await loginExists({ method: 'password', credential: this.email.toLowerCase() }, { silent: true })
        if (res && res.ok === false) {
          return showToast(this.accountMissingMessage(res, this.tr('auth.loginFailed')))
        }
        try {
          await this.runCaptcha()
        } catch (captchaErr) {
          this.handleCaptchaError(captchaErr)
          return
        }
        this.emailStep = 1
        this.$nextTick(() => this.$refs.password && this.$refs.password.focus())
      } catch (err) {
        showToast(this.accountMissingMessage(err, this.tr('auth.loginFailed')))
      } finally {
        this.busy = ''
      }
    },

    enterRegister() {
      this.email = ''
      this.inviteCode = ''
      this.regCode = ''
      this.regPassword = ''
      this.regConfirmPassword = ''
      this.showRegPassword = false
      this.registerChallenge = ''
      this.step = 'register'
    },

    goLoginFromRegister() {
      this.email = String(this.email || '').trim()
      this.emailStep = 0
      this.password = ''
      this.step = 'email'
    },

    async ensureEmailAvailable() {
      try {
        const res = await loginExists({ method: 'password', credential: this.email.toLowerCase() }, { silent: true })
        if (res && res.ok === false) {
          if (res.error && res.error.reason === 'account.not_exists') return true
          showToast((res.error && res.error.message) || this.tr('auth.loginFailed'))
          return false
        }
        showToast(this.$t('auth.accountExists'))
        return false
      } catch (err) {
        const reason = err && err.response && err.response.data && err.response.data.error && err.response.data.error.reason
        if (reason === 'account.not_exists') return true
        showToast(errorMessage(err, this.tr('auth.loginFailed')))
        return false
      }
    },

    async onRegisterNext() {
      if (this.busy || !this.emailValid) return
      this.busy = 'register'
      try {
        const available = await this.ensureEmailAvailable()
        if (!available) return
        try {
          this.registerChallenge = await this.runCaptcha()
        } catch (captchaErr) {
          this.handleCaptchaError(captchaErr)
          return
        }
        const res = await sendVerifyCode(this.email.toLowerCase(), 'register', { silent: true })
        if (res && res.ok === false) return showToast((res.error && res.error.message) || this.tr('auth.sendFailed'))
        showToast(this.tr('auth.codeSent'))
        this.regCode = ''
        this.startCooldown()
        this.step = 'registerCode'
        this.$nextTick(() => this.$refs.regOtp && this.$refs.regOtp.focus())
      } catch (err) {
        showToast(errorMessage(err, this.tr('auth.sendFailed')))
      } finally {
        this.busy = ''
      }
    },

    onRegisterCodeInput(e) {
      const digits = String(e.target.value || '').replace(/\D/g, '').slice(0, 6)
      e.target.value = digits
      this.regCode = digits
      if (digits.length === 6) this.onRegisterCodeComplete()
    },

    async onRegisterCodeComplete() {
      if (this.busy || this.regCode.length !== 6) return
      this.busy = 'register'
      try {
        const res = await checkVerifyCode(
          { email: this.email.toLowerCase(), source: 'register', verify_code: this.regCode },
          { silent: true }
        )
        if (res && res.ok === false) {
          this.regCode = ''
          return showToast((res.error && res.error.message) || this.tr('auth.loginFailed'))
        }
        this.step = 'registerPassword'
      } catch (err) {
        this.regCode = ''
        showToast(errorMessage(err, this.tr('auth.loginFailed')))
      } finally {
        this.busy = ''
      }
    },

    async resendRegisterCode() {
      if (this.cooldown > 0 || this.sending || !this.emailValid) return
      this.sending = true
      try {
        try {
          this.registerChallenge = await this.runCaptcha()
        } catch (captchaErr) {
          this.handleCaptchaError(captchaErr)
          return
        }
        const res = await sendVerifyCode(this.email.toLowerCase(), 'register', { silent: true })
        if (res && res.ok === false) return showToast((res.error && res.error.message) || this.tr('auth.sendFailed'))
        showToast(this.tr('auth.codeSent'))
        this.regCode = ''
        this.startCooldown()
      } catch (err) {
        showToast(errorMessage(err, this.tr('auth.sendFailed')))
      } finally {
        this.sending = false
      }
    },

    enterForgot() {
      this.forgotCode = ''
      this.forgotPassword = ''
      this.forgotConfirmPassword = ''
      this.showForgotPassword = false
      this.step = 'forgot'
    },

    async sendCodeFor(source) {
      if (this.cooldown > 0 || this.sending || !this.emailValid) return
      this.sending = true
      try {
        if (source === 'forget_password') {
          try {
            this.forgotChallenge = await this.runCaptcha()
          } catch (captchaErr) {
            this.handleCaptchaError(captchaErr)
            return
          }
        }
        const res = await sendVerifyCode(this.email.toLowerCase(), source, { silent: true })
        if (res && res.ok === false) return showToast((res.error && res.error.message) || this.tr('auth.sendFailed'))
        showToast(this.tr('auth.codeSent'))
        this.startCooldown()
      } catch (err) {
        showToast(errorMessage(err, this.tr('auth.sendFailed')))
      } finally {
        this.sending = false
      }
    },

    async onRegisterSubmit() {
      if (this.busy || !this.canRegisterSubmit) return
      if (this.regPassword.length < 8) return showToast(this.$t('auth.passwordTooShort'))
      if (this.regPassword !== this.regConfirmPassword) return showToast(this.$t('auth.passwordMismatch'))
      this.busy = 'register'
      try {
        const payload = {
          email: this.email.toLowerCase(),
          password: this.regPassword,
          verify_code: this.regCode,
          challenge: this.registerChallenge,
          wallet_name: DEFAULT_WALLET_NAME
        }
        if (this.inviteCode) payload.referral_code = this.inviteCode
        const res = await registerEmail(payload, { silent: true })
        if (res && res.ok) return this.onLoggedIn(this.$t('auth.registerSuccess'))
        showToast((res && res.error && res.error.message) || this.tr('auth.loginFailed'))
      } catch (err) {
        showToast(errorMessage(err, this.tr('auth.loginFailed')))
      } finally {
        this.busy = ''
      }
    },

    async onForgotSubmit() {
      if (this.busy || !this.canForgotSubmit) return
      if (this.forgotPassword.length < 8) return showToast(this.$t('auth.passwordTooShort'))
      if (this.forgotPassword !== this.forgotConfirmPassword) return showToast(this.$t('auth.passwordMismatch'))
      this.busy = 'forgot'
      try {
        const res = await resetPasswordApi(
          {
            email: this.email.toLowerCase(),
            password: this.forgotPassword,
            verify_code: this.forgotCode,
            challenge: this.forgotChallenge
          },
          { silent: true }
        )
        if (res && res.ok === false) {
          return showToast((res.error && res.error.message) || this.tr('auth.loginFailed'))
        }
        showToast(this.$t('auth.resetSuccess'))
        this.password = ''
        this.emailStep = 1
        this.step = 'email'
        this.$nextTick(() => this.$refs.password && this.$refs.password.focus())
      } catch (err) {
        showToast(errorMessage(err, this.tr('auth.loginFailed')))
      } finally {
        this.busy = ''
      }
    },

    loginPayload() {
      const data = { method: 'password', credential: this.email.toLowerCase(), password: this.password }
      if (this.step === 'twofa') {
        data.two_factor_method = this.twoFactorMethod
        data.two_factor = this.code
      }
      return data
    },

    async submitLogin() {
      this.busy = 'email'
      try {
        const res = await login(this.loginPayload(), { silent: true })
        if (res && res.ok) return this.onLoggedIn()
        showToast((res && res.error && res.error.message) || this.tr('auth.loginFailed'))
      } catch (err) {
        const meta = isTwoFactorRequired(err)
        if (meta) this.enterTwoFactor(meta)
        else showToast(errorMessage(err, this.tr('auth.loginFailed')))
      } finally {
        this.busy = ''
      }
    },

    // ---- Step 3 · 2FA ----

    enterTwoFactor(meta) {
      this.twoFactor = meta
      // force_otp: new device must use the email code even if TOTP is bound
      this.twoFactorMethod = meta.otp || meta.force_otp || !meta.totp ? 'otp' : 'totp'
      this.code = ''
      this.step = 'twofa'
      if (this.twoFactorMethod === 'otp') this.sendCode()
      this.focusOtp()
    },

    leaveTwoFactor() {
      this.step = 'email'
      this.code = ''
    },

    switchMethod() {
      this.twoFactorMethod = this.twoFactorMethod === 'otp' ? 'totp' : 'otp'
      this.code = ''
      if (this.twoFactorMethod === 'otp' && this.cooldown <= 0) this.sendCode(true)
      this.focusOtp()
    },

    focusOtp() {
      this.$nextTick(() => this.$refs.otp && this.$refs.otp.focus())
    },

    onCodeInput(e) {
      const digits = String(e.target.value || '').replace(/\D/g, '').slice(0, 6)
      e.target.value = digits
      this.code = digits
      if (digits.length === 6) this.onVerify()
    },

    async sendCode(withCaptcha) {
      if (this.cooldown > 0 || this.sending || !this.email) return
      this.sending = true
      try {
        if (withCaptcha) {
          try {
            await this.runCaptcha()
          } catch (captchaErr) {
            this.handleCaptchaError(captchaErr)
            return
          }
        }
        const res = await sendVerifyCode(this.email.toLowerCase(), 'login', { silent: true })
        if (res && res.ok === false) return showToast((res.error && res.error.message) || this.tr('auth.sendFailed'))
        showToast(this.tr('auth.codeSent'))
        this.startCooldown()
      } catch (err) {
        showToast(errorMessage(err, this.tr('auth.sendFailed')))
      } finally {
        this.sending = false
      }
    },

    startCooldown() {
      this.cooldown = 60
      clearInterval(this.timer)
      this.timer = setInterval(() => {
        this.cooldown -= 1
        if (this.cooldown <= 0) clearInterval(this.timer)
      }, 1000)
    },

    async onVerify() {
      if (this.busy || this.code.length !== 6) return
      this.busy = 'verify'
      try {
        const res = await login(this.loginPayload(), { silent: true })
        if (res && res.ok) return this.onLoggedIn()
        showToast((res && res.error && res.error.message) || this.tr('auth.loginFailed'))
        this.code = ''
      } catch (err) {
        showToast(errorMessage(err, this.tr('auth.loginFailed')))
        this.code = ''
      } finally {
        this.busy = ''
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.page-login {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  padding-top: var(--safe-top);
  background: var(--bg);
  color: var(--text-primary);

  // ---- top bars ----
  &__bar {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    height: 88px;
    padding: 0 24px;

    &--welcome {
      justify-content: space-between;
      height: 110px;
      padding: 0 32px 0 24px;
    }
  }
  &__bar-left {
    display: flex;
    align-items: center;
  }
  &__icon-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 64px;
    height: 64px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--text-primary);
    svg {
      width: 44px;
      height: 44px;
    }
    &:active {
      background: var(--bg-card);
    }
  }
  &__brand {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 56px;
    height: 56px;
    margin-left: 8px;
    border-radius: 50%;
    background: linear-gradient(139.44deg, #5bffbd 0%, #03c376 80.6%);
    img {
      width: 36px;
      height: 18px;
    }
  }

  // ---- Step 1 · welcome ----
  &__hero {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    padding: 96px 56px 0;
  }
  &__welcome-title {
    font-size: 48px;
    font-weight: 600;
    line-height: 64px;
    text-align: center;
    color: #fff;
  }
  &__welcome-sub {
    margin-top: 16px;
    font-size: 24px;
    font-weight: 500;
    line-height: 32px;
    text-align: center;
    color: #8c8c8c;
  }
  &__hero-img {
    display: block;
    width: 480px;
    height: 480px;
    margin-top: 58px;
    object-fit: contain;
    -webkit-user-drag: none;
    user-select: none;
  }

  &__ctas {
    display: flex;
    flex-shrink: 0;
    flex-direction: column;
    padding: 48px 44px calc(32px + var(--safe-bottom));
  }
  &__ctas &__pill + &__pill {
    margin-top: 24px;
  }
  &__pill {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 96px;
    padding: 0 32px;
    border: 0;
    border-radius: 999px;
    font-size: 28px;
    font-weight: 500;
    line-height: 48px;
    color: #fff;
    transition: opacity 0.15s;

    &--primary {
      background: var(--accent);
      &:active {
        background: var(--accent-pressed);
      }
    }
    &--secondary {
      background: #272727;
      &:active {
        background: var(--bg-disable);
      }
    }
    &:disabled {
      opacity: 0.5;
    }
  }
  &__turnstile {
    display: flex;
    justify-content: center;
    &:empty {
      display: none;
    }
  }
  &__legal {
    margin-top: 90px;
    font-size: 20px;
    font-weight: 500;
    line-height: 28px;
    text-align: center;
    color: var(--text-tertiary);
  }
  &__legal-link {
    padding: 0;
    border: 0;
    background: transparent;
    font-size: inherit;
    font-weight: inherit;
    line-height: inherit;
    color: var(--accent);
    text-decoration: underline;
  }

  // ---- Step 2 / 3 · forms ----
  &__body {
    padding: 0 44px calc(48px + var(--safe-bottom));
  }
  &__title {
    margin-top: 32px;
    font-size: 48px;
    font-weight: 600;
    line-height: 64px;
  }
  &__desc {
    margin-top: 12px;
    font-size: 26px;
    line-height: 36px;
    color: var(--text-tertiary);
  }
  &__email-tag {
    margin-top: 8px;
    font-size: 26px;
    font-weight: 500;
    line-height: 36px;
    color: var(--text-primary);
  }
  &__form {
    margin-top: 64px;
  }
  &__field {
    display: flex;
    align-items: center;
    height: 96px;
    margin-bottom: 24px;
    padding: 0 28px;
    border: 2px solid transparent;
    border-radius: 24px;
    background: var(--bg-card);
    transition: border-color 0.15s;

    &:focus-within {
      border-color: var(--accent);
    }

    input {
      flex: 1;
      min-width: 0;
      height: 100%;
      border: 0;
      outline: 0;
      background: transparent;
      font-size: 28px;
      color: var(--text-primary);

      &::placeholder {
        color: var(--text-tertiary);
      }
    }
  }
  &__eye {
    flex-shrink: 0;
    width: 40px;
    height: 40px;
    margin-left: 16px;
    color: var(--text-tertiary);
  }
  &__submit {
    margin-top: 40px;
  }

  // 6-cell OTP: real input sits transparently on top so paste / autofill work natively
  &__otp {
    position: relative;
    display: flex;
    justify-content: space-between;
  }
  &__otp-cell {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 96px;
    height: 112px;
    border: 2px solid transparent;
    border-radius: 20px;
    background: var(--bg-card);
    font-size: 44px;
    font-weight: 600;
    color: var(--text-primary);
    transition: border-color 0.15s;

    &.is-active {
      border-color: var(--accent);
    }
  }
  &__otp-input {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    border: 0;
    outline: 0;
    background: transparent;
    color: transparent;
    caret-color: transparent;
    font-size: 16px;
    opacity: 0.01;
  }
  &__otp-meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 28px;
  }
  &__link {
    padding: 0;
    border: 0;
    background: transparent;
    font-size: 26px;
    line-height: 36px;
    color: var(--accent);

    &:disabled {
      color: var(--text-tertiary);
    }
  }
  &__switch {
    margin-top: 28px;
    font-size: 24px;
    font-weight: 500;
    line-height: 32px;
    text-align: center;
    color: var(--text-primary);
  }
  &__legal--inline {
    margin-top: 8px;
    margin-bottom: 8px;
  }
  &__form-meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: -8px;
    margin-bottom: 16px;
  }
  &__code-btn {
    flex-shrink: 0;
    padding: 0 0 0 20px;
    border: 0;
    background: transparent;
    font-size: 26px;
    font-weight: 500;
    color: var(--accent);

    &:disabled {
      color: var(--text-tertiary);
    }
  }
  &__legal-popup {
    background: var(--bg-card, #16181d);
    color: var(--text-primary, #fff);
  }
  &__legal-sheet {
    max-height: 70vh;
    padding: 40px 36px calc(40px + var(--safe-bottom));
    overflow-y: auto;
  }
  &__legal-title {
    margin: 0 0 24px;
    padding-right: 48px;
    font-size: 34px;
    font-weight: 600;
    line-height: 44px;
    color: var(--text-primary, #fff);
  }
  &__legal-body {
    p {
      margin: 0 0 20px;
      font-size: 26px;
      line-height: 40px;
      color: var(--text-secondary, #b3b9c4);

      &:last-child {
        margin-bottom: 0;
      }
    }
  }
}
</style>
