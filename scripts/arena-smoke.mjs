import { testKey } from './keys.mjs'
import { status, invoke, wait } from '../src/network.mjs'
import { lobby, trade } from '../src/arena-net.mjs'
import { quotes } from './market.mjs'
import { writeFileSync, existsSync, readFileSync } from 'node:fs'
import vault from '../src/deployment.json' with { type: 'json' }
import { marketFor } from '../src/arena-markets.mjs'
const symbol = process.argv.includes('--xlm') ? 'XLM' : 'BTC'
const arenaId = marketFor(symbol).id
const keys = await Promise.all(['arena-a', 'arena-b'].map((name) => testKey(name)))
const users = keys.map((k) => k.publicKey())
const balances = () => Promise.all(users.map(async (who) => (await status(vault.id, who)).player?.balance))
const initial = await balances()
await Promise.all(keys.map((k, i) => (initial[i] == null ? invoke(vault.id, k, 'claim') : null)))
console.log('Funded two test players', await balances())
const path = symbol === 'BTC' ? '.local/arena-check.json' : '.local/arena-xlm-check.json'
const prior = existsSync(path) && JSON.parse(readFileSync(path, 'utf8'))
const receipts = prior?.id === arenaId ? prior.receipts : []
async function save(w, method, g, start, side, lever, prices) {
  const r = await trade(w, method, g, start, side, lever, prices, undefined, symbol)
  console.log(method, g, side, r.hash, r.value)
  receipts.push({ who: w.publicKey(), method, game: g, symbol, start, ...r })
  writeFileSync(path, JSON.stringify({ id: arenaId, receipts }, null, 2))
  return r
}
async function feed() {
  for (let i = 0; i < 10; i++) {
    try {
      const q = await quotes(symbol)
      if (q.prices.at(-1)?.[0][0] >= q.now - 155) return q
    } catch (e) {
      console.log(e.message)
    }
    await wait(7500)
  }
  throw Error('No recent signed tick')
}
for (const game of [7, 8]) {
  const state = await Promise.all(users.map((w) => lobby(w, game, symbol)))
  if (state.some((v) => v.joined)) {
    console.log('Existing seat', game)
    continue
  }
  const q = await feed()
  let start = state[0].start
  if (start - state[0].now < 32) start += 60
  while (start - Math.floor(Date.now() / 1000) > 69) await wait(1200)
  console.log('Entering', game, start)
  for (let i = 0; i < 2; i++) {
    const price = (await feed()).prices.at(-1)
    await save(keys[i], 'join', game, start, i, game === 7 ? [1000, 2000][i] : 1, [price])
  }
}
console.log('In escrow', await balances())
for (const g of [8, 7]) {
  const paid = []
  for (const [i, w] of users.entries()) {
    for (let j = 0; j < 70; j++) {
      const r = await lobby(w, g, symbol)
      if (!r.joined) break
      const end = r.start + (g === 7 ? 180 : 60)
      if (!r.winners && r.now < end + 7) {
        await wait(7000)
        continue
      }
      let q
      try {
        q = await quotes(symbol)
      } catch {
        await wait(6000)
        continue
      }
      const prices = q.prices.filter(([[t]]) => t >= r.start && t < end)
      if (!r.winners && r.seats.length > 1 && prices.length !== (g === 7 ? 3 : 1) && r.now < end + 900) {
        await wait(7000)
        continue
      }
      const result = await save(keys[i], 'collect', g, r.start, 0, 0, r.winners ? [] : prices)
      paid.push(result.value)
      break
    }
  }
  for (const w of users)
    if ((await lobby(w, g, symbol)).joined) throw Error('Unsettled seat, retry smoke after feed recovery')
  if (paid.length === 2 && paid[0] + paid[1] !== 2 * (g === 7 ? 1000 : 100)) throw Error('Pool mismatch')
  console.log('Final balances', g, await balances())
}
