import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const p = await b.newPage({ viewport: { width: 1152, height: 648 } })
  p.on('pageerror', (e) => console.error(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(-1050))
  })
  await p.goto('http://127.0.0.1:5177/?style=vesper')
  await p.waitForFunction(() => window.qa && !document.querySelector('#load'), null, { timeout: 12000 })
  const data = await p.evaluate(() => {
    const { hero } = qa,
      results = []
    const tip = hero.obj.position.clone(),
      f = hero.vesper.focus
    for (const d of [1.32, 10.86])
      for (const id of 'abcqefr') {
        qa.sample('', 0)
        const { g } = qa
        g.x = 0
        g.z = d
        g.yaw = Math.PI
        for (let k = 0; k < 21; k++) qa.frame(1 / 60, false)
        g.press(id)
        for (const [mark, key] of g.moves[id].notes) {
          for (let n = 0; n < 145 && g.action.t + 1 / 60 < mark; n++) qa.frame(1 / 60, false)
          qa.frame(mark - g.action.t, false)
          hero.nodes.RightHandIndex4.getWorldPosition(tip)
          f.worldToLocal(tip)
          const dx = (tip.x - (key - 3) * 0.065) * f.scale.x,
            dz = (tip.z + 0.013) * f.scale.x
          results.push([
            id,
            mark,
            key,
            Math.round(Math.hypot(dx, dz) * 10000) / 10,
            Number(tip.y.toFixed(2)),
          ])
        }
      }
    return results
  })
  console.log(data)
  for (const id of ['idle', 'a', 'r']) {
    await p.evaluate(
      (id) => qa.sample(id === 'idle' ? '' : id, id === 'r' ? 0.57 : id === 'a' ? 0.16 : 0),
      id,
    )
    await p.waitForTimeout(94)
    await p.screenshot({ path: 'qa/vesper-hand-' + id + '.jpg', quality: 95 })
  }
  assert(data.every(([, , , error, height]) => error < 8 && height > -0.14 && height < 0.31))
} finally {
  await b.close()
}
