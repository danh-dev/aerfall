import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const errors = []
try {
  const page = await b.newPage({ viewport: { width: 1088, height: 612 } })
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 300))
  })
  await page.goto('http://127.0.0.1:5177/?style=nightbloom')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  const run = async (key, t, label) => {
    const stat = await page.evaluate(([key, t]) => qa.sample(key, t), [key, t])
    await page.waitForTimeout(240)
    await page.screenshot({ path: 'qa/' + label + '.jpg', quality: 95 })
    return stat[1].fx
  }
  await page.evaluate(() => (qa.pipe.bloom.value = 0))
  assert((await run('r', 1.596, 'eclipse-raw')) >= 2)
  await page.evaluate(() => {
    qa.pipe.bloom.value = 1
    qa.cam.reduce(true)
    qa.pipe.reduce(true)
  })
  assert((await run('r', 1.583, 'eclipse-reduced')) >= 2)
  await page.evaluate(() => {
    qa.sample('', 0)
    qa.cam.reduce(false)
    qa.pipe.reduce(false)
  })
  await page.keyboard.press('v')
  assert.equal(await page.evaluate(() => qa.g.sword), false)
  for (const [key, t] of [
    ['q', 0.392],
    ['e', 0.761],
    ['f', 0.961],
    ['r', 1.61],
  ]) {
    assert((await run(key, t, 'sky-' + key)) > 0)
    assert.equal(await page.evaluate(() => qa.hero.blade.sword.parent.visible), false)
  }
  console.log('Switch, effects with bloom off, reduced motion and original style OK')
} finally {
  await b.close()
  console.log(errors)
  assert.equal(errors.length, 0)
}
