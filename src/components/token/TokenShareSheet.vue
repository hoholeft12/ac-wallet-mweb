<template>
  <van-popup
    :show="show"
    position="bottom"
    round
    teleport="body"
    class="share-sheet"
    @update:show="$emit('update:show', $event)"
  >
    <div class="share-sheet__handle"><i /></div>

    <div class="share-sheet__card-wrap">
      <div class="share-card">
        <div class="share-card__glow" :class="changePositive ? 'is-up' : 'is-down'" />
        <img class="share-card__brand" :src="brandMark" alt="AstraCore" />

        <div class="share-card__body">
          <div class="share-card__head">
            <div class="share-card__avatar">
              <img class="share-card__logo" :src="logo || placeholder" alt="" @error="onLogoError" />
              <img v-if="chainLogo" class="share-card__chain" :src="chainLogo" alt="" />
            </div>
            <div class="share-card__ident">
              <div class="share-card__symbol">{{ (detail && detail.symbol) || '--' }}</div>
              <div class="share-card__addr">{{ shortAddr }}</div>
            </div>
          </div>

          <div class="share-card__change-label">{{ isEn ? '24h Change' : '24H 涨跌幅' }}</div>
          <div class="share-card__change-val" :class="changePositive ? 'up' : 'down'">{{ changeText }}</div>
          <div class="share-card__mcap">
            <span>{{ isEn ? 'Market Cap' : '市值' }}</span>
            <b>{{ mcapText }}</b>
          </div>

          <div class="share-card__grid">
            <div class="share-card__stat">
              <span class="share-card__stat-label">{{ isEn ? 'Liquidity' : '流动性' }}</span>
              <span class="share-card__stat-val">{{ liquidityText }}</span>
            </div>
            <div class="share-card__stat">
              <span class="share-card__stat-label">{{ isEn ? 'Price' : '价格' }}</span>
              <span class="share-card__stat-val">{{ priceText }}</span>
            </div>
            <div class="share-card__stat">
              <span class="share-card__stat-label">{{ isEn ? 'Holders' : '持有人数' }}</span>
              <span class="share-card__stat-val">{{ holdersText }}</span>
            </div>
            <div class="share-card__stat">
              <span class="share-card__stat-label">{{ isEn ? '24h Volume' : '24H 成交额' }}</span>
              <span class="share-card__stat-val">{{ volumeText }}</span>
            </div>
          </div>

          <svg v-if="sparkPath" class="share-card__spark" viewBox="0 0 220 56" preserveAspectRatio="none">
            <defs>
              <linearGradient :id="gradId" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" :stop-color="changeColor" stop-opacity="0.32" />
                <stop offset="100%" :stop-color="changeColor" stop-opacity="0" />
              </linearGradient>
            </defs>
            <path :d="sparkAreaPath" :fill="`url(#${gradId})`" />
            <path :d="sparkPath" fill="none" :stroke="changeColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </div>

        <div class="share-card__footer">
          <div class="share-card__footer-text">
            <div class="share-card__footer-brand">AstraCore</div>
            <div class="share-card__footer-sub">{{ isEn ? 'Scan to trade on AstraCore' : '扫码立即在 AstraCore 交易' }}</div>
          </div>
          <div class="share-card__qr">
            <img v-if="qrDataUrl" :src="qrDataUrl" alt="QR" />
          </div>
        </div>
      </div>
    </div>

    <div class="share-sheet__actions">
      <button class="share-sheet__act" type="button" :disabled="busy" @click="savePoster">
        <span class="share-sheet__act-ball">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 3v12m0 0l-4-4m4 4l4-4" />
            <path d="M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" />
          </svg>
        </span>
        <span>{{ isEn ? 'Save' : '保存图片' }}</span>
      </button>

      <button class="share-sheet__act" type="button" :disabled="busy" @click="copyLink">
        <span class="share-sheet__act-ball">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71" />
            <path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" />
          </svg>
        </span>
        <span>{{ isEn ? 'Copy Link' : '复制链接' }}</span>
      </button>

      <button class="share-sheet__act" type="button" :disabled="busy" @click="shareX">
        <span class="share-sheet__act-ball">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
        </span>
        <span>X</span>
      </button>

      <button class="share-sheet__act" type="button" :disabled="busy" @click="shareTelegram">
        <span class="share-sheet__act-ball">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M21.2 4.3L2.8 11.4c-1.2.5-1.2 1.2-.2 1.5l4.7 1.5 10.9-6.9c.5-.3 1-.1.6.2L10 15.7l-.4 4.8c.5 0 .8-.2 1.1-.5l2.6-2.5 5.3 3.9c1 .5 1.7.3 1.9-.9l3.4-16c.3-1.4-.5-2-1.7-1.2z" />
          </svg>
        </span>
        <span>Telegram</span>
      </button>

      <button class="share-sheet__act" type="button" :disabled="busy" @click="shareMore">
        <span class="share-sheet__act-ball">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <circle cx="5" cy="12" r="2" />
            <circle cx="12" cy="12" r="2" />
            <circle cx="19" cy="12" r="2" />
          </svg>
        </span>
        <span>{{ isEn ? 'More' : '更多' }}</span>
      </button>
    </div>
  </van-popup>
