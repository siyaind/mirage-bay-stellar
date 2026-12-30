import { test, expect } from '@playwright/test'
const url = new URL(process.env.MIRAGE_URL || 'http://127.0.0.1:5194/')
test('private invitation, two 3D visitors, waves, isolation and an empty room', async ({ browser }) => {
  test.skip(!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname), 'Only run room tests on loopback')
  test.setTimeout(160000)
  const errors = [],
    updates = []
  const a = await browser.newPage({ viewport: { width: 1160, height: 760 } })
  const b = await browser.newPage({ viewport: { width: 375, height: 812 } })
  try {
    for (const p of [a, b]) {
      p.on('pageerror', (e) => errors.push(e.message))
      await p.route('**/*', (route) => {
        const u = new URL(route.request().url())
        if (u.origin !== url.origin || /^\/(market|rpc|friendbot|leaders)/.test(u.pathname))
          return route.abort()
        return route.continue()
      })
    }
    b.on('response', async (r) => {
      if (r.url().endsWith('/presence'))
        try {
          updates.push(await r.json())
        } catch {}
    })
    await a.goto(url.href)
    await expect(a.locator('#arrival')).toBeHidden({ timeout: 45000 })
    await a.locator('#friends-button').click()
    await a.locator('[data-friend=create]').click()
    const code = await a.locator('#room-code').innerText()
    await b.goto(url.href + '#invite=' + code)
    await expect(b.locator('#friend-code')).toHaveValue(code)
    await b.locator('#join-room button').click()
    for (const p of [a, b]) {
      await expect(p.locator('[data-player]')).toHaveCount(2, { timeout: 10000 })
      await p.locator('.close').click()
      await expect(p.locator('#island canvas')).toBeVisible({ timeout: 40000 })
      await expect(p.locator('#count')).toHaveText('2 in room', { timeout: 12000 })
    }
    await a.keyboard.down('w')
    await a.waitForTimeout(1000)
    await a.keyboard.up('w')
    await a.locator('[data-do=wave]').click()
    await expect
      .poll(() => updates.some((v) => v.room && v.peers.some((p) => p.z < 19.9 && p.wave)), {
        timeout: 15000,
      })
      .toBeTruthy()
    await b.screenshot({ path: '.local/multiplayer/plaza-mobile.png' })
    await a.locator('#friends-button').click()
    await a.locator('[data-friend=leave]').click()
    await expect(b.locator('#count')).toHaveText('1 in room', { timeout: 12000 })
    await b.locator('#friends-button').click()
    await expect(b.locator('[data-friend=start]')).toBeDisabled()
    await b.locator('[data-friend=leave]').click()
    await expect(b.locator('#friend-code')).toBeVisible()
    await b.locator('#friend-code').fill(code)
    await b.locator('#join-room button').click()
    await expect(b.locator('#msg')).toContainText('Room not found')
    expect(errors).toEqual([])
  } finally {
    await Promise.all([a.close(), b.close()])
  }
})
