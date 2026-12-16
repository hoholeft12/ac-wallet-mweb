<template>
  <div class="page-history">
    <header class="page-history__bar">
      <button class="page-history__back" type="button" :aria-label="$t('common.back')" @click="goBack">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M15 18l-6-6 6-6" />
        </svg>
      </button>
      <h1 class="page-history__title">{{ $t('assets.historyTitle') }}</h1>
      <span class="page-history__spacer" />
    </header>

    <!-- Guest state -->
    <section v-if="!loggedIn" class="page-history__guest">
      <div class="page-history__guest-card">
        <div class="page-history__guest-title">{{ $t('assets.guestTitle') }}</div>
        <div class="page-history__guest-desc">{{ $t('assets.guestDesc') }}</div>
        <button class="page-history__cta" type="button" @click="goLogin">{{ $t('assets.guestCta') }}</button>
      </div>
    </section>

    <template v-else>
      <nav class="page-history__tabs">
        <span
          class="page-history__tab"
          :class="{ 'is-active': tab === 'orders' }"
          @click="switchTab('orders')"
        >
          {{ $t('assets.historyOrders') }}
          <i v-if="tab === 'orders'" />
        </span>
        <span
          class="page-history__tab"
          :class="{ 'is-active': tab === 'transfers' }"
          @click="switchTab('transfers')"
        >
          {{ $t('assets.historyTransfers') }}
          <i v-if="tab === 'transfers'" />
        </span>
        <span
          class="page-history__tab"
          :class="{ 'is-active': tab === 'swap' }"
          @click="switchTab('swap')"
        >
          {{ $t('assets.historySwaps') }}
          <i v-if="tab === 'swap'" />
        </span>
      </nav>

      <van-pull-refresh
        v-model="refreshing"
        class="page-history__refresh"
        :success-text="$t('common.refreshSuccess')"
        @refresh="onRefresh"
      >
        <van-list
          v-model:loading="loading"
          v-model:error="error"
          :finished="finished"
          :finished-text="items.length ? '' : ''"
          :loading-text="$t('common.loading')"
          :error-text="isEn ? 'Failed to load, tap to retry' : '加载失败，点击重试'"
          @load="onLoadMore"
        >
          <div v-if="!loading && !error && !items.length" class="page-history__empty">
            <p>{{ $t('assets.historyEmpty') }}</p>
          </div>

          <!-- Orders tab -->
          <div v-else-if="tab === 'orders'" class="page-history__list">
            <article v-for="o in orderRows" :key="o.id" class="page-history__card">
              <div class="page-history__card-top">
                <div class="page-history__card-left">
                  <span class="page-history__badge" :class="o.buy ? 'is-up' : 'is-down'">{{ o.typeText }}</span>
                  <span class="page-history__symbol">{{ o.pair }}</span>
                  <span v-if="o.chain" class="page-history__chain">{{ chainName(o.chain) }}</span>
                </div>
                <span class="page-history__status" :class="o.statusClass">{{ o.statusText }}</span>
              </div>

              <div class="page-history__card-grid">
                <div class="page-history__kv">
                  <span class="page-history__k">{{ $t('assets.sendAmount') }}</span>
                  <span class="page-history__v">{{ o.amountIn }}</span>
                </div>
                <div class="page-history__kv page-history__kv--right">
                  <span class="page-history__k">USD</span>
                  <span class="page-history__v">{{ o.valueUsd }}</span>
                </div>
              </div>

              <div class="page-history__card-foot">
                <span class="page-history__time">{{ o.time }}</span>
                <div class="page-history__foot-right">
                  <button
                    v-if="o.txHash"
                    type="button"
                    class="page-history__hash"
                    @click="copyHash(o.txHash)"
                  >
                    <span>{{ shortHash(o.txHash) }}</span>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                      <rect x="9" y="9" width="13" height="13" rx="2" />
                      <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
                    </svg>
                  </button>
                  <button
                    v-if="o.cancelable"
                    type="button"
                    class="page-history__cancel"
                    :disabled="cancelingId === o.id"
                    @click="onCancelOrder(o)"
                  >
                    {{ $t('common.cancel') }}
                  </button>
                </div>
              </div>
            </article>
          </div>

          <!-- Swap tab -->
          <div v-else-if="tab === 'swap'" class="page-history__list">
            <article
              v-for="s in swapRows"
              :key="s.id"
              class="page-history__card"
              @click="openSwap(s)"
            >
              <div class="page-history__card-top">
                <div class="page-history__card-left">
                  <span class="page-history__badge is-out">{{ isEn ? 'Swap' : '兑换' }}</span>
                  <span class="page-history__symbol">{{ s.fromSymbol }} → {{ s.toSymbol }}</span>
                </div>
                <span class="page-history__status" :class="s.statusClass">{{ s.statusText }}</span>
              </div>
              <div class="page-history__card-grid">
                <div class="page-history__kv">
                  <span class="page-history__k">{{ isEn ? 'Pay' : '支付' }}</span>
                  <span class="page-history__v">-{{ s.fromAmount }} {{ s.fromSymbol }}</span>
                </div>
                <div class="page-history__kv page-history__kv--right">
                  <span class="page-history__k">{{ isEn ? 'Receive' : '获得' }}</span>
                  <span class="page-history__v up">+{{ s.toAmount }} {{ s.toSymbol }}</span>
                </div>
              </div>
              <div class="page-history__card-foot">
                <span class="page-history__time">{{ s.time }}</span>
                <span v-if="s.txHash" class="page-history__hash">{{ shortHash(s.txHash) }}</span>
              </div>
            </article>
          </div>

          <!-- Transfers tab -->
          <div v-else class="page-history__list">
            <article v-for="t in transferRows" :key="t.id" class="page-history__card">
              <div class="page-history__card-top">
                <div class="page-history__card-left">
                  <span class="page-history__badge" :class="t.isIn ? 'is-up' : 'is-out'">{{ t.dirText }}</span>
                  <span class="page-history__symbol">{{ t.symbol }}</span>
                  <span v-if="t.chain" class="page-history__chain">{{ chainName(t.chain) }}</span>
                </div>
                <span class="page-history__status" :class="t.statusClass">{{ t.statusText }}</span>
              </div>

              <div class="page-history__card-grid">
                <div class="page-history__kv">
                  <span class="page-history__k">{{ t.isIn ? 'From' : 'To' }}</span>
                  <span class="page-history__v page-history__v--mono">{{ t.counterparty }}</span>
                </div>
                <div class="page-history__kv page-history__kv--right">
                  <span class="page-history__k">{{ $t('assets.sendAmount') }}</span>
                  <span class="page-history__v" :class="t.isIn ? 'up' : ''">{{ t.amountText }}</span>
                </div>
              </div>

              <div v-if="t.gasText" class="page-history__gas">
                Gas: {{ t.gasText }}
              </div>

              <div class="page-history__card-foot">
                <span class="page-history__time">{{ t.time }}</span>
                <button
                  v-if="t.txHash"
                  type="button"
                  class="page-history__hash"
                  @click="copyHash(t.txHash)"
                >
                  <span>{{ shortHash(t.txHash) }}</span>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="9" y="9" width="13" height="13" rx="2" />
                    <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
                  </svg>
                </button>
              </div>
            </article>
          </div>
        </van-list>
      </van-pull-refresh>
    </template>
  </div>
