import assert from 'node:assert/strict'
import { setDefaultResultOrder } from 'node:dns'
import { setDefaultAutoSelectFamilyAttemptTimeout } from 'node:net'
import { Keypair, scValToNative, xdr } from '@stellar/stellar-sdk'
import { net, receipt, wait } from '../src/network.mjs'
import { readHorizon } from '../src/archived.mjs'
import { marketFor } from '../src/arena-markets.mjs'
import { duration, stake, standings } from '../src/arena-rules.mjs'
import { number, payload, vec } from '../src/arena-xdr.mjs'
import { expected, games } from '../src/tables.mjs'
import vault from '../src/deployment.json' with { type: 'json' }
import xlm from '../proof/arena-xlm.json' with { type: 'json' }
import replay from '../proof/round-xlm.json' with { type: 'json' }
import btc from '../proof/arena.json' with { type: 'json' }
import proof from '../proof/testnet.json' with { type: 'json' }

async function retry(read) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await read()
    } catch (error) {
      const transient = /network|timeout|timed out|fetch failed|ECONN|429|50\d/i.test(String(error))
      if (attempt >= 2 || !transient || error.code === 'ERR_ASSERTION') throw error
      await wait(900 * 2 ** attempt)
    }
  }
}

export async function lookup(call, oldestLedger, rpc = receipt, horizon = readHorizon) {
  assert.match(call.hash, /^[0-9a-f]{64}$/)
  assert(Number.isSafeInteger(call.ledger) && call.ledger > 0, 'Invalid ledger')
  const recent = await retry(() => rpc(call.hash))
  if (recent) return { source: 'RPC', actual: recent }
  assert(call.ledger < oldestLedger, 'Missing transaction inside the RPC history window')
  const archived = await retry(() => horizon(call))
  return archived ? { source: 'Horizon', actual: archived } : { source: 'unavailable', actual: null }
}

// Persistent room state usually outlives RPC transaction history. It fixes seat
// order, which determines who receives any remainder from a split payout.
async function readRoom(id, game, start) {
  const key = vec([xdr.ScVal.scvSymbol('Round'), number(game), number(start, 'u64')])
  try {
    const entry = await retry(() => net.getContractData(id, key))
    const room = scValToNative(entry.val.contractData.val)
    room.bars = room.bars.map((bar) => bar.map(Number))
    return room
  } catch (error) {
    if (/Contract data not found/.test(error.message)) return null
    throw error
  }
}

function signedBar([bar, signature], market) {
  const bytes = Uint8Array.from(Object.values(signature))
  const signer = Keypair.fromPublicKey(market.oracle)
  assert(signer.verify(payload(market.id, bar), bytes), 'Invalid signed candle for ' + market.symbol)
  return bar
}

export function checkRound(market, rows, room, snapshot) {
  const { game, start } = rows[0].call
  assert([7, 8].includes(game) && Number.isSafeInteger(start) && start % 60 === 0, 'Invalid round')
  const joins = rows.filter(({ call }) => call.method === 'join')
  const collects = rows.filter(({ call }) => call.method === 'collect')
  assert.equal(joins.length + collects.length, rows.length, 'Unexpected arena operation')
  const players = (group) => group.map(({ call }) => call.who).sort()
  assert(joins.length >= 2 && new Set(players(joins)).size === joins.length, 'Missing or duplicate seats')
  assert.deepEqual(players(joins), players(collects), 'Missing or duplicate collections')
  for (const { call, actual } of rows) {
    assert.equal(call.game, game)
    assert.equal(call.start, start)
    assert.equal(call.symbol ?? 'BTC', market.symbol)
    if (call.method === 'join') assert.equal(call.value, stake(game), 'Wrong stake')
    if (!actual) continue
    assert.equal(actual.hash, call.hash)
    assert.equal(actual.ledger, call.ledger)
    assert.equal(actual.contract, market.id)
    assert.equal(actual.method, call.method)
    assert.equal(actual.value, call.value)
    assert.deepEqual(actual.args.slice(0, 3), [call.who, game, start])
  }

  const positions = joins
    .filter((r) => r.actual)
    .map(({ call, actual }) => {
      const [, , , side, leverage, recent] = actual.args
      signedBar(recent, market)
      return { who: call.who, side, leverage }
    })
  const prices = collects
    .filter((r) => r.actual?.args[3].length)
    .map(({ actual }) => actual.args[3].map((p) => signedBar(p, market)))
  if (!room && (positions.length !== joins.length || !prices.length)) return null
  if (!room && new Set(joins.map((r) => r.call.ledger)).size !== joins.length) return null
  const seats = room?.seats ?? positions
  const bars = room?.bars ?? prices[0]
  if (snapshot) {
    assert.equal(snapshot.start, start, 'Replay round mismatch')
    assert.deepEqual(snapshot.seats, seats, 'Replay seats differ from Testnet')
    assert.deepEqual(snapshot.bars, bars, 'Replay candles differ from Testnet')
  }
  assert.deepEqual(seats.map((s) => s.who).sort(), players(joins), 'Room participants mismatch')
  for (const pos of positions)
    assert.deepEqual(
      pos,
      seats.find((s) => s.who === pos.who),
    )
  for (const candles of prices) assert.deepEqual(candles, bars, 'Signed candles differ from settlement')
  if (collects.every((r) => r.actual) && bars.length) assert(prices.length, 'Missing settlement candles')
  if (bars.length) {
    assert.equal(bars.length, duration(game) / 60)
    bars.forEach(([ts], i) => assert.equal(ts, start + 60 * i, 'Candle outside settlement window'))
  }
  // The contract records no candles on a timeout or unmatched refund.
  const paid = bars.length ? standings(game, seats, bars).map((s) => s.paid) : seats.map(() => stake(game))
  const mask = paid.reduce((m, amount, i) => m | (Number(amount > 0) << i), 0)
  if (room) assert.equal(room.winners, mask, 'On-chain winner mask differs from replay')
  const pool = stake(game) * seats.length
  assert.equal(
    paid.reduce((a, b) => a + b),
    pool,
    'Payouts do not conserve the pool',
  )
  for (const { call } of collects) {
    assert.equal(call.value, paid[seats.findIndex((s) => s.who === call.who)], 'Wrong payout for ' + call.who)
  }
  return { pool, paid, bars: bars.length, signed: prices.length > 0 }
}

