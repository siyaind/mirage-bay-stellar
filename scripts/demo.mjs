// Film the actual web build. No account is created and no transaction is sent.
// Run npm run build first. --quick samples just the key frames of the walk.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const root = '.local/narrated'
mkdirSync(root, { recursive: true })
const quick = process.argv.includes('--quick')
const srv = await preview({ preview: { host: '127.0.0.1', port: 5196, strictPort: true, open: false } })
const browser = await chromium.launch({
  args: [
    '--enable-unsafe-swiftshader',
    '--enable-gpu',
    ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []),
  ],
})
const page = await browser.newPage({ viewport: { width: 1536, height: 864 }, deviceScaleFactor: 1.25 })
const scenes = []
let current,
  elapsed = 0,
  count = 0
const tick = (ms) => page.clock.fastForward(ms)
const press = (key) => page.keyboard.press(key)
const loc = (s) => page.locator(s).first()
const txt = (s) => loc(s).innerText({ timeout: 5000 })
const click = (s) => loc(s).evaluate((el) => el.click(), null, { timeout: 3500 })
const cut = (name) => {
  current = { name, start: elapsed, clips: [] }
  console.log(elapsed, name)
  scenes.push(current)
}
async function shot(seconds) {
  const file = current.name + '-' + ++count + '.jpg'
  await page.screenshot({ type: 'jpeg', quality: 96, path: root + '/' + file })
  current.clips.push({ file, seconds })
  elapsed = Math.round((elapsed + seconds) * 1000) / 1000
}
const until = (t) => {
  assert(t > elapsed)
  return shot(t - elapsed)
}
async function walk(seconds) {
  const step = quick ? 200 : 40
  for (let i = 0; i < Math.round((seconds * 1000) / step); i++) {
    await tick(step)
    await shot(step / 1000)
  }
}
// Record the location of a real interaction for the editor's click highlight.
async function tap(s) {
  const el = loc(s)
  await el.evaluate((b) => b.scrollIntoView({ block: 'nearest' }))
  const { x, y, width, height } = await el.boundingBox()
  const at = [x + width * 0.68, y + height * 0.58]
  current.clips.at(-1).tap = at.map((x) => Math.round(x * 1.25))
  await page.mouse.click(...at)
  await tick(150)
}
async function waitFor(f, ms = 24000) {
  for (let end = Date.now() + ms; Date.now() < end;) {
    if (await f()) return
    await sleep(180)
  }
  throw Error('Timed out on ' + current.name)
}
const debug = async (name) => page.screenshot({ type: 'jpeg', quality: 94, path: root + '/' + name + '.jpg' })
try {
  page.setDefaultTimeout(15000)
  page.on('pageerror', (e) => console.error(e.message))
  await page.route('**/friendbot**', (r) => r.abort())
  await page.route('**/rpc', (r) =>
    r.request().postData()?.includes('sendTransaction') ? r.abort() : r.continue(),
  )
  const start = Date.now()
  await page.clock.install({ time: new Date(start) })
  await page.clock.pauseAt(new Date(start + 2000))
  await page.goto('http://127.0.0.1:5196/')
  await page.waitForSelector('#island canvas')
  await page.evaluate(() => document.fonts.ready)
  await tick(500)
  cut('title')
  await debug('plaza')
  await walk(5)
  cut('island')
  await walk(1)
  await page.mouse.click(277, 302)
  await walk(5)
  if (!(await loc('#landmark [data-do=academy]').count())) {
    await press('m')
    await click('[data-place="6"]')
    for (let i = 0; i < 20; i++) await tick(400)
  }
  assert.match(await txt('#landmark'), /Trading Academy/)
  await press('e')
  await tick(350)
  await page.mouse.move(40, 40)
  cut('predict')
  assert.match(await txt('#academy'), /Which short/)
  await until(18.2)
  await tap('[data-academy=pre2000]')
  cut('rule')
  await until(23)
  cut('limit')
  await until(29.96)
  await tap('[data-academy=lever1000]')
  cut('compare')
  await until(33.8)
  await tap('[data-academy=next]')
  await until(35.04)
  await tap('[data-academy=post1000]')
  await until(36)
  await tap('[data-academy=practice]')
  cut('short')
  await waitFor(() => loc('#graph svg').count())
  await until(36.8)
  await tap('[data-arena=side1]')
  await until(37.56)
  await tap('[data-arena=lev2000]')
  await until(38.56)
  await tap('[data-arena=train]')
  cut('practice')
  for (let i = 0; i < 36; i++) {
    await shot(0.24)
    await tick(500)
  }
  assert.match(await txt('#paid'), /Practice complete/)
  console.log(await txt('#paid'))
  cut('lesson')
  await loc('#paid').evaluate((e) => e.scrollIntoView({ block: 'nearest' }))
  await until(52.96)
  await tap('#paid [data-do=replay]')
  await click('[data-minute="0"]')
  cut('match')
  await until(57.32)
  await tap('[data-minute="1"]')
  await until(59.8)
  await tap('[data-minute="2"]')
  cut('outcome')
  await until(66.12)
  await tap('[data-what="1000"]')
  assert.match(await txt('#whatIfResult'), /Survives/)
  cut('whatif')
  await until(73.4)
  await tap('[data-do=verifyReplay]')
  cut('receipt')
  await waitFor(async () => !(await txt('#verification')).includes('Reading Stellar'))
  const verified = await txt('#verification')
  console.log(verified)
  assert.match(verified, /6451940/)
  assert.match(verified, /2,000 BAY returned/)
  await until(80.2)
  await tap('dialog [data-do=prices]')
  cut('checks')
  // Keep the price view on the actual capture wall clock even after a slow GPU recording.
  await page.clock.setSystemTime(new Date())
  await click('[data-do=refreshPrice]')
  await waitFor(
    async () =>
      (await txt('#pricePanel')).includes('✓ Verified') && (await txt('#pricePanel')).includes('difference'),
  )
  console.log(await txt('#pricePanel'))
  await until(84.4)
  await press('Escape')
  await click('.shortcuts [data-do=academy]')
  await click('[data-academy=daily]')
  cut('daily')
  await until(87.6)
  await press('Escape')
  cut('end')
  await walk(2.4)
  assert.equal(elapsed, 90)
  writeFileSync(root + '/scenes.json', JSON.stringify(scenes, null, 2))
  console.log(count, 'frames •', elapsed, 'seconds')
} catch (err) {
  await debug('debug').catch(() => {})
  throw err
} finally {
  await browser.close()
  await srv.close()
}