</template>

<script>
import { showConfirmDialog, showToast } from 'vant'
import { cancelTradeOrder, getTradeOrders } from '@/api/trade'
import { getTransferHistory } from '@/api/transfer'
import { getSwapRecords } from '@/api/swap'
import { getToken } from '@/utils/request'
import { copyText } from '@/utils/clipboard'
import { chainLabel } from '@/utils/chain'
import { formatAmount, formatTimeAgo, shortAddress } from '@/utils/format'
import { displayAmount } from '@/utils/trade'
import { mapSwapRecord, swapStatusLabel } from '@/utils/swap'

const PAGE_SIZE = 20

const ORDER_TYPE_ZH = { BUY_LIMIT: '限价买', SELL_LIMIT: '限价卖', BUY_MARKET: '市价买', SELL_MARKET: '市价卖' }
const ORDER_TYPE_EN = { BUY_LIMIT: 'Limit Buy', SELL_LIMIT: 'Limit Sell', BUY_MARKET: 'Market Buy', SELL_MARKET: 'Market Sell' }

const STATUS_ZH = {
  PENDING: '待处理',
  TRIGGERED: '已触发',
  EXECUTING: '执行中',
  EXECUTED: '已完成',
  CANCELED: '已取消',
  FAILED: '失败',
  EXPIRED: '已过期'
}
const STATUS_EN = {
  PENDING: 'Pending',
  TRIGGERED: 'Triggered',
  EXECUTING: 'Executing',
  EXECUTED: 'Completed',
  CANCELED: 'Canceled',
  FAILED: 'Failed',
  EXPIRED: 'Expired'
}

