<template>
  <van-popup
    :show="show"
    position="bottom"
    round
    teleport="body"
    class="sig-sheet"
    @update:show="$emit('update:show', $event)"
    @open="onOpen"
  >
    <div class="sig-sheet__head">
      <span class="sig-sheet__title">{{ type === 'resonance' ? $t('signal.resonance') : $t('signal.smartMoney') }}</span>
      <van-icon name="cross" class="sig-sheet__close" @click="$emit('update:show', false)" />
    </div>
    <div class="sig-sheet__chains">
      <span
        v-for="c in chains"
        :key="c"
        class="sig-sheet__chain"
        :class="{ 'is-active': c === chain }"
        @click="selectChain(c)"
      >
        {{ chainLabel(c) }}
      </span>
    </div>

    <div class="sig-sheet__body">
      <div v-if="loading" class="sig-sheet__state">{{ $t('common.loading') }}</div>
      <div v-else-if="error" class="sig-sheet__state">
        {{ $t('home.loadFailed') }} <span class="sig-sheet__link" @click="load">{{ $t('common.retry') }}</span>
      </div>
      <div v-else-if="!list.length" class="sig-sheet__state">{{ type === 'resonance' ? lt('emptyResonance') : lt('emptySmart') }}</div>

      <template v-else-if="type === 'resonance'">
        <div v-for="row in list" :key="row.id || row.rid" class="sig-row" @click="$emit('token', row)">
          <img class="sig-row__logo" :src="row.logo_url || placeholder" alt="" @error="onLogoError" />
          <div class="sig-row__main">
            <div class="sig-row__title">
              <b>{{ row.symbol || '--' }}</b>
              <span class="sig-row__tag">{{ pushLabel(row.sequence || 1) }}</span>
            </div>
            <div class="sig-row__sub">
              {{ $t('trade.mcap') }} {{ amount(row.metrics_newly && row.metrics_newly.market_cap) }}
              · {{ $t('trade.holders') }} {{ (row.metrics_newly && row.metrics_newly.holders) || '--' }}
              · {{ $t('trade.totalVol') }} {{ amount(row.trade_usd) }}
            </div>
          </div>
          <div class="sig-row__side" :class="multipleClass(row)">{{ multiple(row) }}</div>
        </div>
      </template>

      <template v-else>
        <div v-for="row in list" :key="row.tx_hash" class="sig-row" @click="$emit('token', tokenOf(row))">
          <img class="sig-row__logo" :src="(row.base_token && row.base_token.logo_url) || placeholder" alt="" @error="onLogoError" />
          <div class="sig-row__main">
            <div class="sig-row__title">
              <b>{{ (row.base_token && row.base_token.symbol) || '--' }}</b>
              <span class="sig-row__tag">{{ traderName(row) }}</span>
            </div>
            <div class="sig-row__sub">
              {{ $t('trade.mcap') }} {{ amount(row.market_cap) }} · {{ ago(row.created_at) }}
            </div>
          </div>
          <div class="sig-row__side" :class="row.tx_type === 'Buy' ? 'up' : 'down'">
            {{ row.tx_type === 'Buy' ? $t('trade.buy') : $t('trade.sell') }} {{ amount(row.usd_amount) }}
          </div>
        </div>
      </template>
    </div>
  </van-popup>
</template>

<script>
import placeholder from '@/assets/images/home/token_placeholder_dark.svg'
import { getResonance, getSmartSignal } from '@/api/signal'
import { chainLabel } from '@/utils/chain'
import { formatAmount, shortAddress } from '@/utils/format'
import { ageLabel } from '@/utils/scan'

const CHAINS = ['solana', 'bsc', 'base']

const LOCAL = {
  zh: {
    emptyResonance: '当前链暂无共振信号',
    emptySmart: '暂无聪明钱成交',
    push: (n) => `第 ${n} 次推送`,
    ago: (t) => `${t}前`
  },
  en: {
    emptyResonance: 'No resonance signals on this chain',
    emptySmart: 'No smart money trades',
    push: (n) => `Push #${n}`,
    ago: (t) => `${t} ago`
  }
}

