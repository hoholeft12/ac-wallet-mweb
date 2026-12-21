<template>
  <van-pull-refresh v-model="refreshing" class="info-tab" pulling-text=" " loosing-text=" " loading-text=" " @refresh="$emit('refresh', () => { refreshing = false })">
    <div class="info-head">
      <img class="info-head__logo" :src="logo || placeholder" alt="" @error="onLogoError" />
      <div class="info-head__meta">
        <div class="info-head__symbol">{{ (token && token.symbol) || '--' }}</div>
        <div class="info-head__name">{{ (token && token.name) || '--' }}</div>
        <span v-if="protocolText" class="info-head__protocol">{{ protocolText }}</span>
      </div>
    </div>

    <div class="info-meta">
      <div class="info-meta__col" @click="copyAddr(address)">
        <div class="info-meta__label">{{ $t('trade.infoAddress') }}</div>
        <div class="info-meta__val">
          <span>{{ shortAddr }}</span>
          <img class="info-meta__copy" :src="copyIcon" alt="" />
        </div>
      </div>
      <div class="info-meta__col">
        <div class="info-meta__label">{{ $t('trade.infoCreatedAt') }}</div>
        <div class="info-meta__val">{{ createdText }}</div>
      </div>
    </div>

    <template v-if="descriptionText">
      <div class="info-section-title">{{ $t('trade.infoAiTitle') }}</div>
      <div class="info-ai">
        <p v-if="descExpanded || !aiOverflow" ref="aiText" class="info-ai__text">
          {{ descriptionText }}
          <span v-if="descExpanded" class="info-ai__toggle" @click="descExpanded = false">{{ $t('trade.collapse') }}</span>
        </p>
        <p v-else class="info-ai__text" @click="descExpanded = true">
          {{ aiPreview }}...<span class="info-ai__toggle">{{ $t('trade.expand') }}</span>
        </p>
        <p ref="aiMeasure" class="info-ai__text info-ai__measure" aria-hidden="true">{{ descriptionText }}</p>
      </div>
      <p class="info-ai__hint">{{ $t('trade.infoAiDisclaimer') }}</p>
    </template>

    <template v-if="socialLinks.length">
      <div class="info-section-title">{{ $t('trade.infoSocialTitle') }}</div>
      <div class="info-socials">
        <a
          v-for="s in socialLinks"
          :key="s.key"
          class="info-socials__icon"
          :href="s.url"
          target="_blank"
          rel="noopener noreferrer"
          :aria-label="s.label"
        >
          <img :src="s.icon" alt="" />
        </a>
      </div>
    </template>

    <div class="info-section-title">{{ $t('trade.infoTradeTitle') }}</div>
    <div class="win-chips">
      <button
        v-for="w in windowChips"
        :key="w.key"
        type="button"
        class="win-chip"
        :class="{ 'is-active': w.key === activeWindow }"
        @click="activeWindow = w.key"
      >
        <span class="win-chip__label">{{ w.label }}</span>
        <span class="win-chip__val" :class="w.trend">{{ w.change }}</span>
      </button>
    </div>

    <div class="ratio-block">
      <div class="ratio-block__title">{{ $t('trade.infoTotalVolume') }}&nbsp;&nbsp;{{ windowInfo.volume }}</div>
      <div class="ratio-bar">
        <i v-if="windowInfo.hasSplit" class="ratio-bar__buy" :style="{ width: windowInfo.buyVolRatio + '%' }" />
        <i v-if="windowInfo.hasSplit" class="ratio-bar__sell" />
        <i v-else class="ratio-bar__empty" />
      </div>
      <div class="ratio-block__foot">
        <span class="up">{{ $t('trade.infoBuy') }} {{ windowInfo.hasSplit ? windowInfo.buyVolume : '--' }}</span>
        <span class="down">{{ $t('trade.infoSell') }} {{ windowInfo.hasSplit ? windowInfo.sellVolume : '--' }}</span>
      </div>
    </div>

    <div class="ratio-block">
      <div class="ratio-block__title">{{ $t('trade.infoTradeCount') }}&nbsp;&nbsp;{{ windowInfo.txCount }}</div>
      <div class="ratio-bar">
        <i v-if="windowInfo.hasCountSplit" class="ratio-bar__buy" :style="{ width: windowInfo.buyCountRatio + '%' }" />
        <i v-if="windowInfo.hasCountSplit" class="ratio-bar__sell" />
        <i v-else class="ratio-bar__empty" />
      </div>
      <div class="ratio-block__foot">
        <span class="up">{{ $t('trade.infoBuy') }} {{ windowInfo.hasCountSplit ? windowInfo.buyCount : '--' }}</span>
        <span class="down">{{ $t('trade.infoSell') }} {{ windowInfo.hasCountSplit ? windowInfo.sellCount : '--' }}</span>
      </div>
    </div>

    <div class="info-section-title">{{ $t('trade.infoMarketTitle') }}</div>
    <div class="info-market">
      <div v-for="row in marketRows" :key="row.label" class="info-row" @click="row.copy && copyAddr(row.copy)">
        <span class="info-row__label" :class="{ 'is-under': row.underline }">{{ row.label }}</span>
        <span class="info-row__val">
          {{ row.value }}
          <img v-if="row.copy" class="info-meta__copy" :src="copyIcon" alt="" />
        </span>
      </div>
    </div>
  </van-pull-refresh>
