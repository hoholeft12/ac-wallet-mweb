<template>
  <div class="swap">
    <div v-if="loading && !chains.length" class="swap__state"><van-loading size="28" color="#8C8C8C" /></div>
    <div v-else-if="!chains.length" class="swap__state">
      <p>闪兑配置加载失败</p>
      <span class="swap__retry" @click="loadChains">重试</span>
    </div>

    <template v-else>
      <section class="card">
        <div class="card__head">
          <span class="card__label">支付</span>
          <span class="chain-chip" @click="openSheet('fromChain')">
            <img v-if="icon(from.chain)" :src="icon(from.chain)" alt="" />
            {{ label(from.chain) }}
            <i class="caret" />
          </span>
        </div>
        <div class="card__body">
          <span class="token-chip" @click="openSheet('fromToken')">
            {{ fromToken ? fromToken.symbol : '--' }}
            <i class="caret" />
          </span>
          <input
            :value="amount"
            class="card__input"
            type="text"
            inputmode="decimal"
            placeholder="0.00"
            @input="onAmount"
          />
        </div>
        <div class="card__foot">≈ {{ fromUsd }}</div>
      </section>

      <div class="swap__flip" @click="flip">
        <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M8 4v15M8 19l-3.5-3.5M8 19l3.5-3.5M16 20V5M16 5l-3.5 3.5M16 5l3.5 3.5" />
        </svg>
      </div>

      <section class="card">
        <div class="card__head">
          <span class="card__label">收到</span>
          <span class="chain-chip" @click="openSheet('toChain')">
            <img v-if="icon(to.chain)" :src="icon(to.chain)" alt="" />
            {{ label(to.chain) }}
            <i class="caret" />
          </span>
        </div>
        <div class="card__body">
          <span class="token-chip" @click="openSheet('toToken')">
            {{ toToken ? toToken.symbol : '--' }}
            <i class="caret" />
          </span>
          <span class="card__output" :class="{ 'is-empty': !estimate }">{{ outText }}</span>
        </div>
        <div class="card__foot">≈ {{ toUsd }}</div>
      </section>

      <section class="info">
        <div class="info__head">
          <span>{{ crossChain ? '跨链兑换' : '同链兑换' }}</span>
          <span v-if="previewing" class="info__tag"><van-loading size="12" color="#8C8C8C" /> 询价中</span>
          <span v-else-if="preview" class="info__tag is-live">实时报价</span>
          <span v-else class="info__tag">{{ referenceHint }}</span>
        </div>
        <div v-for="r in infoRows" :key="r.label" class="info__row">
          <span class="info__label">{{ r.label }}</span>
          <span class="info__value">{{ r.value }}</span>
        </div>
      </section>

      <button class="swap__submit" :disabled="submitting || sameToken" @click="submit">
        <van-loading v-if="submitting" size="18" color="#fff" />
        <template v-else>{{ sameToken ? '请选择不同代币' : '兑换' }}</template>
      </button>
    </template>

    <van-action-sheet
      v-model:show="sheetShow"
      :actions="sheetActions"
      :title="sheetTitle"
      cancel-text="取消"
      teleport="body"
      @select="onSheetSelect"
    />
  </div>
</template>

<script>
import { ActionSheet, showConfirmDialog, showToast } from 'vant'
import { executeSwap, getSwapChains, getSwapPreview } from '@/api/swap'
import { getToken } from '@/utils/request'
import { chainIcon, chainLabel } from '@/utils/chain'
import { formatAmount } from '@/utils/format'
import { displayAmount, fromBaseUnits, plainDecimal, sanitizeAmount, toBaseUnits } from '@/utils/trade'

/** Platform swap fee default 30 bps */
const SWAP_FEE_RATE = 0.003
const PREVIEW_DEBOUNCE_MS = 500
const DEFAULT_FROM = { chain: 'bsc', symbol: 'USDT' }
const DEFAULT_TO = { chain: 'bsc', symbol: 'BNB' }

const SHEET_TITLE = { fromChain: '选择支付链', toChain: '选择收到链', fromToken: '选择支付代币', toToken: '选择收到代币' }

const sameAddr = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase()

