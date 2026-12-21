<template>
  <van-popup :show="show" position="bottom" round teleport="body" class="share-sheet" @update:show="$emit('update:show', $event)">
    <div class="share-sheet__handle"><i /></div>
    <div class="share-sheet__card-wrap">
      <div v-if="holding" ref="card" class="share-card">
        <img class="share-card__glow" :src="glowGreen" alt="" />
        <span class="share-card__deco"><img :src="decoImage" alt="" /></span>
        <img class="share-card__brand" :src="brandMark" alt="AstraCore" />

        <div class="share-card__body">
          <div class="share-card__head">
            <div class="share-card__avatar">
              <img class="share-card__logo" :src="holding.logo_url || placeholder" alt="" @error="onLogoError" />
              <img v-if="chainLogo" class="share-card__chain" :src="chainLogo" alt="" />
            </div>
            <div class="share-card__ident">
              <div class="share-card__symbol">{{ holding.symbol || '--' }}</div>
              <div class="share-card__addr">{{ shortAddr }}</div>
            </div>
          </div>

          <div class="share-card__change-label">{{ isEn ? 'Unrealized PnL' : '未实现收益' }}</div>
          <div class="share-card__change-val" :class="positive ? 'up' : 'down'">{{ pctText }}</div>
          <div class="share-card__pnl" :class="positive ? 'up' : 'down'">{{ pnlText }}</div>

          <div class="share-card__grid">
            <div class="share-card__stat share-card__stat--wide">
              <span class="share-card__stat-label">{{ isEn ? 'Avg buy price' : '平均买入价格' }}</span>
              <span class="share-card__stat-val">{{ avgText }}</span>
            </div>
            <div class="share-card__stat">
              <span class="share-card__stat-label">{{ isEn ? 'Price' : '当前价格' }}</span>
              <span class="share-card__stat-val">{{ currentText }}</span>
            </div>
          </div>

          <svg v-if="sparkPath" class="share-card__spark" viewBox="0 0 227 63" preserveAspectRatio="none">
            <path :d="sparkPath" fill="none" :stroke="positive ? '#03C376' : '#FA5151'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </div>

        <div class="share-card__footer">
          <div class="share-card__footer-sub">{{ isEn ? `Invite code ${inviteCode}` : `邀请码 ${inviteCode}` }}</div>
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
      <button class="share-sheet__act" type="button" :disabled="busy" @click="shareWithImage">
        <span class="share-sheet__act-ball is-brand"><img :src="xIcon" alt="" /></span>
        <span>X</span>
      </button>
      <button class="share-sheet__act" type="button" :disabled="busy" @click="shareWithImage">
        <span class="share-sheet__act-ball is-brand"><img :src="tgIcon" alt="" /></span>
        <span>Telegram</span>
      </button>
      <button class="share-sheet__act" type="button" :disabled="busy" @click="shareWithImage">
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
import decoImage from '@/assets/images/token-detail/share_bg_deco.png'
import saveIcon from '@/assets/images/token-detail/share_save.svg'
import copyIcon from '@/assets/images/token-detail/share_copy.svg'
import xIcon from '@/assets/images/token-detail/share_x_dark.svg'
import tgIcon from '@/assets/images/token-detail/share_tg_dark.svg'
import moreIcon from '@/assets/images/token-detail/share_more.svg'
import { getInviteInfo } from '@/api/invite'
import { getKline } from '@/api/token'
import { getToken } from '@/utils/request'
import { chainIcon } from '@/utils/chain'
import { copyText } from '@/utils/clipboard'
import { formatPrice, formatSignedPercent } from '@/utils/format'
import { holdingAvgBuy } from '@/utils/holdings'
import { displayAmount } from '@/utils/trade'
import { generateQrDataUrl } from '@/utils/qrcode'
import { renderShareCard } from '@/utils/shareCard'

