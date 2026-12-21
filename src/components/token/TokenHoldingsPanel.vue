<template>
  <div class="holdings">
    <div v-if="loading" class="holdings__state">
      <van-loading size="24" color="#8C8C8C" />
    </div>
    <template v-else>
      <section class="holdings__balance">
        <div class="holdings__label">{{ $t('trade.holdingsBalance') }}</div>
        <div class="holdings__amount">{{ amountText }}</div>
        <div class="holdings__usd">≈ {{ usdText }}</div>
        <div class="holdings__pnl">
          <span class="holdings__pnl-label">{{ $t('trade.holdingsUnrealized') }}</span>
          <span class="holdings__pnl-val" :class="pnlClass">{{ pnlText }} ({{ pctText }})</span>
        </div>
      </section>

      <div class="holdings__recent">{{ $t('trade.holdingsRecent') }}</div>
      <div class="holdings__head">
        <span class="holdings__col-a">{{ isEn ? 'Type/Time' : '类型/时间' }}</span>
        <span class="holdings__col-b">{{ isEn ? 'Value/Price' : '价值/价格' }}</span>
        <span class="holdings__col-c">Txn</span>
      </div>
      <div v-if="!trades.length" class="holdings__empty">
        <span class="holdings__empty-art"><img :src="emptyDoc" alt="" /><img class="badge" :src="emptyBadge" alt="" /></span>
        <p>{{ isEn ? 'No holdings' : '暂无持仓' }}</p>
      </div>
      <div v-for="row in trades" :key="row.id" class="holdings__row">
        <div class="holdings__col-a">
          <div class="holdings__side" :class="row.buy ? 'up' : 'down'">
            <span class="holdings__badge" :class="row.buy ? 'is-buy' : 'is-sell'">{{ row.buy ? 'B' : 'S' }}</span>
            {{ row.buy ? '+' : '-' }}{{ row.amount }}
          </div>
          <div class="holdings__meta">{{ row.time }}</div>
        </div>
        <div class="holdings__col-b">
          <div class="holdings__value">{{ row.usd }}</div>
          <div class="holdings__meta">{{ row.price }}</div>
        </div>
        <div class="holdings__col-c">
          <img v-if="row.url" class="holdings__txn" :src="txnIconSrc" alt="Txn" @click="openTxn(row)" />
          <span v-else>--</span>
        </div>
      </div>
    </template>
  </div>
</template>

<script>
import { getTraderPosition } from '@/api/token'
import { getBalances } from '@/api/assets'
import { getTradeOrders } from '@/api/trade'
import { getToken as getAuthToken } from '@/utils/request'
import { loadWallets, walletFor, displayAmount } from '@/utils/trade'
import { formatAmount, formatPrice, formatSignedPercent } from '@/utils/format'
import { emptyBadge, emptyDoc, fullDateTime, txExplorerUrl, txnIcon } from './tokenActivity'

const has = (v) => v !== null && v !== undefined && v !== ''