export default {
  name: 'TradeSwapPanel',
  components: { [ActionSheet.name]: ActionSheet },
  data() {
    return {
      chains: [],
      loading: false,
      from: { chain: '', index: 0 },
      to: { chain: '', index: 0 },
      amount: '',
      preview: null,
      previewing: false,
      previewError: '',
      previewSeq: 0,
      previewTimer: null,
      sheetType: '',
      sheetShow: false,
      submitting: false
    }
  },
  computed: {
    fromTokens() {
      return this.tokensOf(this.from.chain)
    },
    toTokens() {
      return this.tokensOf(this.to.chain)
    },
    fromToken() {
      return this.fromTokens[this.from.index] || null
    },
    toToken() {
      return this.toTokens[this.to.index] || null
    },
    crossChain() {
      return this.from.chain !== this.to.chain
    },
    sameToken() {
      return !this.crossChain && !!this.fromToken && !!this.toToken && sameAddr(this.fromToken.address, this.toToken.address)
    },
    amountNum() {
      return Number(this.amount) || 0
    },
    localEstimate() {
      const fp = Number(this.fromToken && this.fromToken.price_usd)
      const tp = Number(this.toToken && this.toToken.price_usd)
      if (!(this.amountNum > 0) || !(fp > 0) || !(tp > 0) || this.sameToken) return null
      const out = ((this.amountNum * fp) / tp) * (1 - SWAP_FEE_RATE)
      return { out, min: null, rate: fp / tp, fee: `${SWAP_FEE_RATE * 100}%` }
    },
    estimate() {
      const p = this.preview
      if (p && p.quote) {
        const q = p.quote
        const out = q.formatted_amount_out || fromBaseUnits(q.amount_out, this.toToken.decimals)
        const min = fromBaseUnits(q.amount_out_min, this.toToken.decimals)
        const rate = Number(q.exchange_rate)
        const fee = /[A-Za-z]/.test(q.formatted_fee || '') ? q.formatted_fee : formatAmount(q.formatted_fee)
        return { out: Number(out), min: min ? Number(min) : null, rate, fee, impact: q.price_impact }
      }
      return this.localEstimate
    },
    outText() {
      return this.estimate ? displayAmount(this.estimate.out) : '0.00'
    },
    fromUsd() {
      const p = Number(this.fromToken && this.fromToken.price_usd)
      return this.amountNum > 0 && p > 0 ? formatAmount(this.amountNum * p) : '$0'
    },
    toUsd() {
      const p = Number(this.toToken && this.toToken.price_usd)
      return this.estimate && p > 0 ? formatAmount(this.estimate.out * p) : '$0'
    },
    referenceHint() {
      if (!getToken()) return '参考估算 · 登录后实时询价'
      return this.previewError || '参考估算'
    },
    infoRows() {
      const e = this.estimate
      const fs = this.fromToken ? this.fromToken.symbol : ''
      const ts = this.toToken ? this.toToken.symbol : ''
      const rows = [
        { label: '兑换比例', value: e && e.rate > 0 ? `1 ${fs} ≈ ${displayAmount(e.rate)} ${ts}` : '--' },
        { label: '手续费', value: e ? e.fee : `${SWAP_FEE_RATE * 100}%` },
        { label: '最少收到', value: e && e.min ? `${displayAmount(e.min)} ${ts}` : '--' }
      ]
      if (e && e.impact) rows.push({ label: '价格影响', value: `${e.impact}%` })
      if (this.crossChain) rows.push({ label: '预计耗时', value: this.bridgeTime || '--' })
      return rows
    },
    bridgeTime() {
      const bridges = (this.preview && this.preview.route && this.preview.route.bridges) || []
      const b = bridges.find((x) => x.recommended) || bridges[0]
      return b ? b.estimated_time : ''
    },
    sheetTitle() {
      return SHEET_TITLE[this.sheetType] || ''
    },
    sheetActions() {
      const t = this.sheetType
      if (t === 'fromChain' || t === 'toChain') {
        const current = t === 'fromChain' ? this.from.chain : this.to.chain
        return this.chains.map((c) => ({
          name: chainLabel(c.chain_name),
          color: c.chain_name === current ? '#03C376' : undefined
        }))
      }
      const list = t === 'fromToken' ? this.fromTokens : this.toTokens
      const idx = t === 'fromToken' ? this.from.index : this.to.index
      return list.map((tk, i) => ({ name: tk.symbol, color: i === idx ? '#03C376' : undefined }))
    },
    previewKey() {
      const f = this.fromToken
      const t = this.toToken
      return [this.from.chain, f && f.address, this.to.chain, t && t.address, this.amount].join('|')
    }
  },
  watch: {
    previewKey() {
      this.schedulePreview()
    }
  },
  created() {
    this.loadChains()
  },
  beforeUnmount() {
    clearTimeout(this.previewTimer)
  },
  methods: {
    icon: chainIcon,
    label: chainLabel,
    tokensOf(chain) {
      const c = this.chains.find((x) => x.chain_name === chain)
      return (c && c.tokens) || []
    },
    indexOf(chain, symbol) {
      const i = this.tokensOf(chain).findIndex((t) => t.symbol === symbol)
      return i >= 0 ? i : 0
    },
    async loadChains() {
      this.loading = true
      try {
        const res = await getSwapChains({ silent: true })
        const chains = (res && res.ok && res.data && res.data.chains) || []
        this.chains = chains.filter((c) => c && c.chain_name && (c.tokens || []).length)
        if (!this.chains.length) return
        const has = (c) => this.chains.some((x) => x.chain_name === c)
        const fromChain = has(DEFAULT_FROM.chain) ? DEFAULT_FROM.chain : this.chains[0].chain_name
        const toChain = has(DEFAULT_TO.chain) ? DEFAULT_TO.chain : fromChain
        this.from = { chain: fromChain, index: this.indexOf(fromChain, DEFAULT_FROM.symbol) }
        this.to = { chain: toChain, index: this.indexOf(toChain, DEFAULT_TO.symbol) }
      } catch (e) {
        this.chains = []
      } finally {
        this.loading = false
      }
    },
    openSheet(type) {
      this.sheetType = type
      this.sheetShow = true
    },
    onSheetSelect(_, index) {
      const t = this.sheetType
      if (t === 'fromChain' || t === 'toChain') {
        const chain = this.chains[index].chain_name
        const side = t === 'fromChain' ? 'from' : 'to'
        const symbol = (this[`${side}Token`] || {}).symbol
        this[side] = { chain, index: this.indexOf(chain, symbol) }
      } else if (t === 'fromToken') {
        this.from = { ...this.from, index }
      } else {
        this.to = { ...this.to, index }
      }
      this.sheetShow = false
    },
    flip() {
      const out = this.estimate && this.amount ? this.estimate.out : null
      const from = this.from
      this.from = this.to
      this.to = from
      if (out > 0) this.amount = plainDecimal(Number(out.toPrecision(8)), this.fromToken ? this.fromToken.decimals : 18)
    },
    onAmount(e) {
      const decimals = this.fromToken ? this.fromToken.decimals : 18
      const v = sanitizeAmount(e.target.value, decimals)
      if (e.target.value !== v) e.target.value = v
      this.amount = v
    },
    schedulePreview() {
      clearTimeout(this.previewTimer)
      this.previewSeq++
      this.preview = null
      this.previewError = ''
      this.previewing = false
      if (!(this.amountNum > 0) || this.sameToken || !getToken()) return
      this.previewTimer = setTimeout(this.fetchPreview, PREVIEW_DEBOUNCE_MS)
    },
    async fetchPreview() {
      const seq = this.previewSeq
      const f = this.fromToken
      const t = this.toToken
      if (!f || !t) return
      this.previewing = true
      try {
        const res = await getSwapPreview(
          {
            from_chain: this.from.chain,
            to_chain: this.to.chain,
            from_token: f.address,
            to_token: t.address,
            amount: toBaseUnits(this.amount, f.decimals),
            from_decimals: f.decimals,
            to_decimals: t.decimals
          },
          { silent: true }
        )
        if (seq !== this.previewSeq) return
        if (res && res.ok && res.data) {
          this.preview = res.data
        } else {
          const err = (res && res.error) || {}
          const meta = err.metadata || {}
          this.previewError =
            err.reason === 'swap.amount_out_of_range' && meta.min_amount
              ? `数量需在 ${meta.min_amount} ~ ${meta.max_amount} 之间`
              : err.reason === 'swap.no_route_available' || err.reason === 'swap.no_bridge_available'
              ? '暂无可用路线'
              : err.message || '询价失败'
        }
      } catch (e) {
        if (seq === this.previewSeq) this.previewError = '询价失败'
      } finally {
        if (seq === this.previewSeq) this.previewing = false
      }
    },
    requireLogin() {
      if (getToken()) return true
      showToast('请先登录')
      this.$router.push({ path: '/login', query: { redirect: this.$route.fullPath } })
      return false
    },
    async submit() {
      if (!this.requireLogin()) return
      if (!(this.amountNum > 0)) {
        showToast('请输入数量')
        return
      }
      if (!this.preview || !this.preview.preview_id) {
        showToast(this.previewing ? '询价中，请稍候' : this.previewError || '暂无报价')
        return
      }
      try {
        await showConfirmDialog({
          title: '确认兑换',
          message: `支付 ${displayAmount(this.amount)} ${this.fromToken.symbol}\n预计收到 ${this.outText} ${this.toToken.symbol}`,
          confirmButtonText: '确认',
          confirmButtonColor: '#03C376',
          teleport: 'body'
        })
      } catch (e) {
        return
      }
      this.submitting = true
      try {
        const res = await executeSwap({ preview_id: this.preview.preview_id, max_slippage: '1.0' })
        if (res && res.ok) {
          showToast('兑换已提交')
          this.amount = ''
        }
      } catch (e) {
        // request.js already toasts (incl. security password / quote expired)
      } finally {
        this.submitting = false
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.swap {
  padding: 16px 32px 0;

  &__state {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 24px;
    padding: 240px 0;
    font-size: 26px;
    color: var(--text-tertiary);
  }
  &__retry {
    padding: 12px 40px;
    border-radius: 999px;
    background: var(--bg-elevated);
    color: var(--text-primary);
  }
  &__flip {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 72px;
    height: 72px;
    margin: -20px auto;
    border-radius: 50%;
    border: 6px solid var(--bg);
    background: var(--bg-elevated);
    color: var(--text-primary);
  }
  &__submit {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 88px;
    margin-top: 40px;
    border: 0;
    border-radius: 999px;
    background: var(--accent);
    font-size: 30px;
    font-weight: 500;
    color: #fff;
    &:disabled {
      background: var(--accent-disable);
      color: var(--text-secondary);
    }
  }
}

.card {
  padding: 24px;
  border-radius: 24px;
  background: var(--bg-card);
  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  &__label {
    font-size: 24px;
    color: var(--text-tertiary);
  }
  &__body {
    display: flex;
    align-items: center;
    gap: 24px;
    margin-top: 24px;
  }
  &__input,
  &__output {
    flex: 1;
    min-width: 0;
    text-align: right;
    font-size: 44px;
    font-weight: 600;
    color: var(--text-primary);
  }
  &__input {
    border: 0;
    outline: 0;
    background: transparent;
    &::placeholder {
      color: #4d4d4d;
    }
  }
  &__output {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    &.is-empty {
      color: #4d4d4d;
    }
  }
  &__foot {
    margin-top: 12px;
    text-align: right;
    font-size: 22px;
    color: var(--text-tertiary);
  }
}

.chain-chip {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 48px;
  padding: 0 16px;
  border-radius: 999px;
  background: var(--bg-elevated);
  font-size: 22px;
  color: var(--text-primary);
  img {
    width: 28px;
    height: 28px;
    border-radius: 50%;
  }
}

.token-chip {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: none;
  height: 64px;
  padding: 0 24px;
  border-radius: 999px;
  background: var(--bg-elevated);
  font-size: 30px;
  font-weight: 500;
  color: var(--text-primary);
}

.caret {
  border: 8px solid transparent;
  border-top: 10px solid var(--text-tertiary);
  border-bottom: 0;
}

.info {
  margin-top: 24px;
  padding: 24px;
  border-radius: 24px;
  background: var(--bg-card);
  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 26px;
    font-weight: 500;
    color: var(--text-primary);
  }
  &__tag {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 22px;
    font-weight: 400;
    color: var(--text-tertiary);
    &.is-live {
      color: var(--accent);
    }
  }
  &__row {
    display: flex;
    justify-content: space-between;
    margin-top: 16px;
    font-size: 24px;
  }
  &__label {
    color: var(--text-tertiary);
  }
  &__value {
    color: var(--text-primary);
  }
}
</style>
