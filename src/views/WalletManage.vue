<template>
  <div class="page-wallet">
    <header class="page-wallet__bar">
      <button class="page-wallet__back" type="button" :aria-label="$t('common.back')" @click="goBack">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M15 18l-6-6 6-6" />
        </svg>
      </button>
      <h1 class="page-wallet__title">{{ $t('profile.walletTitle') }}</h1>
      <span class="page-wallet__spacer" />
    </header>

    <div v-if="loading" class="page-wallet__state">
      <van-loading size="24" color="#8C8C8C">{{ $t('common.loading') }}</van-loading>
    </div>
    <div v-else-if="loadError" class="page-wallet__state">
      <p>{{ $t('profile.walletLoadFailed') }}</p>
      <button class="page-wallet__retry" type="button" @click="load">{{ $t('common.retry') }}</button>
    </div>
    <div v-else-if="!groups.length" class="page-wallet__state">
      <p>{{ $t('profile.walletEmpty') }}</p>
    </div>
    <div v-else class="page-wallet__list">
      <article v-for="g in groups" :key="g.key" class="page-wallet__card">
        <div class="page-wallet__head">
          <template v-if="editingKey === g.key">
            <input
              ref="renameInput"
              v-model="draft"
              class="page-wallet__input"
              type="text"
              maxlength="32"
              :placeholder="$t('profile.renamePlaceholder')"
              @keyup.enter="saveRename(g)"
            />
            <button class="page-wallet__text" type="button" @click="cancelRename">{{ $t('common.cancel') }}</button>
            <button class="page-wallet__text is-accent" type="button" :disabled="saving" @click="saveRename(g)">
              {{ $t('common.confirm') }}
            </button>
          </template>
          <template v-else>
            <h2 class="page-wallet__name">{{ g.name || $t('profile.defaultWallet') }}</h2>
            <button class="page-wallet__text is-accent" type="button" @click="startRename(g)">{{ $t('profile.rename') }}</button>
          </template>
        </div>

        <button
          v-for="c in g.chains"
          :key="c.key"
          type="button"
          class="page-wallet__chain"
          @click="copyAddr(c.address)"
        >
          <img v-if="chainLogo(c.chain)" class="page-wallet__logo" :src="chainLogo(c.chain)" alt="" />
          <span v-else class="page-wallet__logo page-wallet__logo--fallback">{{ chainInitial(c.chain) }}</span>
          <span class="page-wallet__chain-name">{{ chainName(c.chain) }}</span>
          <span class="page-wallet__addr">{{ shortAddr(c.address) || $t('profile.noAddress') }}</span>
        </button>
      </article>
    </div>
  </div>
</template>

<script>
import { showToast } from 'vant'
import { getWallets, renameWallet } from '@/api/assets'
import { copyText } from '@/utils/clipboard'
import { chainIcon, chainLabel } from '@/utils/chain'
import { shortAddress } from '@/utils/format'
import { ensureLogin } from '@/utils/profileHub'
import { getToken } from '@/utils/request'

function asWalletRows(data) {
  if (Array.isArray(data)) return data.filter((row) => row && typeof row === 'object')
  if (!data || typeof data !== 'object') return []
  const rows = []
  Object.keys(data).forEach((key) => {
    const value = data[key]
    if (!Array.isArray(value)) return
    value.forEach((row) => {
      if (row && typeof row === 'object') rows.push({ ...row, group_id: row.group_id || key })
    })
  })
  return rows
}

function groupWallets(rows) {
  const map = {}
  const order = []
  rows.forEach((row, index) => {
    const key = String(row.group_id || row.id || index)
    if (!map[key]) {
      map[key] = {
        key,
        id: row.group_id || row.id,
        name: row.name || '',
        chains: []
      }
      order.push(key)
    }
    if (row.name) map[key].name = row.name
    map[key].chains.push({
      key: `${row.chain || 'chain'}-${row.address || index}`,
      chain: row.chain || '',
      address: row.address || ''
    })
  })
  return order.map((key) => map[key])
}

