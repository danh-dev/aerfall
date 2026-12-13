import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { surface, TAU, sin, cos } from './mesh'

const pi = Math.PI
// A scalloped forewing with a swept tip and a smaller, tailed hindwing.
// Fold both faces over a cambered mid-surface, keeping radial UVs on each.
function wing(side, rear, fine) {
  const geo = surface(fine ? 36 : 14, fine ? 48 : 17, (u, v) => {
    const w = 1 - Math.abs(2 * u - 1),
      a = rear ? -0.13 - 1.148 * v : -0.127 + 1.222 * v
    const tail = Math.exp(-((v - 0.815) ** 2) * 196)
    const length = rear
      ? 0.611 + 0.171 * sin(v * pi) + 0.394 * tail - 0.238 * v ** 3
      : 0.796 + 0.325 * sin(pi * v) + 0.165 * sin(1.69 * pi * v) + 0.145 * v ** 6
    const flap = Math.pow(sin(pi * v), 0.56)
    const r = w * (length + 0.033 * cos(v * pi * (rear ? 12 : 16)) * flap)
    const x = 0.017 + cos(a) * r,
      y = sin(a) * r + (rear ? -0.061 : 0.103) + (!rear ? 0.18 * w ** 3 * (1 - v) : 0)
    const z =
      (rear ? -0.038 : 0.014) +
      0.201 * r ** 2 +
      0.094 * flap * sin(w * pi) +
      0.012 * cos(v * pi * 16) * w +
      0.064 * w * w * sin(6 * v) +
      (u < 0.5 ? 1 : -1) * (0.016 * sin(pi * w) + 0.002) * flap
    return [side * x, y, z]
  })
  const uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, 1 - Math.abs(uv.getX(i) * 2 - 1), (rear ? -1 : 1) * (0.0001 + 0.9998 * uv.getY(i)))
  return geo
}
function thorax(fine) {
  const body = surface(fine ? 44 : 17, 10, (u, v) => {
    const r =
      (0.019 + 0.032 * u + 0.015 * cos(u * 12) + 0.016 * sin(13 * pi * u) ** 2) *
      Math.pow(sin(pi * u), 0.62)
    return [r * cos(v * TAU), u * 0.841 - 0.54, r * sin(v * TAU)]
  })
  const parts = [body]
  for (const s of [-1, 1]) {
    parts.push(
      surface(fine ? 20 : 9, 6, (u, v) => {
        const r = 0.007 + 0.009 * u ** 12
        return [
          s * (0.016 + 0.18 * u ** 1.35) + r * cos(v * TAU),
          0.236 + 0.31 * u - 0.068 * u ** 5,
          0.14 * u * u + r * sin(v * TAU),
        ]
      }),
    )
  }
  return mergeGeometries(parts)
}
export function mothBatch(make, palette, count, order, fine = false) {
  const wings = make(
    mergeGeometries([-1, 1].flatMap((s) => [wing(s, false, fine), wing(s, true, fine)])),
    14,
    palette,
    count,
    order,
  )
  const core = make(thorax(fine), 16, [0x38105b, 0xd45581, 0xffd879], count, order + 1)
  const item = new T.Object3D()
  let used = 0
  return {
    add(x, y, z, scale, heading, tilt, bank) {
      if (scale < 0.005 || used >= count) return
      item.position.set(x, y, z)
      item.rotation.set(tilt, heading, bank, 'YXZ')
      item.scale.setScalar(scale)
      item.updateMatrix()
      wings.setMatrixAt(used, item.matrix)
      core.setMatrixAt(used, item.matrix)
      used++
    },
    draw(t, flap, opacity = 1) {
      if (used) {
        wings.count = core.count = used
        wings.on(opacity, t, flap)
        core.on(opacity, 0, 1.24)
        used = 0
      }
    },
  }
}