function statusTone(status) {
  if (status === 'EXECUTED') return 'is-ok'
  if (status === 'FAILED' || status === 'CANCELED' || status === 'EXPIRED') return 'is-fail'
  return 'is-pending'
}

export default {
  name: 'History',
  data() {
    return {
      loggedIn: !!getToken(),
      tab: 'orders', // 'orders' | 'transfers' | 'swap'
      items: [],
      offset: 0,
      loading: false,
      finished: false,
      error: false,
      refreshing: false,
      cancelingId: '',
      seq: 0
    }
  },
  computed: {
    isEn() {
      return this.$i18n.locale === 'en'
    },
    orderRows() {
      const typeMap = this.isEn ? ORDER_TYPE_EN : ORDER_TYPE_ZH
      const statusMap = this.isEn ? STATUS_EN : STATUS_ZH
      return this.items.map((o) => {
        const buy = /^BUY/.test(o.type || '')
        const tokenIn = o.token_in || {}
        const tokenOut = o.token_out || {}
        const base = buy ? tokenOut : tokenIn
        const quote = buy ? tokenIn : tokenOut
        return {
          id: o.id,
          buy,
          chain: o.chain || tokenIn.chain || tokenOut.chain || '',
          typeText: typeMap[o.type] || o.type || '--',
          pair: `${base.symbol || '--'}/${quote.symbol || '--'}`,
          statusText: statusMap[o.status] || o.status || '--',
          statusClass: statusTone(o.status),
          amountIn: `${displayAmount(o.amount_in, 6)} ${tokenIn.symbol || ''}`.trim(),
          valueUsd: Number(o.amount_in_value_usd) > 0 ? formatAmount(o.amount_in_value_usd) : '--',
          time: formatTimeAgo(o.created_at),
          txHash: o.transaction_id || o.tx_hash || '',
          cancelable: o.status === 'PENDING' || o.status === 'TRIGGERED'
        }
      })
    },
    transferRows() {
      const statusMap = this.isEn ? STATUS_EN : STATUS_ZH
      return this.items.map((t) => {
        const isIn = t.type === 'transfer_in'
        const token = t.token || {}
        const symbol = token.symbol || '--'
        const dirText = this.isEn
          ? isIn ? 'Receive' : 'Send'
          : t.type_display || (isIn ? '接收' : '发送')
        return {
          id: t.id,
          isIn,
          chain: t.chain || token.chain || '',
          dirText,
          symbol,
          statusText: statusMap[t.status] || t.status || '--',
          statusClass: statusTone(t.status),
          counterparty: shortAddress(isIn ? t.from : t.to, 6, 4) || '--',
          amountText: `${isIn ? '+' : '-'}${displayAmount(t.amount, 6)} ${symbol}`,
          gasText: t.gas_fee ? `${t.gas_fee} ${t.gas_fee_symbol || ''}`.trim() : '',
          time: formatTimeAgo(t.created_at),
          txHash: t.transaction_id || ''
        }
      })
    },
    swapRows() {
      return this.items.map((raw) => {
        const s = mapSwapRecord(raw) || {}
        const status = s.status || 'pending'
        return {
          id: s.id || raw.id || raw.swap_id,
          fromSymbol: s.fromSymbol || '--',
          toSymbol: s.toSymbol || '--',
          fromAmount: s.fromAmount || '0',
          toAmount: s.toAmount || '0',
          statusText: swapStatusLabel(status, this.isEn),
          statusClass:
            status === 'success' ? 'is-ok' : status === 'failed' || status === 'timeout' ? 'is-fail' : 'is-pending',
          time: formatTimeAgo(s.createdAt),
          txHash: s.txHash || ''
        }
      })
    }
  },
  created() {
    const q = this.$route.query || {}
    if (q.type === 'swap' || q.tab === 'swap') this.tab = 'swap'
    else if (q.tab === 'transfers' || q.type === 'transfers') this.tab = 'transfers'
  },
  methods: {
    chainName: chainLabel,
    shortHash(hash) {
      return shortAddress(hash, 6, 4)
    },

    goBack() {
      if (window.history.length > 1) this.$router.back()
      else this.$router.replace('/assets')
    },

    goLogin() {
      this.$router.push({ path: '/login', query: { redirect: '/history' } })
    },

    switchTab(next) {
      if (this.tab === next) return
      this.tab = next
      const type = next === 'swap' ? 'swap' : next === 'transfers' ? 'transfers' : 'orders'
      this.$router.replace({ path: '/history', query: { type } }).catch(() => {})
      this.resetAndLoad()
    },

    openSwap(s) {
      if (!s || !s.id) return
      this.$router.push(`/history/swap/${encodeURIComponent(s.id)}`)
    },

    resetAndLoad() {
      this.seq++
      this.items = []
      this.offset = 0
      this.finished = false
      this.error = false
      this.loading = false
      this.onLoadMore()
    },

    async onRefresh() {
      this.seq++
      this.offset = 0
      this.finished = false
      this.error = false
      await this.fetchPage(true)
      this.refreshing = false
    },

    async onLoadMore() {
      if (!getToken()) {
        this.loggedIn = false
        this.loading = false
        this.finished = true
        return
      }
      await this.fetchPage(false)
    },

    async fetchPage(replace) {
      const seq = this.seq
      this.loading = true
      try {
        let res
        let list = []
        let total = NaN
        if (this.tab === 'swap') {
          res = await getSwapRecords({ page: this.offset + 1, page_size: PAGE_SIZE }, { silent: true })
          if (seq !== this.seq) return
          if (!res || !res.ok) throw new Error('history')
          list = (res.data && (res.data.records || res.data.list)) || []
          if (!Array.isArray(list)) list = []
          total = Number(res.data && (res.data.total || res.data.count))
        } else {
          const params = { offset: this.offset, limit: PAGE_SIZE }
          res =
            this.tab === 'orders'
              ? await getTradeOrders(params, { silent: true })
              : await getTransferHistory(params, { silent: true })
          if (seq !== this.seq) return
          if (!res || !res.ok) throw new Error('history')
          list = (res.data && Array.isArray(res.data.list) && res.data.list) || []
          total = Number(res.data && res.data.total)
        }
        if (!getToken()) {
          this.loggedIn = false
          this.finished = true
          return
        }
        const idOf = (x) => (x && (x.id || x.swap_id)) || ''
        const seen = new Set(replace ? [] : this.items.map((x) => idOf(x)))
        this.items = (replace ? [] : this.items).concat(
          list.filter((x) => {
            const id = idOf(x)
            if (!id || seen.has(id)) return false
            seen.add(id)
            return true
          })
        )
        this.offset += 1
        if (list.length < PAGE_SIZE || (!isNaN(total) && this.items.length >= total)) {
          this.finished = true
        }
      } catch (e) {
        if (seq === this.seq) this.error = true
      } finally {
        if (seq === this.seq) this.loading = false
      }
    },

    async copyHash(hash) {
      if (!hash) return
      const ok = await copyText(hash)
      showToast(ok ? this.$t('assets.txHashCopied') : this.$t('common.copyFailed'))
    },

    async onCancelOrder(o) {
      if (this.cancelingId) return
      try {
        await showConfirmDialog({
          message: this.isEn ? `Cancel ${o.pair} order?` : `确定撤销 ${o.pair} 订单吗？`,
          confirmButtonText: this.$t('common.confirm'),
          cancelButtonText: this.$t('common.cancel')
        })
      } catch (e) {
        return
      }
      this.cancelingId = o.id
      try {
        const res = await cancelTradeOrder(o.id)
        if (res && res.ok) {
          showToast(this.isEn ? 'Order canceled' : '已撤单')
          this.resetAndLoad()
        }
      } catch (e) {
        // request.js already toasts
      } finally {
        this.cancelingId = ''
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.page-history {
  min-height: 100vh;
  padding-top: var(--safe-top);
  padding-bottom: calc(32px + var(--safe-bottom));
  background: var(--bg);
  color: var(--text-primary);

  &__bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 96px;
    padding: 0 24px;
  }
  &__back {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 64px;
    height: 64px;
    border-radius: 50%;
    color: var(--text-primary);
    svg {
      width: 44px;
      height: 44px;
    }
    &:active {
      background: var(--bg-card);
    }
  }
  &__title {
    font-size: 32px;
    font-weight: 600;
    line-height: 44px;
  }
  &__spacer {
    width: 64px;
  }

  &__guest {
    padding: 40px 32px 0;
  }
  &__guest-card {
    padding: 40px 32px;
    border-radius: 24px;
    background: var(--bg-card);
  }
  &__guest-title {
    font-size: 30px;
    font-weight: 600;
    line-height: 42px;
  }
  &__guest-desc {
    margin-top: 12px;
    font-size: 24px;
    line-height: 36px;
    color: var(--text-secondary);
  }
  &__cta {
    display: block;
    width: 100%;
    height: 88px;
    margin-top: 32px;
    border-radius: 44px;
    background: var(--accent);
    font-size: 28px;
    font-weight: 600;
    color: #000;
    &:active {
      background: var(--accent-pressed);
    }
  }

  &__tabs {
    display: flex;
    gap: 48px;
    padding: 8px 32px 0;
    border-bottom: 1px solid var(--border-gutter);
  }
  &__tab {
    position: relative;
    padding-bottom: 18px;
    font-size: 30px;
    font-weight: 500;
    line-height: 42px;
    color: var(--text-tertiary);
    &.is-active {
      font-weight: 600;
      color: var(--text-primary);
    }
    i {
      position: absolute;
      left: 50%;
      bottom: 0;
      width: 36px;
      height: 6px;
      margin-left: -18px;
      border-radius: 3px;
      background: var(--accent);
    }
  }

  &__refresh {
    min-height: calc(100vh - 180px);
  }
  &__empty {
    padding: 160px 32px;
    text-align: center;
    font-size: 26px;
    color: var(--text-tertiary);
  }

  &__list {
    padding: 24px 32px;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  &__card {
    padding: 26px 28px;
    border-radius: 22px;
    background: var(--bg-card);
  }
  &__card-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }
  &__card-left {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
  }
  &__badge {
    flex-shrink: 0;
    padding: 4px 14px;
    border-radius: 8px;
    font-size: 22px;
    font-weight: 600;
    &.is-up {
      background: rgba(3, 195, 118, 0.14);
      color: var(--up);
    }
    &.is-down {
      background: rgba(250, 81, 81, 0.14);
      color: var(--down);
    }
    &.is-out {
      background: var(--bg-elevated);
      color: var(--text-primary);
    }
  }
  &__symbol {
    font-size: 28px;
    font-weight: 600;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  &__chain {
    flex-shrink: 0;
    padding: 2px 10px;
    border-radius: 6px;
    background: var(--bg-elevated);
    font-size: 20px;
    color: var(--text-secondary);
  }
  &__status {
    flex-shrink: 0;
    font-size: 24px;
    font-weight: 500;
    &.is-ok {
      color: var(--up);
    }
    &.is-fail {
      color: var(--down);
    }
    &.is-pending {
      color: var(--warning);
    }
  }

  &__card-grid {
    display: flex;
    justify-content: space-between;
    gap: 24px;
    margin-top: 20px;
  }
  &__kv {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
    &--right {
      text-align: right;
    }
  }
  &__k {
    font-size: 22px;
    color: var(--text-tertiary);
  }
  &__v {
    font-size: 26px;
    font-weight: 500;
    color: var(--text-primary);
    &--mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }
  }
  &__gas {
    margin-top: 12px;
    font-size: 22px;
    color: var(--text-tertiary);
  }

  &__card-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 20px;
    padding-top: 18px;
    border-top: 1px solid var(--border-gutter);
  }
  &__time {
    font-size: 22px;
    color: var(--text-tertiary);
  }
  &__foot-right {
    display: flex;
    align-items: center;
    gap: 16px;
  }
  &__hash {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 6px 14px;
    border-radius: 999px;
    background: var(--bg-elevated);
    font-size: 22px;
    color: var(--text-secondary);
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    svg {
      width: 24px;
      height: 24px;
    }
    &:active {
      opacity: 0.8;
    }
  }
  &__cancel {
    padding: 6px 20px;
    border-radius: 999px;
    background: rgba(250, 81, 81, 0.14);
    font-size: 22px;
    font-weight: 500;
    color: var(--down);
    &:active {
      opacity: 0.8;
    }
    &:disabled {
      opacity: 0.5;
    }
  }
}
</style>
