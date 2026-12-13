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
  await page.goto('http://127.0.0.1:5177/?style=vesper')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'), null, {
    timeout: 11000,
  })
  const take = {
    idle: [0],
    a: [0.18, 0.27],
    b: [0.231],
    c: [0.321, 0.46, 0.567],
    q: [0.256, 0.337, 0.43, 0.538, 0.711, 0.84, 0.916],
    e: [0.392, 0.548, 0.713, 0.936, 1.283, 1.407, 1.567, 1.701],
    f: [0.239, 0.422, 0.558, 0.789, 1.07, 1.373, 1.612, 1.829, 1.997, 2.145],
    r: [
      0.246, 0.45, 0.641, 0.837, 1.024, 1.138, 1.398, 1.637, 1.921, 2.23, 2.494, 2.748, 2.979, 3.087,
      3.246, 3.398, 3.572, 3.79, 4.113, 4.481, 4.86,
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
      const data = await page.screenshot({ path: 'qa/vp-' + k + '-' + t + '.jpg', quality: 94 })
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
    .toFile('qa/vesper-overview.jpg')
} finally {
  console.log(errors.slice(0, 3))
  await b.close()
  assert.equal(errors.length, 0)
}
