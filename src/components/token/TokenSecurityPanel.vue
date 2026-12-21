<template>
  <van-pull-refresh v-model="refreshing" class="sec-tab" pulling-text=" " loosing-text=" " loading-text=" " @refresh="refreshSecurity">
    <div class="sec-top">
      <p class="sec-top__disclaimer">
        {{
          isEn
            ? 'Security checks only assist risk assessment and may be incomplete or inaccurate. Evaluate risks yourself before trading.'
            : '安全检测功能仅辅助判断代币的安全性，结果可能存在局限性或不准确。请在交易前自行评估风险。'
        }}
      </p>
    </div>

    <div v-if="!hasSecurity" class="sec-empty">
      <p>{{ isPending ? (isEn ? 'Security scan in progress...' : '安全检测进行中，请稍后刷新') : (isEn ? 'No security data available' : '暂无安全检测数据') }}</p>
    </div>

    <template v-else>
      <!-- Risk / Caution notes -->
      <div v-if="riskNotes.length" class="sec-section">
        <h3 class="sec-section__title">{{ isEn ? 'Notes' : '注意项' }}</h3>
        <div class="sec-list">
          <div v-for="item in riskNotes" :key="item.key" class="sec-card">
            <span class="sec-card__icon">
              <img :src="item.tier === 'siren' ? sirenIcon : cautionIcon" alt="" />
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
          <h3 class="sec-section__title">{{ isEn ? 'Tax' : '税率' }}</h3>
          <button v-if="isHighTax" type="button" class="sec-high-tag" @click="highTaxOpen = true">{{ isEn ? 'High tax' : '高税' }}</button>
        </div>
        <div class="sec-tax">
          <div class="sec-tax__item">
            <img :src="taxBuyIcon" alt="" />
            <div>
              <span class="sec-tax__label">{{ isEn ? 'Buy Tax' : '买入税' }}</span>
              <span class="sec-tax__val up">{{ buyTaxText }}</span>
            </div>
          </div>
          <div class="sec-tax__item">
            <img :src="taxSellIcon" alt="" />
            <div>
              <span class="sec-tax__label">{{ isEn ? 'Sell Tax' : '卖出税' }}</span>
              <span class="sec-tax__val down">{{ sellTaxText }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Passed notes -->
      <div v-if="passNotes.length" class="sec-section">
        <h3 class="sec-section__title">{{ isEn ? 'Notes' : '注意项' }}</h3>
        <div class="sec-list">
          <div v-for="item in passNotes" :key="item.key" class="sec-card">
            <span class="sec-card__icon is-pass">
              <img :src="passIcon" alt="" />
            </span>
            <div class="sec-card__body">
              <div class="sec-card__title">{{ item.title }}</div>
              <div class="sec-card__desc">{{ item.body }}</div>
            </div>
          </div>
        </div>
      </div>
    </template>

    <token-detail-sheets
      v-model:kind="sheetKind"
      :detail="token || {}"
      :chain="chain"
      :address="address"
      :tax-info="taxInfo"
    />
  </van-pull-refresh>
</template>

<script>
import { PullRefresh } from 'vant'
import { forceUpdateTokenSecurity } from '@/api/token'
import sirenIcon from '@/assets/images/token-detail/warn_siren.svg'
import cautionIcon from '@/assets/images/token-detail/warn_caution.svg'
import passIcon from '@/assets/images/token-detail/shield_pass.svg'
import taxBuyIcon from '@/assets/images/token-detail/tax_buy.svg'
import taxSellIcon from '@/assets/images/token-detail/tax_sell.svg'
import TokenDetailSheets from './TokenDetailSheets.vue'

const has = (v) => v !== null && v !== undefined && v !== ''

function parseTax(raw) {
  if (!has(raw)) return 0
  const n = parseFloat(String(raw).replace('%', '').trim())
  return Number.isNaN(n) ? 0 : n
}

export default {
  name: 'TokenSecurityPanel',
  components: { TokenDetailSheets, [PullRefresh.name]: PullRefresh },
  props: {
    token: { type: Object, default: () => ({}) },
    chain: { type: String, required: true },
    address: { type: String, required: true }
  },
  emits: ['refreshed'],
  data() {
    return {
      refreshing: false,
      securityOverride: null,
      highTaxOpen: false,
      sirenIcon,
      cautionIcon,
      passIcon,
      taxBuyIcon,
      taxSellIcon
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
      if (typeof s.swap_fee_high === 'boolean') return s.swap_fee_high
      return parseTax(this.buyTaxRaw) >= 10 || parseTax(this.sellTaxRaw) >= 10
    },
    sheetKind: {
      get() {
        return this.highTaxOpen ? 'highTax' : ''
      },
      set(value) {
        this.highTaxOpen = value === 'highTax'
      }
    },
    taxInfo() {
      const s = this.sec || {}
      return {
        buy: this.buyTaxRaw,
        sell: this.sellTaxRaw,
        tokenBuy: s.token_buy_tax_str || '',
        tokenSell: s.token_sell_tax_str || '',
        platformName: s.platform_name || '',
        platformFee: s.platform_fee_str || ''
      }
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

      const flag = (...keys) => keys.some((k) => s[k] === true || s[k] === 1 || s[k] === '1')
      const pair = (on, key, badTier, riskZh, riskBodyZh, riskEn, riskBodyEn, passZh, passBodyZh, passEn, passBodyEn) => {
        if (on) push(badTier === 'siren' ? siren : caution, key, badTier, riskZh, riskBodyZh, riskEn, riskBodyEn)
        else push(pass, key, 'pass', passZh, passBodyZh, passEn, passBodyEn)
      }

      pair(flag('is_honeypot'), 'honeypot', 'siren',
        '这是貔貅币', '这是貔貅币，当前无法卖出该代币，存在资金无法退出的严重风险。',
        'Honeypot token', 'This is a honeypot. You may be unable to sell and funds can be trapped.',
        '可能不是貔貅代币', '暂未发现该代币包含恶意代码',
        'Likely not a honeypot', 'No malicious honeypot code detected for this token yet.')

      if (flag('cannot_buy', 'cannot_sell_all', 'non_transferable')) {
        push(siren, 'frozen', 'siren', '交易已被冻结', '该代币交易功能已被限制或冻结，用户可能无法买卖或转移资产。', 'Trading frozen', 'Trading is restricted or frozen. Buying, selling, or transferring may fail.')
      }

      pair(flag('freezable'), 'freezable', 'caution',
        '账户可被冻结', '合约具备冻结账户能力，被冻结后可能无法转移该代币。',
        'Accounts can be frozen', 'The contract can freeze accounts, which may prevent transfers of this token.',
        '不可冻结账户', '未发现合约具备冻结用户账户的能力。',
        'Accounts not freezable', 'No account-freeze capability was found on this contract.')

      pair(flag('is_anti_whale'), 'antiwhale', 'caution',
        '存在反巨鲸限制', '单笔交易或持仓可能受上限限制，大额买卖可能失败。',
        'Anti-whale limits', 'Per-trade or holding caps may apply; large orders can fail.',
        '无反巨鲸限制', '未发现单笔交易或持仓上限类反巨鲸机制。',
        'No anti-whale limits', 'No anti-whale trade or holding caps were found.')

      pair(!flag('liquidity_lock', 'is_liquidity_locked'), 'lplock', 'caution',
        '流动性未锁定', '流动性未锁定时，项目方可能撤出流动性，存在归零风险。',
        'Liquidity not locked', 'Unlocked liquidity can be withdrawn, raising rug-pull risk.',
        '流动性已锁定', '流动性处于锁定状态，降低撤池跑路风险。',
        'Liquidity locked', 'Liquidity is locked, reducing the risk of a sudden pool drain.')

      pair(flag('transfer_pausable', 'can_pause_transfer'), 'pause', 'caution',
        '存在交易限制风险', '合约可能具备限制交易的能力，例如暂停交易、限制买卖等，可能导致无法正常交易。',
        'Trading restriction risk', 'The contract may pause or restrict buys/sells, blocking normal trading.',
        '不可暂停交易', '若存在暂停交易功能，可能导致该代币的买卖交易全部暂停（貔貅风险）',
        'Trading cannot be paused', 'Pause rights could halt all buys and sells (honeypot risk).')

      if (parseTax(this.buyTaxRaw) > 50 || parseTax(this.sellTaxRaw) > 50) {
        push(siren, 'hightax', 'siren', '存在极高交易税', '该代币当前交易税率异常高，买卖可能产生严重损失。', 'Extremely high tax', 'Transaction tax is abnormally high and may cause severe losses.')
      }

      if (Object.prototype.hasOwnProperty.call(s, 'is_in_dex') && !flag('is_in_dex')) {
        push(siren, 'rug', 'siren', '流动性已被移除 (Rug Pull)', '流动性已被撤出，代币几乎无法交易，存在归零风险。', 'Liquidity removed (rug pull)', 'Liquidity has been withdrawn. Trading is nearly impossible with high wipeout risk.')
      }

      pair(flag('is_black_listed', 'is_blacklisted', 'is_blacklist'), 'blacklist', 'siren',
        '存在黑名单机制', '部分地址可能被限制交易，若被加入黑名单，可能无法转账或卖出代币。',
        'Blacklist mechanism', 'Some addresses may be blocked from trading, transferring, or selling.',
        '未发现黑名单', '合约中不包含黑名单机制。若存在黑名单，那么会有一部分地址可能无法正常交易（貔貅风险）',
        'No blacklist found', 'No blacklist mechanism. Blacklists can block selected addresses from trading.')

      pair(flag('trading_cooldown', 'trading_cool_down'), 'cooldown', 'caution',
        '存在冷却/锁仓机制', '买入后需等待一定时间才能卖出，可能影响流动性和交易策略。',
        'Trading cooldown / lock', 'After buying you may need to wait before selling, limiting liquidity.',
        '无交易冷却功能', '若存在交易冷却功能，用户在购买后的一定时间或区块内将不能出售代币',
        'No trading cooldown', 'Cooldown would prevent selling for a period after purchase.')

      const ownerChangeBalance = flag('owner_change_balance', 'can_change_balance')
      const externalCall = flag('external_call')
      if (ownerChangeBalance || externalCall) {
        push(siren, 'malicious', 'siren', '合约发现恶意代码，存在诈骗或盗币行为', '合约存在高危权限（如修改余额/冻结资产），可能导致用户资产被控制或清零。', 'Malicious contract code detected', 'High-risk permissions (balance change / freeze) may let attackers control or drain assets.')
      }

      const top10 = this.token && this.token.top10_holder_percent
      const top10Num = has(top10) ? parseFloat(String(top10).replace('%', '')) : 0
      if (top10Num >= 50) {
        const pct = `${top10Num.toFixed(2)}%`
        push(caution, 'top10', 'caution', `TOP10 持仓占比${pct}`, '该代币持仓过于集中，容易出现市场操纵风险，可能对持有者造成财产损失，请谨慎投入资产。', `TOP10 holdings ${pct}`, 'Holdings are highly concentrated and may be manipulated. Invest carefully.')
      }

      pair(flag('can_take_back_ownership', 'can_take_back_owner'), 'takeback', 'caution',
        '合约权限未丢弃', '合约未被发行方丢弃。这意味着合约可能会被篡改，造成持有者资产损失。',
        'Ownership not renounced', 'The issuer still holds contract rights that could be abused to harm holders.',
        '未发现可取回所有权', '若存在取回所有权的逻辑，可让项目方在放弃所有权后重新获取拥有权',
        'Ownership cannot be reclaimed', 'Reclaim logic would let the team regain control after renouncement.')

      const personalTax = flag('personal_slippage_modifiable', 'slippage_modifiable')
      pair(personalTax, 'taxmod', 'caution',
        '存在交易税修改风险', '项目方可随时调整交易税率，极端情况下可能设置极高税率，导致用户交易产生重大损失。',
        'Tax rate can be changed', 'The team can adjust tax at any time, including extreme rates that block exits.',
        '交易税不可改', '若有交易税修改权限，代币可能无法交易（貔貅风险）',
        'Tax rate not modifiable', 'If tax can be changed, the token may become untradeable (honeypot risk).')

      pair(!flag('is_open_source'), 'opensource', 'caution',
        '合约未开源', '该代币合约未开源。无法验证其代码安全性，存在隐蔽恶意逻辑或欺诈风险。',
        'Contract not open source', 'Code cannot be verified; hidden malicious logic or fraud risk may exist.',
        '合约已开源', '此代币合约已开源，可查询合约代码详情。未开源的代币合约更可能存在恶意机制，骗取用户资产',
        'Contract is open source', 'Source is available for review. Closed-source contracts are more likely to hide malicious logic.')

      pair(flag('hidden_owner'), 'hiddenowner', 'caution',
        '存在隐藏所有权', '合约可能存在隐藏控制地址，实际控制权未完全公开，项目方可能通过该权限影响代币。',
        'Hidden ownership', 'A hidden controller may remain even if ownership appears renounced.',
        '未发现隐藏地址', '若存在隐藏所有者，代币可能会名义上放弃所有权，实际上依然存在隐藏的所有者控制代币',
        'No hidden owner found', 'Hidden owners can fake renouncement while still controlling the token.')

      pair(flag('is_mintable', 'mintable'), 'mintable', 'caution',
        '存在增发风险', '该代币支持增发，项目方可增加代币供应量，可能导致价格下跌或用户资产被稀释。',
        'Mint risk', 'Supply can be increased, which may dilute holders and hurt price.',
        '未发现增发功能', '此代币不存在不明增发机制，不明增发机制可能会增加市面上的代币数量，影响代币价格',
        'No mint function found', 'No unexpected mint mechanism that could inflate supply and hurt price.')

      const balanceKnown = ['owner_change_balance', 'can_change_balance', 'external_call', 'personal_slippage_modifiable', 'slippage_modifiable']
        .some((k) => Object.prototype.hasOwnProperty.call(s, k))
      if (ownerChangeBalance) {
        push(caution, 'balance', 'caution', '存在余额修改权限', '合约允许修改用户余额，存在被篡改资产的风险。', 'Balance modification risk', 'The contract can change user balances and may tamper with assets.')
      } else if (balanceKnown && !externalCall) {
        push(pass, 'balance', 'pass', '未发现修改余额权限', '未发现合约项目方有权限修改其他地址的代币余额', 'No balance modification rights', "No permission found for the team to change other addresses' balances.")
      }

      pair(flag('self_destruct', 'can_self_destruct'), 'selfdestruct', 'caution',
        '存在自毁风险', '合约可能包含自毁功能，一旦触发，合约可能失效，用户资产可能无法找回。',
        'Self-destruct risk', 'If triggered, the contract may be destroyed and assets become unrecoverable.',
        '不可自毁', '未发现此代币合约存在自毁功能。若存在该功能并被触发，合约将会销毁，所有功能不可用，相关资产也会被清除。',
        'Cannot self-destruct', 'No self-destruct found. If triggered, the contract and related assets would be wiped.')

      pair(flag('is_white_listed', 'is_whitelisted', 'is_whitelist'), 'whitelist', 'caution',
        '存在白名单限制', '仅允许特定地址参与交易，普通用户可能无法自由买卖代币。',
        'Whitelist restriction', 'Only allowlisted addresses can trade; others may be blocked.',
        '未发现白名单', '合约中不包含白名单机制。若存在白名单，那么会有一部分地址可能无法正常交易（貔貅风险）',
        'No whitelist found', 'No whitelist mechanism. Whitelists can block ordinary addresses from trading.')

      pair(flag('is_proxy'), 'proxy', 'caution',
        '存在代理合约风险', '该代币使用代理合约，逻辑可被升级，存在被修改规则或加入恶意代码的风险。',
        'Proxy contract risk', 'Logic can be upgraded via proxy, enabling rule changes or malicious code.',
        '未发现代理机制', '若存在代理机制，项目方可能通过代理合约修改代币相关逻辑，对代币价格和机制造成影响。',
        'No proxy mechanism found', 'Proxy upgrades could let the team alter token logic and affect price or rules.')

      if (flag('cannot_sell_all') && !flag('cannot_buy')) {
        push(caution, 'selllimit', 'caution', '存在出售限制', '用户卖出数量或频率可能受限制，影响资金流动性。', 'Sell restriction', 'Sell amount or frequency may be limited, reducing exit liquidity.')
      } else if (!flag('cannot_sell_all')) {
        push(pass, 'selllimit', 'pass', '未发现出售限制', '出售限制意味着用户一次性出售所有代币的行为可能被限制', 'No sell restriction found', 'Sell limits can block selling an entire balance in one transaction.')
      }

      if (balanceKnown && !personalTax) {
        push(pass, 'personaltax', 'pass', '未发现特定地址交易税可改', '若存在该功能，项目方可以为指定地址设定一定非常高的税率，以阻止其交易', 'No per-address tax override', 'If present, the team could set extreme tax on specific addresses to block trading.')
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
      this.refreshing = true
      try {
        const res = await forceUpdateTokenSecurity(this.chain, this.address, { silent: true })
        if (res && res.ok) {
          if (res.data && typeof res.data === 'object') {
            this.securityOverride = res.data.security || res.data
          }
          this.$emit('refreshed')
        }
      } catch (e) {
        // 下拉刷新失败时保留当前检测结果
      } finally {
        this.refreshing = false
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.sec-tab {
  min-height: 60vh;
  padding-bottom: 48px;
}

.sec-top {
  padding: 32px;
  &__disclaimer {
    margin: 0;
    font-size: 24px;
    line-height: 32px;
    color: var(--text-tertiary);
  }
}

.sec-empty {
  padding: 120px 32px;
  text-align: center;
  color: var(--text-tertiary);
  font-size: 26px;
}

.sec-section {
  margin-bottom: 24px;
  &__head {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 0 32px;
    margin-bottom: 8px;
    .sec-section__title {
      margin-bottom: 0;
      padding: 0;
    }
  }
  > .sec-section__title {
    padding: 8px 32px;
  }
  &__title {
    display: flex;
    align-items: center;
    height: 56px;
    margin: 0;
    font-size: 28px;
    font-weight: 500;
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
  padding: 2px 12px;
  border: 0;
  border-radius: 8px;
  background: rgba(250, 81, 81, 0.14);
  color: var(--down);
  font-size: 22px;
  font-weight: 500;
}

.sec-tax {
  display: flex;
  gap: 160px;
  padding: 16px 32px 24px;
  &__item {
    display: flex;
    align-items: center;
    gap: 24px;
    > img {
      width: 80px;
      height: 80px;
    }
    > div {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
  }
  &__label {
    font-size: 24px;
    line-height: 32px;
    color: var(--text-tertiary);
  }
  &__val {
    font-size: 28px;
    font-weight: 500;
    line-height: 40px;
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
  gap: 24px;
  padding: 0 32px;
}

.sec-card {
  display: flex;
  align-items: flex-start;
  gap: 24px;
  padding: 32px;
  border-radius: 24px;
  background: #1e1e1e;
  &__icon {
    width: 32px;
    height: 32px;
    flex-shrink: 0;
    img {
      width: 32px;
      height: 32px;
      display: block;
    }
  }
  &__body {
    flex: 1;
    min-width: 0;
  }
  &__title {
    font-size: 24px;
    font-weight: 500;
    color: var(--text-primary);
    line-height: 32px;
  }
  &__desc {
    margin-top: 12px;
    font-size: 20px;
    line-height: 28px;
    color: var(--text-tertiary);
  }
}
</style>
