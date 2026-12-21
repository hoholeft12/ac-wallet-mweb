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
      <div ref="card" class="share-card">
        <img class="share-card__glow" :src="glowImage" alt="" />
        <span class="share-card__deco"><img :src="decoImage" alt="" /></span>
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
              <span class="share-card__stat-label">{{ isEn ? 'Liquidity' : '总流动性' }}</span>
              <span class="share-card__stat-val">{{ liquidityText }}</span>
            </div>
            <div class="share-card__stat">
              <span class="share-card__stat-label">{{ isEn ? 'Price' : '当前价格' }}</span>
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

          <svg v-if="sparkPath" class="share-card__spark" viewBox="0 0 227 63" preserveAspectRatio="none">
            <path :d="sparkPath" fill="none" :stroke="changeColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </div>

        <div class="share-card__footer">
          <div class="share-card__footer-text">
            <div class="share-card__footer-sub">{{ isEn ? `Invite code ${inviteCode}` : `邀请码 ${inviteCode}` }}</div>
          </div>
          <div class="share-card__qr">
            <img v-if="qrDataUrl" :src="qrDataUrl" alt="QR" />
          </div>
        </div>
      </div>
    </div>

    <div class="share-sheet__actions">
      <button class="share-sheet__act" type="button" :disabled="busy" @click="savePoster">
        <span class="share-sheet__act-ball"><img class="glyph" :src="saveIcon" alt="" /></span>
        <span>{{ isEn ? 'Save' : '保存' }}</span>
      </button>

      <button class="share-sheet__act" type="button" :disabled="busy" @click="copyLink">
        <span class="share-sheet__act-ball"><img class="glyph" :src="copyIcon" alt="" /></span>
        <span>{{ isEn ? 'Copy' : '复制' }}</span>
      </button>

      <button class="share-sheet__act" type="button" :disabled="busy" @click="shareX">
        <span class="share-sheet__act-ball is-brand"><img :src="xIcon" alt="" /></span>
        <span>X</span>
      </button>

      <button class="share-sheet__act" type="button" :disabled="busy" @click="shareTelegram">
        <span class="share-sheet__act-ball is-brand"><img :src="tgIcon" alt="" /></span>
        <span>Telegram</span>
      </button>

      <button class="share-sheet__act" type="button" :disabled="busy" @click="shareMore">
        <span class="share-sheet__act-ball"><img class="glyph glyph--more" :src="moreIcon" alt="" /></span>
        <span>More</span>
      </button>
    </div>
  </van-popup>
</template>

