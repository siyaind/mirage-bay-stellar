# Mirage Bay · Stellar Testnet

**Can you survive a 0.078% move in XLM?** A short position at 2,000× couldn't. Two test wallets played that round. You can step through its three candles and check exactly where the 2,000 BAY pool went.

[Play XLM Royale](https://mirage-bay-stellar.vercel.app/#royale) · [Watch the 90-second demo](https://mirage-bay-stellar.vercel.app/demo.html) · [Replay the match](https://mirage-bay-stellar.vercel.app/#replay) · [Verify the payout](https://stellar.expert/explorer/testnet/tx/7c819f80835655f223bef93b5f9c3c7bc34d53c9a5862dd83d78bfc18363bd38)

![Mirage Bay's 3D plaza, with the Games menu and the Play XLM Royale shortcut](public/plaza.jpg)

## Who it's for

Mirage Bay is a free trading arcade for people learning how leverage, liquidation and settlement work. A Stellar community can use it to run a short game with friends. Everyone starts with the same rules, and anyone can inspect the result. No real position opens. BAY is a public, nontransferable contract credit with no monetary value. The app uses Stellar Testnet exclusively.

The resort and name come from [our earlier Mirage Bay concept](https://github.com/siyaind/mirage-bay). This repository contains a separate Stellar implementation built from scratch for Full Orbit. The XLM and BTC arenas, Soroban vault and escrow, wallet integration, price attestation, receipt verification, leaderboard, replay and browser client are the work presented here. We make no claim for the earlier concept as new work.

## Try it in one minute

1. Open [Liquidation Royale](https://mirage-bay-stellar.vercel.app/#royale). Select **Short**, **2,000×**, then **Practice with bots**. The local match lasts about 18 seconds and uses simulated prices and points. **Bull vs Bear** takes about six seconds in practice.
2. Select **XLM replay**. Step through all three minutes. The opening XLM price was $0.115470. The high reached $0.115560 in minute three, crossing the short's 0.05% liquidation threshold. The 1,000× long received 2,000 BAY, including its entry.
3. Open **Check winning receipt**. Compare ledger 6,451,940 with the [Testnet transaction](https://stellar.expert/explorer/testnet/tx/7c819f80835655f223bef93b5f9c3c7bc34d53c9a5862dd83d78bfc18363bd38). The [Proof Center](https://mirage-bay-stellar.vercel.app/#proof) has more examples. No wallet or live opponent is needed.
4. Open the [leaderboard](https://mirage-bay-stellar.vercel.app/#leaders) to inspect match receipts, rankings and net BAY. The two demo wallets are test accounts. Bot scores never appear here.

![Liquidation Royale on the XLM market with the long and short controls, candlestick chart and practice button](submission/xlm-royale.jpg)

## Play a Testnet round

1. Select **Claim 10,000 BAY** and create a temporary wallet or connect a compatible Freighter wallet on Testnet. Friendbot can fund the account with test XLM. Confirm the one-time welcome claim. Test XLM covers network fees.
2. For a matched game, use two distinct Testnet accounts. Choose the same game, market and start time. Enter early enough for both transactions to confirm. Both games default to XLM/USD. Switching to BTC/USD selects a separate contract and pool.
3. Come back after the round and choose **Collect result** with each wallet, including any seat with zero payout. The wallet view lists open seats. A solo seat can be refunded after the start. If the round remains unsettled for 15 minutes after the close, only a refund is possible.
4. The cashier exchanges 1 test XLM for 1,000 BAY and back. Wallets show XLM. The vault stores the BAY balance against the wallet address. [Welcome claim](https://stellar.expert/explorer/testnet/tx/f63181e26af7c224ca1ad07bee84f29d9087649abc67afa0c92782d6dbdc169a) · [Redeem 1,000 BAY](https://stellar.expert/explorer/testnet/tx/8c96d855e48bf38f264cd87fa79b7632b6a6723ad888c9baeccd57655e765c8d) · [Exchange 1 test XLM back](https://stellar.expert/explorer/testnet/tx/65038d55867c7e2502d6419e53c55d0bb401cfcb8fe871fe35bf8b265d94eed1)

A temporary account's seed stays in session storage in the current tab. Closing the tab or disconnecting can lose access. Never use a real-money key. Testnet can reset, and RPC and archive history are finite.

| Game | Seat | Window | Result |
| --- | ---: | --- | --- |
| Liquidation Royale | 1,000 BAY | 3 minutes | Pick a direction and simulated leverage from 500× to 5,000×. Last survivor wins, otherwise highest remaining equity wins. |
| Bull vs Bear | 100 BAY | 1 minute | The winning side splits the pool based on the close relative to the open. Flat closes and one-sided rooms refund. |

Up to 20 seats share a round. Royale starts everyone at 1,000 virtual equity. Each minute's adverse extreme can liquidate a position. If all remaining seats fall in the same minute, they share the pool. Splits award any indivisible remainder in entry order.

## What Stellar does

| Testnet contract | Address and explorer | Deployment | Calls |
| --- | --- | --- | --- |
| XLM arena | [`CB5BYNE3TG4EGMIHTTVYEBLTOJ4GZMKWULZDDRA3TOG5CMKWUC7WWNUD`](https://stellar.expert/explorer/testnet/contract/CB5BYNE3TG4EGMIHTTVYEBLTOJ4GZMKWULZDDRA3TOG5CMKWUC7WWNUD) | [WASM digest and transactions](src/arena-xlm-deployment.json) | [Receipts](proof/arena-xlm.json) |
| BTC arena | [`CBTTWED5UCXMNQ54LV4DLRE7LKA3ROKERA22UL3GWOC76THLEXEKVC5V`](https://stellar.expert/explorer/testnet/contract/CBTTWED5UCXMNQ54LV4DLRE7LKA3ROKERA22UL3GWOC76THLEXEKVC5V) | [WASM digest and transactions](src/arena-deployment.json) | [Receipts](proof/arena.json) |
| BAY vault and seven tables | [`CCHX67TGJONUADJZ57S7XSQL7HAQITS4JKPBJUEEAYIDZQW532CVHHRA`](https://stellar.expert/explorer/testnet/contract/CCHX67TGJONUADJZ57S7XSQL7HAQITS4JKPBJUEEAYIDZQW532CVHHRA) | [WASM digest and transactions](src/deployment.json) | [Receipts](proof/testnet.json) |

- The [Soroban vault](contract/src/lib.rs) was seeded with 5,000 test XLM. It checks reserves and accounts for outstanding liabilities. Entry into the [arena](arena/src/lib.rs) redeems BAY and escrows the corresponding test XLM in one transaction. The first successful settlement fixes the winners for everyone. Collection converts each share back to BAY. The web server has no wallet signing role.
- The [price service](scripts/market.mjs) takes one-minute Kraken candles and requires the same minute's Coinbase close to agree within 1%. It waits at least five seconds after close. The chart includes the current, unfinished candle. The contract verifies the signer, contract-specific payload, timestamps, candle shape, range and gaps. XLM is encoded in millionths of a dollar and BTC in cents.
- **Trust boundary.** One operator signs prices. The exchange comparison happens on the server. Coinbase cross-checks the close only. A compromised signer could supply false candles. The signature proves who signed the data. It cannot prove the exchange observation was truthful.
- The [leaderboard](scripts/leaderboard.mjs) reads settled room records and checks settlement transactions. It covers up to four matched rounds from the past hour per game and market. A labeled demo appears when the board is quiet. Solo rooms and timeout refunds are excluded. The bounded scan of 64 transactions per settlement ledger may miss a busy ledger.
- The [verifier](scripts/verify.mjs) checks 28 saved calls, including four two-wallet rounds and seven table payouts. It compares the [replay](proof/round-xlm.json) with the recorded positions and prices. Older calls can be checked against Horizon's transaction result commitment, including transfer events. Exit code 1 signals a mismatch or request failure. Code 2 means history is incomplete.

## Run locally

Use Node.js 24 and npm. Internet access is needed for live Testnet services. No private key or environment file is required to try the checked-in deployments.

```sh
git clone https://github.com/siyaind/mirage-bay-stellar.git
cd mirage-bay-stellar
npm ci
npm start
```

Open [127.0.0.1:5194](http://127.0.0.1:5194/). The Vite server supplies the API routes. With no local signing key it requests signed prices from the public demo. Practice and the saved replay can run without live quotes. Without WebGL, use the game picker.

```sh
npm test
npm run build
npm run verify
npx playwright install chromium
npm run test:ui
```

Keep the local server running in another terminal for browser tests. `npm run verify` is read-only and needs Testnet connectivity. `npm run preview` serves the build with its companion routes. For deployment, contract rebuilds and recording instructions see the [operations guide](OPERATIONS.md).

## Explore the island

Use WASD or touch controls to move, drag to turn, Shift to sprint, Space to jump and C to switch cameras. M opens the map, G opens all nine games, R opens XLM Royale and E enters a nearby table. Select the footsteps to walk to a game. Ambient characters are decorative. Presence sends an ephemeral ID and location to a server instance. Visitors on different instances may not see each other.

The other seven tables share the BAY vault. Derby uses one winner per minute and an illustrative race. Poker is a simplified house game. Blackjack, baccarat, craps and roulette also use compact rules. All hands, bets and balances are public. Receipt checks cannot establish unbiased randomness. The prototype is unaudited. Free claims are limited by address and vault reserves, with no identity checks or real prizes.

## License

The original source code in this repository is available under the [MIT License](LICENSE). The license excludes the Mirage Bay branding, standalone artwork, screenshots and video. Dependencies, fonts and icons retain their respective licenses.