</template>

<script>
import { showToast, PullRefresh } from 'vant'
import { fullDateTime } from './tokenActivity'
import copyIcon from '@/assets/images/token-detail/copy_dark.svg'
import infoX from '@/assets/images/token-detail/info_social_x_dark.svg'
import infoWeb from '@/assets/images/token-detail/info_social_web_dark.svg'
import infoTg from '@/assets/images/token-detail/info_social_tg_dark.svg'
import infoTiktok from '@/assets/images/token-detail/info_social_tiktok_dark.svg'
import infoIg from '@/assets/images/token-detail/info_social_ig_dark.svg'
import infoYt from '@/assets/images/token-detail/info_social_yt_dark.svg'
import infoDiscord from '@/assets/images/token-detail/social_discord.svg'
import { socialLinksOf } from '@/components/token/TokenDetailSheets.vue'
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import { copyText } from '@/utils/clipboard'
import { formatAmount, formatSignedPercent } from '@/utils/format'
import { windowSlot } from '@/utils/tokenRealtime'

const has = (v) => v !== null && v !== undefined && v !== ''
const formatCount = (v) => (has(v) ? formatAmount(v, { prefix: '' }) : '--')
const WINDOWS = [
  { key: '5m', label: '5M' },
  { key: '1h', label: '1H' },
  { key: '4h', label: '4H' },
  { key: '24h', label: '24H' }
]

function starAddr(addr) {
  const a = String(addr || '')
  if (a.length <= 10) return a || '--'
  return `${a.slice(0, 4)}***${a.slice(-4)}`
}

