<template>
  <van-popup
    :show="show"
    position="bottom"
    round
    teleport="body"
    class="preset-sheet"
    @update:show="$emit('update:show', $event)"
    @open="onOpen"
  >
    <i class="preset-sheet__handle" />
    <header class="preset-sheet__head">
      <div class="preset-sheet__heading">
        <span class="preset-sheet__title">{{ $t('trade.presetTitle') }}</span>
        <span class="preset-sheet__sub">{{ presetCaption }}</span>
      </div>
      <span class="preset-sheet__close" @click="close">
        <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </span>
    </header>

    <section class="preset-sheet__section">
      <div class="preset-sheet__label-row">
        <span class="preset-sheet__label">{{ $t('trade.presetSlippage') }}</span>
        <span class="preset-sheet__value">{{ effectiveSlippage }}%</span>
      </div>
      <p class="preset-sheet__hint">{{ $t('trade.presetSlippageHint') }}</p>
      <div class="preset-sheet__chips">
        <span
          v-for="v in slippageOptions"
          :key="v"
          class="preset-sheet__chip"
          :class="{ 'is-active': !customSlippage && slippage === v }"
          @click="selectSlippage(v)"
        >
          {{ v }}%
        </span>
      </div>
      <div class="preset-sheet__custom">
        <input
          :value="customSlippage"
          class="preset-sheet__input"
          type="text"
          inputmode="decimal"
          :placeholder="$t('trade.presetSlippageCustom')"
          @input="onCustomSlippage"
        />
        <span class="preset-sheet__unit">%</span>
      </div>
    </section>

    <section class="preset-sheet__row">
      <div class="preset-sheet__copy">
        <span class="preset-sheet__label">{{ $t('trade.presetMev') }}</span>
        <p class="preset-sheet__hint">{{ $t('trade.presetMevHint') }}</p>
      </div>
      <van-switch v-model="mev" size="24px" active-color="#03C376" inactive-color="#333333" />
    </section>

    <section class="preset-sheet__section">
      <div class="preset-sheet__label">{{ $t('trade.presetPriority') }}</div>
      <p class="preset-sheet__hint">{{ $t('trade.presetPriorityHint') }}</p>
      <div class="preset-sheet__chips">
        <span
          v-for="p in priorityOptions"
          :key="p.value"
          class="preset-sheet__chip"
          :class="{ 'is-active': priorityFee === p.value }"
          @click="priorityFee = p.value"
        >
          {{ p.label }}
        </span>
      </div>
    </section>

    <button class="preset-sheet__save" :disabled="saving" @click="save">
      <van-loading v-if="saving" size="18" color="#111" />
      <template v-else>{{ $t('trade.presetSave') }}</template>
    </button>
  </van-popup>
</template>

<script>
import { Switch, showToast } from 'vant'
import { getTradeSettings, patchTradeSetting, updateTradeSetting, ORDER_TYPE } from '@/api/trade'
import { getToken } from '@/utils/request'
import { loadWallets, walletFor } from '@/utils/trade'

const STORAGE_KEY = 'ac_trade_preset'
const SLIPPAGE_OPTIONS = [0.5, 1, 3, 5]

const readLocalPreset = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
    if (!raw || typeof raw !== 'object') return null
    return {
      slippage: Number(raw.slippage) > 0 ? Number(raw.slippage) : 1,
      mev: Boolean(raw.mev),
      priorityFee: [0, 1, 2].includes(Number(raw.priorityFee)) ? Number(raw.priorityFee) : 0
    }
  } catch (e) {
    return null
  }
}

const writeLocalPreset = (preset) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preset))
  } catch (e) {
    // ignore storage errors
  }
}

