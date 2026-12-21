<template>
  <div class="trades">
    <div class="activity-chips">
      <button
        v-for="tag in tags"
        :key="tag.key"
        type="button"
        :class="{ 'is-active': tag.key === activeTag }"
        @click="selectTag(tag.key)"
      >{{ chipLabel(tag) }}</button>
    </div>
    <div class="trades__head">
      <span class="trades__col-a">{{ isEn ? 'Type/Time' : '类型/时间' }}</span>
      <span class="trades__col-b">{{ isEn ? 'Value/Price' : '价值/价格' }}</span>
      <span class="trades__col-c">{{ isEn ? 'Address' : '地址' }}</span>
      <span class="trades__col-d">Txn</span>
    </div>

    <div v-if="loading && !list.length" class="list-skeleton"><i v-for="n in 6" :key="n" /></div>
    <div v-else-if="error && !list.length" class="list-empty">
      <span class="list-empty__art"><img :src="emptyDoc" alt="" /><img class="badge" :src="emptyBadge" alt="" /></span>
      <p>{{ isEn ? 'Failed to load' : '加载失败' }}</p>
    </div>
    <van-list
      v-else
      v-model:loading="loading"
      :finished="finished"
      :immediate-check="false"
      @load="loadMore"
    >
      <div v-if="finished && !list.length" class="list-empty">
        <span class="list-empty__art"><img :src="emptyDoc" alt="" /><img class="badge" :src="emptyBadge" alt="" /></span>
        <p>{{ isEn ? 'No activity' : '暂无交易活动' }}</p>
      </div>
      <div v-for="item in list" :key="item.key" class="trades__row" @click="openDetail(item)">
        <div class="trades__col-a">
          <div class="trades__amount" :class="item.buy ? 'up' : 'down'">
            <span class="trades__side" :class="item.buy ? 'up' : 'down'">{{ item.buy ? 'B' : 'S' }}</span>
            {{ item.buy ? '+' : '-' }}{{ item.amount }}
          </div>
          <div class="trades__meta">{{ item.time }}</div>
        </div>
        <div class="trades__col-b">
          <div class="trades__value">{{ item.usd }}</div>
          <div class="trades__meta">{{ item.price }}</div>
        </div>
        <div class="trades__col-c">
          <div class="trades__value">{{ item.trader }}</div>
          <span v-if="item.icons.length" class="tag-icons">
            <img v-for="icon in item.icons" :key="icon.key" :src="icon.icon" alt="" />
          </span>
        </div>
        <div class="trades__col-d">
          <img v-if="item.url" :src="txnIconSrc" alt="Txn" @click.stop="openTxn(item)" />
        </div>
      </div>
    </van-list>

    <van-popup v-model:show="detailOpen" position="bottom" round teleport="body" class="trade-info">
      <div class="trade-info__handle" />
      <template v-if="selected && activeTag !== 'smart'">
        <h3 class="trade-info__title">{{ isEn ? 'Trade details' : '交易详情' }}</h3>
        <div class="trade-info__head">
          <span class="trade-info__addr">{{ isEn ? 'Address/Time' : '地址/时间' }}</span>
          <span class="trade-info__action">{{ isEn ? 'Action' : '操作' }}</span>
          <span class="trade-info__vol">{{ isEn ? 'Volume' : '成交额' }}</span>
        </div>
        <div class="trade-info__row">
          <div class="trade-info__addr">
            <b>{{ selected.trader }}</b>
            <small>{{ selected.relative }}</small>
          </div>
          <div class="trade-info__action">
            <span :class="selected.buy ? 'up' : 'down'">{{ selected.buy ? (isEn ? 'Buy' : '买入') : (isEn ? 'Sell' : '卖出') }}</span>
            <span class="down">{{ selected.quoteAmount }}</span>
          </div>
          <div class="trade-info__vol">
            <span>{{ selected.amount }}</span>
            <span :class="selected.buy ? 'up' : 'down'">{{ selected.usd }}</span>
          </div>
        </div>
      </template>
      <template v-else-if="selected">
        <h3 class="trade-info__title">{{ isEn ? 'Smart money trade details' : '聪明钱交易详情' }}</h3>
        <div class="trade-info__card">
          <div><span>{{ isEn ? 'Address' : '地址' }}</span><b>{{ selected.trader }}</b></div>
          <div><span>{{ isEn ? 'Type' : '类型' }}</span><b :class="selected.buy ? 'up' : 'down'">{{ selected.buy ? (isEn ? 'Buy' : '买入') : (isEn ? 'Sell' : '卖出') }}</b></div>
          <div><span>{{ isEn ? 'Volume' : '成交额' }}</span><b>{{ selected.usd }}</b></div>
          <div><span>{{ isEn ? 'Amount' : '数量' }}</span><b>{{ selected.amount }}</b></div>
          <div><span>{{ isEn ? 'Time' : '时间' }}</span><b>{{ selected.shortTime }}</b></div>
          <div v-if="selected.dex"><span>DEX</span><b>{{ selected.dex }}</b></div>
          <div><span>Txn</span><b>{{ selected.hashShort }}</b></div>
        </div>
      </template>
    </van-popup>
  </div>
