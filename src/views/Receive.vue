<template>
  <div class="page-receive">
    <header class="page-receive__bar">
      <button class="page-receive__back" type="button" :aria-label="$t('common.back')" @click="goBack">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M15 18l-6-6 6-6" />
        </svg>
      </button>
      <h1 class="page-receive__title">{{ $t('assets.receiveTitle') }}</h1>
      <span class="page-receive__spacer" />
    </header>

    <!-- Guest state -->
    <section v-if="!loggedIn" class="page-receive__guest">
      <div class="page-receive__guest-card">
        <div class="page-receive__guest-title">{{ $t('assets.guestTitle') }}</div>
        <div class="page-receive__guest-desc">{{ $t('assets.guestDesc') }}</div>
        <button class="page-receive__cta" type="button" @click="goLogin">{{ $t('assets.guestCta') }}</button>
      </div>
    </section>

    <!-- Loading -->
    <div v-else-if="loading && !wallets.length" class="page-receive__state">
      <van-loading size="28" color="#8C8C8C">{{ $t('common.loading') }}</van-loading>
    </div>

    <!-- Error / empty -->
    <div v-else-if="!wallets.length" class="page-receive__state">
      <p>{{ $t('common.noData') }}</p>
      <button class="page-receive__retry" type="button" @click="load">{{ $t('common.retry') }}</button>
    </div>

    <!-- Main content -->
    <main v-else class="page-receive__body">
      <div class="page-receive__section-label">{{ $t('assets.receiveNetwork') }}</div>
      <div class="page-receive__chains">
        <button
          v-for="w in wallets"
          :key="w.chain"
          type="button"
          class="page-receive__pill"
          :class="{ 'is-active': selectedChain === w.chain }"
          @click="selectedChain = w.chain"
        >
          <img v-if="chainLogo(w.chain)" class="page-receive__pill-icon" :src="chainLogo(w.chain)" alt="" />
          <span>{{ chainName(w.chain) }}</span>
        </button>
      </div>

      <section v-if="activeWallet" class="page-receive__card">
        <div class="page-receive__card-net">
          <img v-if="chainLogo(activeWallet.chain)" class="page-receive__card-icon" :src="chainLogo(activeWallet.chain)" alt="" />
          <span class="page-receive__card-chain">{{ chainName(activeWallet.chain) }}</span>
          <span v-if="activeWallet.name" class="page-receive__card-wallet">{{ activeWallet.name }}</span>
        </div>

        <div class="page-receive__qr-box">
          <img v-if="qrDataUrl" class="page-receive__qr-img" :src="qrDataUrl" :alt="activeWallet.address" />
        </div>

        <div class="page-receive__addr-label">{{ $t('assets.receiveAddress') }}</div>
        <div class="page-receive__addr-box" @click="onCopy">
          <span class="page-receive__addr-text">{{ activeWallet.address }}</span>
        </div>

        <button class="page-receive__copy-btn" type="button" @click="onCopy">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <rect x="9" y="9" width="13" height="13" rx="2" />
            <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
          </svg>
          <span>{{ $t('assets.receiveCopyAddress') }}</span>
        </button>
      </section>

      <div class="page-receive__tip">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v5M12 16h.01" />
        </svg>
        <p>{{ $t('assets.receiveTip') }}</p>
      </div>
    </main>
  </div>
</template>

<script>
import { showToast } from 'vant'
import { getWallets } from '@/api/assets'
import { getToken } from '@/utils/request'
import { copyText } from '@/utils/clipboard'
import { chainIcon, chainLabel } from '@/utils/chain'
import { generateQrDataUrl } from '@/utils/qrcode'

