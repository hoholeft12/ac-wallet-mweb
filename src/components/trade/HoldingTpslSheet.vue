<template>
  <van-popup
    :show="show"
    position="bottom"
    round
    teleport="body"
    :style="{ maxHeight: '85%' }"
    @update:show="$emit('update:show', $event)"
  >
    <div v-if="holding" class="tpsl-sheet">
      <header class="tpsl-sheet__head">
        <h3>{{ isEn ? 'Limit TP / SL' : '限价止盈/止损' }}</h3>
        <button type="button" class="tpsl-sheet__close" @click="close">{{ $t('common.close') }}</button>
      </header>

      <div class="tpsl-sheet__token">
        <span class="tpsl-sheet__sym">{{ holding.symbol }}</span>
        <span class="tpsl-sheet__amt">{{ amountText }}</span>
      </div>
      <div class="tpsl-sheet__ref">
        {{ isEn ? 'Ref price' : '参考价' }} ${{ refPriceText }}
      </div>

      <label class="tpsl-sheet__field">
        <span>{{ isEn ? 'Take-profit price (USD)' : '止盈价 (USD)' }}</span>
        <input v-model="tpPrice" type="text" inputmode="decimal" :placeholder="isEn ? 'Optional' : '选填'" />
      </label>
      <label class="tpsl-sheet__field">
        <span>{{ isEn ? 'Stop-loss price (USD)' : '止损价 (USD)' }}</span>
        <input v-model="slPrice" type="text" inputmode="decimal" :placeholder="isEn ? 'Optional' : '选填'" />
      </label>
      <label class="tpsl-sheet__field">
        <span>{{ isEn ? 'Sell amount' : '卖出数量' }}</span>
        <input v-model="sellAmount" type="text" inputmode="decimal" :placeholder="amountText" @input="manualAmount = true" />
      </label>

      <div class="tpsl-sheet__pct">
        <button
          v-for="p in percents"
          :key="p"
          type="button"
          class="tpsl-sheet__chip"
          :class="{ 'is-on': percent === p }"
          @click="applyPercent(p)"
        >
          {{ p === 100 ? (isEn ? 'All' : '全部') : `${p}%` }}
        </button>
      </div>

      <button type="button" class="tpsl-sheet__submit" :disabled="busy" @click="submit">
        <van-loading v-if="busy" size="18" color="#111" />
        <template v-else>{{ isEn ? 'Place orders' : '提交委托' }}</template>
      </button>
    </div>
  </van-popup>
</template>

<script>
import { showToast } from 'vant'
import { createTradeOrder, ORDER_TYPE } from '@/api/trade'
import { formatNumber, formatPrice } from '@/utils/format'
import { holdingAvgBuy } from '@/utils/holdings'
import { responseError } from '@/utils/request'
import { sanitizeAmount, verifyErrorText } from '@/utils/trade'
import { expectOrder, orderIdFromResponse } from '@/utils/tradePush'

const PERCENTS = [25, 50, 75, 100]

