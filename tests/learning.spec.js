import { test, expect } from '@playwright/test'
const app = process.env.MIRAGE_URL || 'http://127.0.0.1:5194/'
test('simulation leaves the recorded position intact, with both markets available for inspection', async ({
  page,
}) => {
  test.setTimeout(105000)
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto(app + '#replay')
  await page.locator('[data-what="1000"]').click()
  await expect(page.locator('#whatIfResult')).toContainText('Survives')
  await expect(page.locator('.replaySeat').last()).toContainText('Liquidated')
  await expect(page.locator('[data-do=verifyReplay]')).toBeVisible()
  await page.locator('[data-what="5000"]').click()
  await expect(page.locator('#whatIfResult')).toContainText('Liquidated')
  await page.goto(app + '#prices')
  for (const symbol of ['XLM', 'BTC']) {
    if (symbol === 'BTC') await page.locator('[data-price=BTC]').click()
    await expect(page.locator('#pricePanel')).toContainText('Kraken high', { timeout: 25000 })
    await expect(page.locator('#pricePanel')).toContainText('Operator signature')
    expect(await page.locator('dialog').evaluate((d) => d.scrollWidth <= d.clientWidth + 1)).toBeTruthy()
  }
  await page.route('**/market?**', (r) => r.fulfill({ status: 503, body: '{}' }))
  await page.locator('[data-do=refreshPrice]').click()
  await expect(page.locator('#pricePanel')).toContainText('unavailable')
  await page.locator('dialog [data-do=replay]').click()
  await expect(page.locator('#whatIfResult')).toContainText('Liquidated')
})
