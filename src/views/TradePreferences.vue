<template>
  <div class="prefs">
    <header class="prefs__bar">
      <button type="button" class="prefs__back" :aria-label="$t('common.back')" @click="$router.back()">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M15 18l-6-6 6-6" />
        </svg>
      </button>
      <h1>{{ isEn ? 'Preferences' : '偏好设置' }}</h1>
      <span />
    </header>
    <div class="prefs__body">
      <p class="prefs__section">{{ isEn ? 'Order confirmation' : '下单确认' }}</p>
      <div v-for="row in rows" :key="row.key" class="prefs__row">
        <span>{{ row.label }}</span>
        <van-switch v-model="prefs[row.key]" size="22px" active-color="#03C376" @change="save" />
      </div>
      <p class="prefs__section prefs__section--gap">{{ isEn ? 'Trade page chart' : '交易页k线' }}</p>
      <div class="prefs__card">
        <div class="prefs__preview">
          <i /><i /><i /><i />
          <b class="g" /><b class="r" /><b class="g" />
        </div>
        <div class="prefs__copy">
          <div class="prefs__copy-title">
            <span>{{ isEn ? 'Pull down to expand chart' : '下拉展开k线' }}</span>
            <van-switch v-model="prefs.pullExpandKline" size="20px" active-color="#03C376" @change="save" />
          </div>
          <p>{{ isEn ? 'After pulling to refresh, pull again to view the chart.' : '下拉刷新时，可再次下拉即可查看k线图标' }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { Switch } from 'vant'
import { readTradePrefs } from './Trade.vue'

export default {
  name: 'TradePreferences',
  components: { [Switch.name]: Switch },
  data() {
    return { prefs: readTradePrefs() }
  },
  computed: {
    isEn() {
      return this.$i18n.locale === 'en'
    },
    rows() {
      return [
        { key: 'marketOrderConfirm', label: this.isEn ? 'Market order' : '市价单' },
        { key: 'limitOrderConfirm', label: this.isEn ? 'Limit order' : '限价单' },
        { key: 'closeAllConfirm', label: this.isEn ? 'Close all confirmation' : '一键平仓二次确认' },
        { key: 'cancelAllOrdersConfirm', label: this.isEn ? 'Cancel all orders confirmation' : '取消全部委托二次确认' }
      ]
    }
  },
  methods: {
    save() {
      localStorage.setItem('trade_preferences', JSON.stringify(this.prefs))
    }
  }
}
</script>

<style lang="scss" scoped>
.prefs {
  min-height: 100vh;
  background: var(--bg);
  color: var(--text-primary);
  &__bar {
    display: grid;
    grid-template-columns: 88px 1fr 88px;
    align-items: center;
    height: 88px;
    h1 {
      margin: 0;
      text-align: center;
      font-size: 34px;
      font-weight: 600;
    }
  }
  &__back {
    width: 88px;
    height: 88px;
    border: 0;
    background: transparent;
    color: var(--text-primary);
    svg {
      width: 44px;
      height: 44px;
    }
  }
  &__body {
    padding: 16px 32px 64px;
  }
  &__section {
    margin: 0 0 16px;
    font-size: 24px;
    color: var(--text-tertiary);
    &--gap {
      margin-top: 48px;
    }
  }
  &__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 112px;
    font-size: 28px;
  }
  &__card {
    display: flex;
    gap: 20px;
    padding: 16px;
    border: 1px solid var(--border);
    border-radius: 24px;
  }
  &__preview {
    position: relative;
    flex: none;
    width: 188px;
    height: 244px;
    i {
      position: absolute;
      left: 0;
      border-radius: 8px;
      background: var(--bg-card);
    }
    i:nth-child(1) { top: 0; width: 100%; height: 22px; }
    i:nth-child(2) { top: 26px; width: 55%; height: 22px; }
    i:nth-child(3) { top: 54px; width: 100%; height: 70px; }
    i:nth-child(4) { top: 132px; width: 100%; height: 112px; }
    b {
      position: absolute;
      top: 72px;
      width: 10px;
      height: 34px;
      &.g { background: var(--up); }
      &.r { background: var(--down); }
    }
    b:nth-of-type(1) { left: 12px; }
    b:nth-of-type(2) { left: 36px; top: 80px; height: 22px; }
    b:nth-of-type(3) { left: 60px; top: 68px; }
  }
  &__copy {
    flex: 1;
    p {
      margin: 16px 0 0;
      font-size: 24px;
      line-height: 32px;
      color: var(--text-tertiary);
    }
  }
  &__copy-title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 24px;
  }
}
</style>
