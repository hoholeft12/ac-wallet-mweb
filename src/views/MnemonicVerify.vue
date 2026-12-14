<template>
  <div class="mnemonic-verify">
    <header class="mnemonic-verify__bar">
      <button class="mnemonic-verify__icon-btn" type="button" :aria-label="$t('common.back')" @click="$router.back()">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M15 18l-6-6 6-6" />
        </svg>
      </button>
      <h1 class="mnemonic-verify__nav">{{ isEn ? 'Verify phrase' : '验证助记词' }}</h1>
      <span class="mnemonic-verify__spacer" />
    </header>

    <main class="mnemonic-verify__main">
      <p class="mnemonic-verify__sub">
        {{ isEn ? 'Select the correct word for each position to confirm your backup' : '请选择对应位置的正确单词以确认备份' }}
      </p>

      <div v-for="(slot, i) in slots" :key="slot.index" class="mnemonic-verify__block">
        <p class="mnemonic-verify__slot">
          {{ isEn ? `Word #${slot.index + 1}` : `第 ${slot.index + 1} 个单词` }}
        </p>
        <div class="mnemonic-verify__options">
          <button
            v-for="opt in slot.options"
            :key="opt"
            type="button"
            class="mnemonic-verify__chip"
            :class="{ 'is-on': picked[i] === opt }"
            @click="picked[i] = opt"
          >
            {{ opt }}
          </button>
        </div>
      </div>
    </main>

    <footer class="mnemonic-verify__footer">
      <button class="mnemonic-verify__btn" type="button" :disabled="!complete || submitting" @click="submit">
        <van-loading v-if="submitting" size="20" color="#fff" />
        <template v-else>{{ isEn ? 'Confirm' : '确认完成' }}</template>
      </button>
    </footer>
  </div>
</template>

<script>
import { showToast } from 'vant'
import {
  clearPendingMnemonicOnLeave,
  markMnemonicBackupDone,
  readPendingMnemonic,
  readPendingWalletMeta
} from '@/utils/mnemonicStore'
import { takeLoginRedirect } from '@/utils/loginRedirect'

export default {
  name: 'MnemonicVerify',
  data() {
    return {
      words: [],
      slots: [],
      picked: [null, null, null],
      submitting: false
    }
  },
  beforeRouteLeave(to) {
    clearPendingMnemonicOnLeave(to)
  },
  computed: {
    isEn() {
      return this.$i18n.locale === 'en'
    },
    complete() {
      return this.picked.every(Boolean) && this.slots.length === 3
    }
  },
  created() {
    const mnemonic = readPendingMnemonic()
    this.words = String(mnemonic || '')
      .split(/\s+/)
      .filter(Boolean)
    if (this.words.length !== 12) {
      showToast(
        this.isEn
          ? 'Recovery phrase is no longer available (it can be exported only once)'
          : '助记词已失效（只能导出一次，刷新或离开页面后无法再显示）'
      )
      this.$router.replace(takeLoginRedirect('/assets'))
      return
    }
    this.buildSlots()
  },
  methods: {
    shuffle(arr) {
      const a = arr.slice()
      for (let i = a.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1))
        const t = a[i]
        a[i] = a[j]
        a[j] = t
      }
      return a
    },
    buildSlots() {
      const indexes = this.shuffle(this.words.map((_, i) => i)).slice(0, 3).sort((a, b) => a - b)
      this.slots = indexes.map((index) => {
        const correct = this.words[index]
        const distractors = this.shuffle(this.words.filter((w) => w !== correct)).slice(0, 2)
        return {
          index,
          options: this.shuffle([correct, ...distractors])
        }
      })
      this.picked = [null, null, null]
    },
    async submit() {
      if (!this.complete || this.submitting) return
      for (let i = 0; i < this.slots.length; i += 1) {
        if (this.picked[i] !== this.words[this.slots[i].index]) {
          showToast(this.isEn ? 'Incorrect word selected' : '选择有误，请重新选择')
          return
        }
      }
      this.submitting = true
      try {
        markMnemonicBackupDone(readPendingWalletMeta().groupId)
        showToast(this.isEn ? 'Backup verified' : '备份验证成功')
        this.$router.replace(takeLoginRedirect('/assets'))
      } finally {
        this.submitting = false
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.mnemonic-verify {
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
    margin: 0 0 40px;
    font-size: 24px;
    color: #8c8c8c;
    line-height: 1.45;
  }
  &__block + &__block {
    margin-top: 48px;
  }
  &__slot {
    margin: 0 0 20px;
    font-size: 24px;
    color: #b3b3b3;
  }
  &__options {
    display: flex;
    gap: 16px;
  }
  &__chip {
    flex: 1;
    height: 68px;
    border: 0;
    border-radius: 12px;
    background: #1e1e1e;
    color: #fff;
    font-size: 26px;
    font-weight: 500;
    &.is-on {
      background: #fff;
      color: #111;
    }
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
    display: flex;
    align-items: center;
    justify-content: center;
    &:disabled {
      opacity: 0.4;
    }
  }
}
</style>