export default {
  name: 'HoldingShareSheet',
  props: {
    show: { type: Boolean, default: false },
    holding: { type: Object, default: null }
  },
  emits: ['update:show'],
  data() {
    return {
      placeholder,
      brandMark,
      glowGreen,
      decoImage,
      saveIcon,
      copyIcon,
      xIcon,
      tgIcon,
      moreIcon,
      busy: false,
      inviteCode: '--',
      inviteUrl: '',
      closes: []
    }
  },
  computed: {
    isEn() {
      return this.$i18n.locale === 'en'
    },
    h() {
      return this.holding || {}
    },
    chainLogo() {
      return chainIcon(this.h.chain)
    },
    shortAddr() {
      const a = String(this.h.address || '')
      if (a.length <= 10) return a
      return `${a.slice(0, 4)}***${a.slice(-4)}`
    },
    pnlRaw() {
      return String(this.h.unrealized_pnl ?? '')
    },
    positive() {
      return !this.pnlRaw || !this.pnlRaw.trim().startsWith('-')
    },
    pctText() {
      const raw = this.h.unrealized_pnl_percent
      return raw === undefined || raw === null || raw === '' ? '--' : formatSignedPercent(raw)
    },
    pnlText() {
      if (!this.pnlRaw.trim()) return '--'
      const n = Number(this.pnlRaw)
      const body = displayAmount(String(Math.abs(n)))
      if (!Number.isFinite(n) || n === 0) return body
      return `${n < 0 ? '-' : '+'}${body}`
    },
    avgText() {
      const avg = holdingAvgBuy(this.h)
      return avg ? formatPrice(avg) : '--'
    },
    currentText() {
      const position = this.h.position || {}
      const candidates = [this.h.last_price_usd, position.current_price]
      const hit = candidates.find((v) => Number(v) > 0)
      return hit ? formatPrice(hit) : formatPrice(this.h.last_price_usd)
    },
    targetUrl() {
      const code = this.inviteCode === '--' ? '' : this.inviteCode
      const url = String(this.inviteUrl || '').trim()
      if (!url) {
        const base = String(process.env.VUE_APP_BASE_API || window.location.origin).replace(/\/$/, '')
        return code ? `${base}/h5/register?code=${encodeURIComponent(code)}` : 'https://astracore.com'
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
    sparkPath() {
      const vals = this.closes.map(Number).filter((v) => Number.isFinite(v) && v > 0)
      if (vals.length < 2) return ''
      const min = Math.min(...vals)
      const max = Math.max(...vals)
      const range = max - min
      const pad = range === 0 ? Math.abs(max) * 0.02 + 1e-9 : range * 0.08
      const lo = min - pad
      const span = max + pad - lo
      return vals
        .map((v, i) => `${i === 0 ? 'M' : 'L'}${((i / (vals.length - 1)) * 227).toFixed(1)},${(63 - ((v - lo) / span) * 63).toFixed(1)}`)
        .join(' ')
    }
  },
  watch: {
    show(open) {
      if (open) this.load()
    }
  },
  methods: {
    onLogoError(e) {
      if (e.target.src !== placeholder) e.target.src = placeholder
    },
    async load() {
      this.closes = []
      const tasks = []
      if (getToken() && this.inviteCode === '--') {
        tasks.push(
          getInviteInfo({ silent: true })
            .then((res) => {
              const data = res && res.ok ? res.data || {} : {}
              if (data.inviteCode) this.inviteCode = String(data.inviteCode)
              if (data.inviteUrl) this.inviteUrl = String(data.inviteUrl)
            })
            .catch(() => {})
        )
      }
      if (this.h.address) {
        tasks.push(
          getKline(
            {
              token_address: this.h.address,
              chain_name: this.h.chain,
              end_time: Math.floor(Date.now() / 1000),
              limit: 48,
              interval: '15m'
            },
            { silent: true }
          )
            .then((res) => {
              const data = res && res.ok ? res.data : null
              const list = Array.isArray(data) ? data : (data && (data.list || data.items || data.klines)) || []
              this.closes = list.map((b) => Number(Array.isArray(b) ? b[4] : b.close ?? b.c)).filter((v) => v > 0)
            })
            .catch(() => {})
        )
      }
      await Promise.all(tasks)
    },
    async copyLink() {
      const ok = await copyText(this.targetUrl)
      showToast(ok ? (this.isEn ? 'Link copied' : '链接已复制') : this.$t('common.copyFailed'))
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
    inlineImages(root) {
      return Promise.all(
        Array.from(root.querySelectorAll('img')).map(async (img) => {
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
    async shareWithImage() {
      if (this.busy) return
      this.busy = true
      try {
        if (navigator.share) {
          const blob = await this.renderCard()
          const file = blob ? new File([blob], `FSX_spot_${Date.now()}.png`, { type: 'image/png' }) : null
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
    async savePoster() {
      if (this.busy) return
      this.busy = true
      try {
        const blob = await this.renderCard()
        if (!blob) throw new Error('render')
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.download = `FSX_spot_${Date.now()}.png`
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
  }
  &__body {
    position: relative;
    z-index: 1;
    flex: 1;
    width: 454px;
    padding: 60px 0 0 48px;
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
    object-fit: cover;
  }
  &__chain {
    position: absolute;
    right: 0;
    bottom: 0;
    width: 32px;
    height: 32px;
    border-radius: 50%;
  }
  &__symbol {
    overflow: hidden;
    font-size: 28px;
    font-weight: 500;
    line-height: 40px;
    color: #fff;
    white-space: nowrap;
    text-overflow: ellipsis;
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
  }
  &__pnl {
    margin-top: 8px;
    font-size: 28px;
    line-height: 40px;
  }
  .up {
    color: #03c376;
  }
  .down {
    color: #fa5151;
  }
  &__grid {
    display: flex;
    margin-top: 40px;
  }
  &__stat {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 16px;
    &--wide {
      flex: none;
      width: 270px;
    }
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
  }
  &__footer-sub {
    width: 164px;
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
