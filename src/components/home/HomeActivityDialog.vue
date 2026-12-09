<template>
  <van-popup
    :show="show"
    teleport="body"
    class="home-popup-shell"
    :overlay-style="overlayStyle"
    :close-on-popstate="true"
    @update:show="$emit('update:show', $event)"
    @opened="onOpened"
    @closed="$emit('closed')"
  >
    <div class="home-act" :class="irregular ? 'is-irregular' : 'is-card'">
      <!-- card / multi: one rounded card; pages swipe inside it, pager + CTA stay below. -->
      <div v-if="!irregular" class="home-act__card">
        <van-swipe
          ref="swipe"
          class="home-act__swipe"
          :style="swipeStyle"
          :loop="false"
          :touchable="items.length > 1"
          :show-indicators="false"
          @change="onChange"
        >
          <van-swipe-item v-for="(item, i) in items" :key="item.id">
            <div :ref="(el) => setPageRef(el, i)" class="home-act__page">
              <img
                v-if="item.coverUrl && !coverFailed[item.id]"
                class="home-act__cover"
                :src="item.coverUrl"
                alt=""
                @load="measure"
                @error="onCoverError(item)"
              />
              <div v-else class="home-act__fallback">
                <img class="home-act__fallback-bg" :src="activityHeaderImg" alt="" />
                <div class="home-act__fallback-text">
                  <h3 v-if="item.title" class="home-act__title">{{ item.title }}</h3>
                  <p v-if="summaryOf(item)" class="home-act__summary">
                    <span v-for="(part, k) in highlight(summaryOf(item))" :key="k" :class="{ 'is-accent': part.accent }">{{ part.text }}</span>
                  </p>
                </div>
              </div>
            </div>
          </van-swipe-item>
        </van-swipe>
        <div class="home-act__pager">
          <span class="home-act__index">{{ index + 1 }}/{{ items.length }}</span>
          <span v-if="items.length > 1" class="home-act__dots">
            <i v-for="(item, i) in items" :key="item.id" :class="{ 'is-active': i === index }" />
          </span>
          <span class="home-act__spacer" />
          <button type="button" class="home-act__later" @click="later">{{ $t('popup.later') }}</button>
        </div>
        <div class="home-act__cta">
          <button type="button" class="home-act__btn" @click="$emit('cta', current)">{{ ctaLabel(current) }}</button>
        </div>
      </div>

      <!-- irregular: mint banner + gift overflow above the card, so each page carries its own card. -->
      <van-swipe
        v-else
        ref="swipe"
        class="home-act__swipe home-act__swipe--irregular"
        :style="swipeStyle"
        :loop="false"
        :touchable="items.length > 1"
        :show-indicators="false"
        @change="onChange"
      >
        <van-swipe-item v-for="(item, i) in items" :key="item.id">
          <div :ref="(el) => setPageRef(el, i)" class="home-irr">
            <img class="home-irr__hero" :src="heroImg" alt="" />
            <div class="home-irr__card">
              <div class="home-irr__scroll">
                <h3 v-if="item.title" class="home-act__title">{{ item.title }}</h3>
                <p v-if="summaryOf(item)" class="home-act__summary home-irr__summary">
                  <span v-for="(part, k) in highlight(summaryOf(item))" :key="k" :class="{ 'is-accent': part.accent }">{{ part.text }}</span>
                </p>
                <div class="home-irr__rows">
                  <div v-for="row in infoRows(item)" :key="row.key" class="home-irr__row">
                    <span class="home-irr__icon"><img :src="row.icon" alt="" /></span>
                    <span class="home-irr__row-text">
                      <span class="home-irr__label">{{ row.label }}</span>
                      <span class="home-irr__value">{{ row.value }}</span>
                    </span>
                  </div>
                </div>
              </div>
              <div class="home-act__pager">
                <span class="home-act__index">{{ i + 1 }}/{{ items.length }}</span>
                <span v-if="items.length > 1" class="home-act__dots">
                  <i v-for="(dot, d) in items" :key="dot.id" :class="{ 'is-active': d === i }" />
                </span>
                <span class="home-act__spacer" />
                <button type="button" class="home-act__later" @click="later">{{ $t('popup.later') }}</button>
              </div>
              <div class="home-act__cta">
                <button type="button" class="home-act__btn" @click="$emit('cta', item)">{{ ctaLabel(item) }}</button>
              </div>
            </div>
            <img class="home-irr__gift" :src="giftImg" alt="" />
          </div>
        </van-swipe-item>
      </van-swipe>

      <button type="button" class="home-act__close" :aria-label="$t('common.close')" @click="close">
        <img :src="closeIcon" alt="" />
      </button>
    </div>
  </van-popup>
