<template>
  <van-popup
    :show="show"
    position="bottom"
    round
    teleport="body"
    :style="{ height: '85%' }"
    @update:show="$emit('update:show', $event)"
  >
    <div class="swap-token">
      <header class="swap-token__head">
        <h3>{{ isEn ? 'Select token' : '选择代币' }}</h3>
        <button type="button" @click="close">{{ $t('common.close') }}</button>
      </header>
      <div class="swap-token__search">
        <input v-model="q" type="search" :placeholder="isEn ? 'Symbol or address' : '搜索符号或合约地址'" />
      </div>
      <div class="swap-token__chains">
        <button
          v-for="c in chains"
          :key="c || 'all'"
          type="button"
          class="swap-token__chip"
          :class="{ 'is-on': chainFilter === c }"
          @click="chainFilter = c"
        >
          {{ c ? chainLabel(c) : (isEn ? 'All' : '全部') }}
        </button>
      </div>
      <div class="swap-token__list">
        <button
          v-for="t in filtered"
          :key="tokenKey(t.chain, t.address)"
          type="button"
          class="swap-token__row"
          @click="pick(t)"
        >
          <img class="swap-token__logo" :src="t.logo_url || placeholder" alt="" @error="onLogoError" />
          <div class="swap-token__meta">
            <div class="swap-token__sym">
              {{ t.symbol }}
              <span class="swap-token__chain">{{ chainLabel(t.chain) }}</span>
            </div>
            <div class="swap-token__bal">{{ balanceText(t) }}</div>
          </div>
          <div class="swap-token__usd">{{ usdText(t) }}</div>
        </button>
        <div v-if="!filtered.length" class="swap-token__empty">{{ $t('common.noData') }}</div>
      </div>
    </div>
  </van-popup>
</template>

<script>
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import { chainLabel } from '@/utils/chain'
import { formatAmount, formatNumber } from '@/utils/format'
import { tokenKey } from '@/utils/swap'

export default {
  name: 'SwapTokenSheet',
  props: {
    show: { type: Boolean, default: false },
    tokens: { type: Array, default: () => [] }
  },
  emits: ['update:show', 'select'],
  data() {
    return { placeholder, q: '', chainFilter: '' }
  },
  computed: {
    isEn() {
      return this.$i18n.locale === 'en'
    },
    chains() {
      const set = []
      this.tokens.forEach((t) => {
        const c = String(t.chain || '').toLowerCase()
        if (c && !set.includes(c)) set.push(c)
      })
      return ['', ...set]
    },
    filtered() {
      const q = this.q.trim().toLowerCase()
      return this.tokens
        .filter((t) => {
          if (this.chainFilter && String(t.chain || '').toLowerCase() !== this.chainFilter) return false
          if (!q) return true
          return (
            String(t.symbol || '')
              .toLowerCase()
              .includes(q) ||
            String(t.address || '')
              .toLowerCase()
              .includes(q) ||
            String(t.name || '')
              .toLowerCase()
              .includes(q)
          )
        })
        .slice()
        .sort((a, b) => Number(b.usd_amount || 0) - Number(a.usd_amount || 0))
    }
  },
  watch: {
    show(v) {
      if (v) {
        this.q = ''
        this.chainFilter = ''
      }
    }
  },
  methods: {
    chainLabel,
    tokenKey,
    close() {
      this.$emit('update:show', false)
    },
    pick(t) {
      this.$emit('select', t)
      this.close()
    },
    balanceText(t) {
      return formatNumber(t.amount || '0', 6)
    },
    usdText(t) {
      return Number(t.usd_amount) > 0 ? formatAmount(t.usd_amount) : ''
    },
    onLogoError(e) {
      if (e.target.src !== placeholder) e.target.src = placeholder
    }
  }
}
</script>

<style lang="scss" scoped>
.swap-token {
  display: flex;
  flex-direction: column;
  height: 100%;
  color: var(--text-primary);
  &__head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 28px 32px 16px;
    h3 {
      font-size: 32px;
      font-weight: 600;
    }
    button {
      font-size: 26px;
      color: var(--text-secondary);
    }
  }
  &__search {
    padding: 0 32px 16px;
    input {
      width: 100%;
      height: 80px;
      padding: 0 24px;
      border-radius: 16px;
      background: var(--bg-elevated);
      font-size: 28px;
      color: var(--text-primary);
    }
  }
  &__chains {
    display: flex;
    gap: 12px;
    padding: 0 32px 16px;
    overflow-x: auto;
  }
  &__chip {
    flex: none;
    height: 56px;
    padding: 0 20px;
    border-radius: 28px;
    background: var(--bg-elevated);
    font-size: 24px;
    color: var(--text-secondary);
    &.is-on {
      color: var(--accent);
      background: rgba(3, 195, 118, 0.15);
    }
  }
  &__list {
    flex: 1;
    overflow: auto;
    padding: 0 16px 32px;
  }
  &__row {
    display: flex;
    align-items: center;
    gap: 16px;
    width: 100%;
    padding: 20px 16px;
    text-align: left;
  }
  &__logo {
    width: 64px;
    height: 64px;
    border-radius: 50%;
    object-fit: cover;
    background: var(--bg-elevated);
  }
  &__meta {
    flex: 1;
    min-width: 0;
  }
  &__sym {
    font-size: 28px;
    font-weight: 600;
  }
  &__chain {
    margin-left: 8px;
    font-size: 20px;
    font-weight: 400;
    color: var(--text-tertiary);
  }
  &__bal {
    margin-top: 4px;
    font-size: 22px;
    color: var(--text-tertiary);
  }
  &__usd {
    font-size: 26px;
    color: var(--text-secondary);
  }
  &__empty {
    padding: 80px 0;
    text-align: center;
    color: var(--text-tertiary);
  }
}
</style>
