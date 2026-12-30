// Run after scripts/demo.mjs. The editor operates on a local narration mix.
// For a recapture, keep the existing video in public/ to reuse its soundtrack.
import { chromium } from 'playwright'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const root = '.local/narrated'
const scenes = JSON.parse(readFileSync(root + '/scenes.json', 'utf8'))
const font = (file) => readFileSync('node_modules/@fontsource' + file).toString('base64')
const sun = readFileSync('public/sun.svg', 'utf8')
const cards = {
  predict: [
    1,
    'Make a call',
    '+0.08%',
    'A short loses value when the price rises. Which player can take the hit?',
    'Academy exercise',
  ],
  rule: [
    1,
    'Liquidation Royale',
    '2,000×',
    'More leverage leaves less room for a move in the wrong direction.',
    'Simulated leverage',
  ],
  limit: [
    1,
    'The cutoff',
    '0.05%',
    'In Royale, divide 100% by the leverage to find the liquidation threshold.',
    '100% ÷ 2,000',
  ],
  compare: [
    1,
    'Same rise, lower risk',
    '0.10%',
    'Halving leverage doubles the threshold. A 0.08% rise is now below it.',
    '100% ÷ 1,000',
  ],
  short: [2, 'Pick a side', 'Short', 'The position gains if XLM falls.', 'XLM / USD'],
  practice: [
    2,
    'Practice round',
    '19 bots',
    'Watch the price and the equity left in your position.',
    'Simulated · 2× speed',
  ],
  lesson: [
    2,
    'Round review',
    'Who won?',
    'Read the result to see how your position compared with the rest of the room.',
    'Local points only',
  ],
  match: [
    3,
    'Recorded match',
    '2 wallets',
    'Each player put in 1,000 BAY. XLM opened at $0.115470.',
    'Stellar Testnet',
  ],
  outcome: [
    3,
    'Minute three',
    '+0.078%',
    'The high reached $0.115560. The 2,000× short was out at +0.05%.',
    'Recorded result',
  ],
  whatif: [
    3,
    'What if?',
    '1,000×',
    'The same short survives at half the leverage. The long still finishes ahead.',
    'Simulation only',
  ],
  receipt: [
    4,
    'Winning receipt',
    '2,000 BAY',
    'Stellar recorded the long’s payout, including the original entry.',
    'Ledger 6,451,940',
  ],
  checks: [
    4,
    'Live feed',
    '1 signer',
    'Kraken supplies the high and low. Coinbase checks the close only.',
    'Separate live sample',
  ],
  daily: [
    5,
    'Daily challenge',
    'Your turn',
    'Try a new scenario every day. Track progress in your browser.',
    'No wallet needed',
  ],
}
const names = ['Trading Academy', 'Liquidation Royale', 'XLM replay', 'Proof Center', 'Trading Academy']
const styles = `
@font-face{font-family:Manrope;src:url(data:font/woff2;base64,${font('-variable/manrope/files/manrope-latin-wght-normal.woff2')})}
@font-face{font-family:Display;src:url(data:font/woff2;base64,${font('/cormorant-garamond/files/cormorant-garamond-latin-700-normal.woff2')});font-weight:700}
*{margin:0;box-sizing:border-box}
body{overflow:hidden;color:#fff8ef;font:570 30px/1.43 Manrope;--gold:#ffd37b;--mint:#71f7d9}
h1,h2{font-weight:800;letter-spacing:-.05em;line-height:1.02}
header{display:flex;align-items:center;gap:16px;font:700 48px/1 Display;letter-spacing:-.036em}
header svg{width:61px}
small{display:block;font:850 20px/1.28 Manrope;color:var(--accent);text-transform:uppercase;letter-spacing:.14em}
aside{position:absolute;inset:0 0 0 auto;width:560px;padding:66px 52px 60px;display:flex;flex-direction:column;border-left:1px solid #efd4d635;background:radial-gradient(ellipse at 110% -5%,#4b2a52,transparent 65%),linear-gradient(165deg,#291c35,#130e21)}
section{flex:1;display:flex;flex-direction:column;justify-content:center}
section h2{font-size:86px;margin:24px 0 30px;color:#fff8ef}
section p{font-size:32px;letter-spacing:-.024em;line-height:1.39;color:#e4ddea;text-wrap:pretty}
section b{align-self:flex-start;margin-top:40px;font-size:22px;line-height:1.3;background:color-mix(in srgb,var(--accent) 8%,transparent);border:1px solid color-mix(in srgb,var(--accent) 32%,transparent);border-radius:50px;padding:13px 23px;color:var(--accent)}
footer{font-size:23px;color:#d8cee2;font-weight:650}
footer strong{color:var(--accent);margin-right:15px}
nav{display:flex;gap:8px;margin:20px 0 28px}
nav i{height:5px;flex:1;background:#ffffff28;border-radius:9px}
nav .lit{background:var(--accent)}
footer div{font-size:19px;letter-spacing:.02em}
main{position:absolute;inset:0;display:flex;align-items:center;justify-content:flex-end;padding-right:110px;background:linear-gradient(90deg,transparent 31%,#140b21c4 56%,#191028 71%,#2c1736),linear-gradient(0deg,#150a25cc,transparent 24%,transparent 79%,#150a25b0);--accent:var(--gold)}
main article{width:735px;text-align:center}
main svg{width:110px}
h1{font:700 134px/.98 Display;letter-spacing:-.06em;margin:10px 0 28px}
main p{font-size:44px;line-height:1.24;font-weight:730;letter-spacing:-.04em;text-wrap:balance;margin-top:49px}
main b{display:block;margin-top:33px;font-size:24px;color:var(--mint)}
.pointer{position:absolute;height:76px;width:76px;transform:translate(-50%,-50%);border-radius:50%;border:3px solid #fff5cb;background:#ffcb5233;box-shadow:0 0 0 5px #29153552;display:grid;place-items:center}
.pointer:after{content:'';width:18px;height:18px;background:#ffe18b;border:2px solid #271a2b;border-radius:50%}
`
function rail(name) {
  if (name === 'island') return ''
  if (name === 'title' || name === 'end')
    return (
      '<main><article>' +
      sun +
      '<h1>Mirage Bay</h1><small>Stellar Testnet</small><p>' +
      (name === 'title' ? 'Could a 0.078% move wipe you out?' : 'Take the daily challenge') +
      '</p><b>Trading Academy &nbsp; / &nbsp; Liquidation Royale</b></article></main>'
    )
  const [i, label, metric, explain, tag] = cards[name]
  const accent = ['#6cf2d4', '#ffdb79', '#ffafc9', '#6cf2d4', '#ffdb79'][i - 1]
  return `<aside style="--accent:${accent}"><header>${sun}Mirage Bay</header>
 <section><small>${label}</small><h2 style="font-size:${metric.length > 8 ? 71 : 86}px">${metric}</h2><p>${explain}</p><b>${tag}</b></section>
 <footer><strong>0${i}</strong>${names[i - 1]}<nav>${names.map((_, j) => '<i class="' + (j < i ? 'lit' : '') + '"></i>').join('')}</nav><div>Stellar Testnet &nbsp; / &nbsp; Free play</div></footer></aside>`
}
function concat(name, clips) {
  const lines = clips.flatMap((c) => ["file '" + c.file + "'", 'duration ' + c.seconds.toFixed(4)])
  lines.push("file '" + clips.at(-1).file + "'")
  writeFileSync(root + '/' + name + '.ffconcat', lines.join('\n') + '\n')
}
const browser = await chromium.launch()
const shots = [],
  panels = []
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  await page.setContent('<meta charset=utf-8><style>' + styles + '</style><div id="panel"></div>')
  let index = 0
  for (const scene of scenes) {
    const { name, clips } = scene
    shots.push(...clips)
    const frame = async (tap) => {
      const file = name + '-' + ++index + '.png'
      const dot = tap
        ? '<div class="pointer" style="left:' + (tap[0] - 280) + 'px;top:' + tap[1] + 'px"></div>'
        : ''
      await page.locator('#panel').evaluate(
        (el, html) => {
          el.innerHTML = html
        },
        rail(name) + dot,
      )
      await page.evaluate(() => document.fonts.ready)
      if (
        await page.evaluate(() =>
          [...document.querySelectorAll('section h2,aside')].some(
            (e) =>
              e.scrollWidth > e.clientWidth + 1 ||
              (e.tagName === 'ASIDE' && e.scrollHeight > e.clientHeight + 1),
          ),
        )
      )
        throw Error('Panel overflow ' + name)
      await page.screenshot({ path: root + '/' + file, omitBackground: true })
      return file
    }
    const file = await frame()
    let seconds = 0
    for (const c of clips) {
      seconds += c.seconds
      if (c.tap) {
        const hold = Math.min(0.36, seconds)
        if (seconds > hold) panels.push({ file, seconds: seconds - hold })
        panels.push({ file: await frame(c.tap), seconds: hold })
        seconds = 0
      }
    }
    if (seconds) panels.push({ file, seconds })
  }
} finally {
  await browser.close()
}
concat('footage', shots)
concat('panels', panels)
const audio = existsSync('.local/voiceover/mix.wav') ? '../voiceover/mix.wav' : '../../public/mirage-bay.mp4'
const filters =
  "[0:v]fps=25,pad=2480:1080:0:0,crop=1920:1080:'if(between(t,11,87.59),280,0)':0[bg];[bg][1:v]overlay=0:0,fade=in:d=0.3,fade=out:st=89.4:d=0.6,format=yuv420p[v]"
execFileSync(
  'ffmpeg',
  [
    '-loglevel',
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
    '-i',
    audio,
    '-i',
    '../../public/mirage-bay.vtt',
    '-filter_complex',
    filters,
    '-map',
    '[v]',
    '-map',
    '2:a:0',
    '-map',
    '3:s:0',
    '-t',
    '90',
    '-c:v',
    'libx264',
    '-crf',
    '17',
    '-preset',
    'fast',
    '-movflags',
    '+faststart',
    '-c:a',
    audio.endsWith('.wav') ? 'aac' : 'copy',
    '-b:a',
    '192k',
    '-c:s',
    'mov_text',
    '-metadata:s:s:0',
    'language=eng',
    '-metadata:s:a:0',
    'language=eng',
    '-metadata',
    'title=Mirage Bay | Learn leverage on Stellar Testnet',
    'mirage-bay.mp4',
  ],
  { cwd: root, stdio: 'inherit' },
)
console.log('Review the 90-second film in ' + root + ' before copying it to public/.')
