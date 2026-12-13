import { chromium } from 'playwright'
import sharp from 'sharp'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
const video = process.argv.includes('--video')
const width = video ? 1280 : 840,
  height = Math.round((width * 9) / 16)
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
let ff
try {
  const page = await browser.newPage({ viewport: { width, height } })
  page.on('pageerror', (e) => console.error(e))
  await page.goto('http://127.0.0.1:5177/?style=nightbloom')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  const shot = async (angle, dt, begin, close) => {
    const jpeg = await page.evaluate(
      ([angle, dt, begin, close]) => {
        if (begin) {
          qa.sample('', 0)
          qa.g.x = 0
          qa.g.z = 1.55
          qa.g.yaw = Math.PI
          for (let i = 0; i < 29; i++) qa.frame(1 / 60, false)
          document.querySelector('#hud').style.display = 'none'
        }
        const { hero, camera, g } = qa
        if (dt > 0) {
          if (!g.action || (g.action.id !== 'c' && g.action.t >= g.moves[g.action.id].cancel))
            g.press('attack')
          qa.frame(dt, false)
        }
        const offset = hero.obj.position.clone(),
          target = offset.clone().setY(1.04)
        if (close) {
          const hand = hero.nodes.RightHand
          const q = hand.getWorldQuaternion(hand.rest.clone()).multiply(hand.rest.clone().invert())
          target.copy(hero.blade.point)
          offset.set(-0.34 * Math.cos(angle), 0.34 * Math.sin(angle), 0.086).applyQuaternion(q)
        } else {
          const a = angle + g.yaw
          offset.set(Math.sin(a) * 3.5, 0.48, Math.cos(a) * 3.5)
          target.x += 0.12
          target.z -= 0.14
        }
        camera.position.copy(target).add(offset)
        camera.fov = close ? 35 : 43
        camera.lookAt(target)
        camera.updateMatrixWorld()
        camera.updateProjectionMatrix()
        qa.pipe.draw(0, g)
        return document.querySelector('#game').toDataURL('image/jpeg', 0.952).split(',')[1]
      },
      [angle, dt, begin, close],
    )
    return Buffer.from(jpeg, 'base64')
  }
  const record = async (jpeg) => {
    if (!ff.stdin.write(jpeg)) await once(ff.stdin, 'drain')
  }
  if (video) {
    ff = spawn(
      'ffmpeg',
      [
        '-y',
        '-loglevel',
        'error',
        '-framerate',
        '60',
        '-f',
        'image2pipe',
        '-c:v',
        'mjpeg',
        '-i',
        '-',
        '-c:v',
        'libx264',
        '-threads',
        '4',
        '-preset',
        'veryfast',
        '-crf',
        '16',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        'Aerfall-Grip.mp4',
      ],
      { stdio: ['pipe', 'inherit', 'inherit'] },
    )
    for (let i = 0; i < 120; i++) await record(await shot(-0.58 + (2.46 * i) / 119, 0, i === 0, true))
    for (let angle of [-1.39, -2.53]) {
      const still = await shot(angle, 0, true, false)
      for (let i = 0; i < 20; i++) await record(still)
      for (let i = 0; i < 212; i++) await record(await shot(angle, 1 / 120, false, false))
    }
    ff.stdin.end()
    assert.equal((await once(ff, 'exit'))[0], 0)
  } else {
    let batch = []
    for (let angle of [-1.31, -2.3]) {
      await shot(angle, 0, true, false)
      for (let i = 0; i < 109; i++) {
        const frame = await shot(angle, 1 / 60, false, false)
        if (![4, 10, 13, 18, 22, 27, 35, 40, 45, 51, 58, 65, 71, 77, 83, 94].includes(i)) continue
        const input = await sharp(frame).resize(354, 200).toBuffer()
        batch.push({ input, left: (batch.length % 4) * 354, top: Math.floor(batch.length / 4) * 200 })
      }
    }
    await sharp({ create: { width: 1416, height: 1600, channels: 3, background: '#151522' } })
      .composite(batch)
      .jpeg({ quality: 92 })
      .toFile('qa/arc-review.jpg')
  }
} finally {
  await browser.close()
}