<script>
import { showToast } from 'vant'
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import brandMark from '@/assets/images/token-detail/share_brand.svg'
import glowGreen from '@/assets/images/token-detail/share_glow_green.png'
import glowRed from '@/assets/images/token-detail/share_glow_red.png'
import decoImage from '@/assets/images/token-detail/share_bg_deco.png'
import saveIcon from '@/assets/images/token-detail/share_save.svg'
import copyIcon from '@/assets/images/token-detail/share_copy.svg'
import xIcon from '@/assets/images/token-detail/share_x_dark.svg'
import tgIcon from '@/assets/images/token-detail/share_tg_dark.svg'
import moreIcon from '@/assets/images/token-detail/share_more.svg'
import { getInviteInfo } from '@/api/invite'
import { getToken } from '@/utils/request'
import { chainIcon } from '@/utils/chain'
import { copyText } from '@/utils/clipboard'
import { formatAmount, formatNumber, formatPrice, formatSignedPercent } from '@/utils/format'
import { generateQrDataUrl } from '@/utils/qrcode'
import { renderShareCard } from '@/utils/shareCard'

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
      glowGreen,
      glowRed,
      decoImage,
      saveIcon,
      copyIcon,
      xIcon,
      tgIcon,
      moreIcon,
      busy: false,
      inviteCode: '--',
      inviteUrl: '',
    }
  },
  watch: {
    show(open) {
      if (open) this.loadShareData()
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
      return formatAmount(d.market_cap)
    },
    liquidityText() {
      const raw = this.detail && this.detail.liquidity
      return Number(raw) > 0 ? formatAmount(raw) : '--'
    },
    holdersText() {
      const fromDetail = this.detail && this.detail.holder_count
      const n = fromDetail !== undefined && fromDetail !== null && fromDetail !== '' ? Number(fromDetail) : Number(this.holderCount)
      return Number.isFinite(n) && n > 0 ? formatNumber(n, 0) : '--'
    },
    glowImage() {
      return glowGreen
    },
    volumeText() {
      const d = this.detail || {}
      const w24 = (d.windows && d.windows['24h']) || {}
      return formatAmount(d.volume_24h != null && d.volume_24h !== '' ? d.volume_24h : w24.volume)
    },
    targetUrl() {
      if (this.shareUrl) return this.shareUrl
      const code = this.inviteCode === '--' ? '' : this.inviteCode
      const url = String(this.inviteUrl || '').trim()
      if (!url) {
        const base = String(process.env.VUE_APP_BASE_API || window.location.origin).replace(/\/$/, '')
        return code ? `${base}/h5/register?code=${encodeURIComponent(code)}` : `${base}/h5/register?code=--`
      }
      if (!code || url.includes(code)) return url
      return `${url}${url.includes('?') ? '&' : '?'}code=${encodeURIComponent(code)}`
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
      const pad = span === 0 ? Math.abs(max) * 0.02 + 1e-9 : span * 0.08
      const lo = min - pad
      const hi = max + pad
      return vals.map((v, i) => ({
        x: (i / (vals.length - 1)) * 227,
        y: 63 - ((v - lo) / (hi - lo)) * 63
      }))
    },
    sparkPath() {
      const pts = this.sparkPoints
      if (pts.length < 2) return ''
      return pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
    }
  },
  methods: {
    onLogoError(e) {
      if (e.target.src !== placeholder) e.target.src = placeholder
    },
    async loadShareData() {
      if (!getToken()) return
      if (this.inviteCode !== '--') return
      try {
        const res = await getInviteInfo({ silent: true })
        const data = res && res.ok ? res.data || {} : {}
        if (data.inviteCode) this.inviteCode = String(data.inviteCode)
        if (data.inviteUrl) this.inviteUrl = String(data.inviteUrl)
      } catch (e) {
        // 未取到邀请信息时显示 --
      }
    },
    async copyLink() {
      const ok = await copyText(this.targetUrl)
      showToast(ok ? (this.isEn ? 'Link copied' : '链接已复制') : this.$t('common.copyFailed'))
    },
    async shareWithImage() {
      if (this.busy) return
      this.busy = true
      try {
        if (navigator.share) {
          const blob = await this.renderCard()
          const file = blob ? new File([blob], `FSX_${Date.now()}.png`, { type: 'image/png' }) : null
          const payload = { text: this.targetUrl }
          if (file && navigator.canShare && navigator.canShare({ files: [file] })) payload.files = [file]
          await navigator.share(payload)
          return
        }
        await this.copyLink()
      } catch (e) {
        if (!(e && e.name === 'AbortError')) showToast(this.isEn ? 'Share failed' : '分享失败')
      } finally {
        this.busy = false
      }
    },
    shareX() {
      return this.shareWithImage()
    },
    shareTelegram() {
      return this.shareWithImage()
    },
    shareMore() {
      return this.shareWithImage()
    },
    inlineImages(root) {
      const images = Array.from(root.querySelectorAll('img'))
      return Promise.all(
        images.map(async (img) => {
          const src = img.getAttribute('src')
          if (!src || src.startsWith('data:')) return
          try {
            const response = await fetch(src, { mode: 'cors' })
            const blob = await response.blob()
            const dataUrl = await new Promise((resolve, reject) => {
              const reader = new FileReader()
              reader.onload = () => resolve(reader.result)
              reader.onerror = reject
              reader.readAsDataURL(blob)
            })
            img.setAttribute('src', dataUrl)
          } catch (e) {
            img.setAttribute('src', placeholder)
          }
        })
      )
    },
    renderCard() {
      return renderShareCard(this.$refs.card)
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
        const blob = await this.renderCard()
        if (!blob) throw new Error('render')
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.download = `FSX_${Date.now()}.png`
        link.href = url
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        setTimeout(() => URL.revokeObjectURL(url), 1000)
        showToast(this.isEn ? 'Saved' : '已保存到相册')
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
  background: #111111 !important;
  border-radius: 16px 16px 0 0 !important;
  padding-bottom: var(--safe-bottom);

  &__handle {
    display: flex;
    justify-content: center;
    height: 24px;
    padding-top: 12px;
    box-sizing: border-box;
    margin-bottom: 20px;
    i {
      width: 62px;
      height: 6px;
      border-radius: 99px;
      background: #8c8c8c;
    }
  }
  &__card-wrap {
    padding: 0 48px;
  }
  &__actions {
    display: flex;
    justify-content: space-between;
    padding: 48px 32px 40px;
  }
  &__act {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 20px;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--text-primary);
    font-size: 24px;
    line-height: 32px;
  }
  &__act-ball {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 88px;
    height: 88px;
    border-radius: 50%;
    background: #474747;
    img {
      width: 88px;
      height: 88px;
      display: block;
    }
    .glyph {
      width: 48px;
      height: 48px;
    }
    .glyph--more {
      width: 44px;
      height: 44px;
    }
    &.is-brand {
      background: transparent;
    }
  }
}

