<template>
  <div class="create-success">
    <header class="create-success__bar">
      <h1 class="create-success__nav">{{ isEn ? 'Wallet created' : '钱包创建成功' }}</h1>
    </header>

    <main class="create-success__main">
      <div class="create-success__hero">✓</div>
      <h2 class="create-success__title">{{ isEn ? 'Your wallet is ready' : '钱包已创建成功' }}</h2>
      <p class="create-success__sub">
        {{
          isEn
            ? 'Back up your recovery phrase now so you can restore this account later. It can be exported only once and will not be shown again after you leave or refresh this page.'
            : '请立即备份助记词，否则换设备或清除数据后可能无法找回该账号。助记词只能导出一次，离开或刷新本页后将无法再显示。'
        }}
      </p>

      <div class="create-success__card">
        <div class="create-success__card-top">
          <span class="create-success__name">{{ meta.name || 'Wallet 1' }}</span>
          <span class="create-success__badge">AI</span>
        </div>
        <div class="create-success__addr" @click="copyAddress">
          <span>{{ shortAddress }}</span>
          <span class="create-success__copy">{{ isEn ? 'Copy' : '复制' }}</span>
        </div>
        <div class="create-success__status">{{ isEn ? 'Not backed up' : '未备份' }}</div>
      </div>
    </main>

    <footer class="create-success__footer">
      <button class="create-success__btn create-success__btn--primary" type="button" @click="goBackup">
        {{ isEn ? 'Back up now' : '立即备份助记词' }}
      </button>
      <button class="create-success__btn create-success__btn--ghost" type="button" :disabled="skipping" @click="onSkip">
        {{ isEn ? 'Skip for now' : '暂时跳过' }}
      </button>
    </footer>
  </div>
</template>

<script>
import { showConfirmDialog, showToast } from 'vant'
import { copyText } from '@/utils/clipboard'
import { clearPendingMnemonic, clearPendingMnemonicOnLeave, readPendingWalletMeta } from '@/utils/mnemonicStore'
import { takeLoginRedirect } from '@/utils/loginRedirect'

export default {
  name: 'CreateWalletSuccess',
  data() {
    return {
      meta: readPendingWalletMeta(),
      skipping: false
    }
  },
  beforeRouteLeave(to) {
    clearPendingMnemonicOnLeave(to)
  },
  computed: {
    isEn() {
      return this.$i18n.locale === 'en'
    },
    shortAddress() {
      const a = this.meta.address || ''
      if (a.length < 12) return a || '--'
      return `${a.slice(0, 6)}...${a.slice(-4)}`
    }
  },
  methods: {
    async copyAddress() {
      if (!this.meta.address) return
      showToast((await copyText(this.meta.address)) ? this.$t('common.copySuccess') : this.$t('common.copyFailed'))
    },
    goBackup() {
      this.$router.push('/mnemonic/backup')
    },
    async onSkip() {
      if (this.skipping) return
      this.skipping = true
      try {
        await showConfirmDialog({
          title: this.isEn ? 'Skip backup?' : '确定跳过备份？',
          message: this.isEn
            ? 'The recovery phrase can be exported only once. If you skip now, you will not be able to export or back it up later, and you may permanently lose access to this wallet on a new device.'
            : '助记词只能导出一次。跳过后以后将无法再导出备份，换设备或清除浏览器数据后可能永久无法找回该钱包。',
          confirmButtonText: this.isEn ? 'Continue anyway' : '仍要跳过',
          cancelButtonText: this.isEn ? 'Go backup' : '去备份',
          confirmButtonColor: '#fa5151'
        })
        clearPendingMnemonic()
        this.$router.replace(takeLoginRedirect('/assets'))
      } catch (e) {
        // cancel → go backup
        this.goBackup()
      } finally {
        this.skipping = false
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.create-success {
  min-height: 100vh;
  background: #111;
  color: #fff;
  display: flex;
  flex-direction: column;
  &__bar {
    height: 88px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  &__nav {
    margin: 0;
    font-size: 32px;
    font-weight: 500;
  }
  &__main {
    flex: 1;
    padding: 24px 48px;
  }
  &__hero {
    width: 120px;
    height: 120px;
    margin: 24px auto 40px;
    border-radius: 50%;
    background: rgba(3, 195, 118, 0.12);
    color: #03c376;
    font-size: 48px;
    font-weight: 600;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  &__title {
    margin: 0;
    font-size: 44px;
    font-weight: 600;
    text-align: center;
  }
  &__sub {
    margin: 16px 0 48px;
    font-size: 24px;
    color: #8c8c8c;
    text-align: center;
    line-height: 1.45;
  }
  &__card {
    padding: 32px;
    border-radius: 24px;
    background: #1e1e1e;
  }
  &__card-top {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  &__name {
    font-size: 30px;
    font-weight: 600;
  }
  &__badge {
    padding: 2px 12px;
    border-radius: 8px;
    background: rgba(3, 195, 118, 0.16);
    color: #03c376;
    font-size: 20px;
  }
  &__addr {
    margin-top: 20px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 26px;
    color: #b3b3b3;
  }
  &__copy {
    color: #03c376;
  }
  &__status {
    margin-top: 16px;
    font-size: 22px;
    color: #fa5151;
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
