# Mirage Bay

## One-line pitch

A 3D Stellar arcade where players learn how leverage works, compete in XLM price games and verify the outcome of a match on Soroban.

## Links

- [Live app](https://mirage-bay-stellar.vercel.app/)
- [Start in Liquidation Royale](https://mirage-bay-stellar.vercel.app/#royale)
- [90-second captioned walkthrough](https://mirage-bay-stellar.vercel.app/demo.html) · [Direct MP4](https://mirage-bay-stellar.vercel.app/mirage-bay.mp4)
- [Interactive XLM replay](https://mirage-bay-stellar.vercel.app/#replay)
- [Source code and setup](https://github.com/siyaind/mirage-bay-stellar)
- [Leaderboard](https://mirage-bay-stellar.vercel.app/#leaders) · [Proof Center](https://mirage-bay-stellar.vercel.app/#proof)
- [Cover image](../public/plaza.jpg) · [Gameplay](xlm-royale.jpg) · [Replay](replay.jpg) · [Rankings](leaders.jpg) · [Payout](receipt.jpg)

## Project description

How can a 0.078% rise in XLM wipe out an entire position? Mirage Bay gives players a way to find out in minutes, with no real money at stake.

The first audience is Stellar newcomers and communities running group learning sessions. Players can explore the island, try a short practice match without a wallet, and then use free Testnet credits in a shared room. Liquidation Royale asks players to choose a direction and simulated leverage, then survive three one-minute candles. In Bull vs Bear, two teams predict the direction of a single candle. Both games start with XLM/USD and also support BTC/USD.

Stellar gives each group a shared match record. A Soroban vault credits 10,000 BAY once per address. When a player enters, the arena converts the entry into test XLM and escrows it atomically. The contract checks signed minute candles and fixes one result for all players. Each wallet collects its own share. A public leaderboard reads verified results. Seven other arcade games use the same vault.

In the featured two-wallet Testnet match, a 2,000× short faced a 1,000× long. XLM opened at $0.115470 and reached $0.115560. That crossed the short's 0.05% liquidation threshold. The long collected 2,000 BAY. The replay lets a visitor inspect all three candles and open the winning transaction without waiting for another player.

## How to evaluate

1. Open [XLM Royale](https://mirage-bay-stellar.vercel.app/#royale), choose Short and 2,000×, and select **Practice with bots**. This 18-second run uses generated prices and local points.
2. Select **XLM replay**, then **Check winning receipt**. The recorded game used two Testnet wallets. Verify ledger 6,451,940 and the [2,000 BAY collection](https://stellar.expert/explorer/testnet/tx/7c819f80835655f223bef93b5f9c3c7bc34d53c9a5862dd83d78bfc18363bd38).
3. For the wallet flow, select **Claim 10,000 BAY**, create a temporary Testnet wallet and confirm the claim. Try exchanging 1,000 BAY for 1 test XLM at the cashier. For a matched round, use two distinct accounts in the same room.
4. To reproduce the verification, clone the repository, install Node.js 24, run `npm ci`, then `npm run verify`. Run `npm start` for the local app.

## Stellar Testnet deployments

- [XLM arena](https://stellar.expert/explorer/testnet/contract/CB5BYNE3TG4EGMIHTTVYEBLTOJ4GZMKWULZDDRA3TOG5CMKWUC7WWNUD) — `CB5BYNE3TG4EGMIHTTVYEBLTOJ4GZMKWULZDDRA3TOG5CMKWUC7WWNUD`
- [BTC arena](https://stellar.expert/explorer/testnet/contract/CBTTWED5UCXMNQ54LV4DLRE7LKA3ROKERA22UL3GWOC76THLEXEKVC5V) — `CBTTWED5UCXMNQ54LV4DLRE7LKA3ROKERA22UL3GWOC76THLEXEKVC5V`
- [BAY vault](https://stellar.expert/explorer/testnet/contract/CCHX67TGJONUADJZ57S7XSQL7HAQITS4JKPBJUEEAYIDZQW532CVHHRA) — `CCHX67TGJONUADJZ57S7XSQL7HAQITS4JKPBJUEEAYIDZQW532CVHHRA`

## Technology and limits

Rust, Soroban, the Stellar JavaScript SDK, Freighter, Three.js and Vite. The price service signs finished Kraken candles only after a same-minute Coinbase close check within 1%. One operator controls the signer. Contracts check the signer, market binding, time sequence and candle bounds. Unsettled rounds become refundable after 15 minutes. Prices and positions are public. Practice bots never enter Testnet games. BAY has no monetary value. No real orders, prizes or cash withdrawals are supported.

## Original work and next steps

The name and island concept come from our earlier [Mirage Bay project](https://github.com/siyaind/mirage-bay). The Stellar build was written from scratch for Full Orbit. This entry presents the Stellar client, game contracts, XLM and BTC arenas, settlement checks, public receipts and replay. The walkthrough uses two demonstration wallets. They demonstrate settlement and provide no measure of adoption.

Next we would test repeat play with Stellar communities, measure how many newcomers can explain a liquidation after replaying one, and investigate independent price attestations. The current prototype is unaudited and runs exclusively on Stellar Testnet.
