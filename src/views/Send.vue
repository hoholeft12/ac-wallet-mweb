<template>
  <div class="page-send">
    <header class="page-send__bar">
      <button class="page-send__back" type="button" :aria-label="$t('common.back')" @click="goBack">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M15 18l-6-6 6-6" />
        </svg>
      </button>
      <h1 class="page-send__title">{{ $t('assets.sendTitle') }}</h1>
      <span class="page-send__spacer" />
    </header>

    <!-- Guest state -->
    <section v-if="!loggedIn" class="page-send__guest">
      <div class="page-send__guest-card">
        <div class="page-send__guest-title">{{ $t('assets.guestTitle') }}</div>
        <div class="page-send__guest-desc">{{ $t('assets.guestDesc') }}</div>
        <button class="page-send__cta" type="button" @click="goLogin">{{ $t('assets.guestCta') }}</button>
      </div>
    </section>

    <!-- Loading -->
    <div v-else-if="loading && !tokens.length" class="page-send__state">
      <van-loading size="28" color="#8C8C8C">{{ $t('common.loading') }}</van-loading>
    </div>

    <!-- Empty balances -->
    <div v-else-if="!tokens.length" class="page-send__state">
      <p>{{ $t('assets.noTokens') }}</p>
      <button class="page-send__retry" type="button" @click="load">{{ $t('common.retry') }}</button>
    </div>

    <!-- Form -->
    <main v-else class="page-send__body">
      <!-- Token selector -->
      <div class="page-send__label">{{ $t('assets.sendAsset') }}</div>
      <div class="page-send__selector" @click="showTokens = true">
        <template v-if="selectedToken">
          <div class="page-send__token-avatar">
            <img
              class="page-send__token-logo"
              :src="selectedToken.logo_url || placeholder"
              alt=""
              @error="onLogoError"
            />
            <img v-if="chainLogo(selectedToken.chain)" class="page-send__token-chain" :src="chainLogo(selectedToken.chain)" alt="" />
          </div>
          <div class="page-send__token-info">
            <div class="page-send__token-sym">
              <span>{{ selectedToken.symbol }}</span>
              <span class="page-send__chain-tag">{{ chainName(selectedToken.chain) }}</span>
            </div>
            <div class="page-send__token-bal">
              {{ $t('trade.available') }}: {{ formatTokenAmount(selectedToken.amount) }}
            </div>
          </div>
        </template>
        <svg class="page-send__chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9 18l6-6-6-6" />
        </svg>
      </div>

      <!-- Recipient address -->
      <div class="page-send__label">{{ $t('assets.sendTo') }}</div>
      <div class="page-send__field">
        <input
          v-model.trim="toAddress"
          type="text"
          autocomplete="off"
          spellcheck="false"
          :placeholder="$t('assets.sendToPlaceholder')"
          :disabled="submitting"
        />
      </div>

      <!-- Amount -->
      <div class="page-send__label-row">
        <span class="page-send__label">{{ $t('assets.sendAmount') }}</span>
        <span v-if="selectedToken" class="page-send__avail">
          {{ $t('trade.available') }} {{ formatTokenAmount(selectedToken.amount) }} {{ selectedToken.symbol }}
        </span>
      </div>
      <div class="page-send__field">
        <input
          :value="amount"
          type="text"
          inputmode="decimal"
          :placeholder="$t('assets.sendAmountPlaceholder')"
          :disabled="submitting"
          @input="onAmountInput"
        />
        <button class="page-send__max" type="button" :disabled="submitting || !selectedToken" @click="onMax">
          {{ $t('assets.sendMax') }}
        </button>
      </div>

      <!-- 2FA TOTP code (required by POST /trade/transfer when Google Authenticator is enabled) -->
      <div class="page-send__label">{{ $t('auth.twoFactorTitle') }} (TOTP)</div>
      <div class="page-send__field">
        <input
          :value="totpCode"
          type="text"
          inputmode="numeric"
          maxlength="6"
          autocomplete="one-time-code"
          :placeholder="$t('auth.otpPlaceholder')"
          :disabled="submitting"
          @input="onTotpInput"
        />
      </div>

      <!-- Submit -->
      <button
        class="page-send__submit"
        type="button"
        :disabled="submitting || !canSubmit"
        @click="onSubmit"
      >
        <van-loading v-if="submitting" size="22" color="#000" />
        <template v-else>{{ $t('assets.sendSubmit') }}</template>
      </button>
    </main>

    <!-- Token picker sheet (Flutter SendSelectPage) -->
    <van-popup
      v-model:show="showTokens"
      position="bottom"
      round
      teleport="body"
      class="page-send__sheet"
    >
      <div class="page-send__sheet-head">
        <span>{{ $t('assets.sendAsset') }}</span>
        <button type="button" class="page-send__sheet-close" @click="showTokens = false">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
      <div class="page-send__sheet-search">
        <input
          v-model.trim="tokenQuery"
          type="search"
          :placeholder="$t('assets.searchPlaceholder')"
        />
      </div>
      <div class="page-send__sheet-list">
        <div v-if="!filteredTokens.length" class="page-send__sheet-empty">{{ $t('common.noData') }}</div>
        <div
          v-for="t in filteredTokens"
          :key="t.key"
          class="page-send__sheet-item"
          :class="{ 'is-selected': selectedToken && selectedToken.key === t.key }"
          @click="selectToken(t)"
        >
          <div class="page-send__token-avatar">
            <img class="page-send__token-logo" :src="t.logo_url || placeholder" alt="" @error="onLogoError" />
            <img v-if="chainLogo(t.chain)" class="page-send__token-chain" :src="chainLogo(t.chain)" alt="" />
          </div>
          <div class="page-send__token-info">
            <div class="page-send__token-sym">
              <span>{{ t.symbol }}</span>
              <span class="page-send__chain-tag">{{ chainName(t.chain) }}</span>
            </div>
            <div class="page-send__token-bal">{{ t.name || chainName(t.chain) }}</div>
          </div>
          <div class="page-send__sheet-right">
            <div class="page-send__sheet-amt">{{ formatTokenAmount(t.amount) }}</div>
            <div class="page-send__sheet-usd">{{ formatUsd(t.usd_amount) }}</div>
          </div>
        </div>
      </div>
    </van-popup>

    <!-- Security password sheet -->
    <security-password-sheet
      :show="showSecurityPwd"
      @update:show="showSecurityPwd = $event"
      @confirm="onSecurityPwdConfirm"
    />
  </div>
