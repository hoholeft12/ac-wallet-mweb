import test from 'node:test'
import assert from 'node:assert/strict'
import { mount, ok, setBackend, tick } from './env.mjs'
const { default: Trade } = await import('../src/views/Trade.vue')
const { default: Quick } = await import('../src/components/trade/TradeQuickSheet.vue')
const { loadTradeSetting } = await import('../src/utils/trade.js')

const W = '0x3333333333333333333333333333333333333333'
const row = (id, trade_type, extra = {}) => ({ id, name: 'Preset-1', chain: 'bsc', address: W, trade_type, slippage_bps: 0, auto_slippage_bps: true, mev: false, slots: [], updated_at: '2026-12-01T00:00:00Z', ...extra })
const useRows = (list) => setBackend((c) => (c.url === '/trade/setting' ? ok({ total: list.length, list }) : ok({ list: [] })))

test('切换代币后，上一个币的慢响应不写进来（17-03）', async () => {
  let releaseA
  const slowA = new Promise((r) => (releaseA = r))
  setBackend(async (c) => {
    const isA = JSON.stringify([c.url, c.params]).includes('0xaaa')
    if (isA) await slowA
    const name = isA ? 'A' : 'B'
    if (/transactions/.test(c.url)) return ok({ list: [{ tx_hash: name, log_index: 0, tx_type: 'Buy', base_token_usd_price: '1', usd_amount: '1' }] })
    return ok({ symbol: name, last_price_usd: isA ? '100' : '1' })
  })
  const { vm } = mount(Trade)
  vm.subWs = () => {}
  Object.assign(vm, { chain: 'bsc', address: '0xaaa' })
  const a = [vm.loadDetail(), vm.loadTape()]
  vm.address = '0xbbb'
  await Promise.all([vm.loadDetail(), vm.loadTape()])
  releaseA()
  await Promise.all(a)
  assert.equal(vm.currentPrice, '1')
  assert.equal(vm.token.symbol, 'B')
  assert.match(vm.tape[0].key, /^B/)
  assert.equal(vm.tapeLoading, false)
})

test('卖出用卖出预设的滑点，买入用买入的（16-07）', async () => {
  useRows([row(2, 'SELL_MARKET', { slippage_bps: 100, auto_slippage_bps: false, mev: true }), row(1, 'BUY_MARKET', { slippage_bps: 1500, auto_slippage_bps: false })])
  const setting = await loadTradeSetting('bsc', W)
  for (const comp of [Trade, Quick]) {
    const { vm } = mount(comp, comp === Quick ? { show: false, chain: 'bsc', address: '0xaaa', token: {} } : {})
    vm.tradeSetting = setting
    vm.isBuy = true
    await tick()
    assert.equal(vm.slippageText, '15%')
    assert.equal(vm.mevOn, false)
    vm.isBuy = false
    await tick()
    assert.equal(vm.slippageText, '1%')
    assert.equal(vm.mevOn, true)
  }
})

test('没有卖出预设：按后端默认（自动），不拿买入的顶替', async () => {
  useRows([row(1, 'BUY_MARKET', { slippage_bps: 1500, auto_slippage_bps: false })])
  const { vm } = mount(Trade)
  vm.tradeSetting = await loadTradeSetting('bsc', W)
  vm.isBuy = false
  assert.equal(vm.slippageText, '自动')
})

test('同名多行时和后端取同一行：较新的优先', async () => {
  useRows([
    row(9, 'SELL_MARKET', { slippage_bps: 300, auto_slippage_bps: false }),
    row(3, 'SELL_LIMIT', { slippage_bps: 200, auto_slippage_bps: false, updated_at: '2026-12-20T00:00:00Z' }),
    row(1, 'BUY_MARKET')
  ])
  assert.equal((await loadTradeSetting('bsc', W)).sell.slippageBps, 200)
})
