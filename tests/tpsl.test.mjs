import test from 'node:test'
import assert from 'node:assert/strict'
import { fail, mount, ok, sent, setBackend, toasts } from './env.mjs'
const { default: Sheet } = await import('../src/components/trade/HoldingTpslSheet.vue')

const holding = { chain: 'bsc', address: '0x1', wallet_address: '0x9', amount: '10', decimals: 18 }
const orders = () => calls().map((b) => b.condition)
const calls = () => sent('/v2/trade/order').map((c) => c.body)

function open(respond) {
  toasts.length = 0
  const events = { done: 0, closed: 0 }
  setBackend((c, body) => (body && body.condition ? respond(body) : ok({})))
  const { vm } = mount(Sheet, { show: true, holding, outputMint: '0x2' }, { onDone: () => events.done++, 'onUpdate:show': () => events.closed++ })
  vm.reset()
  vm.tpPrice = '2'
  vm.slPrice = '0.5'
  return { vm, events }
}

test('止盈成功、止损被拒：说清哪张失败和原因，再点只重发止损', async () => {
  let reject = true
  const { vm, events } = open((b) => (b.condition === 4 && reject ? fail(406, 'trade.insufficient_balance', { message: '余额不足' }) : ok({ id: 'o1' })))
  await vm.submit()
  assert.deepEqual(orders(), [3, 4])
  assert.equal(toasts.at(-1), '止盈已提交\n止损：余额不足')
  assert.equal(events.closed, 0)
  assert.equal(events.done, 1)
  reject = false
  await vm.submit()
  assert.deepEqual(orders(), [3, 4, 4])
  assert.equal(events.closed, 1)
})

test('没收到响应的那张不当失败、不重发', async () => {
  const { vm } = open((b) => (b.condition === 3 ? { status: 0 } : fail(500, 'trade.create_order', { message: '建单失败' })))
  await vm.submit()
  assert.equal(toasts.at(-1), '止盈可能已提交，请先查看委托\n止损：建单失败')
  await vm.submit()
  assert.deepEqual(orders(), [3, 4, 4])
})

test('两张都成功：关闭', async () => {
  const { vm, events } = open(() => ok({ id: 'o' }))
  await vm.submit()
  assert.equal(toasts.at(-1), '委托已提交')
  assert.equal(events.closed, 1)
})