export default {
  name: 'TokenInfoPanel',
  components: { [PullRefresh.name]: PullRefresh },
  props: {
    token: { type: Object, default: () => ({}) },
    chain: { type: String, required: true },
    address: { type: String, required: true }
  },
  emits: ['refresh'],
  data() {
    return {
      copyIcon,
      placeholder,
      logoBroken: false,
      activeWindow: '24h',
      descExpanded: false,
      refreshing: false,
      aiOverflow: false,
      aiPreview: ''
    }
  },
  mounted() {
    this.measureAi()
  },
  updated() {
    this.measureAi()
  },
  computed: {
    logo() {
      return this.logoBroken ? '' : this.token && (this.token.logo || this.token.logo_url)
    },
    protocolText() {
      return String((this.token && this.token.protocol) || '').trim()
    },
    shortAddr() {
      return starAddr(this.address)
    },
    createdText() {
      const t = this.token || {}
      return fullDateTime(t.block_created_at || t.created_at || t.open_timestamp)
    },
    windowChips() {
      const windows = (this.token && this.token.windows) || {}
      return WINDOWS.map((item) => {
        const slot = windowSlot(windows, item.key)
        const raw =
          slot.price_change ?? (item.key === '24h' ? this.token && this.token.price_change_24h : undefined)
        const n = Number(String(raw ?? '').replace('%', ''))
        return {
          key: item.key,
          label: item.label,
          change: formatSignedPercent(raw),
          trend: !Number.isFinite(n) || n === 0 ? 'flat' : n > 0 ? 'up' : 'down'
        }
      })
    },
    windowInfo() {
      const windows = (this.token && this.token.windows) || {}
      const k = this.activeWindow
      const w = windowSlot(windows, k)
      const bv = Number(w.buy_volume || 0)
      const sv = Number(w.sell_volume || 0)
      const tv = has(w.volume) ? w.volume : k === '24h' ? this.token && this.token.volume_24h : undefined
      const hasSplit = bv > 0 || sv > 0
      const buyVolRatio = hasSplit ? Math.max(4, Math.min(96, (bv / (bv + sv)) * 100)) : 50

      const bc = Number(w.buy_count || 0)
      const sc = Number(w.sell_count || 0)
      const tc = Number(w.tx_count || 0) || bc + sc
      const hasCountSplit = bc > 0 || sc > 0
      const buyCountRatio = hasCountSplit ? Math.max(4, Math.min(96, (bc / (bc + sc)) * 100)) : 50

      return {
        volume: has(tv) ? formatAmount(tv) : '--',
        buyVolume: formatAmount(bv),
        sellVolume: formatAmount(sv),
        hasSplit,
        buyVolRatio,
        txCount: tc > 0 ? formatCount(tc) : '--',
        buyCount: formatCount(bc),
        sellCount: formatCount(sc),
        hasCountSplit,
        buyCountRatio
      }
    },
    marketRows() {
      const t = this.token || {}
      const circulating = t.circulating_supply ?? t.total_supply
      const maxSupply = t.max_supply ?? t.total_supply
      const fdv = t.fdv ?? t.market_cap
      const rows = [
        { label: this.$t('trade.infoLiquidity'), value: has(t.liquidity) ? formatAmount(t.liquidity) : '--' },
        { label: this.$t('trade.infoHolders'), value: has(t.holder_count) ? formatCount(t.holder_count) : '--' },
        { label: this.$t('trade.mcap'), value: has(t.market_cap) ? formatAmount(t.market_cap) : '--' },
        { label: this.$t('trade.infoFdv'), value: has(fdv) ? formatAmount(fdv) : '--', underline: true },
        {
          label: this.$t('trade.infoCreator'),
          value: t.creator_address || t.deployer_address ? starAddr(t.creator_address || t.deployer_address) : '--',
          copy: t.creator_address || t.deployer_address || ''
        },
        {
          label: this.$t('trade.infoCirculating'),
          value: has(circulating) ? formatAmount(circulating, { prefix: '' }) : '--'
        },
        {
          label: this.$t('trade.infoMaxSupply'),
          value: has(maxSupply) ? formatAmount(maxSupply, { prefix: '' }) : '--'
        }
      ]
      return rows
    },
    descriptionText() {
      const t = this.token || {}
      const zh = String(t.rsample_background || '').trim()
      const en = String(t.rsample_background_en || '').trim()
      if (this.$i18n.locale === 'en') {
        if (en) return en
        if (zh) return zh
      } else {
        if (zh) return zh
        if (en) return en
      }
      return String(t.description || '').trim()
    },
    socialLinks() {
      const icons = { x: infoX, web: infoWeb, telegram: infoTg, tiktok: infoTiktok, instagram: infoIg, youtube: infoYt, discord: infoDiscord }
      return socialLinksOf(this.token).map((link) => ({ key: link.name, label: link.name, url: link.url, icon: icons[link.name] }))
    }
  },
  watch: {
    address() {
      this.logoBroken = false
      this.descExpanded = false
    }
  },
  methods: {
    measureAi() {
      const el = this.$refs.aiMeasure
      if (!el || this.descExpanded) return
      const lineHeight = parseFloat(getComputedStyle(el).lineHeight) || 32
      const maxHeight = lineHeight * 3 + 1
      const overflow = el.scrollHeight > maxHeight
      let preview = this.descriptionText
      if (overflow) {
        const label = this.$t('trade.expand')
        let end = preview.length
        while (end > 0) {
          el.textContent = `${preview.slice(0, end)}...${label}`
          if (el.scrollHeight <= maxHeight) break
          end -= 1
        }
        preview = preview.slice(0, end).replace(/\s+$/, '')
        el.textContent = this.descriptionText
      }
      if (overflow !== this.aiOverflow) this.aiOverflow = overflow
      if (preview !== this.aiPreview) this.aiPreview = preview
    },
    onLogoError() {
      this.logoBroken = true
    },
    async copyAddr(val) {
      if (!val) return
      const ok = await copyText(val)
      if (ok) showToast(this.$t('common.copied'))
    }
  }
}
</script>

<style lang="scss" scoped>
.info-tab {
  padding: 32px 0 48px;
}