</template>

<script>
import { showConfirmDialog, showToast } from 'vant'
import SecurityPasswordSheet from '@/components/common/SecurityPasswordSheet.vue'
import { getBalances, getWallets } from '@/api/assets'
import { createTransfer } from '@/api/transfer'
import { getToken } from '@/utils/request'
import { chainIcon, chainLabel } from '@/utils/chain'
import { formatAssetUsd, shortAddress } from '@/utils/format'
import { buildTransferAssets, matchTransferToken } from '@/utils/transferAssets'
import { displayAmount, sanitizeAmount, ZERO_ADDRESS } from '@/utils/trade'
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'

const EVM_ADDR_RE = /^0x[0-9a-fA-F]{40}$/
const SOL_ADDR_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/
const SOL_NATIVE_ADDR = '11111111111111111111111111111111'

const num = (v) => {
  const n = Number(v)
  return isNaN(n) ? 0 : n
}

function isSecurityPasswordError(resOrErr) {
  if (!resOrErr) return false
  const status = resOrErr.response && resOrErr.response.status
  if (status === 428) return true
  const body = (resOrErr.response && resOrErr.response.data) || resOrErr
  const errObj = body && body.error
  const code = String((errObj && errObj.code) || '').toLowerCase()
  const msg = String((errObj && errObj.message) || resOrErr.message || '').toLowerCase()
  return (
    code === '428' ||
    code.includes('security_password') ||
    code.includes('security_ticket') ||
    code.includes('password_required') ||
    msg.includes('security_password') ||
    msg.includes('security password') ||
    msg.includes('安全密码')
  )
}

function extractErrorMsg(resOrErr, fallback) {
  const body = (resOrErr && resOrErr.response && resOrErr.response.data) || resOrErr
  return (body && body.error && body.error.message) || (resOrErr && resOrErr.message) || fallback
}

