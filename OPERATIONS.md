# Running a Mirage Bay build

Use the [README](README.md) to work with the existing Testnet deployments. Neither a build nor a normal test run publishes a contract or submits a transaction.

## Server routes

Vite serves the application and its companion routes. Vercel uses [rewrites](vercel.json) and the handlers under [api](api). A static client by itself cannot serve live matches.

| Route | Purpose |
| --- | --- |
| `GET /market?symbol=XLM` | Returns the rolling price display and separately signed, finalized candles. Also accepts BTC. |
| `GET /market?symbol=XLM&checks=1` | Adds reference close data for the price dashboard when using an older public feed. The browser verifies the candle signature locally. |
| `GET /leaders?symbol=XLM&game=7` | Reads recent rooms and verifies settlements. Game 8 is Bull vs Bear. |
| `POST /presence` | Session heartbeat, coordinates, waves and shared room state. No wallet address. |
| `POST /social` | Room commands and optional player profile sync. Uses the same coordinator as presence. |
| `POST /rpc` | Forwards requests to Stellar Testnet RPC. |
| `GET /friendbot?addr=…` | Forwards Testnet funding requests to Friendbot. |

The development server listens on loopback. Without a local key it retrieves the existing signed feed from the hosted project. In a production deployment configure `ARENA_ORACLE_SEED` as a sensitive, server-only production variable for the attestation key bound to your own arena contracts. Never prefix it with `VITE_`. Keep the vault operator and player keys off the web server. A missing or mismatched signer prevents verified price delivery. Use a fresh, unfunded signing key for each independent deployment.

The [local multiplayer guide](MULTIPLAYER.md) covers the SQLite store, server-to-server relay configuration, private invitations and offline checks. Hosted instances use Postgres via the server-only database environment variables documented in that guide. A separate SQLite coordinator is optional. Local review requires no external service for private games.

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

The included [video](public/mirage-bay.mp4) is a 90-second, 1080p gameplay capture with English narration, instrumental backing and [captions](public/mirage-bay.vtt). Sound generated the narration and instrumental. The game capture uses simulated practice and a separate historical two-wallet match. To capture your own version, install FFmpeg with libx264 on PATH and Chromium with `npx playwright install chromium`. Run `npm run build`, `node scripts/demo.mjs`, then `node scripts/demo-render.mjs`. The recording uses port 5196 and a separate, local preview. It reads public matches. Practice sequences may vary. The renderer uses `.local/voiceover/mix.wav` when available or copies the audio track from the existing public video. Review `.local/narrated/mirage-bay.mp4` and verify the timing against the recorded actions before replacing the public file.

## Pilot tools

- [Trading Academy pilot](submission/PILOT.md) covers recruiting, test procedure and voluntary summaries. `npm run pilot:report` reads only local files.
- [Two-of-three operators](ORACLE-V2.md) covers running `npm run oracle:test` and `npm run oracle:build`, separate operator services, a relay and the v2 CLI. Keep this separate from the deployed single-signer arenas.

## Testing boundaries

`npm test` exercises the JavaScript rules, proof verifier, multiplayer and ranking logic offline. `npm run verify` reads live Stellar data without loading private account files. The browser suite needs Chromium, access to the services and a running server. Set `MIRAGE_URL` to an alternate app URL ending in a slash to exercise a deployed build. Multiplayer write tests only run on loopback. Live prices, archival evidence and the shared coordinator can become unavailable independently.

Public ledger results are suitable for a Testnet exercise. The active contracts use no identity checks, private state, external randomness beacon or independent price consensus.