</template>

<script>
import activityHeaderImg from '@/assets/images/dialogs/activity_header_dark.png'
import heroImg from '@/assets/images/dialogs/activity_irregular_hero_dark.png'
import giftImg from '@/assets/images/dialogs/activity_irregular_gift_dark.png'
import closeIcon from '@/assets/images/dialogs/dialog_close_dark.svg'
import timerIcon from '@/assets/images/dialogs/activity_row_timer_dark.svg'
import methodIcon from '@/assets/images/dialogs/activity_row_method_dark.svg'
import trophyIcon from '@/assets/images/dialogs/activity_row_trophy_dark.svg'
import { stripHtml } from '@/utils/sanitizeHtml'
import { activityOpensDetail, formatActivityRange, highlightAmounts } from '@/utils/homePopups'

/**
 * Figma card `524:185393` / irregular `1137:249106` / multi `1179:269690`
 * (Flutter `home_activity_dialog.dart`). One dialog per batch of the same `popup_style`.
 */
export default {
  name: 'HomeActivityDialog',
  props: {
    show: { type: Boolean, default: false },
    activities: { type: Array, default: () => [] }
  },
  emits: ['update:show', 'cta', 'closed'],
  data() {
    return {
      activityHeaderImg,
      heroImg,
      giftImg,
      closeIcon,
      overlayStyle: { background: 'rgba(0, 0, 0, 0.7)' },
      index: 0,
      coverFailed: {},
      pageHeight: 0
    }
  },
  computed: {
    items() {
      return this.activities || []
    },
    current() {
      return this.items[this.index] || this.items[0]
    },
    irregular() {
      return !!this.items.length && this.items[0].popupStyle === 'irregular'
    },
    swipeStyle() {
      return this.pageHeight ? { height: `${this.pageHeight}px` } : null
    }
  },
  watch: {
    activities() {
      this.index = 0
      this.coverFailed = {}
      this.pageHeight = 0
      this.pageRefs = []
      this.$nextTick(() => {
        const swipe = this.$refs.swipe
        if (swipe && swipe.swipeTo) swipe.swipeTo(0, { immediate: true })
        this.measure()
      })
    }
  },
  created() {
    this.pageRefs = []
  },
  mounted() {
    this.$nextTick(this.measure)
  },
  methods: {
    setPageRef(el, i) {
      if (el) this.pageRefs[i] = el
    },
    /** Swipe height follows the current page so the close button hugs the card (Flutter AnimatedSize). */
    measure() {
      const el = this.pageRefs[this.index]
      if (el && el.offsetHeight) this.pageHeight = el.offsetHeight
    },
    onOpened() {
      const swipe = this.$refs.swipe
      if (swipe && swipe.resize) swipe.resize()
      this.measure()
    },
    onChange(i) {
      this.index = i
      this.$nextTick(this.measure)
    },
    onCoverError(item) {
      this.coverFailed = { ...this.coverFailed, [item.id]: true }
      this.$nextTick(this.measure)
    },
    /** "Maybe later": next page, or close on the last one. */
    later() {
      const swipe = this.$refs.swipe
      if (this.index < this.items.length - 1 && swipe) swipe.next()
      else this.close()
    },
    close() {
      this.$emit('update:show', false)
    },
    ctaLabel(item) {
      return item && activityOpensDetail(item) ? this.$t('popup.viewDetail') : this.$t('popup.joinNow')
    },
    summaryOf(item) {
      return item.summary || stripHtml(item.bodyHtml)
    },
    highlight(text) {
      return highlightAmounts(text)
    },
    infoRows(item) {
      const time =
        item.displayCycle === 'permanent' ? this.$t('popup.timeUnlimited') : formatActivityRange(item.startAt, item.endAt)
      return [
        { key: 'time', icon: timerIcon, label: this.$t('popup.timeLabel'), value: time || '--' },
        {
          key: 'method',
          icon: methodIcon,
          label: this.$t('popup.methodLabel'),
          value: item.participationMethod || this.$t('popup.methodFallback')
        },
        {
          key: 'reward',
          icon: trophyIcon,
          label: this.$t('popup.rewardLabel'),
          value: item.participationReward || this.$t('popup.rewardFallback')
        }
      ]
    }
  }
}
</script>