.info-head {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 0 32px;
  &__logo {
    width: 96px;
    height: 96px;
    border-radius: 50%;
    object-fit: cover;
    background: var(--bg-card);
    flex-shrink: 0;
  }
  &__meta {
    min-width: 0;
    flex: 1;
  }
  &__symbol {
    font-size: 32px;
    font-weight: 600;
    color: var(--text-primary);
    line-height: 42px;
  }
  &__name {
    margin-top: 8px;
    font-size: 24px;
    line-height: 32px;
    color: var(--text-tertiary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__protocol {
    display: inline-block;
    margin-top: 12px;
    padding: 4px 12px;
    border-radius: 8px;
    background: rgba(3, 195, 118, 0.1);
    color: var(--accent);
    font-size: 20px;
    font-weight: 500;
  }
}

.info-meta {
  display: flex;
  gap: 80px;
  padding: 32px 32px 0;
  &__col {
    flex: 1;
    min-width: 0;
    cursor: pointer;
  }
  &__label {
    font-size: 24px;
    line-height: 32px;
    color: var(--text-tertiary);
  }
  &__val {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 16px;
    font-size: 24px;
    line-height: 32px;
    color: var(--text-primary);
  }
  &__copy {
    width: 28px;
    height: 28px;
    opacity: 0.72;
    flex-shrink: 0;
  }
}

.info-section-title {
  height: 72px;
  padding: 8px 32px;
  display: flex;
  align-items: center;
  margin-top: 24px;
  font-size: 28px;
  font-weight: 500;
  color: var(--text-primary);
}

.info-ai {
  position: relative;
  margin: 0 32px;
  padding: 32px;
  border-radius: 24px;
  background: var(--bg-card);
  &__text {
    margin: 0;
    font-size: 24px;
    line-height: 32px;
    color: var(--text-primary);
    &.is-clamped {
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
  }
  &__toggle {
    display: inline;
    margin-left: 4px;
    font-size: 24px;
    color: var(--accent);
    cursor: pointer;
  }
  &__measure {
    position: absolute;
    left: 0;
    right: 0;
    visibility: hidden;
    pointer-events: none;
  }
  &__hint {
    margin: 12px 32px 0;
    font-size: 20px;
    line-height: 28px;
    color: var(--text-tertiary);
  }
}

.info-socials {
  display: flex;
  gap: 16px;
  padding: 4px 32px;
  &__icon {
    width: 48px;
    height: 48px;
    display: flex;
    align-items: center;
    justify-content: center;
    text-decoration: none;
    img {
      width: 48px;
      height: 48px;
      display: block;
    }
  }
}

.win-chips {
  display: flex;
  gap: 16px;
  padding: 0 32px;
}

.win-chip {
  flex: 1;
  padding: 24px 8px;
  border-radius: 32px;
  background: var(--bg-card);
  border: 2px solid transparent;
  text-align: center;
  cursor: pointer;
  &.is-active {
    border-color: var(--text-primary);
  }
  &__label {
    display: block;
    font-size: 24px;
    line-height: 32px;
    color: var(--text-primary);
  }
  &__val {
    display: block;
    margin-top: 8px;
    font-size: 24px;
    line-height: 32px;
    font-variant-numeric: tabular-nums;
    &.up {
      color: var(--accent);
    }
    &.down {
      color: var(--down);
    }
    &.flat {
      color: var(--text-tertiary);
    }
  }
}

.ratio-block {
  padding: 40px 32px;
  &__title {
    font-size: 24px;
    line-height: 32px;
    color: var(--text-primary);
  }
  &__foot {
    display: flex;
    justify-content: space-between;
    margin-top: 24px;
    font-size: 24px;
    line-height: 32px;
    font-variant-numeric: tabular-nums;
    .up {
      color: var(--accent);
    }
    .down {
      color: var(--down);
    }
  }
}

.ratio-bar {
  display: flex;
  height: 12px;
  gap: 4px;
  margin-top: 24px;
  &__buy {
    background: var(--accent);
    border-radius: 2px 0 0 2px;
    clip-path: polygon(0 0, 100% 0, calc(100% - 4px) 100%, 0 100%);
  }
  &__sell {
    flex: 1;
    background: var(--down);
    border-radius: 0 2px 2px 0;
    clip-path: polygon(4px 0, 100% 0, 100% 100%, 0 100%);
  }
  &__empty {
    flex: 1;
    background: var(--bg-elevated, var(--bg-card));
    border-radius: 2px;
  }
}

.info-market {
  padding: 0 32px;
}

.info-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 0 32px;
  font-size: 24px;
  line-height: 32px;
  &__label {
    color: var(--text-tertiary);
    &.is-under {
      text-decoration: underline;
      text-underline-offset: 4px;
    }
  }
  &__val {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--text-primary);
    font-variant-numeric: tabular-nums;
  }
}
</style>
