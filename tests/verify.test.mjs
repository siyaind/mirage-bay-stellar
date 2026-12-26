import test from 'node:test'
import assert from 'node:assert/strict'
import { lookup, checkRound } from '../scripts/verify.mjs'
import { horizonReceipt } from '../src/archived.mjs'
import { marketFor } from '../src/arena-markets.mjs'
import proof from '../proof/arena-xlm.json' with { type: 'json' }
import replay from '../proof/round-xlm.json' with { type: 'json' }

test('missing recent receipts fail, only expired receipts can use Horizon', async () => {
  const call = proof.calls[0]
  const absent = async () => null
  const available = async () => ({ hash: call.hash })
  assert.equal((await lookup(call, 1, available, absent)).source, 'RPC')
  await assert.rejects(lookup(call, call.ledger, absent, available), /inside the RPC history/)
  assert.equal((await lookup(call, call.ledger + 1, absent, available)).source, 'Horizon')
  assert.deepEqual(await lookup(call, call.ledger + 1, absent, absent), {
    source: 'unavailable',
    actual: null,
  })
  const failed = async () => {
    throw Error('Transaction failed')
  }
  await assert.rejects(lookup(call, call.ledger + 1, failed, available), /Transaction failed/)
})

test('Horizon commits to the vault return value and native XLM transfer', () => {
  // Public Testnet response for a purchase of 1000 BAY, retained for offline checks.
  const record = {
    hash: '8b991aa25f3457b2d2c964594ecfa7b7e9edaf7d1be32c2f670d2abfc9a39f30',
    ledger: 6275785,
    successful: true,
    envelope_xdr:
      'AAAAAgAAAADubzTdr3NBbh0PxfJmQzP6JdF524gM8DZBaX2OY5zJlAAAPS0AX8KzAAAAAgAAAAEAAAAAAAAAAAAAAABrIjBHAAAAAAAAAAEAAAAAAAAAGAAAAAAAAAABj39+ZkubQA057+X7ygv5wQROXEqeFNCEBhA8wt3ehVMAAAAIZXhjaGFuZ2UAAAACAAAAEgAAAAAAAAAA7m803a9zQW4dD8XyZkMz+iXReduIDPA2QWl9jmOcyZQAAAAKAAAAAAAAAAAAAAAAAAAD6AAAAAEAAAAAAAAAAAAAAAGPf35mS5tADTnv5fvKC/nBBE5cSp4U0IQGEDzC3d6FUwAAAAhleGNoYW5nZQAAAAIAAAASAAAAAAAAAADubzTdr3NBbh0PxfJmQzP6JdF524gM8DZBaX2OY5zJlAAAAAoAAAAAAAAAAAAAAAAAAAPoAAAAAQAAAAAAAAAB15KLcsJwPM/q9+uf9O9NUEpVqLl5/JtFDqLIQrTRzmEAAAAIdHJhbnNmZXIAAAADAAAAEgAAAAAAAAAA7m803a9zQW4dD8XyZkMz+iXReduIDPA2QWl9jmOcyZQAAAASAAAAAY9/fmZLm0ANOe/l+8oL+cEETlxKnhTQhAYQPMLd3oVTAAAACgAAAAAAAAAAAAAAAACYloAAAAAAAAAAAQAAAAAAAAACAAAABgAAAAHXkotywnA8z+r365/0701QSlWouXn8m0UOoshCtNHOYQAAABQAAAABAAAAB8sTzr/4lKF20oHV1xrBs0a1jAmclJgmVJfmep4RrENLAAAABAAAAAAAAAAA7m803a9zQW4dD8XyZkMz+iXReduIDPA2QWl9jmOcyZQAAAAGAAAAAY9/fmZLm0ANOe/l+8oL+cEETlxKnhTQhAYQPMLd3oVTAAAAEAAAAAEAAAACAAAADwAAAAZQbGF5ZXIAAAAAABIAAAAAAAAAAO5vNN2vc0FuHQ/F8mZDM/ol0XnbiAzwNkFpfY5jnMmUAAAAAQAAAAYAAAABj39+ZkubQA057+X7ygv5wQROXEqeFNCEBhA8wt3ehVMAAAAUAAAAAQAAAAYAAAAB15KLcsJwPM/q9+uf9O9NUEpVqLl5/JtFDqLIQrTRzmEAAAAQAAAAAQAAAAIAAAAPAAAAB0JhbGFuY2UAAAAAEgAAAAGPf35mS5tADTnv5fvKC/nBBE5cSp4U0IQGEDzC3d6FUwAAAAEADszmAAAAkAAAA0gAAAAAAAA5RQAAAAFjnMmUAAAAQEQNqTlNavb4a6v2Nl7OOCYCXKR7RGbLmXvE10JmprWQ9VoWTwW2L71pgGug5F4H192HDzaYx6Lj0i/8ur8lygE=',
    result_xdr: 'AAAAAAAAJpkAAAAAAAAAAQAAAAAAAAAYAAAAAKv0NAQbJCKZjn61AR9FwynN9W1Vps5yx6+u6ffJbq9lAAAAAA==',
  }
  const call = { hash: record.hash, value: 11000 }
  const actual = horizonReceipt(record, call)
  assert.equal(actual.method, 'exchange')
  assert.equal(actual.args[1], 1000)
  assert.equal(actual.ledger, 6275785)
  assert.throws(() => horizonReceipt(record, { ...call, value: 11001 }), /return value/)
  assert.throws(() => horizonReceipt({ ...record, successful: false }, call), /failed/)
  assert.throws(() => horizonReceipt(record, { ...call, hash: '0'.repeat(64) }), /hash mismatch/)
})

