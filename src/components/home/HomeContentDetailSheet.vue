<template>
  <van-popup
    :show="show"
    position="right"
    teleport="body"
    class="home-detail-shell"
    :overlay="false"
    :close-on-popstate="true"
    @update:show="$emit('update:show', $event)"
    @closed="$emit('closed')"
  >
    <div v-if="item" class="home-detail">
      <header class="home-detail__nav">
        <button type="button" class="home-detail__back" :aria-label="$t('common.back')" @click="$emit('update:show', false)">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M15.5 18l-6-6 6-6" />
          </svg>
        </button>
      </header>

      <div class="home-detail__content" @click="onContentClick">
        <h1 class="home-detail__title">{{ item.title || '--' }}</h1>
        <p class="home-detail__time">{{ time }}</p>
        <img v-if="item.coverUrl && !coverFailed" class="home-detail__cover" :src="item.coverUrl" alt="" @error="coverFailed = true" />
        <p v-if="item.summary" class="home-detail__summary">{{ item.summary }}</p>
        <div v-if="bodyHtml" class="home-detail__body" v-html="bodyHtml" />
      </div>

      <footer v-if="item.linkUrl" class="home-detail__footer">
        <button type="button" class="home-detail__btn" @click="$emit('open-link', item.linkUrl)">
          {{ item.kind === 'activity' ? $t('popup.viewActivity') : $t('popup.openLink') }}
        </button>
      </footer>
    </div>
  </van-popup>
</template>

<script>
import { sanitizeHtml, stripHtml } from '@/utils/sanitizeHtml'
import { formatDetailTime } from '@/utils/homePopups'

/**
 * Announcement / activity detail (Flutter `MessageDetailPage` content layout, Figma `48:25578`):
 * title / time / summary box / rich body, plus "View event" when the item has a link.
 */
export default {
  name: 'HomeContentDetailSheet',
  props: {
    show: { type: Boolean, default: false },
    item: { type: Object, default: null }
  },
  emits: ['update:show', 'open-link', 'closed'],
  data() {
    return { coverFailed: false }
  },
  computed: {
    time() {
      return formatDetailTime(this.item && this.item.publishedAt)
    },
    bodyHtml() {
      const item = this.item
      if (!item || !item.bodyHtml) return ''
      const html = sanitizeHtml(item.bodyHtml)
      const hasImage = /<img\b/i.test(html)
      const text = stripHtml(html)
      // Skip the body when it only repeats the summary box.
      if (!hasImage && (!text || text === item.summary)) return ''
      return html
    }
  },
  watch: {
    item() {
      this.coverFailed = false
    }
  },
  methods: {
    /** Body links go through the same router as activity CTAs instead of the raw href. */
    onContentClick(event) {
      const anchor = event.target && event.target.closest && event.target.closest('a[href]')
      if (!anchor) return
      event.preventDefault()
      this.$emit('open-link', anchor.getAttribute('href'))
    }
  }
}
</script>

<style lang="scss">
.van-popup.home-detail-shell {
  width: 100%;
  height: 100%;
  max-width: none;
  background: var(--bg);
}
</style>

<style lang="scss" scoped>
.home-detail {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--bg);

  &__nav {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    height: 88px;
    padding: var(--safe-top) 16px 0;
    box-sizing: content-box;
  }
  &__back {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 72px;
    height: 72px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--text-primary);
    svg {
      width: 48px;
      height: 48px;
    }
  }
  &__content {
    flex: 1;
    overflow-y: auto;
    padding: 40px 32px 48px;
    -webkit-overflow-scrolling: touch;
  }
  &__title {
    margin: 0;
    font-size: 40px;
    line-height: 56px;
    font-weight: 500;
    color: var(--text-primary);
    word-break: break-word;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  &__time {
    margin: 32px 0 0;
    font-size: 24px;
    line-height: 32px;
    color: var(--text-tertiary);
  }
  &__cover {
    display: block;
    width: 100%;
    margin-top: 32px;
    border-radius: 16px;
  }
  &__summary {
    margin: 32px 0 0;
    padding: 24px;
    border-radius: 8px;
    background: #0d3f2a;
    font-size: 28px;
    line-height: 40px;
    color: var(--text-primary);
    text-align: justify;
    white-space: pre-line;
  }
  &__body {
    margin-top: 40px;
    font-size: 28px;
    line-height: 40px;
    color: var(--text-primary);
    word-break: break-word;
    :deep(p),
    :deep(ul),
    :deep(ol),
    :deep(blockquote) {
      margin: 0 0 40px;
    }
    :deep(ul),
    :deep(ol) {
      padding-left: 40px;
    }
    :deep(ul) {
      list-style: disc;
    }
    :deep(ol) {
      list-style: decimal;
    }
    :deep(b),
    :deep(strong) {
      font-weight: 600;
    }
    :deep(a) {
      color: var(--accent);
      text-decoration: underline;
    }
    :deep(img) {
      display: block;
      max-width: 100%;
      height: auto;
      margin: 0 auto 40px;
      border-radius: 8px;
    }
  }
  &__footer {
    flex-shrink: 0;
    padding: 24px 32px calc(32px + var(--safe-bottom));
  }
  &__btn {
    display: block;
    width: 100%;
    height: 96px;
    border: 0;
    border-radius: 999px;
    background: var(--accent);
    color: #ffffff;
    font-size: 32px;
    font-weight: 500;
    &:active {
      background: var(--accent-pressed);
    }
  }
}
</style>