.share-card {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 936px;
  overflow: hidden;
  border-radius: 24px;
  background: linear-gradient(148deg, #211f1e 6.2%, #242424 17.7%, #272726 33.6%, #282828 52.8%, #000000 77%, #0c0a0a 96.4%);

  &__glow {
    position: absolute;
    right: -529.5px;
    bottom: -613.78px;
    width: 1058.284px;
    height: 1485.514px;
    transform: rotate(58.26deg);
    pointer-events: none;
  }
  &__deco {
    position: absolute;
    left: 112px;
    top: 208px;
    width: 542px;
    height: 572px;
    overflow: hidden;
    opacity: 0.07;
    pointer-events: none;
    img {
      position: absolute;
      left: 0;
      bottom: 0;
      width: 774px;
      height: 443.4px;
      object-fit: cover;
    }
  }
  &__brand {
    position: absolute;
    right: 48px;
    top: 60px;
    width: 82px;
    height: auto;
  }
  &__body {
    position: relative;
    z-index: 1;
    flex: 1;
    padding: 60px 48px 0;
  }
  &__head {
    display: flex;
    align-items: center;
    gap: 24px;
  }
  &__avatar {
    position: relative;
    width: 80px;
    height: 80px;
    flex-shrink: 0;
  }
  &__logo {
    display: block;
    width: 80px;
    height: 80px;
    border-radius: 50%;
    background: var(--bg-card);
    object-fit: cover;
  }
  &__chain {
    position: absolute;
    right: -4px;
    bottom: -4px;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: #111;
  }
  &__ident {
    min-width: 0;
  }
  &__symbol {
    font-size: 28px;
    font-weight: 500;
    line-height: 40px;
    color: #fff;
  }
  &__addr {
    margin-top: 8px;
    font-size: 24px;
    line-height: 32px;
    color: #8c8c8c;
  }
  &__change-label {
    margin-top: 40px;
    font-size: 24px;
    line-height: 32px;
    color: #8c8c8c;
  }
  &__change-val {
    margin-top: 12px;
    font-size: 56px;
    font-weight: 600;
    line-height: 72px;
    &.up {
      color: #03c376;
    }
    &.down {
      color: #fa5151;
    }
  }
  &__mcap {
    margin-top: 12px;
    font-size: 24px;
    line-height: 32px;
    color: #8c8c8c;
    b {
      margin-left: 16px;
      font-weight: 400;
      font-size: 28px;
      line-height: 40px;
      color: #fff;
    }
  }
  &__grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 40px 48px;
    margin-top: 40px;
  }
  &__stat {
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-width: 0;
  }
  &__stat-label {
    font-size: 24px;
    line-height: 32px;
    color: #8c8c8c;
  }
  &__stat-val {
    font-size: 28px;
    font-weight: 500;
    line-height: 40px;
    color: #fff;
    white-space: nowrap;
  }
  &__spark {
    display: block;
    width: 454px;
    height: 126px;
    margin-top: 40px;
    overflow: visible;
  }
  &__footer {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 156px;
    padding: 0 48px;
    box-sizing: border-box;
    background: rgba(32, 32, 32, 0.8);
    backdrop-filter: blur(70px);
    border-radius: 0 0 24px 24px;
  }
  &__footer-sub {
    font-size: 24px;
    line-height: 32px;
    color: #d9d9d9;
  }
  &__qr {
    width: 104px;
    height: 104px;
    padding: 8px;
    border-radius: 16px;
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