const market = marketFor('XLM')
function flatRound() {
  // Two public signed candles from the recorded XLM Bull vs Bear round.
  const entry = [
    [1798283040, 115358, 115358, 115358, 115358],
    Buffer.from(
      'Urbsh781NFHKMhM61LKRy/Goqc/rWynRwHya9utbK4sC/p+q6b3BS9+VdT6nSZWq9YPg+1Z6ng7gmeBwjnEmDw==',
      'base64',
    ),
  ]
  const close = [
    [1798283220, 115470, 115470, 115470, 115470],
    Buffer.from(
      'DoV6SNSUEnP+yx6QPuvU52OrcEg3nke1A9f0tmHNuVB+38q5/WkRplCOppME4J9s/AvOTCfuLpJylWIGEWyqBg==',
      'base64',
    ),
  ]
  const rows = proof.calls
    .filter((c) => c.game === 8)
    .map((call, i) => {
      const { hash, ledger, method, who, game, start, value } = call
      const rest = method === 'join' ? [i, 1, entry] : [i === 2 ? [close] : []]
      const args = [who, game, start, ...rest]
      return { call: { ...call }, actual: { hash, ledger, method, args, value, contract: proof.id } }
    })
  const seats = rows.slice(0, 2).map(({ call }, side) => ({ who: call.who, side, leverage: 1 }))
  return { rows, room: { seats, bars: [close[0]], winners: 3 } }
}

test('a flat signed XLM candle returns both stakes, with or without the retained room', () => {
  const { rows, room } = flatRound()
  const result = { pool: 200, paid: [100, 100], bars: 1, signed: true }
  assert.deepEqual(checkRound(market, rows, room), result)
  assert.deepEqual(checkRound(market, rows, null), result)
  rows[2].actual = null
  assert.deepEqual(checkRound(market, rows, room), { ...result, signed: false })
  assert.equal(checkRound(market, rows, null), null)
})

test('replay rejects mismatched wallets, contracts, winner masks, signatures, and payouts', () => {
  const { rows, room } = flatRound()
  assert.throws(() => checkRound(market, rows.slice(0, 3), room), /collections/)
  assert.throws(() => checkRound(market, rows, { ...room, winners: 1 }), /winner mask/)
  rows[0].actual.args[0] = rows[1].call.who
  assert.throws(() => checkRound(market, rows, room))
  rows[0].actual.args[0] = rows[0].call.who
  rows[0].actual.contract = marketFor('BTC').id
  assert.throws(() => checkRound(market, rows, room))
  rows[0].actual.contract = market.id
  const signature = rows[2].actual.args[3][0][1]
  signature[0] ^= 1
  assert.throws(() => checkRound(market, rows, room), /Invalid signed candle/)
  signature[0] ^= 1
  rows[2].actual.value = rows[2].call.value = 200
  rows[3].actual.value = rows[3].call.value = 0
  assert.throws(() => checkRound(market, rows, room), /Wrong payout/)
})

test('stored Royale candles still permit a payout replay when receipts have expired', () => {
  const rows = proof.calls.filter((c) => c.game === 7).map((call) => ({ call, actual: null }))
  const seats = rows
    .slice(0, 2)
    .map(({ call }, side) => ({ who: call.who, side, leverage: (side + 1) * 1000 }))
  const bars = [
    [1798283160, 115470, 115470, 115470, 115470],
    [1798283220, 115470, 115470, 115470, 115470],
    [1798283280, 115546, 115560, 115546, 115560],
  ]
  const room = { seats, bars, winners: 1 }
  assert.deepEqual(checkRound(market, rows, room, replay), {
    pool: 2000,
    paid: [2000, 0],
    bars: 3,
    signed: false,
  })
  const edited = structuredClone(replay)
  edited.bars[0][2]++
  assert.throws(() => checkRound(market, rows, room, edited), /Replay candles/)
  edited.seats.reverse()
  assert.throws(() => checkRound(market, rows, room, edited), /Replay seats/)
  bars[2][0] += 60
  assert.throws(() => checkRound(market, rows, room), /outside settlement window/)
})
