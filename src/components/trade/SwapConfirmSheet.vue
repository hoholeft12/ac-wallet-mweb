<template>
  <van-popup
    :show="show"
    position="bottom"
    round
    teleport="body"
    :style="{ maxHeight: '88%' }"
    @update:show="$emit('update:show', $event)"
  >
    <div class="swap-confirm">
      <header class="swap-confirm__head">
        <h3>{{ isEn ? 'Confirm swap' : '确认兑换' }}</h3>
        <button type="button" @click="close">{{ $t('common.close') }}</button>
      </header>

      <div class="swap-confirm__pair">
        <div class="swap-confirm__side is-pay">-{{ payAmount }} {{ fromSymbol }}</div>
        <div class="swap-confirm__side is-recv">+{{ receiveAmount }} {{ toSymbol }} <span>{{ isEn ? '(est.)' : '(预估)' }}</span></div>
      </div>

      <div class="swap-confirm__row">
        <span>{{ isEn ? 'Receive address' : '收款地址' }}</span>
        <button type="button" class="swap-confirm__addr" @click="copyAddr">
          {{ shortAddr }}
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8">
            <rect x="9" y="9" width="13" height="13" rx="2" />
            <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
          </svg>
        </button>
      </div>
      <div class="swap-confirm__row">
        <span>{{ isEn ? 'Min receive' : '最少获得' }}</span>
        <span>{{ minReceive }} {{ toSymbol }}</span>
      </div>
      <div class="swap-confirm__row">
        <span>{{ isEn ? 'Fee' : '手续费' }}</span>
        <span>{{ feeText }}</span>
      </div>
      <div class="swap-confirm__row">
        <span>Gas</span>
        <span>{{ gasText }}</span>
      </div>
      <p class="swap-confirm__hint">{{ isEn ? 'Estimated time 1–10 minutes' : '预估耗时 1–10 分钟' }}</p>

      <div class="swap-confirm__actions">
        <button type="button" class="swap-confirm__btn is-ghost" @click="close">{{ $t('common.cancel') }}</button>
        <button type="button" class="swap-confirm__btn" :disabled="busy" @click="confirm">
          <van-loading v-if="busy" size="18" color="#111" />
          <template v-else>{{ isEn ? 'Confirm' : '确认' }}</template>
        </button>
      </div>
    </div>
  </van-popup>
</template>

<script>
import { showToast } from 'vant'
import { copyText } from '@/utils/clipboard'
import { formatAmount, shortAddress } from '@/utils/format'

export default {
  name: 'SwapConfirmSheet',
  props: {
    show: { type: Boolean, default: false },
    fromSymbol: { type: String, default: '' },
    toSymbol: { type: String, default: '' },
    payAmount: { type: String, default: '' },
    receiveAmount: { type: String, default: '' },
    minReceive: { type: String, default: '' },
    feeUsd: { type: [String, Number], default: '' },
    gasText: { type: String, default: '--' },
    toAddress: { type: String, default: '' },
    busy: { type: Boolean, default: false }
  },
  emits: ['update:show', 'confirm'],
  computed: {
    isEn() {
      return this.$i18n.locale === 'en'
    },
    shortAddr() {
      return shortAddress(this.toAddress) || '--'
    },
    feeText() {
      return this.feeUsd !== '' && this.feeUsd != null ? formatAmount(this.feeUsd) : '--'
    }
  },
  methods: {
    close() {
      this.$emit('update:show', false)
    },
    async copyAddr() {
      if (!this.toAddress) return
      showToast((await copyText(this.toAddress)) ? this.$t('common.copied') : this.$t('common.copyFailed'))
    },
    confirm() {
      this.$emit('confirm')
    }
  }
}
</script>

<style lang="scss" scoped>
.swap-confirm {
  padding: 32px 32px calc(32px + var(--safe-bottom));
  color: var(--text-primary);
  &__head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 28px;
    h3 {
      font-size: 32px;
      font-weight: 600;
    }
    button {
      font-size: 26px;
      color: var(--text-secondary);
    }
  }
  &__pair {
    padding: 24px;
    border-radius: 20px;
    background: var(--bg-elevated);
    margin-bottom: 24px;
  }
  &__side {
    font-size: 32px;
    font-weight: 600;
    &.is-pay {
      color: var(--down, #ff5a5a);
    }
    &.is-recv {
      margin-top: 12px;
      color: var(--up, #03c376);
      span {
        font-size: 22px;
        font-weight: 400;
        color: var(--text-tertiary);
      }
    }
  }
  &__row {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    padding: 16px 0;
    font-size: 26px;
    color: var(--text-secondary);
    span:last-child {
      color: var(--text-primary);
      text-align: right;
      word-break: break-all;
    }
  }
  &__addr {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--text-primary);
  }
  &__hint {
    margin: 8px 0 28px;
    font-size: 22px;
    color: var(--text-tertiary);
  }
  &__actions {
    display: flex;
    gap: 16px;
  }
  &__btn {
    flex: 1;
    height: 88px;
    border-radius: 44px;
    background: var(--accent);
    font-size: 30px;
    font-weight: 600;
    color: #111;
    &.is-ghost {
      background: var(--bg-elevated);
      color: var(--text-primary);
    }
    &:disabled {
      opacity: 0.6;
    }
  }
}
</style>
