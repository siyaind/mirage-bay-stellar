import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { createHash, randomBytes } from 'node:crypto'
import { Operation, Address, Contract } from '@stellar/stellar-sdk'
import { native, addr, send, num, status } from '../src/network.mjs'
import { testKey } from './keys.mjs'
const file = 'src/deployment.json'
const wasm = readFileSync('contract/target/wasm32v1-none/release/mirage_bay.wasm')
const hash = createHash('sha256').update(wasm).digest()
const owner = await testKey('operator'),
  pub = owner.publicKey()
let d = existsSync(file) ? JSON.parse(readFileSync(file)) : null
function persist() {
  writeFileSync(file, JSON.stringify(d, null, 2) + String.fromCharCode(10))
}
if (d?.sha256 !== hash.toString('hex') || process.argv.includes('--fresh')) {
  const upload = await send(owner, Operation.uploadContractWasm({ wasm }))
  console.log('Uploaded', upload.hash)
  const launch = await send(
    owner,
    Operation.createCustomContract({
      address: Address.fromString(pub),
      wasmHash: hash,
      salt: randomBytes(32),
      constructorArgs: [addr(native)],
    }),
  )
  d = { id: launch.value, sha256: hash.toString('hex'), upload: upload.hash, launch: launch.hash, native }
  persist()
  console.log(d)
}
if ((await status(d.id, pub)).vault === 0) {
  const funding = await send(
    owner,
    new Contract(native).call('transfer', addr(pub), addr(d.id), num(5000 * 1e7)),
  )
  d.funding = funding.hash
  persist()
}
console.log(await status(d.id, pub))
