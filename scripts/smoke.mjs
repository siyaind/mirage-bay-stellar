import d from '../src/deployment.json' with { type: 'json' }
import { testKey } from './keys.mjs'
import { status, invoke, receipt, wait } from '../src/network.mjs'
import { expected } from '../src/tables.mjs'
import { writeFileSync, existsSync, readFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const who = await testKey('player'),
  address = who.publicKey()
mkdirSync('proof', { recursive: true })
const file = 'proof/testnet.json'
const previous = existsSync(file) && JSON.parse(readFileSync(file))
let proof =
  previous?.id === d.id && previous?.address === address ? previous : { id: d.id, address, calls: [] }
const read = () => status(d.id, address)
async function go(m, ...args) {
  const r = await invoke(d.id, who, m, args)
  console.log(m, r)
  const checked = await receipt(r.hash)
  assert.equal(checked.contract, d.id)
  assert.equal(checked.method, m)
  assert.equal(checked.args[0], address)
  if (r.value?.draw) assert.equal(expected(r.value), r.value.paid)
  proof.calls.push(checked)
  writeFileSync(file, JSON.stringify(proof, null, 2))
  return r.value
}
const s = await read()
if (!s.player) assert.equal(await go('claim'), 10000)
await assert.rejects(() => invoke(d.id, who, 'claim'))
await assert.rejects(() => invoke(d.id, who, 'exchange', [-5000000]))
let before = (await read()).player.balance
assert.equal(await go('exchange', 1000), before + 1000)
assert.equal(await go('exchange', -1000), before)
let t = await read()
if (!t.player.ticket) {
  if (t.time % 60 > 42) await wait(1000 * (64 - (t.time % 60)))
  await go('enter', (await read()).round, 0, 100)
}
if (!t.player.hand) await go('deal')
await go('showdown', true)
for (let n = 2; n <= 6; n++) await go('play', n, n % 2, 100)
t = await read()
if (t.player.ticket) {
  await wait(Math.max(0, ((t.round + 1) * 60 - t.time + 4) * 1000))
  await go('settle')
}
await assert.rejects(() => invoke(d.id, who, 'settle'))
t = await read()
assert(t.vault * 1000 >= t.owed)
assert(!t.player.ticket && !t.player.hand)
console.log('All seven games confirmed', t)