</template>

<script>
import { Popup, List } from 'vant'
import { getTokenHolders, getTokenTransactions } from '@/api/token'
import { getSmartMoneyFollows } from '@/api/signal'
import { formatAmount, formatPrice, formatTimeAgo } from '@/utils/format'
import { dexLabel } from '@/utils/chain'
import { getToken } from '@/utils/request'
import wsClient from '@/utils/ws'
import {
  ACTIVITY_TAGS,
  emptyBadge,
  emptyDoc,
  fullDateTime,
  shortAddr,
  tagIcons,
  txExplorerUrl,
  txnIcon
} from './tokenActivity'

const LIMIT = 20
const MAX_LIVE = 80

export default {
  name: 'TokenTradesPanel',
  components: { [Popup.name]: Popup, [List.name]: List },
  props: {
    chain: { type: String, required: true },
    address: { type: String, required: true },
    txTopic: { type: String, default: '' },
    deployer: { type: String, default: '' }
  },
  data() {
    return {
      emptyDoc,
      emptyBadge,
      tags: ACTIVITY_TAGS,
      activeTag: 'all',
      list: [],
      counts: {},
      page: 0,
      loading: false,
      finished: false,
      error: false,
      addressFilter: null,
      detailOpen: false,
      selected: null,
      seq: 0
    }
  },
  computed: {
    isEn() {
      return this.$i18n.locale === 'en'
    },
    txnIconSrc() {
      return txnIcon(this.chain)
    }
  },
  watch: {
    txTopic: {
      immediate: true,
      handler() {
        this.syncWs()
      }
    }
  },
  mounted() {
    this.loadCounts()
    this.reload()
  },
  beforeUnmount() {
    this.unsubWs()
  },
  methods: {
    chipLabel(tag) {
      const base = this.isEn ? tag.en : tag.zh
      if (tag.key === 'all') return base
      const n = Number(this.counts[tag.key]) || 0
      if (tag.key === this.activeTag || n > 0) return `${base}(${n})`
      return base
    },
    async loadCounts() {
      try {
        const res = await getTokenHolders(this.chain, this.address, { offset: 0, limit: 1, tag: 'all' }, { silent: true })
        if (res && res.ok && res.data) this.counts = res.data.counts || {}
      } catch (e) {
        this.counts = {}
      }
    },
    async prepareFilter() {
      const tag = this.activeTag
      this.addressFilter = null
      if (['all', 'smart', 'deployer'].includes(tag)) return
      try {
        if (tag === 'follow') {
          if (!getToken()) {
            this.addressFilter = new Set()
            return
          }
          const res = await getSmartMoneyFollows({ silent: true })
          const rows = (res && res.ok && (Array.isArray(res.data) ? res.data : res.data.list || res.data.items)) || []
          this.addressFilter = new Set(
            rows
              .filter((f) => !f.chain || String(f.chain).toLowerCase() === this.chain || (this.chain === 'sol' && f.chain === 'solana'))
              .map((f) => String(f.address || f.trader_address || '').toLowerCase())
              .filter(Boolean)
          )
          return
        }
        if (tag === 'sniper' || tag === 'insider') {
          const res = await getTokenHolders(this.chain, this.address, { offset: 0, limit: 100, tag }, { silent: true })
          const rows = (res && res.ok && res.data && res.data.list) || []
          this.addressFilter = new Set(rows.map((h) => String(h.user_address || '').toLowerCase()))
          return
        }
        if (tag === 'bot') {
          this.addressFilter = 'tags'
        }
      } catch (e) {
        this.addressFilter = new Set()
      }
    },
    async selectTag(tag) {
      if (tag === this.activeTag) return
      this.activeTag = tag
      await this.reload()
    },
    async reload() {
      this.seq += 1
      this.list = []
      this.page = 0
      this.finished = false
      this.error = false
      await this.prepareFilter()
      await this.fetchPage()
    },
    async loadMore() {
      if (this.finished) return
      await this.fetchPage()
    },
    params() {
      const p = { offset: this.page, limit: LIMIT, method: 'token' }
      if (this.activeTag === 'smart') p.source = 'smart'
      if (this.activeTag === 'deployer' && this.deployer) p.trader = this.deployer
      return p
    },
    accepts(t) {
      if (this.addressFilter === 'tags') {
        return (t.trader_tags || t.tags || []).some((tag) => String(tag).toLowerCase() === 'bot')
      }
      if (this.addressFilter instanceof Set) {
        return this.addressFilter.has(String(t.trader_address || '').toLowerCase())
      }
      return true
    },
    async fetchPage() {
      const seq = this.seq
      if (this.activeTag === 'deployer' && !this.deployer) {
        this.finished = true
        this.loading = false
        return
      }
      this.loading = true
      try {
        let guard = 0
        let added = 0
        while (guard < 5 && !added) {
          guard += 1
          const res = await getTokenTransactions(this.chain, this.address, this.params(), { silent: true })
          if (seq !== this.seq) return
          if (!res || !res.ok) throw new Error('trades')
          const rows = (res.data && (res.data.list || res.data.items)) || []
          const seen = new Set(this.list.map((r) => r.key))
          const mapped = rows
            .filter((t) => this.accepts(t))
            .map((t) => this.toRow(t))
            .filter((r) => !seen.has(r.key) && seen.add(r.key))
          this.list.push(...mapped)
          added = mapped.length
          this.page += 1
          if (rows.length < LIMIT) {
            this.finished = true
            break
          }
          if (this.addressFilter === null || added) break
        }
      } catch (e) {
        if (seq === this.seq) {
          this.error = true
          this.finished = true
        }
      } finally {
        if (seq === this.seq) this.loading = false
      }
    },
    syncWs() {
      this.unsubWs()
      if (!this.txTopic) return
      this._wsOff = wsClient.subscribe(this.txTopic, (payload) => {
        if (!payload || this.activeTag !== 'all') return
        const row = this.toRow({
          ...payload,
          tx_hash: payload.id || payload.tx_hash || payload.hash,
          type: payload.type,
          tx_timestamp: payload.timestamp
        })
        if (this.list.some((r) => r.key === row.key)) return
        row.live = true
        const live = [row, ...this.list.filter((r) => r.live)].slice(0, MAX_LIVE)
        this.list = [...live, ...this.list.filter((r) => !r.live)]
      })
    },
    unsubWs() {
      if (this._wsOff) {
        this._wsOff()
        this._wsOff = null
      }
    },
    toRow(t) {
      const type = t.tx_type || t.type
      const buy = String(type || '').toLowerCase() === 'buy'
      const hash = t.tx_hash || t.hash || ''
      const stamp = t.created_at || t.tx_timestamp || t.timestamp
      let icons = tagIcons(t.trader_tags || t.tags)
      if (!icons.length && this.activeTag === 'smart') icons = tagIcons(['smart'])
      return {
        key: `${hash || t.id}-${t.log_index || ''}-${t.trader_address || ''}`,
        buy,
        amount: formatAmount(t.base_token_amount, { prefix: '' }),
        time: fullDateTime(stamp),
        shortTime: fullDateTime(stamp, false),
        relative: formatTimeAgo(t.tx_timestamp || t.created_at || t.timestamp),
        usd: formatAmount(t.usd_amount || t.usd_total),
        quoteAmount: formatAmount(t.quote_token_amount),
        price: formatPrice(t.base_token_usd_price),
        trader: shortAddr(t.trader_address),
        dex: t.protocol || t.dex ? dexLabel(t.protocol || t.dex) : '',
        icons,
        hashShort: shortAddr(hash),
        url: t.explorer_url || txExplorerUrl(this.chain, hash)
      }
    },
    openDetail(item) {
      this.selected = item
      this.detailOpen = true
    },
    openTxn(item) {
      if (item.url) window.open(item.url, '_blank', 'noopener')
    }
  }
}
</script>