export default {
  name: 'SignalPreviewSheet',
  props: {
    show: { type: Boolean, default: false },
    /** resonance | smart */
    type: { type: String, default: 'resonance' }
  },
  emits: ['update:show', 'token'],
  data() {
    return { placeholder, chains: CHAINS, chain: CHAINS[0], list: [], loading: false, error: false, seq: 0 }
  },
  methods: {
    chainLabel,
    lt(key) {
      return (LOCAL[this.$i18n.locale] || LOCAL.zh)[key]
    },
    pushLabel(n) {
      return this.lt('push')(n)
    },
    onOpen() {
      this.load()
    },
    selectChain(c) {
      if (c === this.chain) return
      this.chain = c
      this.load()
    },
    async load() {
      const seq = ++this.seq
      this.loading = true
      this.error = false
      this.list = []
      try {
        const params = { chain: this.chain, offset: 0, limit: 20 }
        const res =
          this.type === 'resonance'
            ? await getResonance({ ...params, order_by: 'created_at.desc' }, { silent: true })
            : await getSmartSignal(params, { silent: true })
        if (seq !== this.seq) return
        if (!res || !res.ok) throw new Error('load failed')
        this.list = (res.data && res.data.list) || []
      } catch (e) {
        if (seq === this.seq) this.error = true
      } finally {
        if (seq === this.seq) this.loading = false
      }
    },
    amount(v) {
      const n = Number(v)
      return isNaN(n) || n === 0 ? '--' : formatAmount(v)
    },
    /** bell multiple = highest_price / metrics.price; >= 2 => "16X" else percent gain */
    multiple(row) {
      const base = Number(row.metrics && row.metrics.price)
      const top = Number(row.highest_price)
      if (!base || !top) return ''
      const m = top / base
      return m >= 2 ? `${Number(m.toFixed(1))}X` : `+${Math.max(0, Number(((m - 1) * 100).toFixed(1)))}%`
    },
    multipleClass(row) {
      return this.multiple(row) ? 'up' : 'flat'
    },
    traderName(row) {
      const m = row.metadata || {}
      return m.name || shortAddress(row.trader_address)
    },
    ago(iso) {
      const t = ageLabel(iso)
      return t ? this.lt('ago')(t) : ''
    },
    tokenOf(row) {
      const t = row.base_token || {}
      return { chain: t.chain || row.chain, address: t.address || row.base_token_address }
    },
    onLogoError(e) {
      if (e.target.src !== placeholder) e.target.src = placeholder
    }
  }
}
</script>

<style lang="scss">
.sig-sheet.van-popup {
  display: flex;
  flex-direction: column;
  height: 78vh;
  background: var(--bg-card);

  .sig-sheet__head {
    position: relative;
    flex-shrink: 0;
    height: 104px;
    text-align: center;
  }
  .sig-sheet__title {
    font-size: 32px;
    font-weight: 600;
    line-height: 104px;
    color: var(--text-primary);
  }
  .sig-sheet__close {
    position: absolute;
    top: 32px;
    right: 32px;
    font-size: 40px;
    color: var(--text-tertiary);
  }
  .sig-sheet__chains {
    display: flex;
    flex-shrink: 0;
    gap: 16px;
    padding: 0 32px 16px;
  }
  .sig-sheet__chain {
    height: 56px;
    padding: 0 24px;
    font-size: 24px;
    line-height: 56px;
    color: var(--text-tertiary);
    background: var(--bg-elevated);
    border-radius: 8px;
    &.is-active {
      color: #fff;
      background: var(--accent);
    }
  }
  .sig-sheet__body {
    flex: 1;
    min-height: 0;
    padding-bottom: var(--safe-bottom);
    overflow-y: auto;
  }
  .sig-sheet__state {
    padding: 120px 48px;
    font-size: 26px;
    color: var(--text-tertiary);
    text-align: center;
  }
  .sig-sheet__link {
    color: var(--accent);
  }

  .sig-row {
    display: flex;
    align-items: center;
    padding: 20px 32px;
    gap: 20px;
    &__logo {
      flex-shrink: 0;
      width: 80px;
      height: 80px;
      object-fit: cover;
      background: var(--bg-elevated);
      border-radius: 50%;
    }
    &__main {
      flex: 1;
      min-width: 0;
    }
    &__title {
      display: flex;
      align-items: center;
      gap: 12px;
      font-size: 28px;
      color: var(--text-primary);
      b {
        font-weight: 600;
      }
    }
    &__tag {
      overflow: hidden;
      font-size: 20px;
      color: var(--text-tertiary);
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    &__sub {
      margin-top: 10px;
      overflow: hidden;
      font-size: 22px;
      color: var(--text-tertiary);
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    &__side {
      flex-shrink: 0;
      font-size: 26px;
      font-weight: 500;
    }
  }
}
</style>
