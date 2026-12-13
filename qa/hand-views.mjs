import { chromium } from 'playwright'
import sharp from 'sharp'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await b.newPage({ viewport: { width: 970, height: 648 } })
  page.on('pageerror', (e) => console.log(e.message))
  await page.goto('http://127.0.0.1:5177/?style=nightbloom')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  const list = [
    ['rear', -1.92, 0.36, -2.83],
    ['side', -3.3, 0.25, 0.18],
    ['front', -0.93, 0.38, 3.57],
    ['glove1', -0.24, -0.085, 0.158],
    ['glove2', -0.27, -0.092, 0.09],
    ['glove3', -0.116, -0.162, 0.129],
    ['glove4', 0.154, -0.199, 0.079],
    ['glove5', -0.159, 0.273, 0.033],
    ['glove6', -0.115, -0.104, -0.171],
  ]
  const batch = []
  for (const item of list) {
    const v = await page.evaluate(([name, x, y, z]) => {
      qa.sample('', 0)
      for (let i = 0; i < 45; i++) qa.frame(1 / 60, false)
      const { hero, camera, g } = qa
      document.querySelector('#hud').style.display = 'none'
      const { point } = hero.blade,
        close = name.startsWith('glove')
      const at = close ? point.clone() : hero.obj.position.clone().setY(0.97)
      const hand = hero.nodes.RightHand
      const q = hand.getWorldQuaternion(hand.rest.clone()).multiply(hand.rest.clone().invert())
      const offset = at.clone().set(x, y, z)
      if (close) {
        offset.applyQuaternion(q)
        camera.near = 0.03
        camera.updateProjectionMatrix()
      } else offset.applyAxisAngle(at.clone().set(0, 1, 0), g.yaw)
      camera.position.copy(at).add(offset)
      camera.lookAt(at)
      camera.updateMatrixWorld()
      qa.pipe.draw(0, g)
      const skin = hero.obj.getObjectByProperty('isSkinnedMesh', true)
      const v = point.clone(),
        grip = hero.blade.sword,
        inv = grip.matrixWorld.clone().invert(),
        attr = skin.geometry.attributes.position
      const hist = {}
      for (let i = 0; i < attr.count; i++) {
        if (attr.getX(i) > -0.61) continue
        const idx = skin.geometry.attributes.skinIndex.getX(i),
          name = skin.skeleton.bones[idx].name
        skin.getVertexPosition(i, v).applyMatrix4(skin.matrixWorld).applyMatrix4(inv)
        const r = Math.round(Math.hypot(v.x, v.z) * 1000)
        const row = (hist[name] ??= [99, 0, 0, 0])
        row[0] = Math.min(row[0], r)
        row[1] = Math.max(row[1], r)
        if (r < 14) row[2]++
        row[3]++
      }
      return hist
    }, item)
    if (item[0] === 'rear') console.log(v)
    await page.waitForTimeout(74)
    const data = await page.screenshot({ type: 'jpeg', path: 'qa/view-' + item[0] + '.jpg', quality: 95 })
    batch.push({
      input: await sharp(data).resize(480, 320).toBuffer(),
      left: (batch.length % 3) * 480,
      top: Math.floor(batch.length / 3) * 320,
    })
  }
  await sharp({ create: { width: 1440, height: 960, channels: 3, background: '#a9a9a9' } })
    .composite(batch)
    .jpeg({ quality: 95 })
    .toFile('qa/hand-views.jpg')
} finally {
  await b.close()
}