export default {
  name: 'HoldingTpslSheet',
  props: {
    show: { type: Boolean, default: false },
    holding: { type: Object, default: null },
    outputMint: { type: String, default: '' },
    preset: { type: String, default: 'P1' }
  },
  emits: ['update:show', 'done'],
  data() {
    return {
      percents: PERCENTS,
      tpPrice: '',
      slPrice: '',
      sellAmount: '',
      percent: null,
      manualAmount: false,
      busy: false
    }
  },
  computed: {
    isEn() {
      return this.$i18n.locale === 'en'
    },
    amountText() {
      return formatNumber(this.holding && this.holding.amount, 6)
    },
    refPrice() {
      return holdingAvgBuy(this.holding) || (this.holding && this.holding.last_price_usd) || ''
    },
    refPriceText() {
      return formatPrice(this.refPrice, { prefix: '', sig: 6 })
    }
  },
  watch: {
    show(v) {
      if (v) this.reset()
    }
  },
  methods: {
    reset() {
      this.tpPrice = ''
      this.slPrice = ''
      this.sellAmount = this.holding ? String(this.holding.amount || '') : ''
      this.percent = 100
      this.manualAmount = false
      this.busy = false
    },
    close() {
      this.$emit('update:show', false)
    },
    applyPercent(p) {
      this.percent = p
      this.manualAmount = false
      const total = Number(this.holding && this.holding.amount)
      if (!Number.isFinite(total) || total <= 0) return
      this.sellAmount = sanitizeAmount(String((total * p) / 100), (this.holding && this.holding.decimals) || 18)
    },
    async submit() {
      if (!this.holding) return
      const amount = sanitizeAmount(this.sellAmount, this.holding.decimals || 18)
      const tp = sanitizeAmount(this.tpPrice, 18)
      const sl = sanitizeAmount(this.slPrice, 18)
      if ((!tp || tp === '0') && (!sl || sl === '0')) {
        showToast(this.isEn ? 'Enter TP or SL price' : '请填写止盈或止损价格')
        return
      }
      if (!amount || amount === '0') {
        showToast(this.$t('trade.enterAmount'))
        return
      }
      if (Number(amount) > Number(this.holding.amount || 0)) {
        showToast(this.$t('trade.insufficientBalance'))
        return
      }
      if (!this.holding.wallet_address) {
        showToast(this.$t('trade.noWallet'))
        return
      }
      if (!this.outputMint) {
        showToast(this.isEn ? 'Quote mint unavailable' : '报价币不可用')
        return
      }

      const sellAll = this.percent === 100 && !this.manualAmount
      const base = {
        chain: this.holding.chain,
        type: ORDER_TYPE.SELL_LIMIT,
        from: this.holding.wallet_address,
        input_mint: this.holding.address,
        output_mint: this.outputMint,
        input_amount: amount,
        preset: this.preset || 'P1',
        sell_all: sellAll
      }

      const legs = [
        { field: 'tpPrice', price: tp, condition: 3, label: this.isEn ? 'Take-profit' : '止盈' },
        { field: 'slPrice', price: sl, condition: 4, label: this.isEn ? 'Stop-loss' : '止损' }
      ].filter((leg) => leg.price && leg.price !== '0')

      this.busy = true
      const settled = await Promise.allSettled(
        legs.map((leg) => createTradeOrder({ ...base, trigger_price: leg.price, condition: leg.condition }, { silent: true }))
      )
      this.busy = false

      // 两张单各算各的：只有被后端明确拒绝的那张留着价格，再点一次只重发它
      const messages = []
      let accepted = 0
      settled.forEach((r, i) => {
        const leg = legs[i]
        const res = r.status === 'fulfilled' ? r.value : null
        if (res && res.ok) {
          accepted += 1
          this[leg.field] = ''
          expectOrder(orderIdFromResponse(res.data))
          messages.push(this.isEn ? `${leg.label} submitted` : `${leg.label}已提交`)
          return
        }
        const err = res ? res.error : responseError(r.reason)
        if (!res && this.isUnknownResult(r.reason, err)) {
          // 可能已经建单，重发会挂出两张
          this[leg.field] = ''
          expectOrder('')
          messages.push(this.isEn ? `${leg.label} may have been submitted, check your orders` : `${leg.label}可能已提交，请先查看委托`)
          return
        }
        const reason = verifyErrorText(err, this.isEn) || (err && err.message) || this.$t('trade.orderFailed')
        messages.push(this.isEn ? `${leg.label}: ${reason}` : `${leg.label}：${reason}`)
      })
      if (accepted === legs.length) {
        showToast(this.isEn ? 'Orders submitted' : '委托已提交')
      } else {
        showToast({ message: messages.join('\n'), duration: 4000 })
      }
      if (accepted) this.$emit('done')
      if (!this.tpPrice && !this.slPrice) this.close()
    },
    /** 没收到响应，或 5xx 又不是下单接口自己的错误：不知道单子建没建成 */
    isUnknownResult(e, err) {
      const status = Number(e && e.response && e.response.status)
      return !status || (status >= 500 && !String((err && err.reason) || '').startsWith('trade.'))
    }
  }
}
</script>

<style lang="scss" scoped>
.tpsl-sheet {
  padding: 32px 32px calc(32px + var(--safe-bottom));
  color: var(--text-primary);
  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 24px;
    h3 {
      font-size: 32px;
      font-weight: 600;
    }
  }
  &__close {
    font-size: 26px;
    color: var(--text-secondary);
  }
  &__token {
    display: flex;
    justify-content: space-between;
    font-size: 28px;
    font-weight: 600;
  }
  &__ref {
    margin: 8px 0 24px;
    font-size: 24px;
    color: var(--text-tertiary);
  }
  &__field {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-bottom: 20px;
    font-size: 24px;
    color: var(--text-secondary);
    input {
      height: 88px;
      padding: 0 24px;
      border-radius: 16px;
      background: var(--bg-elevated);
      font-size: 28px;
      color: var(--text-primary);
    }
  }
  &__pct {
    display: flex;
    gap: 12px;
    margin-bottom: 28px;
  }
  &__chip {
    flex: 1;
    height: 64px;
    border-radius: 12px;
    background: var(--bg-elevated);
    font-size: 24px;
    color: var(--text-secondary);
    &.is-on {
      background: rgba(3, 195, 118, 0.15);
      color: var(--accent);
    }
  }
  &__submit {
    width: 100%;
    height: 88px;
    border-radius: 44px;
    background: var(--accent);
    font-size: 30px;
    font-weight: 600;
    color: #111;
    &:disabled {
      opacity: 0.6;
    }
  }
}
</style>
