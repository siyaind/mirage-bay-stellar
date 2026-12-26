// From the repo root with Node, npm and FFmpeg (libx264) on PATH, run
//   npm ci
//   npx playwright install chromium
//   npm run build
//   node scripts/demo.mjs
//   node scripts/demo-render.mjs
// Capture needs port 5196, the public XLM price feed and Stellar Testnet history.
// It plays local practice matches and reads an existing receipt, without a wallet.
// --rehearsal reduces the 3D capture rate to 5 fps for quick checks.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const root = '.local/demo-temp'
mkdirSync(root, { recursive: true })
const rehearsal = process.argv.includes('--rehearsal')
const srv = await preview({ preview: { host: '127.0.0.1', port: 5196, open: false, strictPort: true } })
const browser = await chromium.launch({
  args: [
    '--enable-unsafe-swiftshader',
    '--enable-gpu',
    ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []),
  ],
})
const page = await browser.newPage({ viewport: { width: 1328, height: 972 } })
const scenes = []
let current,
  count = 0
function cut(name) {
  current = { name, clips: [] }
  scenes.push(current)
  console.log(name, new Date().toLocaleTimeString())
}

const tick = (ms) => page.clock.fastForward(ms)
const press = (key) => page.keyboard.press(key)
const click = (sel) =>
  page
    .locator(sel)
    .first()
    .evaluate((b) => b.click(), undefined, { timeout: 3000 })
const txt = (sel) => page.locator(sel).innerText({ timeout: 2500 })
async function shot(seconds) {
  const file = current.name + '-' + ++count + '.jpg'
  await page.screenshot({ type: 'jpeg', quality: 96, path: root + '/' + file })
  current.clips.push({ file, seconds })
}

async function walk(seconds) {
  const fps = rehearsal ? 5 : 25
  for (let i = 0; i < Math.round(seconds * fps); i++) {
    await tick(1000 / fps)
    await shot(1 / fps)
  }
}

async function practice(steps) {
  for (let i = 0; i < steps; i++) {
    await shot(0.5)
    await tick(500)
  }
}

async function waitFor(f, delay = 14000) {
  for (let stop = Date.now() + delay; Date.now() < stop;) {
    if (await f()) return true
    await sleep(150)
  }
  return false
}

async function waitFeed() {
  const loaded = () => page.locator('#graph svg').count()
  if (!(await waitFor(loaded))) {
    await tick(8500)
    assert(await waitFor(loaded), 'XLM price chart unavailable')
  }
  assert.match(await txt('#quote'), /XLM/)
  console.log((await txt('#quote')).replaceAll('\n', ' '))
}

async function proof() {
  const { calls } = JSON.parse(readFileSync('proof/arena-xlm.json', 'utf8'))
  const winner = calls.find((c) => c.game === 7 && c.method === 'collect' && c.value > 0)
  await click('#pop [data-do=proof]')
  await tick(300)
  cut('receipts')
  await shot(3)
  await click('#pop [data-do=replay]')
  cut('replay')
  await click('[data-minute="0"]')
  await shot(2.5)
  await click('[data-minute="1"]')
  await shot(2.5)
  cut('outcome')
  await click('[data-minute="2"]')
  await shot(4)
  await click('#pop [data-do=verifyReplay]')
  assert(await waitFor(async () => !(await txt('#verification')).includes('Reading Stellar')), 'RPC timeout')
  const verified = await txt('#verification')
  console.log(verified)
  assert(
    verified.includes('2,000') && verified.includes(String(winner.ledger)),
    'Expected verified XLM payout',
  )
  cut('confirmed')
  await shot(5)
  cut('pool')
  await shot(5)
}

try {
  page.setDefaultTimeout(12000)
  page.on('pageerror', (e) => console.error(e.message))
  await page.route('**/friendbot**', (route) => route.abort())
  await page.route('**/rpc', (route) => {
    if (route.request().postData()?.includes('sendTransaction')) return route.abort()
    return route.continue()
  })
  const start = Date.now()
  await page.clock.install({ time: new Date(start) })
  await page.clock.pauseAt(new Date(start + 3000))
  await page.goto('http://127.0.0.1:5196/')
  await page.waitForSelector('#island canvas')
  await tick(300)
  cut('title')
  await shot(1)
  await page.keyboard.down('w')
  await walk(2)
  await page.keyboard.up('w')
  await walk(1)
  cut('menu')
  await press('g')
  await tick(250)
  await shot(3)
  cut('royale')
  await click('#picker [data-game="7"]')
  await waitFeed()
  await shot(1)
  await click('[data-arena=lev500]')
  await tick(1000)
  await shot(1.5)
  await click('[data-arena=lev1000]')
  await tick(1500)
  await shot(1.5)
  cut('practice')
  await click('[data-arena=train]')
  await practice(12)
  cut('liquidation')
  await practice(12)
  cut('survivors')
  await practice(12)
  console.log(await txt('#paid'))
  assert.match(await txt('#paid'), /Practice complete/)
  cut('points')
  await shot(3)
  cut('walk')
  await click('#pop [data-do=games]')
  await tick(300)
  await shot(1.5)
  await click('#picker [data-walk="8"]')
  await walk(6.48)
  await shot(0.02)
  console.log('Nearby:', await txt('#landmark'))
  assert.match(await txt('#landmark'), /Bull vs Bear/)
  cut('teams')
  await press('e')
  await waitFeed()
  assert.match(await txt('#title'), /Bull vs Bear/)
  await shot(1.5)
  await click('[data-arena=side1]')
  await tick(1500)
  await shot(2.5)
  cut('bear')
  await click('[data-arena=train]')
  await practice(12)
  console.log(await txt('#paid'))
  assert.match(await txt('#paid'), /Practice complete/)
  await shot(2)
  cut('onboard')
  await click('[data-arena=back]')
  await waitFeed()
  await click('#market [data-do=join]')
  await tick(250)
  console.log('Wallet screen:', await txt('#title'))
  await shot(6)
  cut('bounds')
  await press('Escape')
  await press('g')
  await click('#picker [data-game="7"]')
  await waitFeed()
  await click('details.rules summary')
  await page.locator('#pop').evaluate((el) => {
    el.scrollTop = el.scrollHeight
  })
  await tick(250)
  await shot(6)
  await proof()
  cut('end')
  await press('Escape')
  await tick(300)
  await walk(1)
  await shot(3)
  const duration = scenes.reduce((n, s) => n + s.clips.reduce((t, c) => t + c.seconds, 0), 0)
  console.log(duration, 'seconds,', count, 'frames')
  writeFileSync(root + '/scenes.json', JSON.stringify(scenes, null, 2))
} catch (e) {
  await page.screenshot({ path: root + '/debug.jpg', type: 'jpeg', quality: 92 }).catch(() => {})
  throw e
} finally {
  await browser.close()
  await srv.close()
}
