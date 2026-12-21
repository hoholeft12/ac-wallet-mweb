<template>
  <div class="pools">
    <div v-if="loading" class="list-skeleton"><i v-for="n in 4" :key="n" /></div>
    <div v-else-if="error || !rows.length" class="list-empty">
      <span class="list-empty__art"><img :src="emptyDoc" alt="" /><img class="badge" :src="emptyBadge" alt="" /></span>
      <p>{{ error ? (isEn ? 'Failed to load' : '加载失败') : (isEn ? 'No liquidity pools' : '暂无流动性池') }}</p>
    </div>
    <template v-else>
      <div class="pools__summary">
        <div class="pools__stat">
          <span class="pools__stat-label">{{ isEn ? 'Total liquidity' : '总流动性' }}</span>
          <span class="pools__stat-value">{{ totalLiquidity }}</span>
        </div>
        <div class="pools__stat">
          <span class="pools__stat-label">{{ isEn ? 'Locked share' : '总锁仓占比' }}</span>
          <span class="pools__stat-value">--</span>
        </div>
      </div>
      <div class="pools__head">
        <span class="pools__col-a">{{ isEn ? 'DEX/Pair' : 'DEX/币对' }}</span>
        <span class="pools__col-b">{{ isEn ? 'Amount' : '数量' }}</span>
        <span class="pools__col-c">{{ isEn ? 'Value' : '价值' }}</span>
      </div>
      <div v-for="item in visibleRows" :key="item.address" class="pools__row">
        <div class="pools__col-a pools__dex">
          <img class="pools__logo" :src="item.logo || placeholder" alt="" @error="onLogoError" />
          <div class="pools__dex-main">
            <div class="pools__pair">{{ item.base }}</div>
            <div class="pools__meta">{{ item.quote }}</div>
          </div>
        </div>
        <div class="pools__col-b">
          <div class="pools__value">{{ item.baseAmount }}</div>
          <div class="pools__meta">{{ item.quoteAmount }}</div>
        </div>
        <div class="pools__col-c">
          <div class="pools__value">{{ item.liquidity }}</div>
        </div>
      </div>
      <button v-if="rows.length > 3" type="button" class="pools__more" @click="expanded = !expanded">
        {{ expanded ? (isEn ? 'Collapse' : '收起') : (isEn ? 'More' : '更多') }}
        <span :class="{ up: expanded }">⌄</span>
      </button>

      <h3 class="pools__changes-title">{{ isEn ? 'Liquidity changes' : '流动性变化' }}</h3>
      <div class="pools__head">
        <span class="pools__col-a">{{ isEn ? 'Type/Time' : '类型/时间' }}</span>
        <span class="pools__col-b">{{ isEn ? 'Amount' : '数量' }}</span>
        <span class="pools__col-c">{{ isEn ? 'Value' : '价值' }}</span>
      </div>
      <div v-if="changesLoading" class="list-skeleton"><i v-for="n in 3" :key="n" /></div>
      <div v-else-if="!changes.length" class="list-empty">
        <span class="list-empty__art"><img :src="emptyDoc" alt="" /><img class="badge" :src="emptyBadge" alt="" /></span>
        <p>{{ isEn ? 'No liquidity changes' : '暂无流动性变化' }}</p>
      </div>
      <div v-for="item in changes" :key="item.key" class="pools__row">
        <div class="pools__col-a pools__dex">
          <img class="pools__logo" :src="primaryLogo || placeholder" alt="" @error="onLogoError" />
          <div class="pools__dex-main">
            <div class="pools__pair">{{ item.add ? (isEn ? 'Add' : '增加') : (isEn ? 'Remove' : '减少') }}</div>
            <div class="pools__meta">{{ item.time }}</div>
          </div>
        </div>
        <div class="pools__col-b">
          <div class="pools__signed" :class="item.add ? 'up' : 'down'">
            {{ item.sign }}{{ item.baseAmount }} <em>{{ item.baseSymbol }}</em>
          </div>
          <div class="pools__signed" :class="item.add ? 'up' : 'down'">
            {{ item.sign }}{{ item.quoteAmount }} <em>{{ item.quoteSymbol }}</em>
          </div>
        </div>
        <div class="pools__col-c">
          <div class="pools__value">{{ item.usd }}</div>
        </div>
      </div>
    </template>
  </div>
</template>

<script>
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import { getTokenPools, getTokenTransactions } from '@/api/token'
import { formatAmount } from '@/utils/format'
import { emptyBadge, emptyDoc, fullDateTime } from './tokenActivity'

