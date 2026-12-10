<template>
  <div class="pools">
    <div v-if="loading" class="pools__state"><van-loading size="24" color="#8C8C8C" /></div>
    <div v-else-if="error" class="pools__state" @click="load">加载失败，点击重试</div>
    <div v-else-if="!rows.length" class="pools__state">暂无流动性池</div>
    <template v-else>
      <div class="pools__summary">
        <div class="pools__stat">
          <span class="pools__stat-label">总流动性</span>
          <span class="pools__stat-value">{{ totalLiquidity }}</span>
        </div>
        <div class="pools__stat">
          <span class="pools__stat-label">池子数</span>
          <span class="pools__stat-value">{{ rows.length }}</span>
        </div>
      </div>
      <div class="pools__head">
        <span class="pools__col-a">DEX/币对</span>
        <span class="pools__col-b">数量</span>
        <span class="pools__col-c">价值</span>
      </div>
      <div v-for="item in visibleRows" :key="item.address" class="pools__row" @click="copy(item.address)">
        <div class="pools__col-a pools__dex">
          <img class="pools__logo" :src="item.logo || placeholder" alt="" @error="onLogoError" />
          <div class="pools__dex-main">
            <div class="pools__pair">
              {{ item.pair }}
              <span v-if="item.official" class="pools__badge">官方</span>
            </div>
            <div class="pools__meta">{{ item.dex }}</div>
          </div>
        </div>
        <div class="pools__col-b">
          <div class="pools__value">{{ item.baseAmount }}</div>
          <div class="pools__meta">{{ item.quoteAmount }}</div>
        </div>
        <div class="pools__col-c">
          <div class="pools__value">{{ item.liquidity }}</div>
          <div class="pools__meta">{{ item.age }}</div>
        </div>
      </div>
      <div v-if="rows.length > collapsedCount" class="pools__more" @click="expanded = !expanded">
        {{ expanded ? '收起' : `展开更多（${rows.length - collapsedCount}）` }}
      </div>
    </template>
  </div>
</template>

<script>
import { showToast } from 'vant'
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import { getTokenPools } from '@/api/token'
import { formatAmount, formatTimeAgo } from '@/utils/format'
import { copyText } from '@/utils/clipboard'
import { dexLabel } from '@/utils/chain'

export default {
  name: 'TokenPoolsPanel',
  props: {
    chain: { type: String, required: true },
    address: { type: String, required: true },
    /** detail.liquidity; summing every pool over-counts dust / stale pools */
    liquidity: { type: [String, Number], default: '' }
  },
  data() {
    return { placeholder, pools: [], loading: false, error: false, expanded: false, collapsedCount: 10 }
  },
  computed: {
    rows() {
      return this.pools
        .map((p) => {
          const base = p.base || {}
          const quote = p.quote || {}
          return {
            address: p.pool_address,
            logo: p.protocol_logo_url || quote.logo_url || '',
            pair: p.name || `${base.symbol || '--'}/${quote.symbol || '--'}`,
            official: !!p.is_official,
            dex: dexLabel(p.protocol),
            baseAmount: `${formatAmount(p.base_token_reserves, { prefix: '' })} ${base.symbol || ''}`,
            quoteAmount: `${formatAmount(p.quote_token_reserves, { prefix: '' })} ${quote.symbol || ''}`,
            liquidity: formatAmount(p.liquidity),
            liquidityValue: Number(p.liquidity) || 0,
            age: formatTimeAgo(p.block_created_at)
          }
        })
        .sort((a, b) => b.liquidityValue - a.liquidityValue)
    },
    visibleRows() {
      return this.expanded ? this.rows : this.rows.slice(0, this.collapsedCount)
    },
    totalLiquidity() {
      if (this.liquidity !== '' && this.liquidity !== null) return formatAmount(this.liquidity)
      return formatAmount(this.rows.reduce((sum, r) => sum + r.liquidityValue, 0))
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
        this.pools = Array.isArray(res.data) ? res.data : []
      } catch (e) {
        this.error = true
      } finally {
        this.loading = false
      }
    },
    async copy(addr) {
      showToast((await copyText(addr)) ? this.$t('common.copySuccess') : this.$t('common.copyFailed'))
    },
    onLogoError(e) {
      if (e.target.src !== placeholder) e.target.src = placeholder
    }
  }
}
</script>

<style lang="scss" scoped>
.pools {
  &__state {
    display: flex;
    justify-content: center;
    padding: 80px 0;
    font-size: 24px;
    color: var(--text-tertiary);
  }
  &__summary {
    display: flex;
    gap: 16px;
    padding: 24px 32px 8px;
  }
  &__stat {
    flex: 1;
    padding: 16px 20px;
    border-radius: 16px;
    background: var(--bg-card);
  }
  &__stat-label {
    display: block;
    font-size: 20px;
    line-height: 28px;
    color: var(--text-tertiary);
  }
  &__stat-value {
    display: block;
    margin-top: 4px;
    font-size: 26px;
    font-weight: 600;
    line-height: 36px;
    color: var(--text-primary);
  }
  &__head,
  &__row {
    display: flex;
    align-items: center;
    padding: 0 32px;
  }
  &__head {
    height: 64px;
    font-size: 22px;
    color: var(--text-tertiary);
  }
  &__row {
    height: 112px;
    &:active {
      background: rgba(255, 255, 255, 0.03);
    }
  }
  &__col-a {
    flex: 1;
    min-width: 0;
  }
  &__col-b {
    width: 200px;
    text-align: right;
  }
  &__col-c {
    width: 160px;
    text-align: right;
  }
  &__dex {
    display: flex;
    align-items: center;
  }
  &__logo {
    flex-shrink: 0;
    width: 48px;
    height: 48px;
    margin-right: 16px;
    border-radius: 50%;
    background: var(--bg-card);
    object-fit: cover;
  }
  &__dex-main {
    min-width: 0;
  }
  &__pair {
    display: flex;
    align-items: center;
    overflow: hidden;
    font-size: 24px;
    font-weight: 600;
    line-height: 32px;
    color: var(--text-primary);
    white-space: nowrap;
  }
  &__badge {
    margin-left: 8px;
    padding: 0 8px;
    border-radius: 6px;
    background: rgba(3, 195, 118, 0.14);
    font-size: 18px;
    font-weight: 400;
    line-height: 28px;
    color: var(--up);
  }
  &__more {
    padding: 24px 0;
    font-size: 24px;
    color: var(--text-secondary);
    text-align: center;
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
</style>