export default {
  name: 'Send',
  components: { SecurityPasswordSheet },
  data() {
    return {
      placeholder,
      loggedIn: !!getToken(),
      loading: false,
      submitting: false,
      tokens: [],
      selectedToken: null,
      showTokens: false,
      tokenQuery: '',
      toAddress: '',
      amount: '',
      totpCode: '',
      showSecurityPwd: false,
      pendingPayload: null
    }
  },
  computed: {
    canSubmit() {
      return !!this.selectedToken && !!this.toAddress && num(this.amount) > 0
    },
    filteredTokens() {
      return this.tokens.filter((t) => matchTransferToken(t, this.tokenQuery))
    }
  },
  watch: {
    showTokens(v) {
      if (!v) this.tokenQuery = ''
    }
  },
  created() {
    if (this.loggedIn) this.load()
  },
  methods: {
    chainLogo: chainIcon,
    chainName: chainLabel,
    formatUsd: formatAssetUsd,
    formatTokenAmount(val) {
      return displayAmount(val, 6)
    },

    onLogoError(e) {
      if (e.target.src !== placeholder) e.target.src = placeholder
    },

    goBack() {
      if (window.history.length > 1) this.$router.back()
      else this.$router.replace('/assets')
    },

    goLogin() {
      this.$router.push({ path: '/login', query: { redirect: '/send' } })
    },

    async load() {
      if (!getToken()) {
        this.loggedIn = false
        return
      }
      this.loggedIn = true
      this.loading = true
      try {
        const [balRes, walletRes] = await Promise.all([
          getBalances({ silent: true }),
          getWallets({ silent: true })
        ])
        if (!getToken()) {
          this.loggedIn = false
          return
        }
        const book = await buildTransferAssets(
          balRes && balRes.ok ? balRes.data : {},
          walletRes && walletRes.ok ? walletRes.data : []
        )
        this.tokens = book.tokens
        if (this.tokens.length && !this.selectedToken) {
          // Prefer a positive balance token; otherwise first base/stable (Flutter keeps base visible)
          this.selectedToken =
            this.tokens.find((t) => num(t.amount) > 0) ||
            this.tokens.find((t) => t.is_base_token) ||
            this.tokens[0]
        } else if (this.selectedToken) {
          const updated = this.tokens.find((t) => t.key === this.selectedToken.key)
          this.selectedToken = updated || this.tokens[0] || null
        }
      } catch (e) {
        this.tokens = []
      } finally {
        this.loading = false
      }
    },

    selectToken(t) {
      this.selectedToken = t
      this.amount = ''
      this.showTokens = false
      this.tokenQuery = ''
    },

    onAmountInput(e) {
      const decimals = (this.selectedToken && this.selectedToken.decimals) || 18
      const clean = sanitizeAmount(e.target.value, Math.min(decimals, 8))
      e.target.value = clean
      this.amount = clean
    },

    onTotpInput(e) {
      const digits = String(e.target.value || '').replace(/\D/g, '').slice(0, 6)
      e.target.value = digits
      this.totpCode = digits
    },

    onMax() {
      if (!this.selectedToken) return
      const decimals = Math.min(this.selectedToken.decimals || 8, 8)
      this.amount = sanitizeAmount(String(this.selectedToken.amount || ''), decimals)
    },

    isValidAddress(chain, addr) {
      if (!addr) return false
      if (chain === 'solana' || chain === 'sol') return SOL_ADDR_RE.test(addr)
      return EVM_ADDR_RE.test(addr)
    },

    buildPayload(securityPassword) {
      const t = this.selectedToken
      const addr = String(t.address || '')
      const isNative =
        !addr ||
        addr.toLowerCase() === ZERO_ADDRESS ||
        addr === SOL_NATIVE_ADDR
      const payload = {
        chain: t.chain,
        from: t.wallet_address,
        to: this.toAddress,
        amount: String(this.amount)
      }
      if (!isNative) payload.token = addr
      if (this.totpCode) {
        payload.two_factor_method = 'totp'
        payload.two_factor = this.totpCode
      }
      if (securityPassword) {
        payload.security_password = securityPassword
      }
      return payload
    },

    async onSubmit() {
      if (this.submitting || !this.selectedToken) return
      const t = this.selectedToken
      if (!this.isValidAddress(t.chain, this.toAddress)) {
        return showToast(this.$t('assets.invalidAddress'))
      }
      const amt = num(this.amount)
      if (!(amt > 0)) {
        return showToast(this.$t('trade.enterAmount'))
      }
      if (amt > num(t.amount)) {
        return showToast(this.$t('trade.insufficientBalance'))
      }

      try {
        await showConfirmDialog({
          title: this.$t('assets.sendConfirmTitle'),
          message: `${this.amount} ${t.symbol} (${chainLabel(t.chain)})\n→ ${shortAddress(this.toAddress, 8, 6)}`,
          confirmButtonText: this.$t('common.confirm'),
          cancelButtonText: this.$t('common.cancel')
        })
      } catch (e) {
        return
      }

      const payload = this.buildPayload()
      await this.executeTransfer(payload)
    },

    async executeTransfer(payload) {
      this.submitting = true
      try {
        const res = await createTransfer(payload, { silent: true })
        if (res && res.ok) {
          showToast(this.$t('assets.sendSuccess'))
          this.toAddress = ''
          this.amount = ''
          this.totpCode = ''
          this.pendingPayload = null
          this.load()
          return
        }
        if (isSecurityPasswordError(res)) {
          this.pendingPayload = payload
          this.showSecurityPwd = true
          return
        }
        showToast(extractErrorMsg(res, this.$t('assets.sendFailed')))
      } catch (err) {
        if (isSecurityPasswordError(err)) {
          this.pendingPayload = payload
          this.showSecurityPwd = true
          return
        }
        showToast(extractErrorMsg(err, this.$t('assets.sendFailed')))
      } finally {
        this.submitting = false
      }
    },

    onSecurityPwdConfirm(pwd) {
      this.showSecurityPwd = false
      if (!pwd || !this.pendingPayload) return
      const retryPayload = { ...this.pendingPayload, security_password: pwd }
      this.executeTransfer(retryPayload)
    }
  }
}
</script>

