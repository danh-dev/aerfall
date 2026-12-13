import { chromium } from 'playwright'
import sharp from 'sharp'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const errors = []
try {
  const page = await b.newPage({ viewport: { width: 1152, height: 648 } })
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 1300))
  })
  await page.goto('http://127.0.0.1:5177/?style=tideglass')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'), null, {
    timeout: 11000,
  })
  const take = {
    idle: [0],
    a: [0.21, 0.32],
    b: [0.24],
    c: [0.38, 0.54],
    q: [0.285, 0.402, 0.552, 0.681, 0.93],
    e: [0.42, 0.615, 0.803, 1.088, 1.28, 1.461, 1.71],
    f: [0.31, 0.635, 0.934, 1.29, 1.652, 1.75, 1.94],
    r: [
      0.32, 0.61, 0.83, 1.15, 1.441, 1.713, 1.998, 2.189, 2.328, 2.571, 2.842, 3.095, 3.24, 3.47, 3.83,
      4.26, 4.71,
    ],
  }
  const batch = []
  for (const [k, times] of Object.entries(take)) {
    if (process.argv[2] && !process.argv.includes(k)) continue
    for (let t of times) {
      const stats = await page.evaluate(
        ([k, t]) => {
          qa.sample('', 0)
          for (let i = 0; i < 30; i++) qa.frame(1 / 60, false)
          if (k !== 'idle') qa.g.press(k)
          while (qa.g.action && qa.g.action.t < t) qa.frame(1 / 60, false)
          qa.frame(0, true)
          return [qa.pipe.stats.fx, qa.pipe.stats.calls, qa.pipe.stats.tris, qa.g.total]
        },
        [k, t],
      )
      console.log(k, t, ...stats)
      await page.waitForTimeout(67)
      const data = await page.screenshot({ path: 'qa/tg-' + k + '-' + t + '.jpg', quality: 94 })
      batch.push({
        input: await sharp(data).resize(364, 205).toBuffer(),
        left: (batch.length % 4) * 364,
        top: Math.floor(batch.length / 4) * 205,
      })
    }
  }
  await sharp({
    create: {
      width: 1456,
      height: Math.ceil(batch.length / 4) * 205,
      channels: 3,
      background: '#181922',
    },
  })
    .composite(batch)
    .jpeg({ quality: 93 })
    .toFile('qa/tide-overview.jpg')
} finally {
  console.log(errors.slice(0, 3))
  await b.close()
  assert.equal(errors.length, 0)
}