<style lang="scss" scoped>
.activity-chips {
  display: flex;
  gap: 12px;
  padding: 24px 32px 24px 24px;
  overflow-x: auto;
  &::-webkit-scrollbar {
    display: none;
  }
  button {
    flex-shrink: 0;
    padding: 12px 8px;
    border: 0;
    border-radius: 12px;
    background: transparent;
    color: var(--text-tertiary);
    font-size: 24px;
    line-height: 32px;
    &.is-active {
      background: #1e1e1e;
      color: var(--text-primary);
    }
  }
}
.tag-icons {
  display: inline-flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 8px;
  img {
    width: 24px;
    height: 24px;
  }
}
.list-skeleton {
  padding: 8px 32px;
  i {
    display: block;
    height: 88px;
    margin-bottom: 24px;
    border-radius: 12px;
    background: #1e1e1e;
  }
}
.list-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 96px 32px;
  color: var(--text-tertiary);
  font-size: 24px;
  &__art {
    position: relative;
    width: 160px;
    height: 160px;
    img {
      width: 100%;
      height: 100%;
    }
    .badge {
      position: absolute;
      right: 8px;
      bottom: 16px;
      width: 64px;
      height: 64px;
    }
  }
  p {
    margin: 16px 0 0;
  }
}
.trades {
  &__head,
  &__row {
    display: flex;
    align-items: center;
    padding: 0 32px;
  }
  &__head {
    height: 56px;
    font-size: 24px;
    color: var(--text-tertiary);
  }
  &__row {
    height: 124px;
  }
  &__col-a {
    width: 240px;
    flex-shrink: 0;
    min-width: 0;
  }
  &__col-b {
    width: 136px;
    flex-shrink: 0;
    text-align: right;
  }
  &__col-c {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
  }
  &__col-d {
    width: 94px;
    flex-shrink: 0;
    display: flex;
    justify-content: flex-end;
    img {
      width: 32px;
      height: 32px;
    }
  }
  &__amount {
    display: flex;
    align-items: center;
    font-size: 24px;
    font-weight: 600;
    line-height: 32px;
    white-space: nowrap;
  }
  &__side {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    margin-right: 8px;
    border-radius: 16px;
    font-size: 20px;
    font-weight: 400;
    &.up {
      background: rgba(3, 195, 118, 0.14);
    }
    &.down {
      background: rgba(250, 81, 81, 0.14);
    }
  }
  &__value {
    font-size: 24px;
    font-weight: 600;
    line-height: 32px;
    color: var(--text-primary);
    white-space: nowrap;
  }
  &__meta {
    margin-top: 8px;
    overflow: hidden;
    font-size: 20px;
    line-height: 28px;
    color: var(--text-tertiary);
    white-space: nowrap;
    text-overflow: ellipsis;
  }
}
.up {
  color: #03c376;
}
.down {
  color: #fa5151;
}

