<template>
  <svg class="scan-icon" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">
    <template v-if="name === 'holder'">
      <circle cx="6" cy="4" r="2" />
      <path d="M2 10.5c0-2 1.8-3.2 4-3.2s4 1.2 4 3.2" />
    </template>
    <template v-else-if="name === 'dev'">
      <path d="M2 9.5V4l2.5 2L6 2.5 7.5 6 10 4v5.5z" />
    </template>
    <template v-else-if="name === 'top10'">
      <circle cx="4.2" cy="4" r="1.6" />
      <path d="M1.5 10c0-1.6 1.2-2.6 2.7-2.6S6.9 8.4 6.9 10" />
      <circle cx="8.4" cy="4.6" r="1.2" />
      <path d="M8 7.5c1.5 0 2.5.9 2.5 2.4" />
    </template>
    <template v-else-if="name === 'sniper'">
      <circle cx="6" cy="6" r="3.6" />
      <path d="M6 1v2.6M6 8.4V11M1 6h2.6M8.4 6H11" />
    </template>
    <template v-else-if="name === 'bundle'">
      <rect x="1.8" y="3.4" width="5.4" height="5.4" rx="1" />
      <path d="M4.8 3.4V2.8a1 1 0 0 1 1-1H9.6a1 1 0 0 1 1 1v3.8a1 1 0 0 1-1 1H9" />
    </template>
    <template v-else-if="name === 'insider'">
      <path d="M1 6s1.8-3.4 5-3.4S11 6 11 6 9.2 9.4 6 9.4 1 6 1 6z" />
      <circle cx="6" cy="6" r="1.4" />
    </template>
    <template v-else-if="name === 'shield'">
      <path d="M6 1.2l4 1.4v3c0 2.4-1.7 4-4 5.2-2.3-1.2-4-2.8-4-5.2v-3z" />
    </template>
    <template v-else-if="name === 'tax'">
      <circle cx="3.8" cy="3.8" r="1.2" />
      <circle cx="8.2" cy="8.2" r="1.2" />
      <path d="M9.4 2.6L2.6 9.4" />
    </template>
    <template v-else-if="name === 'flash'">
      <path d="M6.8 1L2.5 6.8h3L5.2 11l4.3-5.8h-3z" fill="currentColor" stroke="none" />
    </template>
    <template v-else-if="name === 'x'">
      <path d="M2 2l8 8M10 2L2 10" />
    </template>
    <template v-else-if="name === 'web'">
      <circle cx="6" cy="6" r="4.5" />
      <path d="M1.5 6h9M6 1.5c1.6 1.4 1.6 7.6 0 9M6 1.5c-1.6 1.4-1.6 7.6 0 9" />
    </template>
    <template v-else-if="name === 'telegram'">
      <path d="M10.6 1.8L1.4 5.4l2.8 1.1 1 3.2 1.6-2 2.6 1.9z" />
    </template>
    <template v-else-if="name === 'chevron'">
      <path d="M2.5 4.5L6 8l3.5-3.5" />
    </template>
    <template v-else-if="name === 'pause'">
      <path d="M4 3v6M8 3v6" stroke-width="1.4" />
    </template>
    <template v-else-if="name === 'play'">
      <path d="M4 2.8v6.4L9.2 6z" fill="currentColor" />
    </template>
    <template v-else-if="name === 'check'">
      <path d="M2.5 6.4L5 8.8l4.5-5" stroke-width="1.4" />
    </template>
  </svg>
</template>

<script>
export default {
  name: 'ScanIcon',
  props: { name: { type: String, required: true } }
}
</script>

<style scoped>
.scan-icon {
  display: block;
  flex-shrink: 0;
}
</style>