async function verifyBundle(bundle, oldestLedger, symbol) {
  const market = symbol && { ...marketFor(symbol), symbol }
  assert.equal(bundle.id, market?.id ?? vault.id, 'Deployment ID mismatch')
  assert(
    bundle.calls.length && new Set(bundle.calls.map((c) => c.hash)).size === bundle.calls.length,
    'Missing or duplicate transactions',
  )
  const counts = { RPC: 0, Horizon: 0, unavailable: 0, incomplete: false }
  const rows = []
  const check = async (call) => {
    try {
      const { actual, source } = await lookup(call, oldestLedger)
      counts[source]++
      if (!actual) console.warn('  Unavailable in both archives, unverified:', call.hash)
      if (!symbol) {
        assert.equal(call.contract, vault.id)
        assert.equal(call.args[0], bundle.address)
        if (actual) assert.deepEqual(actual, call)
        if (call.value?.draw) assert.equal(expected(call.value), call.value.paid, 'Wrong table payout')
      }
      return { call, actual }
    } catch (error) {
      const cause = error.cause?.code ? ' (' + error.cause.code + ')' : ''
      throw Error(call.method + ' ' + call.hash + ': ' + error.message + cause)
    }
  }
  console.log('\n' + (symbol ? symbol + '/USD arena' : 'Vault') + ' · ' + bundle.id)
  for (let i = 0; i < bundle.calls.length; i += 4) {
    rows.push(...(await Promise.all(bundle.calls.slice(i, i + 4).map(check))))
  }
  if (symbol) {
    assert.deepEqual(new Set(rows.map(({ call }) => call.game)), new Set([7, 8]), 'Need both games')
    for (const group of Object.values(Object.groupBy(rows, ({ call }) => call.game + '/' + call.start))) {
      group.sort((a, b) => a.call.ledger - b.call.ledger)
      const { game, start } = group[0].call
      const room = await readRoom(bundle.id, game, start)
      const snapshot = symbol === 'XLM' && game === 7 && replay.start === start ? replay : null
      const result = checkRound(market, group, room, snapshot)
      if (!result) {
        console.warn('  Incomplete round data, unable to replay', games[game][0], start)
        counts.incomplete = true
        continue
      }
      const { pool, paid, bars, signed } = result
      const evidence = bars
        ? bars + (signed ? ' signed' : ' stored') + (bars === 1 ? ' candle' : ' candles')
        : 'refund'
      console.log(
        `  ${games[game][0]} · ${evidence} · ${pool} BAY → ${paid.join(' + ')} · ${room ? 'room matched' : 'receipts only'}` +
          (snapshot ? ' · replay matched' : ''),
      )
    }
  } else {
    const draws = rows.filter(({ call }) => call.value?.draw)
    assert.equal(new Set(draws.map(({ call }) => call.value.game)).size, 7, 'Need all seven tables')
    console.log(`  Recalculated ${draws.length} saved table payouts`)
  }
  console.log(
    `  Receipts verified: ${counts.RPC} via RPC, ${counts.Horizon} via Horizon · ${counts.unavailable} unavailable`,
  )
  return counts.unavailable > 0 || counts.incomplete
}

async function main() {
  const { status, oldestLedger, latestLedger } = await retry(() => net.getHealth())
  assert.equal(status, 'healthy', 'Stellar RPC unavailable')
  console.log(`Stellar Testnet · read only · RPC ledgers ${oldestLedger}–${latestLedger}`)
  const partial = [
    await verifyBundle(xlm, oldestLedger, 'XLM'),
    await verifyBundle(btc, oldestLedger, 'BTC'),
    await verifyBundle(proof, oldestLedger),
  ]
  if (partial.some(Boolean)) {
    console.warn('\nPartial verification: some receipts or rooms were unavailable. See details above.')
    process.exitCode = 2
  } else console.log('\nAll saved transactions and payouts match Stellar Testnet.')
}

if (import.meta.main) {
  // Allow slow routes to connect before Node tries another endpoint on dual-stack networks.
  // These settings only affect this read-only CLI. Hosts with IPv6 alone are still supported.
  setDefaultResultOrder('ipv4first')
  setDefaultAutoSelectFamilyAttemptTimeout(2300)
  main().catch((error) => {
    console.error('Verification failed:', error.message)
    process.exitCode = 1
  })
}