export default {
  name: 'TokenPoolsPanel',
  props: {
    chain: { type: String, required: true },
    address: { type: String, required: true },
    liquidity: { type: [String, Number], default: '' },
    symbol: { type: String, default: '' }
  },
  data() {
    return {
      placeholder,
      emptyDoc,
      emptyBadge,
      pools: [],
      changes: [],
      changesLoading: false,
      loading: false,
      error: false,
      expanded: false
    }
  },
  computed: {
    isEn() {
      return this.$i18n.locale === 'en'
    },
    sortedPools() {
      return [...this.pools].sort((a, b) => (Number(b.liquidity) || 0) - (Number(a.liquidity) || 0))
    },
    primary() {
      return this.pools[0] || null
    },
    primaryLogo() {
      const p = this.primary || {}
      return p.protocol_logo_url || (p.base && p.base.logo_url) || (p.quote && p.quote.logo_url) || ''
    },
    rows() {
      return this.pools.map((p) => {
        const base = p.base || {}
        const quote = p.quote || {}
        const liquidity = Number(p.liquidity)
        return {
          address: p.pool_address,
          logo: p.protocol_logo_url || base.logo_url || quote.logo_url || '',
          base: base.symbol || p.name || p.protocol || '--',
          quote: quote.symbol || p.protocol || '--',
          baseAmount: formatAmount(p.base_token_reserves, { prefix: '' }),
          quoteAmount: formatAmount(p.quote_token_reserves, { prefix: '' }),
          liquidity: !liquidity ? '--' : formatAmount(p.liquidity),
          liquidityValue: liquidity || 0
        }
      })
    },
    visibleRows() {
      return this.expanded ? this.rows : this.rows.slice(0, 3)
    },
    totalLiquidity() {
      if (Number(this.liquidity) > 0) return formatAmount(this.liquidity)
      return '--'
    }
  },
  mounted() {
    this.load()
  },
  methods: {
    async load() {
      this.loading = true
      this.error = false
      try {
        const res = await getTokenPools(this.chain, this.address, { silent: true })
        if (!res || !res.ok) throw new Error('pools')
        this.pools = Array.isArray(res.data) ? res.data : (res.data && res.data.list) || []
        this.loadChanges()
      } catch (e) {
        this.error = true
      } finally {
        this.loading = false
      }
    },
    async loadChanges() {
      const pool = this.primary
      if (!pool || !pool.pool_address) return
      this.changesLoading = true
      try {
        const res = await getTokenTransactions(
          this.chain,
          pool.pool_address,
          { method: 'pool', type: 'AddLiquidity,RemoveLiquidity', offset: 0, limit: 50 },
          { silent: true }
        )
        const rows = (res && res.ok && res.data && (res.data.list || res.data.items)) || []
        const base = pool.base || {}
        const quote = pool.quote || {}
        this.changes = rows.map((t, i) => {
          const add = String(t.tx_type || t.type || '').toLowerCase().includes('add')
          const flipped =
            t.base_token_address &&
            base.address &&
            String(t.base_token_address).toLowerCase() !== String(base.address).toLowerCase()
          return {
            key: `${t.tx_hash || t.id || i}-${t.log_index || ''}`,
            add,
            sign: add ? '+' : '-',
            time: fullDateTime(t.created_at || t.tx_timestamp, false),
            baseAmount: formatAmount(flipped ? t.quote_token_amount : t.base_token_amount, { prefix: '' }),
            quoteAmount: formatAmount(flipped ? t.base_token_amount : t.quote_token_amount, { prefix: '' }),
            baseSymbol: this.symbol || base.symbol || '--',
            quoteSymbol: quote.symbol || '--',
            usd: formatAmount(t.usd_amount)
          }
        })
      } catch (e) {
        this.changes = []
      } finally {
        this.changesLoading = false
      }
    },
    onLogoError(e) {
      if (e.target.src !== placeholder) e.target.src = placeholder
    }
  }
}
</script>

<style lang="scss" scoped>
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
.pools {
  &__summary {
    display: flex;
    gap: 20px;
    padding: 24px 32px 0;
  }
  &__stat {
    flex: 1;
    padding: 24px 32px;
    border-radius: 24px;
    background: #1e1e1e;
  }
  &__stat-label {
    display: block;
    font-size: 22px;
    line-height: 32px;
    color: var(--text-tertiary);
  }
  &__stat-value {
    display: block;
    margin-top: 8px;
    font-size: 28px;
    font-weight: 600;
    line-height: 40px;
    color: var(--text-primary);
  }
  &__head,
  &__row {
    display: flex;
    align-items: center;
    padding: 0 32px;
  }
  &__head {
    padding-top: 24px;
    padding-bottom: 8px;
    font-size: 24px;
    line-height: 32px;
    color: var(--text-tertiary);
  }
  &__row {
    height: 124px;
  }
  &__col-a {
    width: 328px;
    flex-shrink: 0;
    min-width: 0;
  }
  &__col-b {
    flex: 1;
    min-width: 0;
    text-align: right;
  }
  &__col-c {
    width: 186px;
    flex-shrink: 0;
    text-align: right;
  }
  &__head .pools__col-a {
    width: 324px;
  }
  &__dex {
    display: flex;
    align-items: center;
  }
  &__logo {
    flex-shrink: 0;
    width: 64px;
    height: 64px;
    margin-right: 16px;
    border-radius: 50%;
    background: #1e1e1e;
    object-fit: cover;
  }
  &__dex-main {
    min-width: 0;
  }
  &__pair {
    overflow: hidden;
    font-size: 24px;
    font-weight: 600;
    line-height: 32px;
    color: var(--text-primary);
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  &__more {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    padding: 24px 0;
    border: 0;
    background: transparent;
    font-size: 24px;
    color: var(--text-tertiary);
    span {
      display: inline-block;
      margin-left: 4px;
      font-size: 32px;
      &.up {
        transform: rotate(180deg);
      }
    }
  }
  &__changes-title {
    margin: 0;
    padding: 28px 32px 16px;
    font-size: 28px;
    font-weight: 500;
    color: var(--text-primary);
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
  &__signed {
    font-size: 24px;
    font-weight: 600;
    line-height: 32px;
    white-space: nowrap;
    & + & {
      margin-top: 8px;
    }
    em {
      margin-left: 4px;
      font-style: normal;
      font-weight: 400;
      color: var(--text-secondary);
    }
    &.up {
      color: #03c376;
    }
    &.down {
      color: #fa5151;
    }
  }
}
</style>
