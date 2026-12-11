<template>
  <div class="page-receive">
    <header class="page-receive__bar">
      <button class="page-receive__back" type="button" :aria-label="$t('common.back')" @click="goBack">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M15 18l-6-6 6-6" />
        </svg>
      </button>
      <h1 class="page-receive__title">{{ detailOption ? $t('assets.receiveTitle') : $t('assets.sendAsset') }}</h1>
      <span class="page-receive__spacer" />
    </header>

    <!-- Guest -->
    <section v-if="!loggedIn" class="page-receive__guest">
      <div class="page-receive__guest-card">
        <div class="page-receive__guest-title">{{ $t('assets.guestTitle') }}</div>
        <div class="page-receive__guest-desc">{{ $t('assets.guestDesc') }}</div>
        <button class="page-receive__cta" type="button" @click="goLogin">{{ $t('assets.guestCta') }}</button>
      </div>
    </section>

    <!-- Loading -->
    <div v-else-if="loading && !tokens.length" class="page-receive__state">
      <van-loading size="28" color="#8C8C8C">{{ $t('common.loading') }}</van-loading>
    </div>

    <!-- Empty -->
    <div v-else-if="!tokens.length" class="page-receive__state">
      <p>{{ $t('assets.noTokens') }}</p>
      <button class="page-receive__retry" type="button" @click="load">{{ $t('common.retry') }}</button>
    </div>

    <!-- Detail: QR for selected token/chain (Flutter ReceivePage) -->
    <main v-else-if="detailOption" class="page-receive__detail">
      <div class="page-receive__mark">
        <div class="page-receive__mark-avatar">
          <img class="page-receive__mark-logo" :src="detailOption.logo_url || placeholder" alt="" @error="onLogoError" />
          <img v-if="chainLogo(detailOption.chain)" class="page-receive__mark-chain" :src="chainLogo(detailOption.chain)" alt="" />
        </div>
        <div class="page-receive__mark-sym">{{ detailOption.symbol }}</div>
        <div class="page-receive__mark-net">{{ networkLabel(detailOption.chain) }}</div>
      </div>

      <section class="page-receive__card">
        <div class="page-receive__qr-box">
          <img v-if="qrDataUrl" class="page-receive__qr-img" :src="qrDataUrl" :alt="detailOption.wallet_address" />
        </div>
        <div class="page-receive__addr-label">{{ $t('assets.receiveAddress') }}</div>
        <div class="page-receive__addr-box" @click="onCopy">
          <span class="page-receive__addr-text">{{ detailOption.wallet_address }}</span>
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

    <!-- Select list (Flutter ReceiveSelectPage) -->
    <main v-else class="page-receive__body">
      <div class="page-receive__search">
        <input v-model.trim="query" type="search" :placeholder="$t('assets.searchPlaceholder')" />
      </div>
      <div class="page-receive__list">
        <div
          v-for="row in filteredRows"
          :key="row.key"
          class="page-receive__row"
          @click="onPickRow(row)"
        >
          <div class="page-receive__row-avatar">
            <img class="page-receive__row-logo" :src="row.logo_url || placeholder" alt="" @error="onLogoError" />
            <img
              v-if="!row.multi && chainLogo(row.chain)"
              class="page-receive__row-chain"
              :src="chainLogo(row.chain)"
              alt=""
            />
            <span v-else-if="row.multi" class="page-receive__row-multi">{{ row.chains.length }}</span>
          </div>
          <div class="page-receive__row-info">
            <div class="page-receive__row-sym">{{ row.symbol }}</div>
            <div class="page-receive__row-sub">
              {{ row.multi ? $t('assets.receiveMultiChain') : chainName(row.chain) }}
            </div>
          </div>
          <div class="page-receive__row-right">
            <div class="page-receive__row-amt">{{ formatTokenAmount(row.amount) }}</div>
            <div class="page-receive__row-usd">{{ formatUsd(row.usd_amount) }}</div>
          </div>
        </div>
        <div v-if="!filteredRows.length" class="page-receive__state page-receive__state--inline">
          {{ $t('common.noData') }}
        </div>
      </div>
    </main>

    <!-- Multi-chain network sheet -->
    <van-action-sheet
      v-model:show="showNetworks"
      :actions="networkActions"
      :cancel-text="$t('common.cancel')"
      :title="$t('assets.receiveNetwork')"
      teleport="body"
      close-on-click-action
      @select="onNetworkSelect"
    />
  </div>
