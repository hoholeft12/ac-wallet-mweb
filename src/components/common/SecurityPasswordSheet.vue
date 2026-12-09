<template>
  <van-popup
    :show="show"
    position="bottom"
    round
    teleport="body"
    class="sec-pwd"
    @update:show="$emit('update:show', $event)"
    @opened="focusInput"
    @closed="reset"
  >
    <i class="sec-pwd__handle" />
    <header class="sec-pwd__head">
      <span class="sec-pwd__title">{{ $t('trade.securityPwdTitle') }}</span>
      <span class="sec-pwd__close" @click="close">
        <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </span>
    </header>

    <p class="sec-pwd__hint">{{ $t('trade.securityPwdHint') }}</p>

    <div class="sec-pwd__boxes" @click="focusInput">
      <input
        ref="input"
        :value="password"
        class="sec-pwd__input"
        type="password"
        inputmode="numeric"
        autocomplete="one-time-code"
        maxlength="6"
        :placeholder="$t('trade.securityPwdPlaceholder')"
        @input="onInput"
        @keyup.enter="submit"
      />
      <span
        v-for="idx in 6"
        :key="idx"
        class="sec-pwd__box"
        :class="{ 'is-filled': password.length >= idx, 'is-active': password.length === idx - 1 }"
      >
        <i v-if="password.length >= idx" class="sec-pwd__dot" />
      </span>
    </div>

    <button class="sec-pwd__submit" :disabled="password.length < 6 || loading" @click="submit">
      <van-loading v-if="loading" size="18" color="#111" />
      <template v-else>{{ $t('trade.securityPwdSubmit') }}</template>
    </button>
  </van-popup>
</template>

<script>
export default {
  name: 'SecurityPasswordSheet',
  props: {
    show: { type: Boolean, default: false },
    loading: { type: Boolean, default: false }
  },
  emits: ['update:show', 'confirm'],
  data() {
    return {
      password: ''
    }
  },
  watch: {
    show(val) {
      if (!val) this.password = ''
    }
  },
  methods: {
    close() {
      this.$emit('update:show', false)
    },
    reset() {
      this.password = ''
    },
    focusInput() {
      this.$nextTick(() => {
        if (this.$refs.input) this.$refs.input.focus()
      })
    },
    onInput(e) {
      const digits = String(e.target.value || '').replace(/\D/g, '').slice(0, 6)
      if (e.target.value !== digits) e.target.value = digits
      this.password = digits
    },
    submit() {
      if (this.password.length < 6 || this.loading) return
      this.$emit('confirm', this.password)
    }
  }
}
</script>

<style lang="scss" scoped>
.sec-pwd {
  padding: 0 32px calc(32px + var(--safe-bottom));
  box-sizing: border-box;
  background: #1e1e1e;

  &__handle {
    display: block;
    width: 62px;
    height: 6px;
    margin: 12px auto 24px;
    border-radius: 4px;
    background: var(--border);
  }
  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  &__title {
    font-size: 32px;
    font-weight: 600;
    color: var(--text-primary);
  }
  &__close {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 56px;
    height: 56px;
    margin-right: -12px;
    color: var(--text-tertiary);
  }
  &__hint {
    margin: 12px 0 32px;
    font-size: 24px;
    line-height: 34px;
    color: var(--text-tertiary);
  }
  &__boxes {
    position: relative;
    display: flex;
    gap: 16px;
  }
  &__input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    z-index: 2;
  }
  &__box {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    height: 92px;
    border: 2px solid var(--border);
    border-radius: 16px;
    background: var(--bg-elevated);
    box-sizing: border-box;
    &.is-active {
      border-color: var(--accent);
    }
    &.is-filled {
      border-color: var(--text-secondary);
    }
  }
  &__dot {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: var(--text-primary);
  }
  &__submit {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 88px;
    margin-top: 40px;
    border: 0;
    border-radius: 999px;
    background: var(--accent);
    font-size: 30px;
    font-weight: 600;
    color: #111;
    &:disabled {
      opacity: 0.45;
    }
    &:active {
      opacity: 0.85;
    }
  }
}
</style>
