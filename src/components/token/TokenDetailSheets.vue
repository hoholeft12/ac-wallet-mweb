<template>
  <van-popup :show="!!kind" position="bottom" round teleport="body" class="td-sheet" :class="`td-sheet--${kind}`" @update:show="onShow">
    <div class="td-sheet__handle" />

    <!-- 标签定义 -->
    <template v-if="kind === 'tag'">
      <h3 class="td-sheet__title">{{ t('标签定义', 'Tag definitions') }}</h3>
      <div class="tag-row">
        <img :src="tag.icon" alt="" />
        <div>
          <b>{{ tag.title }}</b>
          <p>{{ tag.description }}</p>
        </div>
      </div>
      <button type="button" class="td-sheet__ok" @click="close">{{ t('我知道了', 'Got it') }}</button>
    </template>

    <!-- 安全检测 -->
    <template v-else-if="kind === 'security'">
      <h3 class="td-sheet__title">{{ t('安全检测', 'Security') }}</h3>
      <div class="sec-grid">
        <span v-for="item in securityItems" :key="`l-${item.key}`">{{ item.label }}</span>
      </div>
      <div class="sec-grid sec-grid--values">
        <span v-for="item in securityItems" :key="`v-${item.key}`" :class="item.safe ? 'up' : 'down'">{{ item.yes ? t('是', 'Yes') : t('否', 'No') }}</span>
      </div>
    </template>

    <!-- 总手续费 -->
    <template v-else-if="kind === 'fee'">
      <h3 class="td-sheet__title">{{ t('总手续费', 'Total fees') }}</h3>
      <img class="fee-art" :src="feeArt" alt="" />
      <div class="fee-body">
        <b>{{ feeText }} {{ nativeSymbol }}</b>
        <p>{{ t('总手续费包含优先费、贿赂费、交易费', 'Total fees include priority fees, bribes and transaction fees') }}</p>
      </div>
      <button type="button" class="td-sheet__ok" @click="close">{{ t('我知道了', 'Got it') }}</button>
    </template>

    <!-- 高税 -->
    <template v-else-if="kind === 'highTax'">
      <h3 class="td-sheet__title">{{ t('高税风险提示', 'High tax risk') }}</h3>
      <div class="high-tax">
        <p>{{ t('买入或卖出的综合税率（代币税 + 交易池手续费）达到 10% 及以上，成交后到手数量会明显少于报价，请确认后再交易。', 'The combined buy or sell tax (token tax + pool fee) is 10% or higher. You may receive noticeably less than quoted. Confirm before trading.') }}</p>
        <div class="high-tax__card">
          <div><span>{{ t('买入综合税率', 'Total buy tax') }}</span><b :class="{ down: isHigh(taxInfo.buy) }">{{ taxInfo.buy || '--' }}</b></div>
          <div><span>{{ t('卖出综合税率', 'Total sell tax') }}</span><b :class="{ down: isHigh(taxInfo.sell) }">{{ taxInfo.sell || '--' }}</b></div>
          <div v-if="taxInfo.tokenBuy || taxInfo.tokenSell"><span>{{ t('代币税（买 / 卖）', 'Token tax (buy / sell)') }}</span><b>{{ taxInfo.tokenBuy || '--' }} / {{ taxInfo.tokenSell || '--' }}</b></div>
          <div v-if="taxInfo.platformName && taxInfo.platformFee"><span>{{ taxInfo.platformName }} {{ t('池子手续费', 'pool fee') }}</span><b>{{ taxInfo.platformFee }}</b></div>
        </div>
      </div>
      <button type="button" class="td-sheet__ok" @click="close">{{ t('我知道了', 'Got it') }}</button>
    </template>

    <!-- 社媒 / AI -->
    <template v-else-if="kind === 'social'">
      <div class="social-tabs">
        <span :class="{ 'is-active': socialTab === 0 }" @click="socialTab = 0">{{ t('代币', 'Token') }}</span>
        <span :class="{ 'is-active': socialTab === 1 }" @click="socialTab = 1">{{ t('社媒', 'Social') }}</span>
      </div>
      <template v-if="socialTab === 0">
        <div class="social-token">
          <span class="social-token__avatar">
            <img :src="logo || placeholder" alt="" @error="onLogoError" />
            <img v-if="chainLogo" class="social-token__chain" :src="chainLogo" alt="" />
          </span>
          <span class="social-token__name">
            <b>{{ detail.symbol || '--' }}</b>
            <small>{{ socialAddress }}</small>
          </span>
          <span class="social-token__meta">
            <small><i>{{ t('打满进度', 'Bonding') }}</i> {{ bondingLabel }}</small>
            <small>{{ createdLabel }}</small>
          </span>
        </div>
        <div class="social-ai">{{ detail.description || t('暂无 AI 生成内容', 'No AI-generated content yet') }}</div>
        <p class="social-note">{{ t('AI生成内容：准确性不做保证，仅供参考', 'AI-generated content is for reference only; accuracy is not guaranteed') }}</p>
      </template>
      <template v-else>
        <div class="social-media">
          <template v-if="socialLinks.length">
            <h4>{{ t('社媒', 'Social') }}</h4>
            <div class="social-media__icons">
              <a v-for="link in socialLinks" :key="link.name" :href="link.url" target="_blank" rel="noopener noreferrer"><img :src="link.icon" alt="" /></a>
            </div>
          </template>
          <h4>{{ t('在X搜索', 'Search on X') }}</h4>
          <div class="social-media__search">
            <button type="button" @click="searchX(detail.name)"><img :src="searchIcon" alt="" />{{ t('名字', 'Name') }}</button>
            <button type="button" @click="searchX(address)"><img :src="searchIcon" alt="" />{{ t('合约', 'Contract') }}</button>
          </div>
        </div>
      </template>
      <button type="button" class="td-sheet__ok" @click="close">{{ t('我知道了', 'Got it') }}</button>
    </template>

    <!-- 聪明钱 -->
    <template v-else-if="kind === 'smart'">
      <h3 class="td-sheet__title">{{ t('聪明钱交易详情', 'Smart money trades') }}</h3>
      <div class="smart-head">
        <span>{{ t('地址/时间', 'Address/Time') }}</span>
        <span>{{ t('买入/卖出', 'Buy/Sell') }}</span>
        <span>{{ t('持仓/总利润', 'Position/Total PnL') }}</span>
      </div>
      <div class="smart-list">
        <div v-if="smartLoading" class="td-sheet__state"><van-loading size="24" color="#8C8C8C" /></div>
        <div v-else-if="smartError" class="td-sheet__state">
          <p>{{ t('加载失败', 'Failed to load') }}</p>
          <button type="button" @click="loadSmart">{{ t('重试', 'Retry') }}</button>
        </div>
        <div v-else-if="!smartList.length" class="td-sheet__state empty">
          <span class="empty-art"><img :src="emptyIcon" alt="" /><img class="badge" :src="emptyBadge" alt="" /></span>
          <p>{{ t('暂无数据', 'No data') }}</p>
        </div>
        <div v-for="(row, i) in smartList" :key="`${row.trader_address}-${i}`" class="smart-row">
          <div class="smart-row__addr">
            <b>{{ mask(row.trader_address) }}</b>
            <small>{{ smartTime(row) }}</small>
          </div>
          <div class="smart-row__side">
            <span class="up">{{ usd(row.buy_usd) }}</span>
            <span class="down">{{ usd(row.sell_usd) }}</span>
          </div>
          <div class="smart-row__pos">
            <span>{{ qty(row.holding_amount) }}</span>
            <span :class="pnlClass(row.total_pnl)">{{ pnl(row.total_pnl) }}</span>
          </div>
        </div>
      </div>
    </template>

    <!-- 税费 / 分红 -->
    <template v-else-if="kind === 'tax'">
      <h3 class="td-sheet__title">{{ supportsDividend ? t('税币分红', 'Tax dividend') : t('代币税费', 'Token tax') }}</h3>
      <div class="tax-body">
        <div v-if="dividendLoading && supportsDividend" class="tax-skeleton"><i /><i /><i /></div>
        <template v-else>
          <div v-if="dividend && dividend.swap_fee_high" class="tax-banner">{{ t('买入或卖出的综合税率（代币税 + 交易池手续费）达到 10% 及以上，成交后到手数量会明显少于报价，请确认后再交易。', 'The combined buy or sell tax is 10% or higher. You may receive noticeably less than quoted.') }}</div>
          <div v-if="dividend && supportsDividend && canClaim && !claimSubmitted" class="claim-card">
            <div>
              <b>{{ t('您有一笔可领取的持仓分红', 'You have a holding dividend to claim') }}</b>
              <small>{{ t('可领取：', 'Claimable: ') }}{{ dividend.claimable }} {{ dividend.dividend_token_symbol || 'USDT' }}</small>
              <button type="button" @click="claimOpen = true">{{ t('去领取', 'Claim') }}</button>
            </div>
            <img :src="claimArt" alt="" />
          </div>
          <div class="tax-cards">
            <div><i class="buy" />{{ t('代币买入税：', 'Token buy tax: ') }}{{ taxBuy }}</div>
            <div><i class="sell" />{{ t('代币卖出税：', 'Token sell tax: ') }}{{ taxSell }}</div>
          </div>
          <div v-if="platformName" class="tax-platform">
            <img v-if="platformLogo" :src="platformLogo" alt="" />
            <span v-else class="tax-platform__fallback">{{ platformName.slice(0, 1).toUpperCase() }}</span>
            <b>{{ platformName }}</b>
            <em>{{ platformFee }}</em>
          </div>
          <div v-if="supportsDividend && dividendRows.length" class="tax-rows">
            <div v-for="row in dividendRows" :key="row.label">
              <span>{{ row.label }}</span>
              <b>
                <template v-if="row.symbol">{{ row.symbol }} | </template>{{ row.value }}
                <img v-if="row.copy" :src="copyIcon" alt="" @click="copy(row.copy)" />
              </b>
            </div>
          </div>
          <button v-if="supportsDividend" type="button" class="tax-records" @click="openRecords">{{ t('查看明细', 'View details') }}</button>
        </template>
      </div>
    </template>

    <van-popup v-model:show="claimOpen" position="bottom" round teleport="body" class="td-sheet">
      <div class="td-sheet__handle" />
      <h3 class="td-sheet__title">{{ t('领取分红', 'Claim dividend') }}</h3>
      <div class="claim-confirm">
        <div><span>{{ t('可领取', 'Claimable') }}</span><b>{{ dividend && dividend.claimable }} {{ dividend && (dividend.dividend_token_symbol || 'USDT') }}</b></div>
        <div v-if="dividend && dividend.gas_estimate"><span>Gas</span><b>{{ dividend.gas_estimate }} {{ nativeSymbol }}</b></div>
      </div>
      <button type="button" class="td-sheet__ok" :disabled="claiming" @click="confirmClaim">
        <van-loading v-if="claiming" size="18" color="#111" />
        <template v-else>{{ t('确认领取', 'Confirm claim') }}</template>
      </button>
    </van-popup>

    <van-popup v-model:show="processingOpen" position="bottom" round teleport="body" class="td-sheet">
      <div class="td-sheet__handle" />
      <div class="processing">
        <van-loading size="40" color="#03C376" />
        <b>{{ t('处理中', 'Processing') }}</b>
        <p>{{ processingText }}</p>
      </div>
      <button type="button" class="td-sheet__ok" @click="processingOpen = false">{{ t('我知道了', 'Got it') }}</button>
    </van-popup>

    <van-popup v-model:show="recordsOpen" position="bottom" round teleport="body" class="td-sheet td-sheet--records">
      <div class="td-sheet__handle" />
      <h3 class="td-sheet__title">{{ t('分红明细', 'Dividend records') }}</h3>
      <div class="records">
        <div v-if="recordsLoading" class="td-sheet__state"><van-loading size="24" color="#8C8C8C" /></div>
        <div v-else-if="!records.length" class="td-sheet__state empty">
          <span class="empty-art"><img :src="emptyIcon" alt="" /><img class="badge" :src="emptyBadge" alt="" /></span>
          <p>{{ t('暂无数据', 'No data') }}</p>
        </div>
        <div v-for="(r, i) in records" :key="r.id || i" class="records__row">
          <span><b>{{ r.token_symbol || r.symbol || detail.symbol }}</b><small>{{ smartTime(r) }}</small></span>
          <span><b>{{ r.amount || r.claimable || '0' }} {{ r.dividend_token_symbol || r.symbol || '' }}</b><small>{{ recordStatus(r.status) }}</small></span>
        </div>
      </div>
    </van-popup>
  </van-popup>
