import * as T from 'three'
import { V, TAU, cos, sin, surface, rng } from './mesh'
import { smooth, lerp, clamp } from './combat'
export const violet = [0x250965, 0x9438ff, 0xffc2fa]
const rose = [0x4b0a66, 0xee368a, 0xffb99f],
  moon = [0x160d61, 0x6543ed, 0xbdf4ff]
const rise = (x) => 1 - (1 - clamp(x)) ** 3
const envelope = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t))
export function makeNightFX({ make, put, hero, wave, waveGeo, filament, arcGeo, gem, gold, glow }) {
  const { sword, tip, heel, point } = hero.blade
  const mobile = matchMedia('(pointer: coarse)').matches
  const bladeGeo = sword.geometry
  const echoes = make(bladeGeo, 5, moon, 12, 5)
  const giant = make(bladeGeo, 5, violet, 0, 6)
  const ripples = [make(waveGeo, 0, violet, 0, 3), make(waveGeo, 0, gold, 0, 4)]
  const spark = make(gem, 3, violet, 52, 8)
  const petals = surface(18, 10, (u, v) => {
    const w = Math.pow(Math.max(0.000001, sin(u * Math.PI)), 0.74) * (0.75 + 0.44 * u),
      x = v * 2 - 1
    return [
      w * x * 0.29,
      u * 0.85 - 0.28 * u * u + 0.08 * w * (1 - Math.abs(x)),
      u * u * 0.89 + w * x * x * 0.075,
    ]
  })
  const flower = make(petals, 6, rose, 24, 4)
  const flutter = make(petals, 6, rose, 90, 9)
  const random = rng(71063)
  const seeds = Array.from({ length: 90 }, () => [random(), random(), random(), random(), random()])
  const razor = surface(90, 8, (u, v) => {
    const l = sin(u * Math.PI),
      z = (v - 0.5) * l
    return [(u - 0.5) * 2, z * (0.94 + 0.08 * sin(61 * u)), l * l * 0.05 + 0.15 * z * z]
  })
  const rifts = [make(razor, 8, violet, 0, 8), make(razor, 8, rose, 0, 8)]
  const crescents = [0, 1].map(() => [make(arcGeo, 0, violet, 0, 6), make(filament, 4, gold, 0, 7)])
  const coil = surface(104, 8, (u, v) => {
    const angle = TAU * 1.07 * u,
      width = sin(Math.PI * u),
      d = 0.55 + 0.45 * u + 0.055 * width * v
    return [d * cos(angle), 0.1 + u * 0.89 + width * (v - 0.63) * 0.3, d * sin(angle)]
  })
  const vortex = make(coil, 0, violet, 3, 6)
  const corona = make(
    surface(76, 30, (u, v) => {
      const a = u * TAU,
        b = v * Math.PI,
        r = sin(b) * (1 + 0.008 * sin(13 * a) + 0.022 * sin(31 * a))
      return [cos(a) * r, sin(a) * r, 0.38 * cos(b)]
    }),
    7,
    violet,
    0,
    1,
  )
  corona.material.side = T.FrontSide
  echoes.material.side = T.FrontSide
  giant.material.side = T.FrontSide
  const streaks = make(razor, 4, gold, 16, 2)
  const pivot = new T.Object3D()
  // Resample a fixed-length history in seconds so the ribbon is identical at 30/60/144 Hz.
  const ribbon = make(
    surface(24, 6, () => [0, 0, 0]),
    9,
    violet,
    0,
    7,
  )
  const history = Array.from({ length: 40 }, () => ({ t: -1, top: new V(), bottom: new V() }))
  const path = ribbon.geometry.attributes.position
  path.setUsage(T.DynamicDrawUsage)
  let previous = null,
    cursor = 0
  const start = new V(),
    end = new V(),
    tangent = new V()
  // Time-weighted cubic interpolation keeps the ribbon smooth across uneven
  // render intervals and pins its head to the current blade.
  function sampleEdge(out, key, k, j, v) {
    const b = history[k],
      h = history[j],
      prev = history[(k + 39) % 40],
      next = j === cursor ? h : history[(j + 1) % 40]
    const dt = h.t - b.t
    if (dt <= 0) return out.copy(h[key])
    out.lerpVectors(b[key], h[key], v * v * (3 - 2 * v))
    const left = prev.t < b.t ? prev : b
    out.addScaledVector(tangent.subVectors(h[key], left[key]), (v * (1 - v) ** 2 * dt) / (h.t - left.t))
    out.addScaledVector(tangent.subVectors(next[key], b[key]), (-(1 - v) * v * v * dt) / (next.t - b.t))
  }
  function trail(g, dt, a) {
    if (a !== previous) {
      previous = a
      history.forEach((h) => {
        h.t = g.time
        h.top.copy(tip)
        h.bottom.copy(heel)
      })
    }
    if (dt > 0) {
      const h = history[(cursor = (cursor + 1) % 40)]
      h.t = g.time
      h.top.copy(tip)
      h.bottom.copy(heel)
    }
    const t = a.t,
      id = a.id
    const strength =
      id === 'r'
        ? envelope(t, 1.69, 1.84, 2.31, 2.52) + envelope(t, 2.58, 2.7, 2.89, 3.21)
        : id === 'e'
          ? envelope(t, 0.31, 0.48, 0.59, 0.85) + envelope(t, 1.28, 1.39, 1.52, 1.79)
          : id === 'f'
            ? envelope(t, 0.19, 0.36, 1.58, 1.81)
            : id === 'q'
              ? envelope(t, 0.17, 0.27, 0.8, 0.97)
              : id === 'c'
                ? envelope(t, 0.17, 0.29, 0.51, 0.76)
                : envelope(t, id === 'a' ? 0.108 : 0.094, 0.16, 0.324, 0.49)
    if (strength < 0.01) return
    // Exclude the backswing when the blade reverses direction.
    const onset = id === 'a' ? 0.108 : id === 'b' ? 0.094 : id === 'c' ? 0.17 : 0
    const span = Math.min(t - onset, id === 'f' ? 0.19 : id === 'r' ? 0.156 : 0.133)
    let j = cursor
    for (let i = 24; i >= 0; i--) {
      const at = g.time - span * (1 - i / 24)
      let k = (j + 39) % 40
      while (history[k].t > at && k !== cursor && history[k].t < history[j].t) {
        j = k
        k = (j + 39) % 40
      }
      const h = history[j],
        b = history[k],
        v = clamp((at - b.t) / Math.max(0.00001, h.t - b.t))
      sampleEdge(start, 'bottom', k, j, v)
      sampleEdge(end, 'top', k, j, v)
      for (let m = 0; m <= 6; m++) {
        const u = m / 6
        path.setXYZ(i * 7 + m, lerp(start.x, end.x, u), lerp(start.y, end.y, u), lerp(start.z, end.z, u))
      }
    }
    path.needsUpdate = true
    ribbon.palette(id === 'f' ? rose : violet)
    ribbon.on(0.92 * strength)
  }
  function cut(index, age, yaw, tilt, radius, x, z, height, duration, palette) {
    if (age < 0 || age >= duration) return
    const u = age / duration,
      size = radius * (0.51 + 0.55 * rise(u))
    const alpha = envelope(u, 0, 0.22, 0.52, 1)
    for (let j = 0; j < 2; j++) {
      const o = crescents[index][j]
      o.position.set(x, height + j * 0.08, z)
      o.rotation.set(0.06, yaw + (index ? -1 : 1) * (0.69 - 1.35 * u), tilt - 0.07 * j, 'YZX')
      o.scale.setScalar(size * (1 + j * 0.066))
      o.palette(j ? gold : palette)
      o.on(alpha, u * 0.86)
    }
  }
  function split(j, age, yaw, tilt, radius, width, life) {
    if (age < 0 || age > life) return
    const o = rifts[j],
      u = age / life,
      w = envelope(u, 0, 0.106, 0.53, 1)
    o.rotation.set(0, yaw, tilt, 'YXZ')
    o.position.set(-sin(yaw) * 0.48, 1.17, -cos(yaw) * 0.48)
    o.scale.set(radius * rise(u * 5), width * (0.28 + 0.79 * w), 0.74)
    o.on(w)
  }
  function swirl(t, scale, weight, baseY) {
    for (let i = 0; i < 3; i++) {
      pivot.position.set(0, baseY + 0.08 * i, 0)
      pivot.rotation.set(0.07 * sin(t * 5 + i * 2), t * 8.5 + (TAU * i) / 3, 0.17 * cos(7 * t + i * 2))
      pivot.scale.set(scale - i * 0.24, scale * 0.87, scale - i * 0.24)
      pivot.updateMatrix()
      vortex.setMatrixAt(i, pivot.matrix)
    }
    vortex.on(0.42 * weight)
  }
  function blossom(age, radius, lifetime, colors) {
    if (age < 0 || age > lifetime) return
    const u = age / lifetime,
      fade = 1 - smooth(0.47, 1, u)
    const count = mobile ? 12 : 24
    for (let i = 0; i < count; i++) {
      const tier = i % 3,
        index = Math.floor(i / 3)
      const grow = rise((u - tier * 0.041) * 3.5)
      const az = (TAU * (index + 0.42 * tier)) / (count / 3) + 0.34 * u
      const len = radius * (1 - 0.16 * tier) * grow
      pivot.position.set(0, 0.14, 0)
      pivot.rotation.set(
        0.41 - 0.45 * tier - 0.52 * (1 - grow) + 0.07 * sin(i + u * 7),
        az,
        0.18 * sin(i * 3 + u * 5),
        'YXZ',
      )
      pivot.scale.set(len * (mobile ? 1.54 : 1), len * 0.94, len)
      pivot.updateMatrix()
      flower.setMatrixAt(i, pivot.matrix)
    }
    flower.count = count
    flower.palette(colors)
    flower.on(0.76 * fade, smooth(0.56, 1, u) * 0.94, 0.68)
  }
  function petalsOut(age, duration, size, palette) {
    if (age < 0 || age > duration) return
    const n = mobile ? 46 : 90
    for (let i = 0; i < n; i++) {
      const [a, b, k, j, v] = seeds[i],
        u = clamp((age / duration - 0.09 * b) / (0.7 + 0.18 * j)),
        angle = a * TAU + u * (v - 0.5) * 2.6
      const d = (0.11 + 0.94 * k) * size * rise(u)
      const y = 0.24 + size * (0.29 + 0.65 * j) * sin(Math.PI * u ** 0.72) + 0.19 * cos(v * 38 + u * 7)
      const len = (0.1 + 0.21 * b) * envelope(u, 0, 0.09, 0.61, 1)
      pivot.position.set(cos(angle) * d, y, sin(angle) * d)
      pivot.rotation.set(9 * u + a * 31, angle + u * 3, u * 14 + k * 6)
      pivot.scale.set(len, len, len)
      pivot.updateMatrix()
      flutter.setMatrixAt(i, pivot.matrix)
    }
    flutter.count = n
    flutter.palette(palette)
    flutter.on(1, 0, 0.89)
  }
  function charge(time, alpha, ult) {
    if (alpha <= 0.001) return
    const source = ult ? point : tip
    const n = mobile ? 24 : 52
    for (let i = 0; i < n; i++) {
      const [a, b, k, j, v] = seeds[i],
        u = (a + time * 1.45) % 1,
        angle = j * TAU + u * 0.87,
        dist = (1 - u) ** 2 * (ult ? 2.95 : 1.27),
        x = cos(angle) * k,
        z = sin(angle) * k,
        y = b * 1.8 - 0.92
      put(
        spark,
        i,
        source.x + dist * x,
        source.y + dist * y,
        source.z + dist * z,
        -x,
        -y,
        -z,
        0.01,
        0.14 * v * sin(Math.PI * u),
        0.008,
        k * TAU,
      )
    }
    spark.count = n
    spark.on(alpha)
    glow.color.set(0xc471ff)
    glow.intensity = alpha * 2.53
    glow.position.copy(source)
    glow.position.y += 0.145
  }
  function court(t, a) {
    charge(t, envelope(t, 0, 0.22, 0.38, 0.55), false)
    const sigil = envelope(t, 0, 0.49, 1.47, 1.81)
    for (let i = 0; i < 6; i++) {
      const hit = 0.64 + i * 0.125,
        u = smooth(hit - 0.202, hit, t)
      const angle = a.dir + (TAU * i) / 6 + 0.55 * (1 - smooth(0.08, 0.52, t))
      const r = 1.56 + 1.16 * (1 - u),
        h = 1.33 + 1.83 * (1 - u) + 0.09 * sin(i + t * 7)
      const size = envelope(t, 0.04 + i * 0.044, 0.36 + i * 0.043, 1.41, 1.66)
      const power = envelope(t, hit - 0.18, hit, hit + 0.06, hit + 0.32)
      // Twisted blades of starlight at the six impact points.
      pivot.position.set(sin(angle) * r, h + 0.9, cos(angle) * r)
      pivot.rotation.set(0, angle, Math.PI / 2, 'YXZ')
      pivot.scale.set(2.74 * power, 0.56 * power, 0.24 * power)
      pivot.updateMatrix()
      streaks.setMatrixAt(i, pivot.matrix)
      pivot.position.set(sin(angle) * 0.74, 0.105, cos(angle) * 0.74)
      pivot.rotation.set(0, angle, 0, 'YXZ')
      pivot.scale.set(2.62 * sigil, 0.16, 0.25 * sigil)
      pivot.updateMatrix()
      streaks.setMatrixAt(i + 6, pivot.matrix)
      put(
        echoes,
        i,
        sin(angle) * r,
        h,
        cos(angle) * r,
        -0.32 * sin(angle),
        -1,
        -0.32 * cos(angle),
        size * 1.35,
        size * 1.36,
        size * 1.13,
        a.dir - 0.38 * cos(angle),
      )
    }
    streaks.count = 12
    streaks.palette(moon)
    streaks.on(0.91 * sigil)
    wave(ripples[1], t - 0.21, 1.27, 2.97, 0.37, moon)
    echoes.count = 6
    echoes.on(1, 0, 0.26)
    const u = envelope(t, 0.7, 1.11, 1.46, 1.72)
    giant.position.set(0, lerp(4.42, 1.84, smooth(1.31, 1.47, t)), 0)
    giant.rotation.set(0, a.dir, Math.PI, 'YXZ')
    giant.scale.setScalar(1.79 * u)
    giant.on(u, 0, 0.88)
    wave(ripples[0], t - 1.456, 0.4, 4.36, 0.74, moon)
    petalsOut(t - 1.38, 0.47, 3.7, moon)
  }
  function eclipse(g, a, t) {
    const yaw = a.dir,
      sx = sin(yaw),
      cz = cos(yaw)
    charge(g.time, envelope(t, 0.08, 0.33, 0.81, 1.83) + envelope(t, 2.33, 2.55, 2.68, 2.84), true)
    const reveal = smooth(0.81, 1.37, t),
      collapse = smooth(2.27, 2.695, t),
      fade = 1 - smooth(2.74, 2.87, t)
    const centerY = 4.08 + 1.11 * reveal - 1.31 * collapse
    const r = 3.67 * reveal * (1 - 0.89 * collapse)
    corona.position.set(sx * 2.85, centerY, cz * 2.85)
    corona.rotation.set(0.08, yaw, t * 0.27, 'YXZ')
    corona.scale.setScalar(r)
    corona.on(reveal * fade)
    if (t > 0.8 && t < 2.79) {
      const n = mobile ? 8 : 12
      for (let i = 0; i < n; i++) {
        const u = smooth(0.85 + 0.027 * i, 1.32 + 0.026 * i, t),
          theta = (TAU * i) / n + 0.94 * t + collapse * 1.5
        const x = sin(theta),
          y = cos(theta),
          d = (3.73 + 0.27 * sin(i * 8)) * u * (1 - 0.97 * collapse),
          k = u * (1 - 0.95 * collapse) * (i % 2 ? 0.99 : 1.46)
        put(
          echoes,
          i,
          cz * x * d + sx * 1.55,
          centerY + y * d,
          -sx * x * d + cz * 1.55,
          -x * cz,
          -y,
          x * sx,
          k * 1.12,
          k,
          k * 1.12,
          yaw,
        )
        pivot.position.set(cz * x * d + sx * 2, centerY + y * d, -sx * x * d + cz * 2)
        pivot.rotation.set(0.01, yaw, Math.PI / 2 - theta, 'YXZ')
        pivot.scale.set(u * (0.89 + 0.43 * sin(i + t * 4)), 0.092, 0.12)
        pivot.updateMatrix()
        streaks.setMatrixAt(i, pivot.matrix)
      }
      echoes.count = n
      echoes.palette(violet)
      echoes.on(fade, 0, 0.65)
      streaks.count = n
      streaks.palette(gold)
      streaks.on(fade)
    }
    split(0, t - 1.885, yaw, -0.43, 6.36, 0.61, 0.88)
    split(1, t - 2.163, yaw, 0.52, 6.36, 0.76, 0.625)
    cut(0, t - 1.83, yaw, -0.47, 3.152, g.x, g.z, 1.64, 0.41, violet)
    cut(1, t - 2.093, yaw, 0.52, 3.52, g.x, g.z, 1.58, 0.42, rose)
    const appear = envelope(t, 2.3, 2.68, 3.055, 3.63)
    if (appear > 0) {
      const land = smooth(2.647, 2.824, t)
      giant.position.set(0, 10.4 - land * 5.67, 0)
      giant.rotation.set(0, yaw + 0.25 * (1 - land), Math.PI, 'YXZ')
      giant.scale.set(3.39 * appear, 4.52, 3.47 * appear)
      giant.on(appear, 0, 1.35)
    }
    const blast = t - 2.807
    if (blast > 0) {
      // A second crown splits the paving. Stagger the inner and outer blades.
      const circle = mobile ? 8 : 12
      for (let i = 0; i < circle; i++) {
        const angle = (TAU * i) / circle + yaw
        const open = rise((blast - 0.054 * (i % 2)) / 0.325)
        const sink = smooth(0.456 + 0.11 * (i % 2), 0.99 + 0.085 * (i % 2), blast)
        const s = (1.19 + 0.59 * (i % 2)) * open * (1 - sink)
        const dist = (2.06 + 0.85 * (i % 2)) * open
        const x = sin(angle),
          z = cos(angle)
        put(
          echoes,
          i,
          x * dist,
          0.06,
          z * dist,
          x * 0.84,
          1,
          z * 0.84,
          s * 1.17,
          s * 1.39,
          s * 1.15,
          angle,
        )
      }
      echoes.count = circle
      echoes.palette(violet)
      echoes.on(0.87 * envelope(blast, 0, 0.116, 0.754, 1.03), 0, 0.83)
      wave(ripples[0], blast, 1.15, 10.7, 2.18, violet)
      wave(ripples[1], blast - 0.126, 0.99, 8.03, 1.57, gold)
      blossom(blast, 5.78, 0.836, violet)
      petalsOut(blast, 1.65, 8.39, rose)
      swirl(t, 1.61 + rise(blast) * 3.8, envelope(blast, 0, 0.175, 0.265, 0.679), 0.21)
    }
  }
  return (g, dt) => {
    const a = g.action
    if (!a || a.id === 'dash') return
    const t = a.t,
      id = a.id
    trail(g, dt, a)
    if (id === 'q') {
      charge(g.time, envelope(t, 0, 0.16, 0.225, 0.41), false)
      cut(0, t - 0.22, a.dir, 0.57, 2.85, g.x, g.z, 1.15, 0.48, moon)
      cut(1, t - 0.549, a.dir, -0.57, 3.22, g.x, g.z, 1.17, 0.56, violet)
      split(0, t - 0.312, a.dir, 0.5, 3.28, 0.36, 0.72)
      split(1, t - 0.652, a.dir, -0.5, 3.85, 0.49, 0.459)
    } else if (id === 'e') {
      echoes.palette(moon)
      court(t, a)
    } else if (id === 'f') {
      charge(g.time, envelope(t, 0, 0.146, 0.225, 0.442), false)
      swirl(t, 2.59 * envelope(t, 0.19, 0.47, 1.21, 1.59), envelope(t, 0.16, 0.35, 1.23, 1.59), 0.57 * t)
      cut(0, t - 0.316, a.dir, 0.165, 2.64, g.x, g.z, 0.95, 0.495, rose)
      cut(1, t - 0.634, a.dir, -0.215, 2.86, g.x, g.z, 1.46, 0.548, violet)
      cut(0, t - 0.996, a.dir, 0.21, 3.19, g.x, g.z, 1.94, 0.516, rose)
      blossom(t - 1.485, 4.82, 0.633, rose)
      petalsOut(t - 0.424, 1.689, 4.55, rose)
      wave(ripples[0], t - 1.51, 0.55, 6.36, 1.23, rose)
    } else if (id === 'r') eclipse(g, a, t)
    else {
      const age = t - g.moves[id].hit[0]
      const fin = id === 'c'
      charge(g.time, envelope(age, -0.27, -0.105, -0.08, 0.022) * 0.57, false)
      cut(
        0,
        age - 0.089,
        a.dir,
        id === 'b' ? 0.32 : fin ? -0.31 : -0.24,
        fin ? 2.34 : 1.975,
        g.x,
        g.z,
        1.025,
        fin ? 0.43 : 0.322,
        id === 'b' ? moon : violet,
      )
    }
  }
}
