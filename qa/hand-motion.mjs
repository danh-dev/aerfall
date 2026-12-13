import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const before = process.argv.includes('--before'),
  label = before ? 'before' : 'after'
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  page.on('pageerror', (e) => console.log(e.message))
  await page.goto('http://127.0.0.1:5177/?style=nightbloom')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'), null, {
    timeout: 12000,
  })
  const stats = await page.evaluate(() => {
    const result = {}
    for (let key of ['combo', 'a', 'b', 'c', 'q', 'e', 'f', 'r', 'dash', 'run']) {
      qa.sample('', 0)
      const { hero, g } = qa,
        bone = hero.nodes.RightHand,
        blade = hero.blade
      g.x = 0
      g.z = 1.63
      g.yaw = Math.PI
      for (let i = 0; i < 25; i++) qa.frame(1 / 60, false)
      if (key !== 'run') g.press(key === 'combo' ? 'attack' : key)
      const old = bone.getWorldQuaternion(bone.quaternion.clone()),
        oldS = blade.sword.getWorldQuaternion(old.clone()),
        tip = blade.tip.clone(),
        forearm = hero.nodes.RightForeArm
      const first = old.clone().normalize().invert().multiply(oldS).normalize()
      let data = []
      for (let i = 0; i < 355; i++) {
        if (
          key === 'combo' &&
          i < 125 &&
          i > 0 &&
          (!g.action || g.action.t >= g.moves[g.action.id].cancel)
        )
          g.press('attack')
        if (key === 'run' && i < 60) {
          g.gait.advance(0.088, 1 / 60, true, () => {})
          hero.update(g, 1 / 60)
        } else qa.frame(1 / 60, false)
        const q = bone.getWorldQuaternion(old.clone()).normalize()
        const path = blade.sword.getWorldQuaternion(old.clone()).normalize()
        const get = (n) => n.getWorldPosition(tip.clone())
        const elbow = get(forearm),
          wrist = get(bone)
        const arm = wrist.clone().sub(elbow).normalize()
        const v = blade.tip.clone().sub(blade.point).normalize()
        const knuckles = tip
          .clone()
          .set(-1, 0, 0)
          .applyQuaternion(bone.rest.clone().invert())
          .applyQuaternion(q)
        const angle = (a, b) => (a.angleTo(b) * 180) / Math.PI
        const thumb = tip
          .clone()
          .set(0, 0, 1)
          .applyQuaternion(bone.rest.clone().invert())
          .applyQuaternion(q)
        data.push({
          i,
          action: g.action?.id || 'idle',
          t: g.action?.t || 0,
          hand: angle(q, old),
          sword: angle(path, oldS),
          tip: tip.distanceTo(blade.tip),
          bend: angle(arm, knuckles),
          socket: angle(q.clone().invert().multiply(path).normalize(), first),
          forward: v.dot(thumb),
          height: blade.tip.y,
        })
        old.copy(q)
        oldS.copy(path)
        tip.copy(blade.tip)
        if (key === 'run' ? i >= 112 : !g.action && (key !== 'combo' || i > 125)) break
      }
      result[key] = data
    }
    return result
  })
  fs.writeFileSync('qa/hand-' + label + '.json', JSON.stringify(stats))
  for (let [name, rows] of Object.entries(stats)) {
    let out = {}
    for (let key of ['hand', 'sword', 'tip', 'bend', 'socket', 'forward', 'height']) {
      let worst = rows.reduce((a, b) =>
        (key === 'height' || key === 'forward' ? a[key] < b[key] : a[key] > b[key]) ? a : b,
      )
      out[key] = worst[key].toFixed(2) + '@' + worst.i
    }
    console.log(
      name,
      Object.entries(out)
        .map(([k, v]) => k + ':' + v)
        .join(' '),
    )
    if (!before)
      assert(
        rows.every(
          (row) =>
            row.forward > 0.94 &&
            row.height > 0.04 &&
            row.bend < 36 &&
            row.hand < 36 &&
            row.socket < 0.05,
        ),
        name,
      )
  }
} finally {
  await browser.close()
}
