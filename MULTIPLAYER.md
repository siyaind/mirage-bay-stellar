# Play together in Mirage Bay

Open [Friends on the live site](https://mirage-bay-stellar.vercel.app/#friends) to play from different devices.

For local testing use Node.js 24. In the project folder run `npm ci` once, then `npm start`. Open [Friends](http://127.0.0.1:5194/#friends), click the people icon or press **F** on the island. For a local demo, use two browser profiles on the same computer. A loopback link works only on the machine running that server.

1. Choose a game. For either trading game, select XLM/USD or BTC/USD. Click **Create room**.
2. Select **Copy invite** or copy the 16-character room code. Anyone with this invite can enter the open lobby. Open the link in the second browser and confirm **Join room**, or paste the code in Friends. The new member sees the same private plaza and roster.
3. Everyone picks a position or runner. The host starts once 2–20 players are ready. Bull vs Bear needs at least one player on each side. Each seat represents one tab session.
4. Close Friends to walk, see name tags and wave within the room. Reopen Friends to watch. Use **Play again** to clear picks for another round or **Leave room** to return to the public plaza. Closing the dialog keeps the seat.
5. Reloading the same tab resumes the seat while the session is available. An absent avatar disappears after 15 seconds. A seat is reserved for 90 seconds. The next remaining member becomes host when the host leaves or expires. The last departure closes the room. Subsequent requests clean up expired records.

| Private practice | Duration | Shared result |
| --- | --- | --- |
| Liquidation Royale | 18 seconds | 36 simulated ticks, 1,000 points per player |
| Bull vs Bear | 6 seconds | 12 simulated ticks, 100 points per player |
| Midnight Derby | 8 seconds | One weighted server draw, 100 points per player |

The coordinator locks the group's picks at the start and releases prices as time passes. A late departure leaves the result unchanged. Race motion illustrates the draw. Practice points have no value. Private games use no bots, wallet, BAY, Testnet transactions or public leaderboard. Public Testnet matches keep their existing open-entry rules. The other six arcade games are individual.

## Keep progress across devices

Under **Friends → Player profile**, choose a display name and create a profile. Save the private sync code. On another browser connected to the same coordinator, enter that code under **Link profile**. Choose **Sync now** to refresh immediately.

- Only share the room invite with fellow players. Anyone holding the profile code can read or change the profile. The browser keeps it until disconnect. The server stores a digest of the code, the name, Academy totals and activity identifiers to handle retries and daily limits.
- Your name appears to other visitors. First answers, completed lessons, daily results, active days and completed trading practice sync between linked devices. Guest progress stays separate. **Reset progress** on a linked profile resets it across devices. **Disconnect this device** returns to guest mode.
- Wallets, keys, balances, receipts and live seats stay separate. Profile sync cannot recover a wallet. Losing the code and all linked browsers loses access to that profile.
- Another physical device needs a route to the same server. This build binds to loopback by default. You can rehearse linking with two isolated browser profiles.

## Shared server setup

Vite and preview use `.local/social.sqlite`. Two processes in this checkout share that file and transactional seat allocation. Set `MIRAGE_SOCIAL_DB` to change its location. Keep the database and WAL files outside published assets and source archives.

On Vercel the API uses a dedicated Neon Postgres database. Set `DATABASE_URL` to the pooled connection URL and `DATABASE_URL_UNPOOLED` to the direct connection URL in the server environment. An empty database is initialized on first use from [the versioned schema](scripts/social-pg.mjs). The web server keeps all connection strings private. A room update and its presence change share a transaction. Concurrent commands on the same room use row locks.

For self-hosted app servers that prefer one SQLite coordinator, run `npm run multiplayer:server` with a private `MIRAGE_SOCIAL_TOKEN` of at least 24 characters. The coordinator listens on loopback port 5210 by default. Set `MIRAGE_SOCIAL_URL` to `http://127.0.0.1:5210` and use the same server-only token in each frontend server process on this computer. Then run `npm start`. A second server can use `npm run preview -- --host 127.0.0.1 --port 5195` after building. Use the room code across these origins.

App servers forward browser requests to the coordinator. A remote relay requires a private HTTPS route. Never put the token in a `VITE_` variable. Configuring the relay URL and token selects this alternative on Vercel as well. An unavailable coordinator shows offline status. The public plaza reports all active sessions and renders up to 59 other avatars. Each private room fits 20 including the host.

## Test evidence

The [20-session report](submission/multiplayer-results.json) covers two app processes on one machine, using automated browsers. View the [final standings](submission/friends.png). Tests also run room and profile operations against embedded Postgres. Capacity under sustained public traffic and real user retention have yet to be measured.

## Repeat the checks

```sh
npm test
npx playwright install chromium
npm run test:multiplayer
cargo test --locked --manifest-path arena/Cargo.toml --target-dir contract/target -j 1 --test full_rooms
```

The browser test builds the app, starts a disposable in-memory coordinator and two loopback app processes, then opens 20 isolated Chromium contexts. Direct invites load the 3D scene only when players leave the dialog to walk. The test checks live peers, a rejected 21st entrant, reload, final results, rematch and host handover in all three games. It writes screenshots and `result.json` to `.local/multiplayer/` and blocks external browser requests.

The Rust host exercises the v1 contracts with 20 distinct addresses per game, mocked authorization and sequential calls at a shared ledger time. It sends no transactions.

For two 3D visitors and a separate profile linking exercise, run `npm start`, then `npx playwright test tests/friends.spec.js tests/profiles.spec.js --workers=1` in another terminal. Set `MIRAGE_SOCIAL_DB` to `:memory:` before starting this server for disposable test profiles.
