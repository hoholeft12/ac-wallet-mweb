<template>
  <div class="home-popups-host">
    <home-announcement-dialog
      v-model:show="announcementShow"
      :announcement="announcement"
      @view-detail="onAnnouncementDetail"
      @closed="release('announcement')"
    />
    <home-activity-dialog v-model:show="activityShow" :activities="batch" @cta="onActivityCta" @closed="release('activity')" />
    <home-content-detail-sheet v-model:show="detailShow" :item="detailItem" @open-link="openLink" @closed="release('detail')" />
  </div>
</template>

<script>
import HomeAnnouncementDialog from './HomeAnnouncementDialog.vue'
import HomeActivityDialog from './HomeActivityDialog.vue'
import HomeContentDetailSheet from './HomeContentDetailSheet.vue'
import { getActivities, getAnnouncements } from '@/api/home'
import {
  activitiesToPrompt,
  activityCtaAction,
  activitySessionAttempted,
  announcementSessionAttempted,
  announcementsToPrompt,
  debugPopupData,
  dismissAnnouncement,
  groupActivityPopups,
  isDebugPopups,
  markActivityBatchShown,
  markActivitySessionAttempted,
  markAnnouncementSessionAttempted,
  parseActivities,
  parseAnnouncements,
  resolveDestination
} from '@/utils/homePopups'

/**
 * Home popup queue: announcement → activity batches (one dialog per same-style batch) → detail sheet.
 * `#/?debug_popups=1` skips the API and caps and plays a mock sequence for visual QA.
 */
export default {
  name: 'HomePopupsHost',
  components: { HomeAnnouncementDialog, HomeActivityDialog, HomeContentDetailSheet },
  data() {
    return {
      announcement: null,
      announcementShow: false,
      batch: [],
      activityShow: false,
      detailItem: null,
      detailShow: false
    }
  },
  created() {
    this.alive = true
    this.debug = false
    this.waiters = {}
    this.pendingDetail = null
    this.pendingRoute = null
  },
  mounted() {
    this.run()
  },
  beforeUnmount() {
    this.alive = false
    Object.keys(this.waiters).forEach((key) => this.release(key))
  },
  methods: {
    waitFor(key) {
      return new Promise((resolve) => {
        this.waiters[key] = resolve
      })
    },
    release(key) {
      const resolve = this.waiters[key]
      delete this.waiters[key]
      if (resolve) resolve()
    },

    async run() {
      const preferEnglish = this.$i18n.locale === 'en'
      this.debug = isDebugPopups(this.$route.query)
      if (this.debug) {
        const { announcements, activities } = debugPopupData(preferEnglish)
        await this.showAnnouncement(announcements[0])
        for (const batch of groupActivityPopups(activities)) {
          if (!this.alive) return
          await this.showActivityBatch(batch)
        }
        return
      }
      await this.runAnnouncement(preferEnglish)
      if (this.alive) await this.runActivities(preferEnglish)
    },

    async runAnnouncement(preferEnglish) {
      if (announcementSessionAttempted()) return
      let res
      try {
        res = await getAnnouncements(undefined, { silent: true })
      } catch (e) {
        return
      }
      // A failed request doesn't use up the session; the next Home visit retries.
      if (!res || !res.ok) return
      // Left Home before the list came back: keep the session open so the next visit can still prompt.
      if (!this.alive) return
      const candidates = announcementsToPrompt(parseAnnouncements(res.data, preferEnglish))
      markAnnouncementSessionAttempted()
      if (!candidates.length) return
      await this.showAnnouncement(candidates[0])
    },

    async runActivities(preferEnglish) {
      if (activitySessionAttempted()) return
      let res
      try {
        res = await getActivities(undefined, { silent: true })
      } catch (e) {
        return
      }
      if (!res || !res.ok || !this.alive) return
      const now = new Date()
      const candidates = activitiesToPrompt(parseActivities(res.data, preferEnglish), { now })
      if (!candidates.length) {
        markActivitySessionAttempted()
        return
      }
      for (const batch of groupActivityPopups(candidates)) {
        // Leaving Home mid-queue keeps the session open so the rest can show next time.
        if (!this.alive) return
        await this.showActivityBatch(batch)
        markActivityBatchShown(batch, now)
      }
      markActivitySessionAttempted()
    },

    async showAnnouncement(item) {
      if (!item) return
      this.announcement = item
      this.announcementShow = true
      await this.waitFor('announcement')
      await this.flushPending()
    },

    async showActivityBatch(batch) {
      this.batch = batch
      this.activityShow = true
      await this.waitFor('activity')
      await this.flushPending()
    },

    /** Runs the follow-up chosen in a dialog once its leave transition is done. */
    async flushPending() {
      const detail = this.pendingDetail
      const route = this.pendingRoute
      this.pendingDetail = null
      this.pendingRoute = null
      if (!this.alive) return
      if (detail) {
        this.detailItem = detail
        this.detailShow = true
        await this.waitFor('detail')
        return
      }
      if (route) this.$router.push(route)
    },

    /** "View details": never prompt this announcement again, then open the detail. */
    onAnnouncementDetail(item) {
      if (!this.debug) dismissAnnouncement(item.id)
      this.pendingDetail = item
      this.announcementShow = false
    },

    onActivityCta(activity) {
      const action = activityCtaAction(activity)
      if (action && action.detail) this.pendingDetail = activity
      // New tabs must open inside the click gesture or the popup blocker eats them.
      else if (action && action.url) window.open(action.url, '_blank', 'noopener')
      else if (action && action.route) this.pendingRoute = action.route
      else if (activity.jumpType === 'invite') {
        window.open('https://invite.astracorewallet.app/h5/download', '_blank', 'noopener')
      }
      this.activityShow = false
    },

    openLink(link) {
      const action = resolveDestination(link)
      if (!action) return
      if (action.url) {
        window.open(action.url, '_blank', 'noopener')
        return
      }
      this.detailShow = false
      this.$router.push(action.route)
    }
  }
}
</script>

<style lang="scss" scoped>
.home-popups-host {
  display: none;
}
</style>