export default {
  name: 'TradePresetSheet',
  components: { [Switch.name]: Switch },
  props: {
    show: { type: Boolean, default: false },
    chain: { type: String, default: 'bsc' },
    address: { type: String, default: '' }
  },
  emits: ['update:show', 'saved'],
  data() {
    return {
      slippageOptions: SLIPPAGE_OPTIONS,
      slippage: 1,
      customSlippage: '',
      mev: false,
      priorityFee: 0,
      settingId: '',
      settingName: 'P1',
      settingSlots: ['0.1', '0.2', '0.5', '1'],
      saving: false
    }
  },
  computed: {
    priorityOptions() {
      const isEn = this.$i18n.locale === 'en'
      return [
        { value: 0, label: isEn ? 'Standard' : '标准' },
        { value: 1, label: isEn ? 'Fast' : '快速' },
        { value: 2, label: isEn ? 'Turbo' : '极速' }
      ]
    },
    presetCaption() {
      const name = this.settingName || 'P1'
      const chain = String(this.chain || '').trim()
      return chain ? `${name} · ${chain.toUpperCase()}` : name
    },
    effectiveSlippage() {
      const v = this.customSlippage !== '' ? Number(this.customSlippage) : this.slippage
      if (!(v > 0)) return 1
      return Math.min(50, Math.max(0.1, v))
    }
  },
  methods: {
    close() {
      this.$emit('update:show', false)
    },
    applyValues({ slippage, mev, priorityFee }) {
      const s = Number(slippage) > 0 ? Number(slippage) : 1
      if (SLIPPAGE_OPTIONS.includes(s)) {
        this.slippage = s
        this.customSlippage = ''
      } else {
        this.slippage = s
        this.customSlippage = String(s)
      }
      this.mev = Boolean(mev)
      this.priorityFee = [0, 1, 2].includes(Number(priorityFee)) ? Number(priorityFee) : 0
    },
    async onOpen() {
      const local = readLocalPreset()
      if (local) this.applyValues(local)
      this.settingId = ''
      if (!getToken()) return
      try {
        const walletAddr = this.address || walletFor(await loadWallets(), this.chain)
        const params = { offset: 0, limit: 20 }
        if (walletAddr) params.address = walletAddr
        const res = await getTradeSettings(params, { silent: true })
        const list = (res && res.ok && res.data && res.data.list) || []
        const item =
          list.find((it) => it && String(it.chain || '').toLowerCase() === String(this.chain || '').toLowerCase()) ||
          list[0]
        if (item) {
          this.settingId = item.id || ''
          this.settingName = item.name || 'P1'
          if (Array.isArray(item.slots) && item.slots.length) this.settingSlots = item.slots.map((s) => String(s))
          const s = Number(item.slippage_bps) > 0 ? Number(item.slippage_bps) / 100 : this.slippage
          const pf = Number(item.priority_fee)
          this.applyValues({
            slippage: s,
            mev: Boolean(item.mev),
            priorityFee: [0, 1, 2].includes(pf) ? pf : 0
          })
        }
      } catch (e) {
        // fall back to local preset
      }
    },
    selectSlippage(val) {
      this.slippage = val
      this.customSlippage = ''
    },
    onCustomSlippage(e) {
      let v = String(e.target.value || '').replace(/[^\d.]/g, '')
      const parts = v.split('.')
      if (parts.length > 2) v = `${parts[0]}.${parts.slice(1).join('')}`
      if (e.target.value !== v) e.target.value = v
      this.customSlippage = v
    },
    async save() {
      const payload = {
        slippage: this.effectiveSlippage,
        mev: this.mev,
        priorityFee: this.priorityFee
      }
      writeLocalPreset(payload)

      if (getToken()) {
        this.saving = true
        try {
          const body = {
            name: this.settingName || 'P1',
            slippage_bps: Math.round(payload.slippage * 100),
            auto_slippage_bps: false,
            mev: payload.mev,
            priority_fee: payload.priorityFee,
            slots: this.settingSlots && this.settingSlots.length ? this.settingSlots : ['0.1', '0.2', '0.5', '1']
          }
          if (this.settingId) {
            await patchTradeSetting(this.settingId, body, { silent: true })
          } else {
            const walletAddr = this.address || walletFor(await loadWallets(), this.chain)
            if (walletAddr) {
              await updateTradeSetting(
                this.chain || 'bsc',
                walletAddr,
                { ...body, trade_type: ORDER_TYPE.BUY_MARKET },
                { silent: true }
              )
            }
          }
        } catch (e) {
          // local preset is already persisted
        } finally {
          this.saving = false
        }
      }

      showToast(this.$t('trade.presetSaved'))
      this.$emit('saved', {
        ...payload,
        slippage_bps: Math.round(payload.slippage * 100),
        name: this.settingName || 'P1',
        autoSlippage: false,
        slots: this.settingSlots
      })
      this.close()
    }
  }
}
</script>

<style lang="scss" scoped>
.preset-sheet {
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
    align-items: flex-start;
    justify-content: space-between;
  }
  &__heading {
    min-width: 0;
  }
  &__title {
    display: block;
    font-size: 32px;
    font-weight: 600;
    color: var(--text-primary);
  }
  &__sub {
    display: block;
    margin-top: 6px;
    font-size: 22px;
    color: var(--text-tertiary);
  }
  &__label-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }
  &__value {
    font-size: 26px;
    font-weight: 600;
    color: var(--accent);
    font-variant-numeric: tabular-nums;
  }
  &__hint {
    margin: 8px 0 0;
    font-size: 22px;
    line-height: 1.4;
    color: var(--text-tertiary);
  }
  &__copy {
    min-width: 0;
    padding-right: 24px;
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
  &__section {
    margin-top: 28px;
  }
  &__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 28px;
    padding: 20px 24px;
    border-radius: 16px;
    background: var(--bg-elevated);
  }
  &__label {
    font-size: 26px;
    font-weight: 500;
    color: var(--text-primary);
  }
  &__chips {
    display: flex;
    gap: 16px;
    margin-top: 16px;
  }
  &__chip {
    flex: 1;
    height: 68px;
    border: 2px solid transparent;
    border-radius: 12px;
    background: var(--bg-elevated);
    box-sizing: border-box;
    font-size: 24px;
    line-height: 64px;
    text-align: center;
    color: var(--text-secondary);
    &.is-active {
      border-color: var(--accent);
      background: rgba(3, 195, 118, 0.12);
      color: var(--accent);
      font-weight: 500;
    }
  }
  &__custom {
    display: flex;
    align-items: center;
    height: 76px;
    margin-top: 16px;
    padding: 0 24px;
    border-radius: 14px;
    background: var(--bg-elevated);
  }
  &__input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: transparent;
    font-size: 26px;
    color: var(--text-primary);
    caret-color: var(--accent);
    &::placeholder {
      color: var(--text-tertiary);
    }
  }
  &__unit {
    margin-left: 8px;
    font-size: 24px;
    color: var(--text-secondary);
  }
  &__save {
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
      opacity: 0.6;
    }
    &:active {
      opacity: 0.85;
    }
  }
}
</style>
