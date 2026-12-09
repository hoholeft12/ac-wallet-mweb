<template>
  <section class="scan-strip">
    <div class="scan-card" @click="$emit('scan')">
      <div class="scan-card__head">
        <span class="scan-card__title">{{ $t('home.scanTitle') }}</span>
        <span class="scan-card__badge">{{ createdText }}</span>
      </div>
      <div class="scan-card__change" :class="trendClass(maxChange)">{{ percentText(maxChange) }}</div>
      <div class="scan-card__foot">
        <div class="scan-card__stack">
          <img
            v-for="(logo, i) in stackLogos"
            :key="i"
            class="scan-card__stack-img"
            :style="{ zIndex: 3 - i }"
            :src="logo || placeholder"
            alt=""
            @error="onLogoError"
          />
        </div>
        <svg class="scan-card__chevron" viewBox="0 0 16 16" fill="none">
          <path d="M6 3.5 10.5 8 6 12.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </div>
    </div>

    <template v-for="(token, i) in topTokens" :key="token ? `${token.chain}:${token.address}` : `sk${i}`">
      <div v-if="token" class="scan-card" @click="$emit('token', token)">
        <div class="scan-card__head">
          <span class="scan-card__title">{{ token.symbol || '--' }}</span>
          <span class="scan-card__rank">#{{ i + 1 }}</span>
        </div>
        <div class="scan-card__change" :class="trendClass(token.price_change_24h)">
          {{ percentText(token.price_change_24h) }}
        </div>
        <div class="scan-card__foot">
          <div class="scan-card__token">
            <img class="scan-card__token-logo" :src="tokenLogo(token) || placeholder" alt="" @error="onLogoError" />
            <img v-if="chainIcon(token.chain)" class="scan-card__token-chain" :src="chainIcon(token.chain)" alt="" />
          </div>
          <span class="scan-card__chain-name">{{ chainLabel(token.chain) }}</span>
        </div>
      </div>
      <div v-else-if="summary" class="scan-card" @click="$emit('scan')">
        <div class="scan-card__head">
          <span class="scan-card__title">--</span>
          <span class="scan-card__rank">#{{ i + 1 }}</span>
        </div>
        <div class="scan-card__change is-flat">--</div>
      </div>
      <div v-else class="scan-card scan-card--skeleton">
        <i class="scan-card__sk scan-card__sk--title" />
        <i class="scan-card__sk scan-card__sk--change" />
        <i class="scan-card__sk scan-card__sk--avatar" />
      </div>
    </template>
  </section>
</template>

<script>
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import { formatAmount, formatNumber, formatPercent } from '@/utils/format'
import { chainIcon, chainLabel } from '@/utils/chain'

const isBlank = (v) => v === null || v === undefined || String(v).trim() === ''

export default {
  name: 'HomeScanCards',
  props: {
    /** GET /board/meme/summary payload: { created_count_24h, max_price_change_24h, top[] } */
    summary: { type: Object, default: null }
  },
  emits: ['scan', 'token'],
  data() {
    return { placeholder }
  },
  computed: {
    top() {
      const top = this.summary && this.summary.top
      return Array.isArray(top) ? top.filter(Boolean) : []
    },
    stackLogos() {
      return [0, 1, 2].map((i) => (this.top[i] && this.tokenLogo(this.top[i])) || '')
    },
    /** Cards 2 & 3: top #1 / #2 meme tokens; null slots render a skeleton (loading) or an empty card. */
    topTokens() {
      return [0, 1].map((i) => {
        const t = this.top[i]
        return t && t.chain && t.address ? t : null
      })
    },
    createdText() {
      const v = this.summary && this.summary.created_count_24h
      if (isBlank(v)) return '--'
      const n = Number(v)
      if (isNaN(n)) return String(v)
      return n >= 100000 ? formatAmount(n, { prefix: '', digits: 1 }) : formatNumber(n, 0)
    },
    maxChange() {
      return this.summary ? this.summary.max_price_change_24h : null
    }
  },
  methods: {
    chainIcon,
    chainLabel,
    tokenLogo(token) {
      return token.logo_thumb || token.logo_url || ''
    },
    /** Compact percent so huge pumps fit: 16712.3 -> +16.7K% */
    percentText(v) {
      return isBlank(v) ? '--' : formatPercent(v)
    },
    trendClass(v) {
      if (isBlank(v) || isNaN(Number(v)) || Number(v) === 0) return 'is-flat'
      return Number(v) > 0 ? 'is-up' : 'is-down'
    },
    onLogoError(e) {
      if (e.target.src !== placeholder) e.target.src = placeholder
    }
  }
}
</script>