export default {
  name: 'TokenHoldingsPanel',
  props: {
    chain: { type: String, required: true },
    address: { type: String, required: true }
  },
  data() {
    return {
      emptyDoc,
      emptyBadge,
      loggedIn: !!getAuthToken(),
      loading: false,
      amount: '0',
      usd: '0',
      pnl: '0',
      pct: '0',
      empty: true,
      trades: []
    }
  },
  computed: {
    isEn() {
      return this.$i18n.locale === 'en'
    },
    txnIconSrc() {
      return txnIcon(this.chain)
    },
    amountText() {
      return displayAmount(this.amount, 6)
    },
    usdText() {
      return formatAmount(this.usd)
    },
    pnlClass() {
      if (this.empty) return ''
      const n = Number(this.pnl)
      if (n > 0) return 'up'
      if (n < 0) return 'down'
      return ''
    },
    pnlText() {
      const n = Number(this.pnl)
      const sign = n > 0 ? '+' : ''
      return `${sign}${formatAmount(this.pnl, { prefix: '' })}`
    },
    pctText() {
      const n = Number(this.pct)
      const sign = n > 0 ? '+' : ''
      return `${sign}${formatSignedPercent(this.pct).replace(/^[+-]/, '')}`
    }
  },
  created() {
    this.load()
  },
  methods: {
    openTxn(row) {
      if (row.url) window.open(row.url, '_blank', 'noopener')
    },
    walletHolding(balances, chain, address) {
      const groups = Object.values(balances || {}).flatMap((g) => (Array.isArray(g) ? g : [g]))
      for (const w of groups) {
        if (!w || String(w.chain || '').toLowerCase() !== String(chain).toLowerCase()) continue
        const hit = (w.assets || []).find(
          (a) => String(a.address || '').toLowerCase() === String(address).toLowerCase()
        )
        if (hit) return hit
      }
      return null
    },
    async load() {
      this.loggedIn = !!getAuthToken()
      if (!this.loggedIn) {
        this.trades = []
        return
      }
      this.loading = true
      try {
        const wallets = await loadWallets()
        const trader = walletFor(wallets, this.chain)
        const [posRes, balRes, orderRes] = await Promise.all([
          trader
            ? getTraderPosition(
                { chain: this.chain, trader_address: trader, token_address: this.address },
                { silent: true }
              )
            : Promise.resolve(null),
          getBalances({ silent: true }),
          getTradeOrders(
            { chain: this.chain, token: this.address, status: '2', offset: 0, limit: 30 },
            { silent: true }
          )
        ])
        const pos = posRes && posRes.ok ? posRes.data : null
        const wallet = this.walletHolding(balRes && balRes.ok ? balRes.data : {}, this.chain, this.address)
        const posEmpty = !pos || !has(pos.holding_amount) || pos.holding_amount === '0' || pos.holding_amount === '0.0'
        this.amount = (wallet && wallet.amount) || (posEmpty ? '0' : pos.holding_amount)
        this.usd = (wallet && wallet.usd_amount) || (pos && (pos.pnl && pos.pnl.current_value) || pos.current_value) || '0'
        const pnlObj = (pos && pos.pnl) || {}
        this.pnl = posEmpty ? '0' : pnlObj.unrealized_pnl || pos.unrealized_pnl || '0'
        this.pct = posEmpty ? '0' : pos.unrealized_pnl_percent || pnlObj.roi || '0'
        this.empty = posEmpty && (!wallet || !wallet.amount || wallet.amount === '0')
        const list = (orderRes && orderRes.ok && orderRes.data && orderRes.data.list) || []
        this.trades = list.map((o) => {
          const buy = /^BUY/.test(o.type)
          const tokenIn = o.token_in || {}
          const tokenOut = o.token_out || {}
          const base = buy ? tokenOut : tokenIn
          return {
            id: o.id,
            buy,
            amount: displayAmount(buy ? o.amount_out || base.amount || o.amount_in : o.amount_in, 4),
            time: fullDateTime(o.created_at),
            usd: Number(o.executed_value_usd || o.amount_in_value_usd) > 0 ? formatAmount(o.executed_value_usd || o.amount_in_value_usd) : '--',
            price: o.executed_price && Number(o.executed_price) > 0 ? formatPrice(o.executed_price) : '--',
            url: txExplorerUrl(this.chain, o.transaction_id || o.tx_hash || o.hash || '', o.explorer_url)
          }
        })
      } catch (e) {
        this.trades = []
      } finally {
        this.loading = false
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.holdings {
  padding-bottom: 24px;
  &__guest,
  &__state,
  &__empty {
    padding: 64px 32px;
    text-align: center;
    color: var(--text-tertiary);
    font-size: 26px;
  }
  &__login {
    margin-top: 24px;
    height: 72px;
    padding: 0 48px;
    border: 0;
    border-radius: 999px;
    background: var(--accent);
    color: #fff;
    font-size: 28px;
    font-weight: 600;
  }
  &__balance {
    padding: 32px;
  }
  &__label {
    font-size: 28px;
    color: var(--text-primary);
    line-height: 40px;
  }
  &__amount {
    margin-top: 24px;
    font-size: 48px;
    font-weight: 600;
    line-height: 64px;
    color: var(--text-primary);
    font-variant-numeric: tabular-nums;
  }
  &__usd {
    margin-top: 8px;
    font-size: 24px;
    color: var(--text-tertiary);
  }
  &__pnl {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-top: 24px;
    font-size: 24px;
  }
  &__pnl-label {
    color: var(--text-tertiary);
  }
  &__pnl-val {
    font-weight: 600;
    color: var(--text-primary);
    &.up {
      color: var(--up);
    }
    &.down {
      color: var(--down);
    }
  }
  &__recent {
    height: 72px;
    padding: 8px 32px;
    display: flex;
    align-items: center;
    font-size: 28px;
    font-weight: 500;
    color: var(--text-primary);
  }
  &__head,
  &__row {
    display: flex;
    align-items: center;
    padding: 8px 32px;
  }
  &__head {
    height: 72px;
    font-size: 24px;
    color: var(--text-tertiary);
  }
  &__row {
    height: 124px;
    padding-top: 0;
    padding-bottom: 0;
  }
  &__txn {
    width: 32px;
    height: 32px;
  }
  &__empty {
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  &__empty-art {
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
  &__col-a {
    flex: 1.6;
    min-width: 0;
  }
  &__col-b {
    flex: 1;
    text-align: right;
  }
  &__col-c {
    flex: 0.9;
    text-align: right;
    min-width: 0;
  }
  &__side {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 24px;
    font-weight: 600;
    &.up {
      color: var(--up);
    }
    &.down {
      color: var(--down);
    }
  }
  &__badge {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 20px;
    font-weight: 400;
    &.is-buy {
      background: rgba(3, 195, 118, 0.14);
    }
    &.is-sell {
      background: rgba(250, 81, 81, 0.14);
    }
  }
  &__meta {
    margin-top: 8px;
    font-size: 20px;
    color: var(--text-tertiary);
  }
  &__value {
    font-size: 24px;
    font-weight: 600;
    color: var(--text-primary);
  }
}
</style>
