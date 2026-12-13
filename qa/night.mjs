import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const errors = []
try {
  const page = await b.newPage({ viewport: { width: 1152, height: 648 } })
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) errors.push(m.text().slice(0, 1200))
  })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('http://127.0.0.1:5177/?style=nightbloom')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  const samples = {
    idle: [0],
    a: [0.24],
    q: [0.348, 0.69],
    e: [0.51, 0.965, 1.51],
    f: [0.61, 1.09, 1.675],
    r: [0.412, 0.76, 1.34, 1.726, 1.965, 2.247, 2.63, 2.87, 3.057, 3.485, 4.29],
  }
  for (const [key, times] of Object.entries(samples)) {
    if (process.argv[2] && !process.argv.slice(2).includes(key)) continue
    for (const at of times) {
      const stats = await page.evaluate(
        ([key, at]) => {
          qa.sample('', 0)
          if (key !== 'idle') qa.g.press(key)
          for (let i = 0; i < 400 && qa.g.action && qa.g.action.t < at; i++) qa.frame(1 / 60, false)
          qa.frame(0)
          return [qa.pipe.stats, qa.hero.blade.tip.toArray().map((n) => n.toFixed(2))]
        },
        [key, at],
      )
      console.log(key, at, ...stats)
      await page.waitForTimeout(91)
      await page.screenshot({ path: 'qa/nb-' + key + '-' + at + '.jpg', quality: 94 })
    }
  }
} finally {
  await b.close()
  console.log(errors.slice(0, 2))
  assert.equal(errors.length, 0)
}