export default {
  name: 'Receive',
  data() {
    return {
      loggedIn: !!getToken(),
      loading: false,
      wallets: [],
      selectedChain: ''
    }
  },
  computed: {
    activeWallet() {
      return this.wallets.find((w) => w.chain === this.selectedChain) || this.wallets[0] || null
    },
    qrDataUrl() {
      const addr = this.activeWallet && this.activeWallet.address
      if (!addr) return ''
      return generateQrDataUrl(addr, { margin: 4, darkColor: '#111111', lightColor: '#FFFFFF' })
    }
  },
  created() {
    if (this.loggedIn) this.load()
  },
  methods: {
    chainLogo: chainIcon,
    chainName: chainLabel,

    goBack() {
      if (window.history.length > 1) this.$router.back()
      else this.$router.replace('/assets')
    },

    goLogin() {
      this.$router.push({ path: '/login', query: { redirect: '/receive' } })
    },

    async load() {
      if (!getToken()) {
        this.loggedIn = false
        return
      }
      this.loggedIn = true
      this.loading = true
      try {
        const res = await getWallets({ silent: true })
        if (!getToken()) {
          this.loggedIn = false
          return
        }
        const raw = res && res.ok && Array.isArray(res.data) ? res.data : []
        // Deduplicate by chain, keeping first wallet per chain
        const seen = {}
        const deduped = []
        raw.forEach((w) => {
          const c = String(w.chain || '').toLowerCase()
          if (c && w.address && !seen[c]) {
            seen[c] = true
            deduped.push({ ...w, chain: c })
          }
        })
        this.wallets = deduped
        const qChain = String(this.$route.query.chain || '').toLowerCase()
        if (qChain && deduped.some((w) => w.chain === qChain)) {
          this.selectedChain = qChain
        } else if (deduped.length) {
          this.selectedChain = deduped[0].chain
        }
      } catch (e) {
        this.wallets = []
      } finally {
        this.loading = false
      }
    },

    async onCopy() {
      const addr = this.activeWallet && this.activeWallet.address
      if (!addr) return
      const ok = await copyText(addr)
      showToast(ok ? this.$t('common.copySuccess') : this.$t('common.copyFailed'))
    }
  }
}
</script>

<style lang="scss" scoped>
.page-receive {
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
    padding: 16px 32px 0;
  }
  &__section-label {
    font-size: 24px;
    color: var(--text-tertiary);
    margin-bottom: 16px;
  }
  &__chains {
    display: flex;
    gap: 16px;
    overflow-x: auto;
    padding-bottom: 8px;
    margin-bottom: 24px;
    -webkit-overflow-scrolling: touch;
    &::-webkit-scrollbar {
      display: none;
    }
  }
  &__pill {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    flex-shrink: 0;
    height: 68px;
    padding: 0 24px;
    border: 2px solid transparent;
    border-radius: 34px;
    background: var(--bg-card);
    font-size: 26px;
    font-weight: 500;
    color: var(--text-secondary);
    &.is-active {
      border-color: var(--accent);
      background: rgba(3, 195, 118, 0.12);
      color: var(--text-primary);
    }
  }
  &__pill-icon {
    width: 34px;
    height: 34px;
    border-radius: 50%;
  }

  &__card {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 36px 32px 32px;
    border-radius: 28px;
    background: var(--bg-card);
  }
  &__card-net {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 28px;
  }
  &__card-icon {
    width: 40px;
    height: 40px;
    border-radius: 50%;
  }
  &__card-chain {
    font-size: 30px;
    font-weight: 600;
  }
  &__card-wallet {
    padding: 4px 14px;
    border-radius: 999px;
    background: var(--bg-elevated);
    font-size: 22px;
    color: var(--text-secondary);
  }

  &__qr-box {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 400px;
    height: 400px;
    padding: 20px;
    border-radius: 24px;
    background: #ffffff;
  }
  &__qr-img {
    display: block;
    width: 100%;
    height: 100%;
    image-rendering: pixelated;
  }

  &__addr-label {
    align-self: flex-start;
    margin-top: 32px;
    font-size: 24px;
    color: var(--text-tertiary);
  }
  &__addr-box {
    width: 100%;
    margin-top: 12px;
    padding: 20px 24px;
    border-radius: 16px;
    background: var(--bg-elevated);
    &:active {
      opacity: 0.85;
    }
  }
  &__addr-text {
    display: block;
    font-size: 24px;
    line-height: 36px;
    color: var(--text-primary);
    word-break: break-all;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  }

  &__copy-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    width: 100%;
    height: 88px;
    margin-top: 28px;
    border-radius: 44px;
    background: var(--accent);
    font-size: 28px;
    font-weight: 600;
    color: #000;
    svg {
      width: 34px;
      height: 34px;
    }
    &:active {
      background: var(--accent-pressed);
    }
  }

  &__tip {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    margin-top: 24px;
    padding: 24px;
    border-radius: 20px;
    background: rgba(250, 157, 59, 0.1);
    color: var(--warning);
    svg {
      flex-shrink: 0;
      width: 32px;
      height: 32px;
      margin-top: 2px;
    }
    p {
      font-size: 24px;
      line-height: 36px;
      color: var(--text-secondary);
    }
  }
}
</style>
