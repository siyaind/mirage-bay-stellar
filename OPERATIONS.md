# Running a Mirage Bay build

Use the [README](README.md) to work with the existing Testnet deployments. Neither a build nor a normal test run publishes a contract or submits a transaction.

## Server routes

Vite serves the application and its companion routes. Vercel uses [rewrites](vercel.json) and the handlers under [api](api). A static client by itself cannot serve live matches.

| Route | Purpose |
| --- | --- |
| `GET /market?symbol=XLM` | Returns the rolling price display and separately signed, finalized candles. Also accepts BTC. |
| `GET /leaders?symbol=XLM&game=7` | Reads recent rooms and verifies settlements. Game 8 is Bull vs Bear. |
| `POST /presence` | Ephemeral map coordinates and waves. In-memory per server instance. No wallet address. |
| `POST /rpc` | Forwards requests to Stellar Testnet RPC. |
| `GET /friendbot?addr=…` | Forwards Testnet funding requests to Friendbot. |

The development server listens on loopback. Without a local key it retrieves the existing signed feed from the hosted project. In a production deployment configure `ARENA_ORACLE_SEED` as a sensitive, server-only production variable for the attestation key bound to your own arena contracts. Never prefix it with `VITE_`. Keep the vault operator and player keys off the web server. A missing or mismatched signer prevents verified price delivery. Use a fresh, unfunded signing key for each independent deployment.

## Build or deploy contracts

Use Rust with the wasm32v1-none target. The following commands compile the contracts locally.

```sh
rustup target add wasm32v1-none
cargo build --locked --release --manifest-path contract/Cargo.toml --target wasm32v1-none
npm run arena:build
```

The binaries are in `contract/target/wasm32v1-none/release/`. Compare their SHA-256 values with the JSON files in `src` when using the original toolchain.

**The following commands write to Testnet.** Run only for a separate deployment, in a fresh working copy. They fund Testnet accounts, seed a vault, create two arenas and replace the deployment JSON. Collect pending seats on the old instances before switching. Keep private keys in the ignored `.local` folder.

```sh
npm run deploy -- --fresh
node scripts/deploy-arena.mjs --fresh
node scripts/deploy-arena.mjs --xlm --fresh
```

For new receipts, `npm run smoke` exercises the vault and seven games. `npm run arena:smoke` and `node scripts/arena-smoke.mjs --xlm` play two-wallet BTC and XLM rounds respectively. These submit Testnet transactions, can take several minutes and replace the respective proof files. Preserve the original proof files if you want to retain the submission replay. Its snapshot, copy, tests and linked receipt describe one specific match.

## Recording

The included [video](public/mirage-bay.mp4) is silent and captioned. To capture your own version, install FFmpeg with libx264 on PATH and Chromium with `npx playwright install chromium`. Run `npm run build`, `node scripts/demo.mjs`, then `node scripts/demo-render.mjs`. The recording uses port 5196 and a separate, local preview. It reads public matches. Practice sequences may vary. Rendering replaces the included MP4.

## Testing boundaries

`npm test` exercises the JavaScript rules, proof verifier and ranking logic offline. `npm run verify` reads live Stellar data without loading private account files. The browser suite needs Chromium, access to the services and a running server. Set `MIRAGE_URL` to an alternate app URL ending in a slash to exercise a deployed build. Live prices, archival evidence and per-instance presence can become unavailable independently.

Public ledger results are suitable for a Testnet exercise. No identity checks, private state, external randomness beacon or independent price consensus are implemented.
