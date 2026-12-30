# Mirage Bay

## One-line pitch

Mirage Bay teaches leverage through a game. Predict which position survives, change the leverage and verify a recorded payout on Stellar Testnet.

## Links

- [Live app](https://mirage-bay-stellar.vercel.app/) · [Trading Academy](https://mirage-bay-stellar.vercel.app/#academy) · [Friends](https://mirage-bay-stellar.vercel.app/#friends)
- [90-second narrated walkthrough with English captions](https://mirage-bay-stellar.vercel.app/demo.html) · [Direct MP4](https://mirage-bay-stellar.vercel.app/mirage-bay.mp4)
- [Liquidation Royale](https://mirage-bay-stellar.vercel.app/#royale) · [Interactive XLM replay](https://mirage-bay-stellar.vercel.app/#replay) · [Price checks](https://mirage-bay-stellar.vercel.app/#prices)
- [Source code and setup](https://github.com/siyaind/mirage-bay-stellar)
- [Leaderboard](https://mirage-bay-stellar.vercel.app/#leaders) · [Proof Center](https://mirage-bay-stellar.vercel.app/#proof)
- [Cover image](https://github.com/siyaind/mirage-bay-stellar/blob/main/public/plaza.jpg) · [Academy](https://github.com/siyaind/mirage-bay-stellar/blob/main/submission/academy.jpg) · [Gameplay](https://github.com/siyaind/mirage-bay-stellar/blob/main/submission/xlm-royale.jpg) · [Replay](https://github.com/siyaind/mirage-bay-stellar/blob/main/submission/replay.jpg) · [Friends](https://github.com/siyaind/mirage-bay-stellar/blob/main/submission/friends.png) · [Rankings](https://github.com/siyaind/mirage-bay-stellar/blob/main/submission/leaders.jpg) · [Payout](https://github.com/siyaind/mirage-bay-stellar/blob/main/submission/receipt.jpg)

## Project description

How can a 0.078% rise in XLM wipe out a short position? In Mirage Bay’s 3D island arcade, Stellar newcomers can test an answer against the same price move at different leverage levels. A daily challenge offers a new scenario. An optional player profile syncs Academy progress across devices.

For group lessons, Friends lets 2–20 players join a private room by invite. Liquidation Royale, Bull vs Bear and Midnight Derby use simulated rounds and practice points in these rooms. No wallet, bots or blockchain transactions are involved.

Public XLM/USD and BTC/USD matches use Soroban contracts on Stellar Testnet. A vault grants 10,000 BAY once per address. The arena exchanges the entry credits for test XLM and puts it in escrow in one transaction. Signed minute candles determine a shared result. Each wallet collects its own share, and a public leaderboard shows verified results.

In the recorded match, XLM rose from $0.115470 to $0.115560. A 2,000× short crossed its 0.05% liquidation threshold. The 1,000× long collected 2,000 BAY. The replay lets you change the short’s leverage while preserving the original receipt.

## How to evaluate without a wallet or account

1. Open [Trading Academy](https://mirage-bay-stellar.vercel.app/#academy). Predict which short gets liquidated, then compare 2,000× with 1,000×.
2. In [XLM Royale](https://mirage-bay-stellar.vercel.app/#royale), choose **Short**, **2,000×** and **Practice with bots**. This 18-second solo exercise uses generated prices and 19 bots.
3. Open the [XLM replay](https://mirage-bay-stellar.vercel.app/#replay). Select **Minute 3**, try 1,000× and choose **Check winning receipt**. Compare ledger 6,451,940 with the [2,000 BAY collection](https://stellar.expert/explorer/testnet/tx/7c819f80835655f223bef93b5f9c3c7bc34d53c9a5862dd83d78bfc18363bd38).
4. Optional group demo. In [Friends](https://mirage-bay-stellar.vercel.app/#friends), choose Liquidation Royale, **Create room** and **Copy invite**. Open the link in a private browser window and select **Join room**. Pick a side in each window, then select **Start round** as host.

To verify the saved receipts locally, clone the repository and run `npm ci` and `npm run verify` with Node.js 24.

## Stellar Testnet deployments

- [XLM arena](https://stellar.expert/explorer/testnet/contract/CB5BYNE3TG4EGMIHTTVYEBLTOJ4GZMKWULZDDRA3TOG5CMKWUC7WWNUD) — `CB5BYNE3TG4EGMIHTTVYEBLTOJ4GZMKWULZDDRA3TOG5CMKWUC7WWNUD`
- [BTC arena](https://stellar.expert/explorer/testnet/contract/CBTTWED5UCXMNQ54LV4DLRE7LKA3ROKERA22UL3GWOC76THLEXEKVC5V) — `CBTTWED5UCXMNQ54LV4DLRE7LKA3ROKERA22UL3GWOC76THLEXEKVC5V`
- [BAY vault](https://stellar.expert/explorer/testnet/contract/CCHX67TGJONUADJZ57S7XSQL7HAQITS4JKPBJUEEAYIDZQW532CVHHRA) — `CCHX67TGJONUADJZ57S7XSQL7HAQITS4JKPBJUEEAYIDZQW532CVHHRA`

## Evidence and limits

The replay uses two demonstration wallets. Separately, a [local automated test](https://github.com/siyaind/mirage-bay-stellar/blob/main/MULTIPLAYER.md) ran 20 simultaneous browser sessions across two app processes. All sessions agreed on the result in each of the three private games, and each room rejected a 21st seat. This measures local practice capacity. Public Testnet concurrency, adoption and learning outcomes remain unproven.

One operator signs finalized Kraken candles after checking that Coinbase’s close agrees within 1%. The public v1 contracts verify the signature, market binding, timestamps and candle bounds. A separate [two-of-three signer pilot](https://github.com/siyaind/mirage-bay-stellar/blob/main/ORACLE-V2.md) uses local test fixtures and remains undeployed. The Testnet prototype is unaudited. BAY has no monetary value. There are no real orders, cash withdrawals or prizes.

## Original work and next steps

The name and island concept come from our earlier [Mirage Bay project](https://github.com/siyaind/mirage-bay). We built the Stellar implementation from scratch for Full Orbit using Rust, Soroban, the Stellar JavaScript SDK, Freighter, Three.js and Vite. Our [planned community pilot](https://github.com/siyaind/mirage-bay-stellar/blob/main/submission/PILOT.md) will test whether newcomers can explain a liquidation and whether they return the next day.