</template>

<script>
import { Popup, showToast } from 'vant'
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import feeArt from '@/assets/images/token-detail/fee_total_dark.png'
import claimArt from '@/assets/images/token-detail/dividend_claimable.png'
import copyIcon from '@/assets/images/token-detail/copy_dark.svg'
import searchIcon from '@/assets/images/token-detail/row_search.svg'
import emptyIcon from '@/assets/images/illustrations/kline_empty_doc_dark.svg'
import emptyBadge from '@/assets/images/illustrations/kline_empty_badge_dark.svg'
import xIcon from '@/assets/images/token-detail/social_x_lg.svg'
import webIcon from '@/assets/images/token-detail/social_web_lg.svg'
import tgIcon from '@/assets/images/token-detail/social_tg_lg.svg'
import tiktokIcon from '@/assets/images/token-detail/social_tiktok_lg.svg'
import igIcon from '@/assets/images/token-detail/social_ig_lg.svg'
import ytIcon from '@/assets/images/token-detail/social_yt_lg.svg'
import discordIcon from '@/assets/images/token-detail/social_discord_lg.svg'
import { claimTaxDividend, getDividendRecords, getTaxDividend, getTokenSmartTransactions } from '@/api/token'
import { chainIcon } from '@/utils/chain'
import { copyText } from '@/utils/clipboard'
import { formatAmount, formatNumber } from '@/utils/format'
import { getToken } from '@/utils/request'
import { goLogin } from '@/utils/loginRedirect'

