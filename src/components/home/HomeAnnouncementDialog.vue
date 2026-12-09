<template>
  <van-popup
    :show="show"
    teleport="body"
    class="home-popup-shell"
    :overlay-style="overlayStyle"
    :close-on-popstate="true"
    @update:show="$emit('update:show', $event)"
    @closed="$emit('closed')"
  >
    <div class="home-ann">
      <div class="home-ann__card">
        <div class="home-ann__scroll">
          <img class="home-ann__header" :src="headerImg" alt="" />
          <h3 class="home-ann__title">{{ $t('popup.announcementTitle') }}</h3>
          <div class="home-ann__body">
            <p class="home-ann__text">{{ $t('popup.greeting') }}</p>
            <div v-if="bodyHtml" class="home-ann__text home-ann__html" v-html="bodyHtml" />
            <p v-if="published" class="home-ann__time">{{ published }}</p>
          </div>
        </div>
        <div class="home-ann__footer">
          <button type="button" class="home-ann__btn" @click="$emit('view-detail', announcement)">
            {{ $t('popup.viewDetail') }}
          </button>
        </div>
      </div>
      <button type="button" class="home-ann__close" :aria-label="$t('common.close')" @click="$emit('update:show', false)">
        <img :src="closeIcon" alt="" />
      </button>
    </div>
  </van-popup>
</template>

<script>
import headerImg from '@/assets/images/dialogs/announcement_header_dark.png'
import closeIcon from '@/assets/images/dialogs/dialog_close_dark.svg'
import { sanitizeHtml } from '@/utils/sanitizeHtml'
import { formatPublishedDate, stripLeadingGreeting } from '@/utils/homePopups'

/** Figma dark `1296:85269` — system announcement popup (Flutter `home_announcement_dialog.dart`). */
export default {
  name: 'HomeAnnouncementDialog',
  props: {
    show: { type: Boolean, default: false },
    announcement: { type: Object, default: null }
  },
  emits: ['update:show', 'view-detail', 'closed'],
  data() {
    return {
      headerImg,
      closeIcon,
      overlayStyle: { background: 'rgba(0, 0, 0, 0.7)' }
    }
  },
  computed: {
    bodyHtml() {
      const item = this.announcement
      if (!item) return ''
      const raw = item.bodyHtml || item.title
      return sanitizeHtml(stripLeadingGreeting(raw, this.$t('popup.greeting')))
    },
    published() {
      const item = this.announcement
      const date = item && formatPublishedDate(item.publishedAt, this.$i18n.locale)
      return date ? this.$t('popup.publishedAt').replace('{date}', date) : ''
    }
  }
}
</script>

<style lang="scss">
// van-popup root is teleported to <body>, so it can't take scoped styles.
.van-popup.home-popup-shell {
  background: transparent;
  overflow: visible;
  max-width: none;
}
</style>

<style lang="scss" scoped>
// Card 327pt; header 167pt; title top 40 / left 20 / right 140; body top 90 / side 16;
// time → button 32; button 40 high; button → card bottom 52; close 24 below the card. (750 design px = 2× pt)
.home-ann {
  display: flex;
  flex-direction: column;
  align-items: center;

  &__card {
    width: 654px;
    border-radius: 32px;
    background: #111111;
    overflow: hidden;
    transform: translateZ(0);
  }
  &__scroll {
    position: relative;
    max-height: calc(78vh - 248px);
    overflow-y: auto;
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
    &::-webkit-scrollbar {
      display: none;
    }
  }
  &__header {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 334px;
    display: block;
    pointer-events: none;
  }
  &__title {
    position: absolute;
    top: 80px;
    left: 40px;
    right: 280px;
    margin: 0;
    font-size: 36px;
    line-height: 52px;
    font-weight: 600;
    color: var(--text-primary);
  }
  &__body {
    position: relative;
    min-height: 154px;
    padding: 180px 32px 0;
  }
  &__text {
    margin: 0;
    font-size: 28px;
    line-height: 48px;
    color: var(--text-primary);
    word-break: break-word;
  }
  &__html {
    :deep(p),
    :deep(ul),
    :deep(ol) {
      margin: 0;
    }
    :deep(ul),
    :deep(ol) {
      padding-left: 40px;
    }
    :deep(b),
    :deep(strong) {
      font-weight: 600;
    }
    :deep(a) {
      color: var(--accent);
    }
    :deep(img) {
      max-width: 100%;
      height: auto;
    }
  }
  &__time {
    margin: 32px 0 0;
    font-size: 24px;
    line-height: 32px;
    color: var(--text-tertiary);
  }
  &__footer {
    padding: 64px 32px 104px;
  }
  &__btn {
    display: block;
    width: 100%;
    height: 80px;
    border: 0;
    border-radius: 999px;
    background: var(--accent);
    color: #ffffff;
    font-size: 32px;
    font-weight: 500;
    line-height: 80px;
    &:active {
      background: var(--accent-pressed);
    }
  }
  &__close {
    margin-top: 48px;
    padding: 8px;
    border: 0;
    background: none;
    line-height: 0;
    img {
      width: 48px;
      height: 48px;
    }
  }
}
</style>