.trade-info {
  background: #111;
  color: #fff;
  padding-bottom: calc(48px + env(safe-area-inset-bottom));
  &__handle {
    width: 62px;
    height: 6px;
    margin: 16px auto 0;
    border-radius: 6px;
    background: #3a3a3a;
  }
  &__title {
    height: 96px;
    margin: 0;
    padding: 0 32px;
    display: flex;
    align-items: flex-end;
    padding-bottom: 16px;
    font-size: 36px;
    font-weight: 500;
    box-sizing: border-box;
  }
  &__head,
  &__row {
    display: flex;
    align-items: center;
    padding: 8px 32px;
  }
  &__head {
    font-size: 24px;
    color: #8c8c8c;
  }
  &__row {
    height: 124px;
    padding-bottom: 48px;
  }
  &__addr {
    width: 350px;
    flex-shrink: 0;
  }
  &__action {
    flex: 1;
  }
  &__vol {
    width: 188px;
    text-align: right;
  }
  &__addr,
  &__action,
  &__vol {
    display: flex;
    flex-direction: column;
    gap: 8px;
    font-size: 24px;
    b {
      font-size: 28px;
      font-weight: 400;
    }
    small {
      color: #8c8c8c;
    }
  }
  &__vol {
    align-items: flex-end;
  }
  &__card {
    margin: 16px 32px 0;
    padding: 32px;
    border-radius: 24px;
    background: #1e1e1e;
    div {
      display: flex;
      justify-content: space-between;
      gap: 24px;
      font-size: 24px;
      & + div {
        margin-top: 24px;
      }
    }
    span {
      color: #8c8c8c;
    }
    b {
      font-weight: 400;
      text-align: right;
    }
  }
}
</style>
