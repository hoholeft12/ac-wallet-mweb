import test from 'node:test'
import assert from 'node:assert/strict'
import { fail, mount, ok, setBackend, toasts } from './env.mjs'
const { default: Send } = await import('../src/views/Send.vue')

async function transfer(respond, extra = {}) {
  toasts.length = 0
  setBackend((c, body) => (body && body.probe ? respond(body) : ok({ list: [] })))
  const { vm } = mount(Send)
  await vm.executeTransfer({ probe: true, ...extra })
  return vm
}

test('400 security_password_required：弹安全密码框，不提示失败，填完带着密码重发', async () => {
  const vm = await transfer((b) => (b.security_password ? ok({}) : fail(400, 'account.security_password_required')))
  assert.equal(vm.showSecurityPwd, true)
  assert.equal(toasts.length, 0)
  await vm.onSecurityPwdConfirm('123456')
  await new Promise((r) => setTimeout(r, 10))
  assert.equal(toasts.at(-1), 'assets.sendSuccess')
})

test('428 是缺谷歌验证码，不弹安全密码框', async () => {
  const vm = await transfer(() => fail(428, 'account.2fa_required'))
  assert.equal(vm.showSecurityPwd, false)
  assert.equal(toasts.at(-1), '请输入谷歌验证码')
})

test('密码输错重新弹框并说明；被锁只提示', async () => {
  let vm = await transfer(() => fail(400, 'account.wrong_security_password'), { security_password: 'x' })
  assert.equal(vm.showSecurityPwd, true)
  assert.equal(toasts.at(-1), '安全密码错误')
  vm = await transfer(() => fail(403, 'account.security_password_locked'), { security_password: 'x' })
  assert.equal(vm.showSecurityPwd, false)
  assert.match(toasts.at(-1), /次数过多/)
})

test('其他错误用后端说明，没有说明用兜底，不露出 Request failed', async () => {
  await transfer(() => fail(406, 'trade.insufficient_balance', { message: '余额不足' }))
  assert.equal(toasts.at(-1), '余额不足')
  await transfer(() => fail(500, 'general.unexpected'))
  assert.equal(toasts.at(-1), 'assets.sendFailed')
})
