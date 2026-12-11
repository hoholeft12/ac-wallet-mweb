<template>
  <div class="mnemonic-backup">
    <header class="mnemonic-backup__bar">
      <button class="mnemonic-backup__icon-btn" type="button" :aria-label="$t('common.back')" @click="$router.back()">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M15 18l-6-6 6-6" />
        </svg>
      </button>
      <h1 class="mnemonic-backup__nav">{{ isEn ? 'Backup phrase' : '备份助记词' }}</h1>
      <span class="mnemonic-backup__spacer" />
    </header>

    <main class="mnemonic-backup__main">
      <p class="mnemonic-backup__sub">
        {{
          isEn
            ? 'Write these 12 words down and store them offline. Anyone with this phrase can control your wallet.'
            : '请按顺序抄写并离线妥善保管这 12 个单词。任何人拿到助记词都能控制你的钱包。'
        }}
      </p>

      <div v-if="!revealed" class="mnemonic-backup__cover" @click="revealed = true">
        <span class="mnemonic-backup__cover-icon">👁</span>
        <p>{{ isEn ? 'Tap to reveal recovery phrase' : '点击显示助记词' }}</p>
        <p class="mnemonic-backup__cover-hint">{{ isEn ? 'Make sure no one is watching' : '请确认周围无人窥视' }}</p>
      </div>

      <div v-else class="mnemonic-backup__grid">
        <div v-for="(word, i) in words" :key="i" class="mnemonic-backup__word">
          <span class="mnemonic-backup__idx">{{ String(i + 1).padStart(2, '0') }}</span>
          <span>{{ word }}</span>
        </div>
      </div>

      <button v-if="revealed" class="mnemonic-backup__copy" type="button" @click="copy">
        {{ isEn ? 'Copy phrase' : '复制助记词' }}
      </button>
      <p v-if="revealed" class="mnemonic-backup__copy-hint">
        {{
          isEn
            ? 'Other apps or keyboard cloud sync may read the clipboard. Writing it down by hand is safer; the clipboard is cleared after 60 seconds.'
            : '复制有风险：剪贴板可能被其他应用或输入法云同步读取，建议手抄。复制后 60 秒会尝试清空剪贴板。'
        }}
      </p>
    </main>

    <footer class="mnemonic-backup__footer">
      <button class="mnemonic-backup__btn" type="button" :disabled="!revealed || words.length !== 12" @click="goVerify">
        {{ isEn ? "I've backed it up" : '我已备份' }}
      </button>
    </footer>
  </div>
</template>

<script>
import { showToast } from 'vant'
import { copyText } from '@/utils/clipboard'
import { clearPendingMnemonicOnLeave, readPendingMnemonic } from '@/utils/mnemonicStore'

const CLIPBOARD_CLEAR_MS = 60 * 1000
let clipboardTimer = null

// Clear the clipboard only if it still holds the phrase; if it can't be read, overwrite it anyway.
// Module-level timer: keeps running after leaving this page (e.g. on to verify).
function scheduleClipboardClear(text) {
  clearTimeout(clipboardTimer)
  clipboardTimer = setTimeout(async () => {
    clipboardTimer = null
    const cb = navigator.clipboard
    if (!cb || !window.isSecureContext) return
    try {
      if (typeof cb.readText === 'function' && (await cb.readText()) !== text) return
    } catch (e) {
      // read denied / unsupported: fall through and overwrite
    }
    try {
      await cb.writeText('')
    } catch (e) {
      // page not focused etc. — nothing more we can do
    }
  }, CLIPBOARD_CLEAR_MS)
}

export default {
  name: 'MnemonicBackup',
  data() {
    return {
      revealed: false,
      words: []
    }
  },
  beforeRouteLeave(to) {
    clearPendingMnemonicOnLeave(to)
  },
  computed: {
    isEn() {
      return this.$i18n.locale === 'en'
    }
  },
  created() {
    const mnemonic = readPendingMnemonic()
    this.words = String(mnemonic || '')
      .split(/\s+/)
      .filter(Boolean)
    if (this.words.length !== 12) {
      // kept in memory only and exportable once: after a refresh it can't be shown again
      showToast(
        this.isEn
          ? 'Recovery phrase is no longer available (it can be exported only once)'
          : '助记词已失效（只能导出一次，刷新或离开页面后无法再显示）'
      )
      this.$router.replace('/assets')
    }
  },
  methods: {
    async copy() {
      const text = this.words.join(' ')
      const ok = await copyText(text)
      if (ok) scheduleClipboardClear(text)
      showToast(
        ok
          ? this.isEn
            ? 'Copied — clipboard will be cleared in 60s'
            : '已复制，60 秒后将尝试清空剪贴板'
          : this.$t('common.copyFailed')
      )
    },
    goVerify() {
      this.$router.push('/mnemonic/verify')
    }
  }
}
</script>

<style lang="scss" scoped>
.mnemonic-backup {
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
  &__nav {
    flex: 1;
    margin: 0;
    text-align: center;
    font-size: 32px;
    font-weight: 500;
  }
  &__spacer {
    width: 64px;
  }
  &__main {
    flex: 1;
    padding: 16px 48px 32px;
  }
  &__sub {
    margin: 0 0 32px;
    font-size: 24px;
    color: #8c8c8c;
    line-height: 1.45;
  }
  &__cover {
    height: 480px;
    border-radius: 24px;
    background: #1e1e1e;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    font-size: 26px;
    color: #b3b3b3;
  }
  &__cover-icon {
    font-size: 40px;
    margin-bottom: 8px;
  }
  &__cover-hint {
    margin: 0;
    font-size: 22px;
    color: #8c8c8c;
  }
  &__grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 20px;
  }
  &__word {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 68px;
    padding: 0 20px;
    border-radius: 12px;
    background: #1e1e1e;
    font-size: 28px;
    font-weight: 500;
  }
  &__idx {
    width: 40px;
    color: #8c8c8c;
    font-size: 22px;
    font-weight: 400;
  }
  &__copy-hint {
    margin: 16px 0 0;
    font-size: 22px;
    line-height: 1.5;
    color: #8c8c8c;
  }
  &__copy {
    margin-top: 32px;
    width: 100%;
    height: 72px;
    border: 0;
    border-radius: 16px;
    background: #1e1e1e;
    color: #03c376;
    font-size: 26px;
  }
  &__footer {
    padding: 24px 48px calc(24px + env(safe-area-inset-bottom));
  }
  &__btn {
    width: 100%;
    height: 96px;
    border: 0;
    border-radius: 999px;
    background: #03c376;
    color: #fff;
    font-size: 30px;
    font-weight: 500;
    &:disabled {
      opacity: 0.4;
    }
  }
}
</style>
