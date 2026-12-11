<template>
  <section class="sec-tab">
    <div class="sec-top">
      <p class="sec-top__disclaimer">
        {{
          isEn
            ? 'Security data is provided by third-party audit engines for reference only and does not constitute investment advice.'
            : '安全检测数据由第三方安全引擎提供，仅供参考，不构成任何投资建议。'
        }}
      </p>
      <button class="sec-top__refresh" :disabled="refreshing" @click="refreshSecurity">
        <van-loading v-if="refreshing" size="14" color="#03C376" />
        <template v-else>{{ $t('trade.securityRefresh') }}</template>
      </button>
    </div>

    <div v-if="!hasSecurity" class="sec-empty">
      <p>{{ isPending ? (isEn ? 'Security scan in progress...' : '安全检测进行中，请稍后刷新') : (isEn ? 'No security data available' : '暂无安全检测数据') }}</p>
    </div>

    <template v-else>
      <!-- Risk / Caution notes -->
      <div v-if="riskNotes.length" class="sec-section">
        <h3 class="sec-section__title">
          {{ isEn ? 'Security Risks' : '安全提示' }}
          <span class="sec-section__count is-risk">{{ riskNotes.length }}</span>
        </h3>
        <div class="sec-list">
          <div v-for="item in riskNotes" :key="item.key" class="sec-card">
            <span class="sec-card__icon" :class="`is-${item.tier}`">
              <svg v-if="item.tier === 'siren'" viewBox="0 0 20 20" fill="none">
                <circle cx="10" cy="10" r="8.5" fill="rgba(250,81,81,0.16)" stroke="#FA5151" stroke-width="1.4" />
                <path d="M10 6v4.8M10 13.8h.01" stroke="#FA5151" stroke-width="1.8" stroke-linecap="round" />
              </svg>
              <svg v-else viewBox="0 0 20 20" fill="none">
                <path d="M10 2.5l8 14H2l8-14z" fill="rgba(250,157,59,0.16)" stroke="#FA9D3B" stroke-width="1.4" stroke-linejoin="round" />
                <path d="M10 8v3.6M10 14h.01" stroke="#FA9D3B" stroke-width="1.6" stroke-linecap="round" />
              </svg>
            </span>
            <div class="sec-card__body">
              <div class="sec-card__title">{{ item.title }}</div>
              <div class="sec-card__desc">{{ item.body }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Tax section (Flutter _TaxItem row) -->
      <div class="sec-section">
        <div class="sec-section__head">
          <h3 class="sec-section__title">{{ isEn ? 'Buy / Sell Tax' : '买卖税费' }}</h3>
          <span v-if="isHighTax" class="sec-high-tag">{{ isEn ? 'High Tax' : '高税率' }}</span>
        </div>
        <div class="sec-tax">
          <div class="sec-tax__item">
            <span class="sec-tax__label">{{ isEn ? 'Buy Tax' : '买入税' }}</span>
            <span class="sec-tax__val up">{{ buyTaxText }}</span>
          </div>
          <div class="sec-tax__item">
            <span class="sec-tax__label">{{ isEn ? 'Sell Tax' : '卖出税' }}</span>
            <span class="sec-tax__val down">{{ sellTaxText }}</span>
          </div>
        </div>
      </div>

      <!-- Passed notes -->
      <div v-if="passNotes.length" class="sec-section">
        <h3 class="sec-section__title">
          {{ isEn ? 'Passed Checks' : '安全通过项' }}
          <span class="sec-section__count is-pass">{{ passNotes.length }}</span>
        </h3>
        <div class="sec-list">
          <div v-for="item in passNotes" :key="item.key" class="sec-card">
            <span class="sec-card__icon is-pass">
              <svg viewBox="0 0 20 20" fill="none">
                <circle cx="10" cy="10" r="8.5" fill="rgba(3,195,118,0.14)" stroke="#03C376" stroke-width="1.4" />
                <path d="M6.5 10.2l2.3 2.3 4.7-5" stroke="#03C376" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </span>
            <div class="sec-card__body">
              <div class="sec-card__title">{{ item.title }}</div>
              <div class="sec-card__desc">{{ item.body }}</div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </section>
</template>

<script>
import { showToast } from 'vant'
import { forceUpdateTokenSecurity } from '@/api/token'

const has = (v) => v !== null && v !== undefined && v !== ''

function parseTax(raw) {
  if (!has(raw)) return 0
  const n = parseFloat(String(raw).replace('%', '').trim())
  return Number.isNaN(n) ? 0 : n
}

export default {
  name: 'TokenSecurityPanel',
  props: {
    token: { type: Object, default: () => ({}) },
    chain: { type: String, required: true },
    address: { type: String, required: true }
  },
  emits: ['refreshed'],
  data() {
    return {
      refreshing: false,
      securityOverride: null
    }
  },
  computed: {
    isEn() {
      return this.$i18n.locale === 'en'
    },
    sec() {
      return this.securityOverride || (this.token && this.token.security) || null
    },
    hasSecurity() {
      return !!(this.sec && Object.keys(this.sec).length > 0)
    },
    isPending() {
      return (this.token && this.token.security_status) === 'pending'
    },
    buyTaxRaw() {
      const s = this.sec || {}
      return s.buy_tax_str || (has(s.buy_tax) ? `${s.buy_tax}%` : '')
    },
    sellTaxRaw() {
      const s = this.sec || {}
      return s.sell_tax_str || (has(s.sell_tax) ? `${s.sell_tax}%` : '')
    },
    buyTaxText() {
      return has(this.buyTaxRaw) ? this.buyTaxRaw : '--'
    },
    sellTaxText() {
      return has(this.sellTaxRaw) ? this.sellTaxRaw : '--'
    },
    isHighTax() {
      const s = this.sec || {}
      return !!s.swap_fee_high || parseTax(this.buyTaxRaw) >= 10 || parseTax(this.sellTaxRaw) >= 10
    },
    allNotes() {
      const s = this.sec
      if (!s) return []
      const en = this.isEn
      const siren = []
      const caution = []
      const pass = []

      const push = (list, key, tier, titleZh, bodyZh, titleEn, bodyEn) => {
        list.push({
          key,
          tier,
          title: en ? titleEn : titleZh,
          body: en ? bodyEn : bodyZh
        })
      }

      if (s.is_honeypot) {
        push(siren, 'honeypot', 'siren', '高风险：疑似貔貅/蜜罐代币', '检测到该合约可能无法正常卖出，存在极高资金损失风险。', 'Honeypot Risk', 'Selling may be restricted or impossible for this token.')
      } else if (typeof s.is_honeypot === 'boolean') {
        push(pass, 'honeypot', 'pass', '非貔貅/蜜罐合约', '未检测到无法卖出的蜜罐特征。', 'Not a Honeypot', 'No honeypot characteristics detected.')
      }

      if (s.cannot_buy || s.cannot_sell_all || s.non_transferable) {
        push(siren, 'frozen', 'siren', '存在交易限制', '合约可能禁止买入、限制全部卖出或限制转账。', 'Transfer / Trade Restricted', 'Contract may block buys, full sells, or transfers.')
      }

      if (parseTax(this.buyTaxRaw) > 50 || parseTax(this.sellTaxRaw) > 50) {
        push(siren, 'hightax', 'siren', '超高交易税率', '买入或卖出税率超过 50%，交易将造成严重磨损。', 'Extreme Tax Rate', 'Buy or sell tax exceeds 50%.')
      }

      if (s.is_open_source === false) {
        push(caution, 'opensource', 'caution', '合约未开源', '合约源码未公开验证，无法完整审计其内部逻辑。', 'Contract Not Open-Source', 'Source code is not verified on-chain.')
      } else if (s.is_open_source === true) {
        push(pass, 'opensource', 'pass', '合约已开源', '合约源代码已公开验证。', 'Open-Source Contract', 'Smart contract source code is verified.')
      }

      const mintable = s.is_mintable ?? s.mintable
      if (mintable === true) {
        push(caution, 'mintable', 'caution', '存在增发权限', '合约所有者可能增发新代币，稀释持币者份额。', 'Mint Function Found', 'Owner may mint additional tokens.')
      } else if (mintable === false) {
        push(pass, 'mintable', 'pass', '不可增发', '未检测到可任意增发代币的功能。', 'Not Mintable', 'No arbitrary minting capability detected.')
      }

      if (s.freezable === true) {
        push(caution, 'freezable', 'caution', '存在冻结权限', '管理员可能冻结特定地址的代币转账。', 'Freezable Authority', 'Authority may freeze token accounts.')
      } else if (s.freezable === false) {
        push(pass, 'freezable', 'pass', '无冻结权限', '未检测到可冻结账户的权限。', 'Not Freezable', 'No freeze authority detected.')
      }

      if (s.transfer_pausable === true) {
        push(caution, 'pause', 'caution', '可暂停交易', '合约支持暂停转账或交易。', 'Pausable Trading', 'Contract owner may pause transfers.')
      } else if (s.transfer_pausable === false) {
        push(pass, 'pause', 'pass', '不可暂停交易', '未检测到暂停交易功能。', 'Not Pausable', 'Transfers cannot be paused by owner.')
      }

      if (s.is_anti_whale === true) {
        push(caution, 'antiwhale', 'caution', '存在反鲸鱼限制', '合约限制单笔交易额或最大持仓量。', 'Anti-Whale Mechanism', 'Transaction or holding limits may apply.')
      } else if (s.is_anti_whale === false) {
        push(pass, 'antiwhale', 'pass', '无反鲸鱼限制', '未设置单笔或持仓上限。', 'No Anti-Whale Limit', 'No max tx or holding limit detected.')
      }

      if (s.liquidity_lock === false) {
        push(caution, 'lplock', 'caution', '流动性未完全锁定', '流动性池存在被撤池的风险，请注意仓位控制。', 'Liquidity Not Locked', 'LP tokens are not locked and may be withdrawn.')
      } else if (s.liquidity_lock === true) {
        push(pass, 'lplock', 'pass', '流动性已锁定/销毁', '流动性池已锁定或 LP 已销毁。', 'Liquidity Locked', 'Liquidity pool is locked or burned.')
      }

      if (s.is_proxy === true) {
        push(caution, 'proxy', 'caution', '代理合约', '该合约为可升级代理合约，逻辑可能被后续修改。', 'Proxy Contract', 'Contract logic may be upgraded by owner.')
      } else if (s.is_proxy === false) {
        push(pass, 'proxy', 'pass', '非代理合约', '合约逻辑不可通过代理模式替换。', 'No Proxy', 'Not an upgradeable proxy contract.')
      }

      if (s.self_destruct === true) {
        push(siren, 'selfdestruct', 'siren', '合约可自毁', '合约包含自毁函数，销毁后代币将无法交易。', 'Self-Destruct', 'Contract can self-destruct; tokens would become untradable.')
      } else if (s.self_destruct === false) {
        push(pass, 'selfdestruct', 'pass', '无自毁函数', '未检测到合约自毁功能。', 'No Self-Destruct', 'No self-destruct function detected.')
      }

      if (s.hidden_owner === true) {
        push(caution, 'hiddenowner', 'caution', '存在隐藏所有者', '合约可能存在隐藏的管理员权限，放弃所有权后仍可操控合约。', 'Hidden Owner', 'Contract may keep hidden owner privileges.')
      } else if (s.hidden_owner === false) {
        push(pass, 'hiddenowner', 'pass', '无隐藏所有者', '未检测到隐藏的管理员权限。', 'No Hidden Owner', 'No hidden owner detected.')
      }

      if (s.can_take_back_ownership === true) {
        push(caution, 'takeback', 'caution', '可收回所有权', '已放弃的合约所有权可能被重新收回。', 'Ownership Reclaimable', 'Renounced ownership can be taken back.')
      } else if (s.can_take_back_ownership === false) {
        push(pass, 'takeback', 'pass', '不可收回所有权', '未检测到收回所有权的功能。', 'Ownership Not Reclaimable', 'Ownership cannot be taken back.')
      }

      if (s.is_black_listed === true) {
        push(caution, 'blacklist', 'caution', '存在黑名单机制', '合约管理员可将地址加入黑名单限制交易。', 'Blacklist Function', 'Owner can blacklist addresses.')
      } else if (s.is_black_listed === false) {
        push(pass, 'blacklist', 'pass', '无黑名单机制', '未检测到黑名单限制功能。', 'No Blacklist', 'No blacklist function detected.')
      }

      const top10 = this.token && this.token.top10_holder_percent
      if (has(top10)) {
        const n = parseFloat(String(top10).replace('%', ''))
        if (!Number.isNaN(n)) {
          const pct = `${n.toFixed(2)}%`
          if (n > 30) {
            push(caution, 'top10', 'caution', `前 10 持仓集中 (${pct})`, '前 10 大持有者占比偏高，存在大户抛压风险。', `Top 10 Concentration (${pct})`, 'Top 10 holders own a high share of supply.')
          } else {
            push(pass, 'top10', 'pass', `前 10 持仓分布健康 (${pct})`, '筹码分布相对分散。', `Healthy Top 10 Distribution (${pct})`, 'Top 10 holder share is within normal range.')
          }
        }
      }

      return [...siren, ...caution, ...pass]
    },
    riskNotes() {
      return this.allNotes.filter((n) => n.tier !== 'pass')
    },
    passNotes() {
      return this.allNotes.filter((n) => n.tier === 'pass')
    }
  },
  watch: {
    address() {
      this.securityOverride = null
    }
  },
  methods: {
    async refreshSecurity() {
      if (this.refreshing) return
      this.refreshing = true
      try {
        const res = await forceUpdateTokenSecurity(this.chain, this.address, { silent: true })
        if (res && res.ok) {
          if (res.data && typeof res.data === 'object') {
            this.securityOverride = res.data.security || res.data
          }
          showToast(this.isEn ? 'Security scan updated' : '安全检测已更新')
          this.$emit('refreshed')
        } else {
          showToast((res && res.message) || this.$t('common.networkError'))
        }
      } catch (e) {
        showToast(this.$t('common.networkError'))
      } finally {
        this.refreshing = false
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.sec-tab {
  padding: 24px 32px 48px;
}

.sec-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 28px;
  &__disclaimer {
    margin: 0;
    flex: 1;
    font-size: 22px;
    line-height: 34px;
    color: var(--text-tertiary);
  }
  &__refresh {
    flex-shrink: 0;
    height: 52px;
    padding: 0 20px;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--bg-card);
    color: var(--accent);
    font-size: 22px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
}

.sec-empty {
  padding: 120px 32px;
  text-align: center;
  color: var(--text-tertiary);
  font-size: 26px;
}

.sec-section {
  margin-bottom: 32px;
  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 18px;
    .sec-section__title {
      margin-bottom: 0;
    }
  }
  &__title {
    display: flex;
    align-items: center;
    gap: 12px;
    margin: 0 0 18px;
    font-size: 28px;
    font-weight: 600;
    color: var(--text-primary);
  }
  &__count {
    font-size: 20px;
    padding: 2px 12px;
    border-radius: 999px;
    font-weight: 500;
    &.is-risk {
      background: rgba(250, 81, 81, 0.14);
      color: var(--down);
    }
    &.is-pass {
      background: rgba(3, 195, 118, 0.14);
      color: var(--up);
    }
  }
}

.sec-high-tag {
  padding: 4px 14px;
  border-radius: 8px;
  background: rgba(250, 81, 81, 0.14);
  color: var(--down);
  font-size: 22px;
  font-weight: 500;
}

.sec-tax {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  padding: 24px;
  border-radius: 20px;
  background: var(--bg-card);
  &__item {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  &__label {
    font-size: 22px;
    color: var(--text-tertiary);
  }
  &__val {
    font-size: 32px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    &.up {
      color: var(--up);
    }
    &.down {
      color: var(--down);
    }
  }
}

.sec-list {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.sec-card {
  display: flex;
  align-items: flex-start;
  gap: 20px;
  padding: 24px;
  border-radius: 20px;
  background: var(--bg-card);
  &__icon {
    width: 36px;
    height: 36px;
    flex-shrink: 0;
    margin-top: 2px;
    svg {
      width: 36px;
      height: 36px;
      display: block;
    }
  }
  &__body {
    flex: 1;
    min-width: 0;
  }
  &__title {
    font-size: 26px;
    font-weight: 500;
    color: var(--text-primary);
    line-height: 36px;
  }
  &__desc {
    margin-top: 6px;
    font-size: 22px;
    line-height: 34px;
    color: var(--text-tertiary);
  }
}
</style>
