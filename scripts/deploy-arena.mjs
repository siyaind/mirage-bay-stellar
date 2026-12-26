import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { randomBytes, createHash } from 'node:crypto'
import { Address, Operation, Keypair, nativeToScVal } from '@stellar/stellar-sdk'
import { testKey } from './keys.mjs'
import { send, addr, native, status } from '../src/network.mjs'
import vault from '../src/deployment.json' with { type: 'json' }
const symbol = process.argv.includes('--xlm') ? 'XLM' : 'BTC'
const operator = await testKey('operator')
const seed = '.local/arena-oracle.seed'
if (!existsSync(seed)) writeFileSync(seed, Keypair.random().secret(), { mode: 0o600, flag: 'wx' })
const oracle = Keypair.fromSecret(readFileSync(seed, 'utf8').trim())
const wasm = readFileSync('contract/target/wasm32v1-none/release/mirage_arena.wasm')
const wasmHash = createHash('sha256').update(wasm).digest()
const file = symbol === 'BTC' ? 'src/arena-deployment.json' : 'src/arena-xlm-deployment.json'
if (existsSync(file)) {
  const old = JSON.parse(readFileSync(file))
  if (
    old.sha256 === wasmHash.toString('hex') &&
    old.vault === vault.id &&
    old.oracle === oracle.publicKey() &&
    !process.argv.includes('--fresh')
  ) {
    console.log(old.id)
    process.exit(0)
  }
  if (!process.argv.includes('--fresh'))
    throw Error('Existing arena. Settle all outstanding seats before using --fresh.')
}
await status(vault.id, operator.publicKey())
const upload = await send(operator, Operation.uploadContractWasm({ wasm }))
console.log('Arena upload', upload.hash)
const launch = await send(
  operator,
  Operation.createCustomContract({
    address: Address.fromString(operator.publicKey()),
    wasmHash,
    salt: randomBytes(32),
    constructorArgs: [addr(vault.id), addr(native), nativeToScVal(oracle.rawPublicKey())],
  }),
)
const d = {
  symbol,
  id: launch.value,
  vault: vault.id,
  oracle: oracle.publicKey(),
  sha256: wasmHash.toString('hex'),
  upload: upload.hash,
  launch: launch.hash,
}
writeFileSync(file, JSON.stringify(d, null, 2) + '\n')
console.log(symbol, 'arena', d.id)