</template>

<script>
import { showToast } from 'vant'
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import brandMark from '@/assets/images/auth/brand_mark.svg'
import { chainIcon } from '@/utils/chain'
import { copyText } from '@/utils/clipboard'
import { formatAmount, formatNumber, formatPrice, formatSignedPercent } from '@/utils/format'
import { generateQrDataUrl } from '@/utils/qrcode'

export default {
  name: 'TokenShareSheet',
  props: {
    show: { type: Boolean, default: false },
    detail: { type: Object, default: null },
    chain: { type: String, default: '' },
    address: { type: String, default: '' },
    livePrice: { type: [String, Number], default: '' },
    change24h: { type: [String, Number], default: '' },
    holderCount: { type: [String, Number], default: '' },
    sparkline: { type: Array, default: () => [] },
    shareUrl: { type: String, default: '' }
  },
  emits: ['update:show'],
  data() {
    return {
      placeholder,
      brandMark,
      busy: false,
      gradId: `sparkGrad_${Math.random().toString(36).slice(2, 8)}`
    }
  },
  computed: {
    isEn() {
      return this.$i18n.locale === 'en'
    },
    logo() {
      return (this.detail && (this.detail.logo_thumb || this.detail.logo_url)) || ''
    },
    chainLogo() {
      return chainIcon(this.chain)
    },
    shortAddr() {
      const a = this.address || ''
      if (a.length <= 10) return a || '--'
      return `${a.slice(0, 4)}***${a.slice(-4)}`
    },
    price() {
      return this.livePrice || (this.detail && this.detail.last_price_usd) || ''
    },
    priceText() {
      return formatPrice(this.price)
    },
    changeRaw() {
      return String(this.change24h == null ? '' : this.change24h).replace(/%/g, '').trim()
    },
    changePositive() {
      return !this.changeRaw || !this.changeRaw.startsWith('-')
    },
    changeColor() {
      return this.changePositive ? '#03C376' : '#FA5151'
    },
    changeText() {
      return this.changeRaw ? formatSignedPercent(this.changeRaw) : '--'
    },
    mcapText() {
      const d = this.detail || {}
      const supply = Number(d.circulating_supply)
      const val = this.livePrice && supply > 0 ? supply * Number(this.livePrice) : d.market_cap
      return formatAmount(val)
    },
    liquidityText() {
      return formatAmount(this.detail && this.detail.liquidity)
    },
    holdersText() {
      const n = Number(this.holderCount)
      return n > 0 ? formatNumber(n, 0) : '--'
    },
    volumeText() {
      const d = this.detail || {}
      const w24 = (d.windows && d.windows['24h']) || {}
      return formatAmount(d.volume_24h != null && d.volume_24h !== '' ? d.volume_24h : w24.volume)
    },
    targetUrl() {
      return this.shareUrl || (typeof window !== 'undefined' ? window.location.href : 'https://dex.astracorewallet.app')
    },
    qrDataUrl() {
      if (!this.show) return ''
      try {
        return generateQrDataUrl(this.targetUrl, { size: 120, margin: 1 })
      } catch (e) {
        return ''
      }
    },
    sparkPoints() {
      const vals = (this.sparkline || []).map(Number).filter((v) => Number.isFinite(v) && v > 0)
      if (vals.length < 2) return []
      const min = Math.min(...vals)
      const max = Math.max(...vals)
      const span = max - min || 1
      const w = 220
      const h = 48
      return vals.map((v, i) => ({
        x: (i / (vals.length - 1)) * w,
        y: 4 + (1 - (v - min) / span) * h
      }))
    },
    sparkPath() {
      const pts = this.sparkPoints
      if (pts.length < 2) return ''
      return pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
    },
    sparkAreaPath() {
      const pts = this.sparkPoints
      if (pts.length < 2) return ''
      const last = pts[pts.length - 1]
      return `${this.sparkPath} L${last.x.toFixed(1)},56 L0,56 Z`
    },
    shareText() {
      const sym = (this.detail && this.detail.symbol) || 'Token'
      return `${sym} ${this.priceText} (${this.changeText}) on AstraCore`
    }
  },
  methods: {
    onLogoError(e) {
      if (e.target.src !== placeholder) e.target.src = placeholder
    },
    async copyLink() {
      const ok = await copyText(this.targetUrl)
      showToast(ok ? this.$t('trade.shareCopied') : this.$t('common.copyFailed'))
    },
    shareX() {
      const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(this.shareText)}&url=${encodeURIComponent(this.targetUrl)}`
      window.open(url, '_blank', 'noopener')
    },
    shareTelegram() {
      const url = `https://t.me/share/url?url=${encodeURIComponent(this.targetUrl)}&text=${encodeURIComponent(this.shareText)}`
      window.open(url, '_blank', 'noopener')
    },
    async shareMore() {
      if (navigator.share) {
        try {
          await navigator.share({ title: this.shareText, text: this.shareText, url: this.targetUrl })
          return
        } catch (e) {
          if (e && e.name === 'AbortError') return
        }
      }
      this.copyLink()
    },
    loadImage(src) {
      return new Promise((resolve) => {
        if (!src) return resolve(null)
        const img = new Image()
        img.crossOrigin = 'anonymous'
        img.onload = () => resolve(img)
        img.onerror = () => resolve(null)
        img.src = src
      })
    },
    async savePoster() {
      if (this.busy) return
      this.busy = true
      try {
        const w = 654
        const h = 936
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')

        // Dark gradient background
        const bg = ctx.createLinearGradient(0, 0, w, h)
        bg.addColorStop(0.06, '#211F1E')
        bg.addColorStop(0.35, '#272726')
        bg.addColorStop(0.77, '#000000')
        bg.addColorStop(1, '#0C0A0A')
        ctx.fillStyle = bg
        ctx.fillRect(0, 0, w, h)

        // Subtle radial glow
        const glow = ctx.createRadialGradient(w * 0.85, h * 0.72, 20, w * 0.85, h * 0.72, 380)
        glow.addColorStop(0, this.changePositive ? 'rgba(3, 195, 118, 0.24)' : 'rgba(250, 81, 81, 0.24)')
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)')
        ctx.fillStyle = glow
        ctx.fillRect(0, 0, w, h)

        // Header symbol & address
        ctx.fillStyle = '#FFFFFF'
        ctx.font = '600 32px -apple-system, BlinkMacSystemFont, sans-serif'
        ctx.fillText((this.detail && this.detail.symbol) || '--', 48, 92)
        ctx.fillStyle = '#8C8C8C'
        ctx.font = '400 24px -apple-system, BlinkMacSystemFont, sans-serif'
        ctx.fillText(this.shortAddr, 48, 128)

        // Brand text top right
        ctx.fillStyle = '#03C376'
        ctx.font = '700 32px -apple-system, BlinkMacSystemFont, sans-serif'
        ctx.textAlign = 'right'
        ctx.fillText('AstraCore', w - 48, 96)
        ctx.textAlign = 'left'

        // 24h change
        ctx.fillStyle = '#8C8C8C'
        ctx.font = '400 24px -apple-system, BlinkMacSystemFont, sans-serif'
        ctx.fillText(this.isEn ? '24h Change' : '24H 涨跌幅', 48, 210)
        ctx.fillStyle = this.changeColor
        ctx.font = '700 58px -apple-system, BlinkMacSystemFont, sans-serif'
        ctx.fillText(this.changeText, 48, 276)

        // Market cap
        ctx.fillStyle = '#8C8C8C'
        ctx.font = '400 24px -apple-system, BlinkMacSystemFont, sans-serif'
        ctx.fillText(`${this.isEn ? 'Market Cap' : '市值'}  `, 48, 324)
        ctx.fillStyle = '#FFFFFF'
        ctx.font = '500 28px -apple-system, BlinkMacSystemFont, sans-serif'
        ctx.fillText(this.mcapText, 160, 324)

        // 2x2 stats
        const stats = [
          [this.isEn ? 'Liquidity' : '流动性', this.liquidityText, 48, 410],
          [this.isEn ? 'Price' : '价格', this.priceText, 348, 410],
          [this.isEn ? 'Holders' : '持有人数', this.holdersText, 48, 510],
          [this.isEn ? '24h Volume' : '24H 成交额', this.volumeText, 348, 510]
        ]
        stats.forEach(([label, val, x, y]) => {
          ctx.fillStyle = '#8C8C8C'
          ctx.font = '400 22px -apple-system, BlinkMacSystemFont, sans-serif'
          ctx.fillText(label, x, y)
          ctx.fillStyle = '#FFFFFF'
          ctx.font = '600 30px -apple-system, BlinkMacSystemFont, sans-serif'
          ctx.fillText(val, x, y + 38)
        })

        // Sparkline
        const pts = this.sparkPoints
        if (pts.length >= 2) {
          ctx.beginPath()
          pts.forEach((p, i) => {
            const x = 48 + (p.x / 220) * 440
            const y = 600 + (p.y / 56) * 116
            if (i === 0) ctx.moveTo(x, y)
            else ctx.lineTo(x, y)
          })
          ctx.strokeStyle = this.changeColor
          ctx.lineWidth = 4
          ctx.lineCap = 'round'
          ctx.lineJoin = 'round'
          ctx.stroke()
        }

        // Footer bar + QR
        ctx.fillStyle = 'rgba(32, 32, 32, 0.88)'
        ctx.fillRect(0, h - 156, w, 156)
        ctx.fillStyle = '#FFFFFF'
        ctx.font = '600 28px -apple-system, BlinkMacSystemFont, sans-serif'
        ctx.fillText('AstraCore', 48, h - 92)
        ctx.fillStyle = '#B3B3B3'
        ctx.font = '400 22px -apple-system, BlinkMacSystemFont, sans-serif'
        ctx.fillText(this.isEn ? 'Scan to trade on AstraCore' : '扫码立即在 AstraCore 交易', 48, h - 54)

        const qrImg = await this.loadImage(this.qrDataUrl)
        if (qrImg) {
          ctx.fillStyle = '#FFFFFF'
          ctx.fillRect(w - 156, h - 134, 112, 112)
          ctx.drawImage(qrImg, w - 150, h - 128, 100, 100)
        }

        const link = document.createElement('a')
        const sym = (this.detail && this.detail.symbol) || 'token'
        link.download = `AstraCore_${sym}_${Date.now()}.png`
        link.href = canvas.toDataURL('image/png')
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        showToast(this.isEn ? 'Poster saved' : '海报已保存')
      } catch (e) {
        showToast(this.isEn ? 'Save failed' : '保存失败')
      } finally {
        this.busy = false
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.share-sheet {
  background: var(--bg) !important;
  padding-bottom: calc(28px + var(--safe-bottom));

  &__handle {
    display: flex;
    justify-content: center;
    padding: 16px 0 20px;
    i {
      width: 72px;
      height: 8px;
      border-radius: 4px;
      background: rgba(255, 255, 255, 0.2);
    }
  }
  &__card-wrap {
    padding: 0 48px;
  }
  &__actions {
    display: flex;
    justify-content: space-between;
    padding: 36px 32px 12px;
  }
  &__act {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--text-secondary);
    font-size: 22px;
    &:active .share-sheet__act-ball {
      background: var(--bg-elevated);
    }
  }
  &__act-ball {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 88px;
    height: 88px;
    border-radius: 50%;
    background: var(--bg-card);
    color: var(--text-primary);
    svg {
      width: 38px;
      height: 38px;
    }
  }
}

.share-card {
  position: relative;
  overflow: hidden;
  border-radius: 24px;
  background: linear-gradient(155deg, #211f1e 6%, #242424 18%, #272726 34%, #282828 53%, #000000 77%, #0c0a0a 96%);
  border: 1px solid rgba(255, 255, 255, 0.08);

  &__glow {
    position: absolute;
    right: -120px;
    bottom: 60px;
    width: 380px;
    height: 380px;
    border-radius: 50%;
    filter: blur(70px);
    pointer-events: none;
    &.is-up {
      background: rgba(3, 195, 118, 0.24);
    }
    &.is-down {
      background: rgba(250, 81, 81, 0.24);
    }
  }
  &__brand {
    position: absolute;
    right: 36px;
    top: 38px;
    width: 56px;
    height: 56px;
    opacity: 0.9;
  }
  &__body {
    position: relative;
    z-index: 1;
    padding: 40px 36px 28px;
  }
  &__head {
    display: flex;
    align-items: center;
    gap: 18px;
  }
  &__avatar {
    position: relative;
    width: 68px;
    height: 68px;
    flex-shrink: 0;
  }
  &__logo {
    display: block;
    width: 68px;
    height: 68px;
    border-radius: 50%;
    background: var(--bg-card);
    object-fit: cover;
  }
  &__chain {
    position: absolute;
    right: -4px;
    bottom: -4px;
    width: 28px;
    height: 28px;
    border: 2px solid #211f1e;
    border-radius: 50%;
    background: #111;
  }
  &__ident {
    min-width: 0;
  }
  &__symbol {
    font-size: 28px;
    font-weight: 600;
    line-height: 36px;
    color: #fff;
  }
  &__addr {
    margin-top: 4px;
    font-size: 22px;
    line-height: 28px;
    color: #8c8c8c;
  }
  &__change-label {
    margin-top: 28px;
    font-size: 22px;
    color: #8c8c8c;
  }
  &__change-val {
    margin-top: 6px;
    font-size: 52px;
    font-weight: 700;
    line-height: 64px;
    &.up {
      color: var(--up);
    }
    &.down {
      color: var(--down);
    }
  }
  &__mcap {
    margin-top: 6px;
    font-size: 22px;
    color: #8c8c8c;
    b {
      margin-left: 12px;
      font-weight: 500;
      font-size: 26px;
      color: #fff;
    }
  }
  &__grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 24px 32px;
    margin-top: 28px;
  }
  &__stat {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  &__stat-label {
    font-size: 20px;
    color: #8c8c8c;
  }
  &__stat-val {
    font-size: 26px;
    font-weight: 600;
    color: #fff;
  }
  &__spark {
    display: block;
    width: 100%;
    height: 92px;
    margin-top: 24px;
  }
  &__footer {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 20px 36px;
    background: rgba(32, 32, 32, 0.85);
    backdrop-filter: blur(20px);
  }
  &__footer-brand {
    font-size: 26px;
    font-weight: 600;
    color: #fff;
  }
  &__footer-sub {
    margin-top: 4px;
    font-size: 20px;
    color: #b3b3b3;
  }
  &__qr {
    width: 96px;
    height: 96px;
    padding: 6px;
    border-radius: 12px;
    background: #fff;
    box-sizing: border-box;
    img {
      display: block;
      width: 100%;
      height: 100%;
    }
  }
}
</style>