<style lang="scss" scoped>
.scan-strip {
  display: flex;
  gap: 16px;
  padding: 0 32px;
}

.scan-card {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  height: 172px;
  padding: 20px;
  border-radius: 20px;
  background: var(--bg-card);
  overflow: hidden;

  &:active {
    background: var(--bg-elevated);
  }

  &__head {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
  &__title {
    min-width: 0;
    overflow: hidden;
    font-size: 28px;
    font-weight: 600;
    line-height: 40px;
    color: var(--text-primary);
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  &__badge,
  &__rank {
    flex-shrink: 0;
    max-width: 50%;
    height: 32px;
    padding: 0 8px;
    overflow: hidden;
    border-radius: 6px;
    font-size: 20px;
    font-weight: 500;
    line-height: 32px;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  &__badge {
    background: rgba(3, 195, 118, 0.14);
    color: var(--up);
  }
  &__rank {
    margin-left: auto;
    background: var(--bg-disable);
    color: var(--text-secondary);
  }

  &__change {
    margin-top: 8px;
    overflow: hidden;
    font-size: 28px;
    font-weight: 600;
    line-height: 40px;
    white-space: nowrap;
    text-overflow: ellipsis;
    &.is-up {
      color: var(--up);
    }
    &.is-down {
      color: var(--down);
    }
    &.is-flat {
      color: var(--text-tertiary);
    }
  }

  &__foot {
    display: flex;
    align-items: center;
    margin-top: auto;
    min-width: 0;
  }

  &__stack {
    display: flex;
    flex: 1;
    min-width: 0;
  }
  &__stack-img {
    position: relative;
    flex-shrink: 0;
    width: 40px;
    height: 40px;
    border: 2px solid var(--bg-card);
    border-radius: 50%;
    background: var(--bg-disable);
    object-fit: cover;
    & + & {
      margin-left: -12px;
    }
  }
  &__chevron {
    flex-shrink: 0;
    width: 28px;
    height: 28px;
    color: var(--text-tertiary);
  }

  &__token {
    position: relative;
    flex-shrink: 0;
    width: 44px;
    height: 40px;
  }
  &__token-logo {
    display: block;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: var(--bg-disable);
    object-fit: cover;
  }
  &__token-chain {
    position: absolute;
    right: 0;
    bottom: -2px;
    width: 20px;
    height: 20px;
    border: 1px solid var(--bg-card);
    border-radius: 50%;
    background: var(--bg-card);
  }
  &__chain-name {
    min-width: 0;
    margin-left: 10px;
    overflow: hidden;
    font-size: 22px;
    line-height: 32px;
    color: var(--text-tertiary);
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &--skeleton {
    pointer-events: none;
  }
  &__sk {
    display: block;
    border-radius: 8px;
    background: var(--bg-disable);
    animation: scan-pulse 0.9s ease-in-out infinite alternate;
    &--title {
      width: 70%;
      height: 28px;
      margin-top: 6px;
    }
    &--change {
      width: 55%;
      height: 26px;
      margin-top: 18px;
    }
    &--avatar {
      width: 40px;
      height: 40px;
      margin-top: auto;
      border-radius: 50%;
    }
  }
}

@keyframes scan-pulse {
  from { opacity: 0.45; }
  to { opacity: 1; }
}
</style>