</template>

<script>
import { ActionSheet, showToast } from 'vant'
import { getBalances, getWallets } from '@/api/assets'
import { getToken } from '@/utils/request'
import { copyText } from '@/utils/clipboard'
import { chainIcon, chainLabel } from '@/utils/chain'
import { formatAssetUsd } from '@/utils/format'
import { generateQrDataUrl } from '@/utils/qrcode'
import {
  buildReceiveRows,
  buildTransferAssets,
  matchReceiveRow
} from '@/utils/transferAssets'
import { displayAmount } from '@/utils/trade'
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'

const NETWORK_FULL = {
  bsc: 'BNB Chain (BEP20)',
  ethereum: 'Ethereum Mainnet (ERC-20)',
  eth: 'Ethereum Mainnet (ERC-20)',
  base: 'Base',
  polygon: 'Polygon',
  solana: 'Solana',
  sol: 'Solana',
  arbitrum: 'Arbitrum',
  robinhood: 'Robinhood',
  anubis: 'Anubis'
}

export default {
  name: 'Receive',
  components: { [ActionSheet.name]: ActionSheet },
  data() {
    return {
      placeholder,
      loggedIn: !!getToken(),
      loading: false,
      tokens: [],
      query: '',
      detailOption: null,
      showNetworks: false,
      pendingRow: null
    }
  },
  computed: {
    rows() {
      return buildReceiveRows(this.tokens)
    },
    filteredRows() {
      return this.rows.filter((r) => matchReceiveRow(r, this.query))
    },
    networkActions() {
      if (!this.pendingRow) return []
      return this.pendingRow.chains.map((c) => ({
        name: `${c.symbol} · ${this.networkLabel(c.chain)}`,
        subname: `${displayAmount(c.amount, 6)} · ${formatAssetUsd(c.usd_amount)}`,
        token: c
      }))
    },
    qrDataUrl() {
      const addr = this.detailOption && this.detailOption.wallet_address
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
    formatUsd: formatAssetUsd,
    formatTokenAmount(val) {
      return displayAmount(val, 6)
    },
    networkLabel(chain) {
      return NETWORK_FULL[String(chain || '').toLowerCase()] || chainLabel(chain)
    },
    onLogoError(e) {
      if (e.target.src !== placeholder) e.target.src = placeholder
    },
    goBack() {
      if (this.detailOption) {
        this.detailOption = null
        return
      }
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

        // Deep-link: /receive?chain=bsc&symbol=USDT
        const qChain = String(this.$route.query.chain || '').toLowerCase()
        const qSymbol = String(this.$route.query.symbol || '').toUpperCase()
        if (qChain || qSymbol) {
          const hit = this.tokens.find(
            (t) =>
              (!qChain || t.chain === qChain) && (!qSymbol || String(t.symbol).toUpperCase() === qSymbol)
          )
          if (hit) this.detailOption = hit
        }
      } catch (e) {
        this.tokens = []
      } finally {
        this.loading = false
      }
    },
    onPickRow(row) {
      if (row.multi) {
        this.pendingRow = row
        this.showNetworks = true
        return
      }
      this.detailOption = row.chains[0]
    },
    onNetworkSelect(action) {
      if (action && action.token) this.detailOption = action.token
      this.pendingRow = null
    },
    async onCopy() {
      const addr = this.detailOption && this.detailOption.wallet_address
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
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--text-primary);
    cursor: pointer;
    svg {
      width: 40px;
      height: 40px;
      display: block;
    }
  }
  &__title {
    margin: 0;
    font-size: 32px;
    font-weight: 600;
  }
  &__spacer {
    width: 64px;
  }

  &__guest {
    padding: 48px 32px;
  }
  &__guest-card {
    padding: 48px 32px;
    border-radius: 24px;
    background: var(--bg-card);
    text-align: center;
  }
  &__guest-title {
    font-size: 32px;
    font-weight: 600;
  }
  &__guest-desc {
    margin-top: 12px;
    font-size: 24px;
    color: var(--text-tertiary);
    line-height: 36px;
  }
  &__cta {
    margin-top: 32px;
    width: 100%;
    height: 84px;
    border: 0;
    border-radius: 999px;
    background: var(--accent);
    color: #0b0e11;
    font-size: 28px;
    font-weight: 600;
  }

  &__state {
    padding: 160px 32px;
    text-align: center;
    color: var(--text-tertiary);
    font-size: 26px;
    &--inline {
      padding: 80px 32px;
    }
  }
  &__retry {
    margin-top: 24px;
    padding: 12px 36px;
    border: 0;
    border-radius: 999px;
    background: var(--bg-card);
    color: var(--accent);
    font-size: 24px;
  }

  &__search {
    padding: 8px 32px 16px;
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

  &__list {
    padding-bottom: 24px;
  }
  &__row {
    display: flex;
    align-items: center;
    padding: 20px 32px;
    cursor: pointer;
    &:active {
      background: rgba(255, 255, 255, 0.03);
    }
  }
  &__row-avatar {
    position: relative;
    flex: none;
    width: 68px;
    height: 60px;
    margin-right: 20px;
  }
  &__row-logo {
    display: block;
    width: 60px;
    height: 60px;
    border-radius: 50%;
    object-fit: cover;
    background: var(--bg-card);
  }
  &__row-chain {
    position: absolute;
    left: 38px;
    top: 36px;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: 2px solid var(--bg);
    background: var(--bg);
    object-fit: cover;
    display: block;
  }
  &__row-multi {
    position: absolute;
    left: 38px;
    top: 36px;
    min-width: 28px;
    height: 28px;
    padding: 0 6px;
    border-radius: 999px;
    background: var(--accent);
    color: #0b0e11;
    font-size: 18px;
    font-weight: 600;
    line-height: 28px;
    text-align: center;
  }
  &__row-info {
    flex: 1;
    min-width: 0;
  }
  &__row-sym {
    font-size: 28px;
    font-weight: 600;
    line-height: 36px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__row-sub {
    margin-top: 4px;
    font-size: 22px;
    line-height: 30px;
    color: var(--text-tertiary);
  }
  &__row-right {
    flex-shrink: 0;
    margin-left: 16px;
    text-align: right;
  }
  &__row-amt {
    font-size: 28px;
    font-weight: 600;
    line-height: 36px;
    font-variant-numeric: tabular-nums;
  }
  &__row-usd {
    margin-top: 4px;
    font-size: 22px;
    line-height: 30px;
    color: var(--text-tertiary);
    font-variant-numeric: tabular-nums;
  }

  &__detail {
    padding: 8px 32px 32px;
  }
  &__mark {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-bottom: 28px;
  }
  &__mark-avatar {
    position: relative;
    width: 104px;
    height: 96px;
  }
  &__mark-logo {
    display: block;
    width: 96px;
    height: 96px;
    border-radius: 50%;
    object-fit: cover;
    background: var(--bg-card);
  }
  &__mark-chain {
    position: absolute;
    left: 68px;
    top: 64px;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    border: 2px solid var(--bg);
    background: var(--bg);
    object-fit: cover;
    display: block;
  }
  &__mark-sym {
    margin-top: 16px;
    font-size: 32px;
    font-weight: 600;
  }
  &__mark-net {
    margin-top: 6px;
    font-size: 24px;
    color: var(--text-tertiary);
  }

  &__card {
    padding: 32px;
    border-radius: 24px;
    background: var(--bg-card);
  }
  &__qr-box {
    display: flex;
    justify-content: center;
    padding: 16px 0 28px;
  }
  &__qr-img {
    width: 360px;
    height: 360px;
    border-radius: 16px;
    background: #fff;
  }
  &__addr-label {
    font-size: 22px;
    color: var(--text-tertiary);
  }
  &__addr-box {
    margin-top: 12px;
    padding: 20px;
    border-radius: 16px;
    background: var(--bg-elevated);
    cursor: pointer;
  }
  &__addr-text {
    font-size: 24px;
    line-height: 36px;
    word-break: break-all;
    color: var(--text-primary);
  }
  &__copy-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    width: 100%;
    height: 84px;
    margin-top: 24px;
    border: 0;
    border-radius: 999px;
    background: var(--accent);
    color: #0b0e11;
    font-size: 28px;
    font-weight: 600;
    cursor: pointer;
    svg {
      width: 36px;
      height: 36px;
    }
  }

  &__tip {
    display: flex;
    gap: 16px;
    margin-top: 28px;
    padding: 24px;
    border-radius: 20px;
    background: rgba(250, 157, 59, 0.08);
    color: var(--warning);
    font-size: 22px;
    line-height: 34px;
    svg {
      flex-shrink: 0;
      width: 32px;
      height: 32px;
      margin-top: 2px;
    }
    p {
      margin: 0;
    }
  }
}
</style>
