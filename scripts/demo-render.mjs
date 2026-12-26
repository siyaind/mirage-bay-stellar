// Render the captured UI and editorial graphics as a 90-second silent walkthrough.
// Requires FFmpeg on PATH. Re-run after node scripts/demo.mjs.
// Reads .local/demo-temp/scenes.json and writes public/mirage-bay.mp4.
import { chromium } from 'playwright'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const root = '.local/demo-temp'
const scenes = JSON.parse(readFileSync(root + '/scenes.json', 'utf8'))
// Cut from the plaza to the entrance. Reuse the time for reading the two-wallet summary.
const travel = scenes.find((s) => s.name === 'walk')
let time = 0
let skipped = 0
travel.clips = travel.clips.filter(({ seconds }) => {
  time += seconds
  if (time < 3.36 || time > 6.56) return true
  skipped += seconds
  return false
})
scenes.find((s) => s.name === 'pool').clips[0].seconds += skipped
const { calls, id } = JSON.parse(readFileSync('proof/arena-xlm.json', 'utf8'))
const money = (n) => n.toLocaleString('en-US') + ' BAY'
const short = (s) => s.slice(0, 7) + '…' + s.slice(-5)
const b64 = (file) => readFileSync(file).toString('base64')
const font = b64('node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2')
const headline = b64(
  'node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-700-normal.woff2',
)
const sun = readFileSync('public/sun.svg', 'utf8')
const palette = ['#ffce68', '#6bf1d7', '#ff8cb4', '#ffce68', '#6bf1d7']
const labels = ['Liquidation Royale', 'Palm Plaza', 'Bull vs Bear', 'Stellar Testnet', 'Proof Center']
const caption = {
  menu: [0, 'First stop', 'XLM/USD', 'Open Liquidation Royale in the games menu.', 'BTC/USD also available'],
  royale: [
    0,
    'Choose a position',
    'Long or short?',
    'Pick a direction and set your simulated leverage.',
    'XLM/USD',
  ],
  practice: [
    0,
    'Practice',
    'You vs.<br>19 bots',
    'We’re long on XLM. Watch the chart and our equity as the price moves.',
    'Simulated prices',
  ],
  liquidation: [
    0,
    'Practice',
    'A 0.10%<br>drop',
    'At 1,000×, a dip that far below the open wipes out our long.',
    'Simulated leverage',
  ],
  survivors: [
    0,
    'Practice',
    'Survive the round',
    'The last trader standing wins. At timeout, the highest surviving equity wins.',
    'Tied winners split',
  ],
  points: [0, 'Practice', 'Final score', 'Practice awards points and uses no BAY.', 'No wallet needed'],
  walk: [
    1,
    'Social play',
    'Across<br>the bay',
    'Meet other players in the plaza. Walk to a table or open a game directly.',
    'E  /  Join a table',
  ],
  teams: [2, 'Choose a team', 'Up or<br>down?', 'We pick Bear. XLM needs to close lower.', 'XLM/USD'],
  bear: [
    2,
    'Practice',
    'One candle',
    'The bulls win on a rise. The bears win on a fall. A flat close refunds both sides.',
    'Simulated prices',
  ],
  onboard: [
    3,
    'Testnet wallet',
    '10,000 BAY',
    'Claim once per address. The vault tracks your game credits across nine games.',
    'No real-world value',
  ],
  bounds: [
    3,
    'Price checks',
    'Two sources',
    'An operator signs Kraken candles after checking the close against Coinbase.',
    '1% tolerance',
  ],
  receipts: [4, 'On-chain history', 'Match replay', 'Open a settled XLM match.', 'Stellar Testnet'],
  replay: [
    4,
    'Recorded round',
    'Two wallets',
    'Each entered with 1,000 BAY. XLM stayed flat for two minutes.',
    'Liquidation Royale',
  ],
  outcome: [
    4,
    'Third minute',
    'XLM rises',
    'The short was liquidated. The long took the full pool.',
    'Recorded on Testnet',
  ],
  confirmed: [
    4,
    'Stellar Testnet',
    '2,000 BAY',
    'Stellar confirms the payout. The app checks the contract, wallet and round.',
    'Soroban contract',
  ],
}
const css = `
@font-face{font-family:Manrope;src:url(data:font/woff2;base64,${font})}
@font-face{font-family:Display;src:url(data:font/woff2;base64,${headline});font-weight:700}
*{margin:0;box-sizing:border-box}
body{overflow:hidden;color:#fff8f2;font:600 27px/1.42 Manrope;--gold:#ffce68;--mint:#6bf1d7}
h1,h2,h3{line-height:1.04;letter-spacing:-.046em}
svg{width:48px;vertical-align:middle}
main{position:absolute;inset:0;overflow:hidden}
header{display:flex;align-items:center;gap:17px;font:700 37px/1 Display;letter-spacing:-.04em}
small{font:800 16px/1.32 Manrope;color:var(--accent);text-transform:uppercase;letter-spacing:.145em}
aside{position:absolute;inset:0 0 0 auto;width:400px;padding:46px 38px 50px;display:flex;flex-direction:column;border-left:1px solid #fff2cc40;background:radial-gradient(ellipse at 90% 0,#372041 0%,transparent 57%),linear-gradient(162deg,#221731,#120e20)}
aside section{flex:1;display:flex;flex-direction:column;justify-content:center;padding:0 0 17px}
aside small{display:flex;align-items:center;gap:14px}
aside small:before{display:inline-block;width:30px;height:2px;content:'';background:var(--accent)}
aside h2{font-size:56px;font-weight:800;margin:22px 0 26px;line-height:1.075;text-wrap:balance}
aside p{font-size:27px;color:#e7dcee;letter-spacing:-.02em;text-wrap:pretty}
aside footer{font-size:20px;font-weight:700;color:#dbccdf}
nav{display:flex;gap:7px;margin:21px 0}
nav div{height:4px;flex:auto;border-radius:2px;background:#f9d8ff2b}
nav .done{background:var(--accent)}
.chapter{display:flex;align-items:center;gap:12px}
.chapter strong{font-size:22px;color:#fff8f2}
.chapter span{font-size:17px;color:var(--accent)}
.chip{margin-top:38px;display:inline-block;align-self:flex-start;font-size:19px;color:var(--accent);padding:10px 18px;letter-spacing:-.016em;background:color-mix(in srgb,var(--accent) 9%,transparent);border-radius:32px;border:1px solid color-mix(in srgb,var(--accent) 33%,transparent)}
.cover{display:flex;justify-content:flex-end;align-items:center;padding:0 70px;background:linear-gradient(90deg,transparent 40%,#130c20cc 61%,#150e24 76%,#26162e 100%),linear-gradient(0deg,#190f27bb,transparent 20%,transparent 78%,#190f27bb)}
.cover section{width:638px;text-align:center}
.cover svg{width:92px;margin-bottom:27px}
.cover h1{font:700 120px/.98 Display;letter-spacing:-.058em}
.cover small{font-size:19px;letter-spacing:.22em;display:block;margin:15px 0 42px;color:var(--gold)}
.cover p{font:650 36px/1.25 Manrope;letter-spacing:-.03em;text-wrap:balance}
.cover b{display:block;font-size:21px;margin-top:34px;color:#e4d3e9}
.ledger{clip-path:inset(0 0 0 1px);padding:52px 120px;background:radial-gradient(ellipse at 94% 0%,#4d2c4a,transparent 65%),linear-gradient(155deg,#291936,#140d20 70%);--accent:var(--gold)}
.ledger header{justify-content:space-between}
.ledger h2{font-size:75px;margin:40px 0 19px}
.ledger p{font-size:33px;color:#ddcfe7;letter-spacing:-.023em}
.ledger .deck{display:grid;grid-template-columns:1fr 1fr;gap:38px;margin:28px 0}
.ledger section{background:linear-gradient(120deg,#ffffff0c,#ffffff02);padding:38px 44px 35px;border:1px solid #fffcee40;border-radius:28px}
.ledger section.win{border:1px solid #6bf1d784;background:linear-gradient(145deg,#6bf1d717,#6bf1d705)}
.ledger h3{font:700 34px/1.25 Consolas,monospace;color:#f5ebf3;letter-spacing:-.01em}
.entry{display:flex;gap:22px;align-items:center;justify-content:space-between;margin:35px 0}
.entry small{color:#cfbed6;display:block;margin-bottom:10px}
.entry b{font-size:42px;letter-spacing:-.04em}
.win .payout b{color:var(--mint)}
.arrow{font:400 40px/1 Manrope;color:var(--gold)}
code{font:400 22px/1.35 Consolas,monospace;color:#d8c7e0}
.ledger section code{display:block;padding-top:16px;border-top:1px solid #ffffff25}
.ledger footer{display:flex;align-items:center;gap:24px;font-size:20px;color:var(--gold)}
.ledger footer small{font-size:15px}
.ledger .top{display:flex;align-items:center;justify-content:space-between}
.ledger .top small{color:var(--mint)}
`
function rail([index, tag, title, body, chip]) {
  return `<aside style="--accent:${palette[index]}">
  <header>${sun}Mirage Bay</header>
  <section><small>${tag}</small><h2>${title}</h2><p>${body}</p><div class="chip">${chip}</div></section>
  <footer><div class="chapter"><span>0${index + 1}</span><strong>${labels[index]}</strong></div>
  <nav>${labels.map((_, i) => '<div class="' + (i <= index ? 'done' : '') + '"></div>').join('')}</nav>Stellar Testnet &nbsp; / &nbsp; Free play</footer>
  </aside>`
}
function cover(end) {
  return `<main class="cover"><section>${sun}<h1>Mirage Bay</h1><small>Stellar Testnet</small>
  <p>${end ? 'Can you survive the next XLM candle?' : 'A multiplayer arcade where XLM moves the game.'}</p>
  <b>${end ? 'Open Games &nbsp; / &nbsp; Practice with bots' : 'Liquidation Royale &nbsp; + &nbsp; Bull vs Bear'}</b></section></main>`
}
function ledger() {
  const cards = calls
    .filter((r) => r.method === 'join' && r.game === 7)
    .map((wallet) => {
      const rows = calls
        .filter((r) => r.who === wallet.who && r.method === 'join')
        .map((r) => {
          const settle = calls.find(
            (s) => s.method === 'collect' && s.who === r.who && s.game === r.game && s.start === r.start,
          )
          return `<div class="entry"><div><small>${r.game === 7 ? 'Royale' : 'Bull vs Bear'}</small><b>${money(r.value)}</b></div><span class="arrow">→</span>
      <div class="payout"><small>Returned</small><b>${money(settle.value)}</b></div></div>
      <code>Ledger ${settle.ledger} &nbsp; / &nbsp; Tx ${short(settle.hash)}</code>`
        })
        .join('')
      return `<section class="win"><div class="top"><h3>${short(wallet.who)}</h3><small>Wallet</small></div>${rows}</section>`
    })
    .join('')
  return `<main class="ledger">
    <header><div>${sun} &nbsp;Mirage Bay</div><small>Recorded on Stellar Testnet &nbsp; / &nbsp; XLM/USD</small></header>
    <h2>One winner. Two refunds.</h2>
    <p>The same two wallets also played Bull vs Bear and got their entries back.</p>
    <div class="deck">${cards}</div>
    <footer><small>Arena contract</small><code>${id}</code></footer>
  </main>`
}
function graphics(name) {
  if (name === 'title' || name === 'end') return cover(name === 'end')
  if (name === 'pool') return ledger()
  return rail(caption[name])
}
function concat(name, clips) {
  const lines = clips.flatMap((c) => ["file '" + c.file + "'", 'duration ' + c.seconds.toFixed(4)])
  lines.push("file '" + clips.at(-1).file + "'")
  writeFileSync(root + '/' + name + '.ffconcat', lines.join('\n') + '\n')
}
const browser = await chromium.launch()
const panels = []
const shots = []
try {
  const page = await browser.newPage({ viewport: { width: 1728, height: 972 } })
  for (const scene of scenes) {
    const { name, clips } = scene
    const file = name + '.png'
    await page.setContent('<meta charset=utf-8><style>' + css + '</style>' + graphics(name))
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: root + '/' + file, omitBackground: true })
    shots.push(...clips)
    panels.push({ file, seconds: clips.reduce((sum, c) => sum + c.seconds, 0) })
  }
} finally {
  await browser.close()
}
concat('footage', shots)
concat('panels', panels)
const seconds = Number(panels.reduce((sum, c) => sum + c.seconds, 0).toFixed(3))
mkdirSync('public', { recursive: true })
const filters =
  '[0:v]fps=25,pad=1728:972:0:0:color=0x191227[bg];[bg][1:v]overlay=0:0,fade=in:d=0.30,fade=out:st=' +
  (seconds - 0.5) +
  ':d=0.5,format=yuv420p[v]'
console.log('Rendering', seconds, 'seconds')
execFileSync(
  'ffmpeg',
  [
    '-v',
    'error',
    '-y',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    'footage.ffconcat',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    'panels.ffconcat',
    '-filter_complex',
    filters,
    '-map',
    '[v]',
    '-t',
    String(seconds),
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    '18',
    '-movflags',
    '+faststart',
    '-metadata',
    'title=Mirage Bay | Stellar Testnet',
    '-an',
    '../../public/mirage-bay.mp4',
  ],
  { cwd: root, stdio: 'inherit' },
)
