<template>
  <div class="page-presets">
    <header class="page-presets__bar">
      <button class="page-presets__back" type="button" :aria-label="$t('common.back')" @click="goBack">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M15 18l-6-6 6-6" />
        </svg>
      </button>
      <h1 class="page-presets__title">{{ $t('profile.presetsTitle') }}</h1>
      <span class="page-presets__spacer" />
    </header>

    <section v-if="allowed" class="page-presets__body">
      <p class="page-presets__hint">{{ $t('profile.presetsHint') }}</p>
      <button class="page-presets__btn" type="button" @click="show = true">{{ $t('profile.openPresets') }}</button>
    </section>

    <trade-preset-sheet v-if="allowed" :show="show" :chain="chain" @update:show="show = $event" />
  </div>
</template>

<script>
import TradePresetSheet from '@/components/trade/TradePresetSheet.vue'
import { ensureLogin } from '@/utils/profileHub'

function readLastChain() {
  const keys = ['astracore_last_trade_token', 'trade_pair']
  for (let i = 0; i < keys.length; i += 1) {
    try {
      const raw = localStorage.getItem(keys[i])
      if (!raw) continue
      const parsed = JSON.parse(raw)
      if (typeof parsed === 'string' && parsed) return parsed
      if (parsed && parsed.chain) return String(parsed.chain)
    } catch (e) {
      // ignore malformed storage
    }
  }
  return 'bsc'
}

export default {
  name: 'TradePresets',
  components: { TradePresetSheet },
  data() {
    return {
      allowed: false,
      show: false,
      chain: 'bsc'
    }
  },
  created() {
    if (!ensureLogin(this.$router, '/profile/trade-presets', true)) return
    this.allowed = true
    this.chain = readLastChain()
  },
  mounted() {
    if (this.allowed) this.show = true
  },
  methods: {
    goBack() {
      if (window.history.length > 1) this.$router.back()
      else this.$router.replace('/')
    }
  }
}
</script>

<style lang="scss" scoped>
.page-presets {
  min-height: 100vh;
  background: var(--bg);
  color: var(--text-primary);

  &__bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 96px;
    padding: 0 24px;
    padding-top: var(--safe-top);
    box-sizing: content-box;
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
  &__body {
    padding: 48px 32px;
  }
  &__hint {
    font-size: 26px;
    line-height: 40px;
    color: var(--text-secondary);
  }
  &__btn {
    display: block;
    width: 100%;
    height: 88px;
    margin-top: 40px;
    border-radius: 44px;
    background: var(--accent);
    font-size: 28px;
    font-weight: 600;
    color: #111;
    &:active {
      background: var(--accent-pressed);
    }
  }
}
</style>