export default {
  name: 'WalletManage',
  data() {
    return {
      loading: true,
      loadError: false,
      saving: false,
      groups: [],
      editingKey: '',
      draft: ''
    }
  },
  created() {
    if (!ensureLogin(this.$router, '/profile/wallet', true)) {
      this.loading = false
      return
    }
    this.load()
  },
  methods: {
    chainLogo: chainIcon,
    chainName: chainLabel,
    shortAddr(addr) {
      return shortAddress(addr, 6, 4)
    },
    chainInitial(chain) {
      return String(chain || '?').slice(0, 1).toUpperCase()
    },
    goBack() {
      if (window.history.length > 1) this.$router.back()
      else this.$router.replace('/')
    },
    async load() {
      if (!getToken()) return
      this.loading = true
      this.loadError = false
      this.cancelRename()
      try {
        const res = await getWallets({ silent: true })
        if (!getToken()) return
        if (res && res.ok) this.groups = groupWallets(asWalletRows(res.data))
        else this.loadError = true
      } catch (e) {
        this.loadError = true
      } finally {
        this.loading = false
      }
    },
    startRename(group) {
      this.editingKey = group.key
      this.draft = group.name || ''
      this.$nextTick(() => {
        const ref = this.$refs.renameInput
        const input = Array.isArray(ref) ? ref[0] : ref
        if (input && input.focus) input.focus()
      })
    },
    cancelRename() {
      this.editingKey = ''
      this.draft = ''
    },
    async saveRename(group) {
      const name = this.draft.trim()
      if (!name) {
        showToast(this.$t('profile.renamePlaceholder'))
        return
      }
      if (!group.id) {
        showToast(this.$t('profile.renameFailed'))
        return
      }
      if (name === (group.name || '')) {
        this.cancelRename()
        return
      }
      this.saving = true
      try {
        const res = await renameWallet(group.id, name)
        if (res && res.ok) {
          group.name = name
          this.cancelRename()
          showToast(this.$t('profile.renameSuccess'))
        }
      } catch (e) {
        // request interceptor already toasted
      } finally {
        this.saving = false
      }
    },
    async copyAddr(address) {
      if (!address) {
        showToast(this.$t('profile.noAddress'))
        return
      }
      showToast((await copyText(address)) ? this.$t('profile.addressCopied') : this.$t('common.copyFailed'))
    }
  }
}
</script>

<style lang="scss" scoped>
.page-wallet {
  min-height: 100vh;
  background: var(--bg);
  color: var(--text-primary);

  &__bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 96px;
    padding: 0 24px;
    padding-top: var(--safe-top);
    box-sizing: content-box;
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

  &__state {
    padding: 160px 32px;
    text-align: center;
    font-size: 26px;
    line-height: 38px;
    color: var(--text-tertiary);
  }
  &__retry {
    height: 72px;
    margin-top: 24px;
    padding: 0 36px;
    border-radius: 36px;
    background: var(--bg-card);
    font-size: 26px;
    color: var(--text-primary);
  }

  &__list {
    display: flex;
    flex-direction: column;
    gap: 20px;
    padding: 8px 32px 48px;
  }
  &__card {
    padding: 8px 8px 12px;
    border-radius: 24px;
    background: var(--bg-card);
  }
  &__head {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 88px;
    padding: 8px 20px;
  }
  &__name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    font-size: 30px;
    font-weight: 600;
    line-height: 42px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__input {
    flex: 1;
    min-width: 0;
    height: 64px;
    padding: 0 16px;
    border-radius: 12px;
    background: var(--bg);
    font-size: 28px;
  }
  &__text {
    flex: none;
    font-size: 26px;
    line-height: 36px;
    color: var(--text-secondary);
    &.is-accent {
      color: var(--accent);
    }
    &:disabled {
      color: var(--text-disable);
    }
  }
  &__chain {
    display: flex;
    align-items: center;
    width: 100%;
    min-height: 88px;
    padding: 12px 20px;
    border-radius: 16px;
    text-align: left;
    &:active {
      background: var(--bg-elevated);
    }
  }
  &__logo {
    flex: none;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    object-fit: cover;
  }
  &__logo--fallback {
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--bg-elevated);
    font-size: 22px;
    font-weight: 600;
  }
  &__chain-name {
    flex: none;
    width: 140px;
    margin-left: 16px;
    overflow: hidden;
    font-size: 26px;
    line-height: 36px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  &__addr {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    font-size: 24px;
    line-height: 34px;
    color: var(--text-tertiary);
    text-align: right;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>