<style lang="scss" scoped>
.page-send {
  min-height: 100vh;
  padding-top: var(--safe-top);
  padding-bottom: calc(48px + var(--safe-bottom));
  background: var(--bg);
  color: var(--text-primary);

  &__bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 96px;
    padding: 0 24px;
  }
  &__back {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 64px;
    height: 64px;
    border-radius: 50%;
    color: var(--text-primary);
    svg {
      width: 44px;
      height: 44px;
    }
    &:active {
      background: var(--bg-card);
    }
  }
  &__title {
    font-size: 32px;
    font-weight: 600;
    line-height: 44px;
  }
  &__spacer {
    width: 64px;
  }

  &__guest {
    padding: 40px 32px 0;
  }
  &__guest-card {
    padding: 40px 32px;
    border-radius: 24px;
    background: var(--bg-card);
  }
  &__guest-title {
    font-size: 30px;
    font-weight: 600;
    line-height: 42px;
  }
  &__guest-desc {
    margin-top: 12px;
    font-size: 24px;
    line-height: 36px;
    color: var(--text-secondary);
  }
  &__cta {
    display: block;
    width: 100%;
    height: 88px;
    margin-top: 32px;
    border-radius: 44px;
    background: var(--accent);
    font-size: 28px;
    font-weight: 600;
    color: #000;
    &:active {
      background: var(--accent-pressed);
    }
  }

  &__state {
    padding: 160px 32px;
    text-align: center;
    font-size: 28px;
    color: var(--text-secondary);
  }
  &__retry {
    margin-top: 24px;
    height: 72px;
    padding: 0 48px;
    border-radius: 36px;
    background: var(--bg-elevated);
    font-size: 26px;
    color: var(--text-primary);
  }

  &__body {
    padding: 20px 32px 0;
  }
  &__label {
    font-size: 24px;
    color: var(--text-tertiary);
    margin: 28px 0 12px;
    &:first-child {
      margin-top: 0;
    }
  }
  &__label-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 28px 0 12px;
    .page-send__label {
      margin: 0;
    }
  }
  &__avail {
    font-size: 24px;
    color: var(--text-secondary);
  }

  &__selector {
    display: flex;
    align-items: center;
    padding: 24px;
    border-radius: 20px;
    background: var(--bg-card);
    &:active {
      background: var(--bg-elevated);
    }
  }
  &__token-avatar {
    position: relative;
    flex-shrink: 0;
    width: 68px;
    height: 56px;
    margin-right: 20px;
  }
  &__token-logo {
    display: block;
    width: 56px;
    height: 56px;
    border-radius: 50%;
    background: var(--bg-elevated);
    object-fit: cover;
  }
  &__token-chain {
    position: absolute;
    left: 36px;
    top: 32px;
    width: 24px;
    height: 24px;
    border: 2px solid var(--bg-card);
    border-radius: 50%;
    background: var(--bg);
  }
  &__token-info {
    flex: 1;
    min-width: 0;
  }
  &__token-sym {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 30px;
    font-weight: 600;
    line-height: 40px;
  }
  &__chain-tag {
    padding: 2px 12px;
    border-radius: 8px;
    background: var(--bg-elevated);
    font-size: 20px;
    font-weight: 500;
    color: var(--text-secondary);
  }
  &__token-bal {
    margin-top: 4px;
    font-size: 22px;
    color: var(--text-tertiary);
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  &__chevron {
    flex-shrink: 0;
    width: 36px;
    height: 36px;
    color: var(--text-tertiary);
  }

  &__field {
    display: flex;
    align-items: center;
    height: 96px;
    padding: 0 24px;
    border: 2px solid transparent;
    border-radius: 20px;
    background: var(--bg-card);
    transition: border-color 0.15s;
    &:focus-within {
      border-color: var(--accent);
    }
    input {
      flex: 1;
      min-width: 0;
      height: 100%;
      font-size: 28px;
      color: var(--text-primary);
      &::placeholder {
        color: var(--text-tertiary);
      }
    }
  }
  &__max {
    flex-shrink: 0;
    margin-left: 16px;
    padding: 10px 22px;
    border-radius: 999px;
    background: rgba(3, 195, 118, 0.14);
    font-size: 24px;
    font-weight: 600;
    color: var(--accent);
    &:active {
      opacity: 0.8;
    }
  }

  &__submit {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 92px;
    margin-top: 56px;
    border-radius: 46px;
    background: var(--accent);
    font-size: 30px;
    font-weight: 600;
    color: #000;
    transition: opacity 0.15s;
    &:active {
      background: var(--accent-pressed);
    }
    &:disabled {
      opacity: 0.45;
    }
  }

  // Token sheet
  &__sheet {
    max-height: 75vh;
    display: flex;
    flex-direction: column;
    background: var(--bg-card);
    color: var(--text-primary);
  }
  &__sheet-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 32px 32px 20px;
    font-size: 32px;
    font-weight: 600;
    border-bottom: 1px solid var(--border-gutter);
  }
  &__sheet-close {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 56px;
    height: 56px;
    color: var(--text-secondary);
    svg {
      width: 36px;
      height: 36px;
    }
  }
  &__sheet-search {
    padding: 16px 32px 8px;
    input {
      width: 100%;
      height: 72px;
      padding: 0 28px;
      border: 0;
      border-radius: 999px;
      background: var(--bg-elevated);
      color: var(--text-primary);
      font-size: 26px;
      outline: 0;
      &::placeholder {
        color: var(--text-tertiary);
      }
    }
  }
  &__sheet-list {
    overflow-y: auto;
    padding: 12px 0 calc(24px + var(--safe-bottom));
  }
  &__sheet-empty {
    padding: 80px 32px;
    text-align: center;
    font-size: 26px;
    color: var(--text-tertiary);
  }
  &__sheet-item {
    display: flex;
    align-items: center;
    padding: 22px 32px;
    &:active {
      background: var(--bg-elevated);
    }
    &.is-selected {
      background: rgba(3, 195, 118, 0.08);
    }
  }
  &__sheet-right {
    flex-shrink: 0;
    margin-left: 16px;
    text-align: right;
  }
  &__sheet-amt {
    font-size: 28px;
    font-weight: 600;
  }
  &__sheet-usd {
    margin-top: 4px;
    font-size: 22px;
    color: var(--text-tertiary);
  }
}
</style>
