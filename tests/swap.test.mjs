import test from 'node:test'
import assert from 'node:assert/strict'
import { fail, mount, ok, sent, setBackend, tick, toasts } from './env.mjs'
const { default: SwapPanel } = await import('../src/components/trade/SwapPanel.vue')

const A = { chain: 'bsc', address: '0x1111111111111111111111111111111111111111', symbol: 'AAA', decimals: 18 }
const B = { chain: 'bsc', address: '0x2222222222222222222222222222222222222222', symbol: 'BBB', decimals: 18 }

async function confirming(execute, preview) {
  toasts.length = 0
  let n = 0
  setBackend((c, body) => {
    if (c.url === '/swap/preview') return preview ? preview(++n, body) : ok({ preview_id: `p${++n}`, amount_out: '5' })
    if (c.url === '/swap/execute') return execute(body)
    return ok({ list: [] })
  })
  const { vm, pushed } = mount(SwapPanel)
  Object.assign(vm, { fromToken: A, toToken: B, amount: '1', wallets: [{ chain: 'bsc', address: '0x3333333333333333333333333333333333333333' }] })
  await tick()
  await vm.fetchQuote()
  vm.confirmOpen = true
  return { vm, pushed }
}

test('提交的是确认框里那份报价，提交前不换新的', async () => {
  const { vm } = await confirming(() => ok({ swap_id: 's1', status: 'submitted' }))
  assert.equal(vm.quote.preview_id, 'p1')
  await vm.execute()
  assert.deepEqual(sent('/swap/execute').map((c) => c.body.preview_id), ['p1'])
  assert.equal(sent('/swap/preview').length, 1)
  assert.equal(sent('/swap/execute')[0].timeout, 60000)
  assert.equal(vm.confirmOpen, false)
  assert.equal(vm.refreshTimer, null)
})

for (const [name, res] of [
  ['超时没有响应', { status: 0 }],
  ['网关 504 没有 JSON', { status: 504, data: '<html>' }],
  ['后端说还在处理', fail(500, 'general.query_error', { message: 'swap is being processed, please check swap history' })],
  ['后端 409 说这笔正在处理', fail(409, 'swap.in_progress', { message: '这笔兑换正在处理' })],
  ['广播报错但可能已上链', fail(500, 'swap.transaction_failed', { metadata: { error_code: 'send_failed' } })]
]) {
  test(`${name}：不报失败，清掉金额，带去兑换记录`, async () => {
    const { vm, pushed } = await confirming(() => res)
    await vm.execute()
    assert.match(toasts.at(-1), /可能已经提交/)
    assert.equal(vm.amount, '')
    assert.equal(vm.confirmOpen, false)
    assert.deepEqual(pushed.at(-1), { path: '/history', query: { type: 'swap' } })
    await vm.execute()
    assert.equal(sent('/swap/execute').length, 1)
    vm.clearTimers()
  })
}

test('明确没提交：说出原因，保留金额，重新询价后要再确认', async () => {
  const { vm, pushed } = await confirming(() => fail(400, 'swap.quote_expired'))
  await vm.execute()
  assert.match(toasts.at(-1), /报价已过期/)
  assert.equal(vm.amount, '1')
  assert.equal(vm.confirmOpen, false)
  assert.equal(pushed.length, 0)
  await tick(50)
  assert.equal(vm.quote.preview_id, 'p2')
  vm.clearTimers()
})

test('余额不够付网络费：显示后端给的中文，不带节点原始报错', async () => {
  const { vm } = await confirming(() =>
    fail(500, 'swap.transaction_failed', { message: '余额不足以支付兑换数量或网络费，资金未动：rpc error code -32000', metadata: { error_code: 'estimate_failed' } })
  )
  await vm.execute()
  assert.equal(toasts.at(-1), '余额不足以支付兑换数量或网络费，资金未动')
  vm.clearTimers()
})

test('要安全密码而被拒：说明原因，不是笼统的下单失败', async () => {
  const { vm } = await confirming(() => fail(400, 'account.security_password_required'))
  await vm.execute()
  assert.equal(toasts.at(-1), '请输入安全密码')
  vm.clearTimers()
})

test('询价被拒按原因提示，认不出的才用兜底文案', async () => {
  for (const [res, want] of [
    [fail(400, 'swap.no_route_available'), '暂无流动性'],
    [fail(400, 'swap.token_unsupported'), '暂不支持该代币兑换'],
    [fail(400, 'swap.amount_out_of_range'), '金额超出范围'],
    [fail(429, 'general.too_many_request'), '请求过于频繁，请稍后重试'],
    [fail(500, 'general.unexpected', { message: 'pq: connection refused' }), 'trade.quoteFailed']
  ]) {
    const { vm } = await confirming(() => ok({}), () => res)
    assert.equal(vm.quoteError, want)
    vm.clearTimers()
  }
})