const SOCIALS = [
  ['x', ['twitter_url', 'twitter'], 'x.com', xIcon],
  ['web', ['website_url', 'website'], '', webIcon],
  ['telegram', ['telegram_url', 'telegram'], 't.me', tgIcon],
  ['tiktok', ['tiktok_url', 'tiktok'], 'www.tiktok.com', tiktokIcon],
  ['instagram', ['instagram_url', 'instagram'], 'www.instagram.com', igIcon],
  ['youtube', ['youtube_url', 'youtube'], 'www.youtube.com', ytIcon],
  ['discord', ['discord_url', 'discord'], '', discordIcon]
]

function field(detail, keys) {
  const bags = [detail, detail && detail.links, detail && detail.socials, detail && detail.social]
  for (const bag of bags) {
    if (!bag || typeof bag !== 'object') continue
    for (const key of keys) {
      if (bag[key] !== undefined && bag[key] !== null && String(bag[key]).trim() !== '') return String(bag[key]).trim()
    }
  }
  return ''
}

export function socialLinksOf(detail) {
  if (!detail) return []
  return SOCIALS.map(([name, keys, host, icon]) => {
    let value = field(detail, keys)
    if (!value) return null
    if (host && !value.includes('/') && !value.includes('.')) value = `https://${host}/${value.replace(/^@/, '')}`
    else if (!value.includes('://')) value = `https://${value}`
    return { name, url: value, icon }
  }).filter(Boolean)
}