<style lang="scss" scoped>
// 750 design px = 2× Flutter pt. Card 327pt wide, radius 20; irregular hero overflows the card top by 85pt.
.home-act {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 654px;

  &__card {
    width: 654px;
    max-height: 1040px;
    border-radius: 40px;
    background: var(--bg-card);
    overflow: hidden;
    transform: translateZ(0);
  }
  &__swipe {
    width: 654px;
    transition: height 0.22s cubic-bezier(0.33, 1, 0.68, 1);
    :deep(.van-swipe__track) {
      align-items: flex-start;
    }
    :deep(.van-swipe-item) {
      height: auto;
    }
  }
  &__page {
    width: 654px;
  }
  &__cover {
    display: block;
    width: 100%;
    height: auto;
    max-height: 720px;
    object-fit: cover;
    object-position: top center;
  }
  &__fallback {
    position: relative;
    min-height: 240px;
  }
  &__fallback-bg {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    max-height: 334px;
    object-fit: cover;
    object-position: top center;
    pointer-events: none;
    // Header art ends on #111; fade it into the #1E1E1E card instead of leaving a seam.
    -webkit-mask-image: linear-gradient(to bottom, #000 30%, transparent 100%);
    mask-image: linear-gradient(to bottom, #000 30%, transparent 100%);
  }
  &__fallback-text {
    position: relative;
    padding: 40px 32px 0;
  }
  &__title {
    margin: 0;
    font-size: 36px;
    line-height: 52px;
    font-weight: 600;
    color: var(--text-primary);
    word-break: break-word;
  }
  &__summary {
    margin: 16px 0 0;
    font-size: 28px;
    line-height: 44px;
    color: var(--text-tertiary);
    word-break: break-word;
    .is-accent {
      color: #c87d2f;
      font-weight: 700;
    }
  }
  &__pager {
    display: flex;
    align-items: center;
    padding: 16px 32px 0;
  }
  &__index {
    font-size: 28px;
    line-height: 40px;
    color: var(--text-tertiary);
  }
  &__dots {
    display: inline-flex;
    margin-left: 20px;
    i {
      width: 16px;
      height: 4px;
      margin-right: 4px;
      border-radius: 4px;
      background: var(--text-disable);
      &:last-child {
        margin-right: 0;
      }
      &.is-active {
        background: var(--accent);
      }
    }
  }
  &__spacer {
    flex: 1;
  }
  &__later {
    padding: 0;
    border: 0;
    background: none;
    font-size: 28px;
    line-height: 40px;
    color: var(--text-tertiary);
  }
  &__cta {
    padding: 24px 32px 32px;
  }
  &__btn {
    display: block;
    width: 100%;
    height: 80px;
    border: 0;
    border-radius: 999px;
    background: var(--accent);
    color: #ffffff;
    font-size: 28px;
    font-weight: 500;
    line-height: 80px;
    &:active {
      background: var(--accent-pressed);
    }
  }
  &__close {
    margin-top: 56px;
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

// Irregular: hero (mint banner + gift, Flutter left 25 / top 0) under the card,
// gift (left 176 / 151pt) re-drawn on top so it spills over the card edge.
.home-irr {
  position: relative;
  width: 654px;
  padding-top: 170px;

  &__hero {
    position: absolute;
    top: 0;
    left: 50px;
    width: 604px;
    height: 348px;
    pointer-events: none;
  }
  &__gift {
    position: absolute;
    top: 0;
    left: 352px;
    width: 302px;
    height: 302px;
    z-index: 2;
    pointer-events: none;
  }
  &__card {
    position: relative;
    z-index: 1;
    max-height: 1040px;
    display: flex;
    flex-direction: column;
    border-radius: 40px;
    background: var(--bg-card);
  }
  &__scroll {
    max-height: 800px;
    overflow-y: auto;
    padding: 60px 32px 0;
    overscroll-behavior: contain;
    scrollbar-width: none;
    &::-webkit-scrollbar {
      display: none;
    }
  }
  &__summary {
    line-height: 44px;
  }
  &__rows {
    margin-top: 48px;
  }
  &__row {
    display: flex;
    align-items: center;
    padding: 24px;
    border-radius: 28px;
    background: var(--bg-card);
    & + & {
      margin-top: 24px;
    }
  }
  &__icon {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 72px;
    height: 72px;
    border-radius: 20px;
    background: rgba(108, 250, 225, 0.2);
    img {
      width: 40px;
      height: 40px;
    }
  }
  &__row-text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    margin-left: 24px;
  }
  &__label {
    font-size: 24px;
    line-height: 32px;
    color: var(--text-tertiary);
  }
  &__value {
    margin-top: 4px;
    font-size: 28px;
    line-height: 40px;
    font-weight: 500;
    color: var(--text-primary);
    word-break: break-word;
  }
}
</style>