function listOf(data) {
  if (Array.isArray(data)) return data
  if (!data) return []
  return data.list || data.items || data.records || []
}

function fullTime(raw) {
  if (raw === undefined || raw === null || raw === '') return ''
  const text = String(raw).trim()
  const d = /^\d+$/.test(text) ? new Date(Number(text) > 20000000000 ? Number(text) : Number(text) * 1000) : new Date(text)
  if (Number.isNaN(d.getTime())) return text
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

export default {
  name: 'TokenDetailSheets',
  components: { [Popup.name]: Popup },
  props: {
    kind: { type: String, default: '' },
    detail: { type: Object, default: () => ({}) },
    chain: { type: String, default: '' },
    address: { type: String, default: '' },
    tag: { type: Object, default: () => ({}) },
    feeText: { type: String, default: '0' },
    nativeSymbol: { type: String, default: '' },
    taxInfo: { type: Object, default: () => ({}) },
    securityItems: { type: Array, default: () => [] }
  },
  emits: ['update:kind'],
  data() {
    return {
      placeholder,
      feeArt,
      claimArt,
      copyIcon,
      searchIcon,
      emptyIcon,
      emptyBadge,
      socialTab: 0,
      smartList: [],
      smartLoading: false,
      smartError: false,
      dividend: null,
      dividendLoading: false,
      claimOpen: false,
      claiming: false,
      claimSubmitted: false,
      processingOpen: false,
      processingText: '',
      recordsOpen: false,
      records: [],
      recordsLoading: false
    }
  },
  computed: {
    isEn() {
      return this.$i18n.locale === 'en'
    },
    logo() {
      return this.detail.logo || this.detail.logo_url || ''
    },
    chainLogo() {
      return chainIcon(this.chain)
    },
    socialLinks() {
      return socialLinksOf(this.detail)
    },
    socialAddress() {
      const a = this.address
      return a.length <= 10 ? a : `${a.slice(0, 5)}***${a.slice(-4)}`
    },
    bondingLabel() {
      const b = String(this.detail.bonding_curve ?? '').trim()
      if (!b) return '--'
      return b.endsWith('%') ? b : `${b}%`
    },
    createdLabel() {
      const raw = this.detail.created_at
      if (!raw) return '--'
      const text = fullTime(raw)
      return text ? text.slice(0, 16) : '--'
    },
    security() {
      return (this.detail && this.detail.security) || {}
    },
    tax() {
      return (this.detail && this.detail.tax) || {}
    },
    supportsDividend() {
      if (this.dividend && typeof this.dividend.has_dividend === 'boolean') return this.dividend.has_dividend
      return !!(this.detail.has_dividend || Number(this.detail.dividend_bps) > 0)
    },
    canClaim() {
      return Number(this.dividend && this.dividend.claimable) > 0 && !!getToken()
    },
    taxBuy() {
      const d = this.dividend || {}
      return d.token_buy_tax_bps_str || this.security.token_buy_tax_str || this.tax.token_buy_tax_str || '--'
    },
    taxSell() {
      const d = this.dividend || {}
      return d.token_sell_tax_bps_str || this.security.token_sell_tax_str || this.tax.token_sell_tax_str || '--'
    },
    platformName() {
      return (this.dividend && this.dividend.platform_name) || this.security.platform_name || this.tax.platform_name || ''
    },
    platformFee() {
      return (this.dividend && this.dividend.platform_fee_bps_str) || this.security.platform_fee_str || this.tax.platform_fee_str || '--'
    },
    platformLogo() {
      return (this.dividend && this.dividend.platform_logo_url) || this.security.platform_logo_url || this.tax.platform_logo_url || ''
    },
    dividendRows() {
      const d = this.dividend
      if (!d) return []
      const pct = (bps) => `${Number((Number(bps || 0) / 100).toFixed(2))}%`
      const rows = []
      if (d.min_share_balance) rows.push({ label: this.t('最低持仓要求', 'Minimum holding'), value: `${d.min_share_balance} ${this.detail.symbol || ''}`.trim() })
      if (Number(d.dividend_bps) > 0) rows.push({ label: this.t('持有分红', 'Holding dividend'), symbol: d.dividend_token_symbol || 'USDT', value: pct(d.dividend_bps) })
      if (Number(d.lp_bps) > 0) rows.push({ label: this.t('加流动性', 'Add liquidity'), value: pct(d.lp_bps) })
      if (Number(d.market_bps) > 0) rows.push({ label: this.t('税收金库', 'Tax vault'), value: pct(d.market_bps) })
      if (Number(d.burn_bps) > 0) rows.push({ label: this.t('销毁', 'Burn'), value: pct(d.burn_bps) })
      if (d.deployer) {
        const a = d.deployer
        rows.push({ label: this.t('开发者地址', 'Developer address'), value: a.length > 10 ? `${a.slice(0, 4)}***${a.slice(-4)}` : a, copy: a })
      }
      return rows
    }
  },
  watch: {
    kind(value) {
      if (value === 'smart') this.loadSmart()
      if (value === 'tax') {
        this.claimSubmitted = false
        this.loadDividend()
      }
      if (value === 'social') this.socialTab = 0
    }
  },
  methods: {
    t(zh, en) {
      return this.isEn ? en : zh
    },
    close() {
      this.$emit('update:kind', '')
    },
    onShow(show) {
      if (!show) this.close()
    },
    onLogoError(e) {
      e.target.src = placeholder
    },
    isHigh(value) {
      return parseFloat(String(value || '').replace('%', '')) >= 10
    },
    searchX(query) {
      const q = String(query || '').trim()
      if (!q) return
      window.open(`https://x.com/search?q=${encodeURIComponent(q)}&src=typed_query`, '_blank', 'noopener')
    },
    mask(addr) {
      const a = String(addr || '')
      if (a.length <= 10) return a || '--'
      return `${a.slice(0, 4)}***${a.slice(-4)}`
    },
    smartTime(row) {
      return fullTime(row.created_at || row.tx_timestamp) || '--'
    },
    usd(v) {
      return Number(v) > 0 ? formatAmount(v) : '$0.00'
    },
    qty(v) {
      return Number(v) > 0 ? formatNumber(v, 4) : '0.00'
    },
    pnl(v) {
      const n = Number(v)
      if (!Number.isFinite(n) || n === 0) return '$0.00'
      return `${n > 0 ? '+' : '-'}${formatAmount(Math.abs(n))}`
    },
    pnlClass(v) {
      const n = Number(v)
      if (!n) return ''
      return n > 0 ? 'up' : 'down'
    },
    async loadSmart() {
      this.smartLoading = true
      this.smartError = false
      try {
        const res = await getTokenSmartTransactions(this.chain, this.address, { offset: 0, limit: 20 }, { silent: true })
        if (res && res.ok) this.smartList = listOf(res.data)
        else this.smartError = true
      } catch (e) {
        this.smartError = true
      } finally {
        this.smartLoading = false
      }
    },
    async loadDividend() {
      this.dividendLoading = true
      try {
        const res = await getTaxDividend(this.chain, this.address)
        this.dividend = res && res.ok && res.data ? res.data : null
      } catch (e) {
        this.dividend = null
      } finally {
        this.dividendLoading = false
      }
    },
    async copy(text) {
      const ok = await copyText(text)
      if (ok) showToast(this.$t('common.copied'))
    },
    async confirmClaim() {
      if (!getToken()) {
        goLogin(this.$router, this.$route.fullPath)
        return
      }
      if (this.claiming) return
      this.claiming = true
      try {
        const res = await claimTaxDividend(this.chain, this.address)
        if (res && res.ok) {
          const amount = (res.data && res.data.claimable) || (this.dividend && this.dividend.claimable) || '0'
          const symbol = (this.dividend && this.dividend.dividend_token_symbol) || 'USDT'
          this.claimOpen = false
          this.claimSubmitted = true
          this.close()
          this.processingText = `${amount} ${symbol}`
          this.processingOpen = true
        } else {
          showToast((res && res.error && res.error.message) || this.t('领取失败', 'Claim failed'))
        }
      } catch (e) {
        showToast(this.$t('common.networkError'))
      } finally {
        this.claiming = false
      }
    },
    async openRecords() {
      this.recordsOpen = true
      this.recordsLoading = true
      try {
        const res = await getDividendRecords({ offset: 0, limit: 20 })
        this.records = res && res.ok ? listOf(res.data) : []
      } catch (e) {
        this.records = []
      } finally {
        this.recordsLoading = false
      }
    },
    recordStatus(status) {
      const s = String(status || '').toLowerCase()
      if (s === 'success' || s === 'completed' || s === '1') return this.t('成功', 'Success')
      if (s === 'failed' || s === '2') return this.t('失败', 'Failed')
      if (!s) return ''
      return this.t('处理中', 'Processing')
    }
  }
}
</script>

<style lang="scss">
.td-sheet.van-popup {
  background: #111;
  color: #fff;
  padding-bottom: calc(32px + env(safe-area-inset-bottom));
}
.td-sheet {
  &__handle {
    width: 62px;
    height: 6px;
    margin: 12px auto 0;
    border-radius: 99px;
    background: #8c8c8c;
  }
  &__title {
    height: 96px;
    margin: 0;
    padding: 0 32px 16px;
    display: flex;
    align-items: flex-end;
    font-size: 36px;
    font-weight: 600;
    line-height: 52px;
  }
  &__ok {
    display: flex;
    align-items: center;
    justify-content: center;
    width: calc(100% - 64px);
    height: 88px;
    margin: 32px 32px 16px;
    border: 0;
    border-radius: 999px;
    background: #03c376;
    color: #fff;
    font-size: 30px;
    font-weight: 500;
  }
  &__state {
    padding: 80px 32px;
    text-align: center;
    color: #8c8c8c;
    font-size: 24px;
    &.empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 32px;
    }
    button {
      margin-top: 16px;
      padding: 12px 32px;
      border: 0;
      border-radius: 999px;
      background: #1e1e1e;
      color: #fff;
    }
  }
  &--smart,
  &--records {
    height: 73vh;
    display: flex;
    flex-direction: column;
  }
}
.empty-art {
  position: relative;
  width: 160px;
  height: 160px;
  img:first-child {
    position: absolute;
    left: 32px;
    top: 27px;
    width: 96px;
    height: 106px;
    transform: rotate(-90deg) scaleY(-1);
  }
  .badge {
    position: absolute;
    left: 20px;
    top: 18px;
    width: 43.6px;
    height: 43.6px;
  }
}
.tag-row {
  display: flex;
  align-items: center;
  min-height: 120px;
  padding: 22px 32px;
  img {
    width: 32px;
    height: 32px;
    margin-right: 16px;
  }
  b {
    font-size: 28px;
    font-weight: 500;
  }
  p {
    margin: 4px 0 0;
    font-size: 24px;
    color: #8c8c8c;
  }
}
.sec-grid {
  display: flex;
  padding: 20px 32px 0;
  span {
    flex: 1;
    font-size: 24px;
    color: #8c8c8c;
  }
  &--values {
    padding: 24px 32px 88px;
    span {
      &.up {
        color: #03c376;
      }
      &.down {
        color: #fa5151;
      }
    }
  }
}
.fee-art {
  display: block;
  width: 240px;
  height: 240px;
  margin: 0 auto;
}
.fee-body {
  padding: 0 32px;
  b {
    font-size: 32px;
    font-weight: 500;
  }
  p {
    margin: 16px 0 0;
    font-size: 28px;
    line-height: 40px;
  }
}
.high-tax {
  padding: 16px 32px 0;
  p {
    margin: 0;
    font-size: 28px;
    line-height: 40px;
  }
  &__card {
    margin-top: 24px;
    padding: 16px 24px;
    border-radius: 12px;
    background: #1e1e1e;
    div {
      display: flex;
      justify-content: space-between;
      padding: 8px 0;
      font-size: 24px;
      span {
        color: #8c8c8c;
      }
      b {
        font-weight: 400;
        &.down {
          color: #fa5151;
        }
      }
    }
  }
}
.social-tabs {
  display: flex;
  height: 88px;
  padding-left: 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  span {
    position: relative;
    display: flex;
    align-items: center;
    padding: 0 16px;
    font-size: 32px;
    font-weight: 500;
    color: #8c8c8c;
    &.is-active {
      color: #fff;
      &::after {
        content: '';
        position: absolute;
        left: 50%;
        bottom: 8px;
        width: 32px;
        height: 6px;
        margin-left: -16px;
        border-radius: 2px;
        background: #fff;
      }
    }
  }
}
.social-token {
  display: flex;
  align-items: center;
  padding: 32px 32px 0;
  &__avatar {
    position: relative;
    width: 64px;
    height: 64px;
    margin-right: 24px;
    > img:first-child {
      width: 64px;
      height: 64px;
      border-radius: 50%;
    }
  }
  &__chain {
    position: absolute;
    right: -4px;
    bottom: -4px;
    width: 26px;
    height: 26px;
    border-radius: 50%;
  }
  &__name {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 8px;
    b {
      font-size: 28px;
      font-weight: 600;
    }
    small {
      font-size: 24px;
      color: #8c8c8c;
    }
  }
  &__meta {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 8px;
    font-size: 24px;
    small {
      font-size: 24px;
    }
    i {
      font-style: normal;
      color: #8c8c8c;
    }
  }
}
.social-ai {
  margin: 24px 32px 0;
  padding: 32px;
  border-radius: 24px;
  background: #1e1e1e;
  font-size: 24px;
  line-height: 32px;
  color: rgba(255, 255, 255, 0.8);
}
.social-note {
  margin: 12px 32px 0;
  font-size: 20px;
  color: #8c8c8c;
}
.social-media {
  padding: 24px 32px 0;
  h4 {
    height: 96px;
    margin: 0;
    display: flex;
    align-items: flex-end;
    padding-bottom: 16px;
    font-size: 36px;
    font-weight: 500;
  }
  &__icons {
    display: flex;
    gap: 32px;
    height: 94px;
    align-items: center;
    a {
      display: flex;
      width: 40px;
      height: 40px;
      border-radius: 8px;
      background: #1e1e1e;
    }
    img {
      width: 40px;
      height: 40px;
    }
  }
  &__search {
    display: flex;
    gap: 32px;
    height: 94px;
    align-items: center;
    button {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px;
      border: 0;
      border-radius: 8px;
      background: #1e1e1e;
      color: #fff;
      font-size: 24px;
      img {
        width: 24px;
        height: 24px;
      }
    }
  }
}
.smart-head {
  display: flex;
  height: 72px;
  align-items: center;
  padding: 0 32px;
  font-size: 24px;
  color: #8c8c8c;
  span:first-child {
    width: 350px;
  }
  span:nth-child(2) {
    width: 184px;
  }
  span:last-child {
    flex: 1;
    text-align: right;
  }
}
.smart-list {
  flex: 1;
  overflow-y: auto;
  padding-bottom: 48px;
}
.smart-row {
  display: flex;
  align-items: center;
  height: 124px;
  padding: 8px 32px;
  font-size: 24px;
  &__addr {
    width: 350px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    b {
      font-size: 28px;
      font-weight: 400;
    }
    small {
      color: #8c8c8c;
      font-size: 24px;
    }
  }
  &__side,
  &__pos {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  &__side {
    width: 184px;
  }
  &__pos {
    flex: 1;
    align-items: flex-end;
  }
}
.up {
  color: #03c376;
}
.down {
  color: #fa5151;
}
.tax-body {
  padding: 24px 32px 48px;
}
.tax-skeleton {
  display: flex;
  flex-direction: column;
  gap: 20px;
  i {
    height: 104px;
    border-radius: 12px;
    background: #272727;
    &:first-child {
      height: 176px;
    }
  }
}
.tax-banner {
  margin-bottom: 24px;
  padding: 20px 24px;
  border-radius: 12px;
  background: rgba(250, 81, 81, 0.12);
  color: #fa5151;
  font-size: 24px;
  line-height: 34px;
}
.claim-card {
  display: flex;
  height: 264px;
  margin-bottom: 24px;
  padding: 40px 24px 40px 32px;
  border-radius: 24px;
  background: #1e1e1e;
  overflow: hidden;
  > div {
    flex: 1;
    display: flex;
    flex-direction: column;
    b {
      font-size: 28px;
      font-weight: 500;
    }
    small {
      margin-top: 8px;
      font-size: 24px;
      color: #8c8c8c;
    }
    button {
      width: 160px;
      height: 56px;
      margin-top: auto;
      border: 0;
      border-radius: 999px;
      background: #fff;
      color: #111;
      font-size: 28px;
    }
  }
  img {
    width: 200px;
    height: 200px;
    object-fit: contain;
  }
}
.tax-cards {
  display: flex;
  gap: 20px;
  div {
    flex: 1;
    display: flex;
    align-items: center;
    padding: 24px;
    border-radius: 12px;
    background: #1e1e1e;
    font-size: 26px;
    font-weight: 500;
    i {
      width: 4px;
      height: 32px;
      margin-right: 24px;
      border-radius: 4px;
      &.buy {
        background: #03c376;
      }
      &.sell {
        background: #fa5151;
      }
    }
  }
}
.tax-platform {
  display: flex;
  align-items: center;
  margin-top: 20px;
  padding: 24px;
  border-radius: 12px;
  background: #1e1e1e;
  font-size: 26px;
  img,
  &__fallback {
    width: 40px;
    height: 40px;
    margin-right: 24px;
    border-radius: 50%;
  }
  &__fallback {
    display: flex;
    align-items: center;
    justify-content: center;
    background: #272727;
    color: #8c8c8c;
    font-size: 20px;
  }
  b {
    flex: 1;
    font-weight: 500;
  }
  em {
    font-style: normal;
    font-weight: 500;
  }
}
.tax-rows {
  display: flex;
  flex-direction: column;
  gap: 24px;
  margin-top: 20px;
  padding: 24px;
  border-radius: 12px;
  background: #1e1e1e;
  div {
    display: flex;
    justify-content: space-between;
    font-size: 24px;
    span {
      color: #8c8c8c;
    }
    b {
      display: flex;
      align-items: center;
      font-weight: 400;
      img {
        width: 28px;
        height: 28px;
        margin-left: 8px;
      }
    }
  }
}
.tax-records {
  width: 100%;
  height: 80px;
  margin-top: 40px;
  border: 0;
  border-radius: 999px;
  background: #03c376;
  color: #fff;
  font-size: 28px;
  font-weight: 500;
}
.claim-confirm {
  margin: 24px 32px 0;
  padding: 24px;
  border-radius: 12px;
  background: #1e1e1e;
  div {
    display: flex;
    justify-content: space-between;
    padding: 12px 0;
    font-size: 26px;
    span {
      color: #8c8c8c;
    }
  }
}
.processing {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 48px 32px 0;
  b {
    font-size: 32px;
  }
  p {
    margin: 0;
    color: #8c8c8c;
    font-size: 26px;
  }
}
.records {
  flex: 1;
  overflow-y: auto;
  &__row {
    display: flex;
    justify-content: space-between;
    padding: 20px 32px;
    span {
      display: flex;
      flex-direction: column;
      gap: 6px;
      &:last-child {
        align-items: flex-end;
      }
    }
    b {
      font-size: 28px;
      font-weight: 500;
    }
    small {
      font-size: 22px;
      color: #8c8c8c;
    }
  }
}
</style>
