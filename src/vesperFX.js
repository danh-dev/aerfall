import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { V, TAU, sin, cos, surface, rng } from './mesh'
import { clamp, smooth, lerp } from './combat'
import { mothBatch } from './moth'

export const iris = [0x290857, 0x9933fb, 0xffc8ff]
const peach = [0x670f54, 0xff596a, 0xffe188],
  lilac = [0x221461, 0x7055f9, 0xff89e4]
const pi = Math.PI,
  env = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t)),
  ease = (u) => 1 - (1 - clamp(u)) ** 3
// A closed, pleated tube, swept in a transported local frame so its five
// staff lines follow the note even around a vertical loop.
function silk(make, palette, order) {
  const rows = 68,
    cols = 16,
    geo = surface(rows, cols, () => [0, 0, 0])
  const pos = geo.attributes.position
  pos.setUsage(T.DynamicDrawUsage)
  const points = Array.from({ length: rows + 1 }, () => new V()),
    normal = new V(),
    tangent = new V(),
    cross = new V()
  const ribbon = make(geo, 15, palette, 0, order)
  ribbon.material.side = T.FrontSide
  return (path, from, to, width, alpha, roll) => {
    if (alpha < 0.008 || width < 0.001 || to - from < 0.0002) return
    for (let i = 0; i <= rows; i++) path(lerp(from, to, i / rows), points[i])
    normal.set(0, 1, 0)
    for (let i = 0; i <= rows; i++) {
      const p = points[i],
        u = i / rows
      tangent.subVectors(points[Math.min(i + 1, rows)], points[Math.max(0, i - 1)]).normalize()
      if (tangent.lengthSq() < 0.2) tangent.set(0, 0, 1)
      if (Math.abs(normal.dot(tangent)) > 0.975) normal.set(1, 0, 0)
      cross.crossVectors(normal, tangent).normalize()
      normal.crossVectors(tangent, cross)
      const w = width * (0.41 + 0.76 * u) * Math.pow(sin(pi * u), 0.43),
        tw = roll + 0.52 * sin(5.3 * u + to * 3.8)
      for (let j = 0; j <= cols; j++) {
        const a = (j / cols) * TAU,
          h = cos(a) * w,
          k = (0.16 * sin(a) + 0.22 * cos(a) ** 2 + 0.09 * sin(7 * u + cos(a) * 4)) * w
        const ny = h * cos(tw) - k * sin(tw),
          nx = h * sin(tw) + k * cos(tw)
        pos.setXYZ(
          i * (cols + 1) + j,
          p.x + ny * normal.x + nx * cross.x,
          p.y + ny * normal.y + nx * cross.y,
          p.z + ny * normal.z + nx * cross.z,
        )
      }
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
    ribbon.on(alpha, roll)
  }
}
function bellGeometry() {
  const bell = surface(31, 48, (u, v) => {
    const a = TAU * v
    const r =
      (0.193 + 0.146 * (1 - u) ** 2 + 0.105 * Math.exp(-u * 23)) *
      (1 + 0.065 * cos(8 * a)) *
      Math.sqrt(1 - u ** 5)
    return [r * cos(a), u * 0.756 - 0.37 + 0.086 * (1 - u) ** 3 * cos(8 * a), r * sin(a)]
  })
  const pearl = surface(16, 17, (u, v) => {
    const r = 0.093 * Math.pow(sin(pi * u), 0.67) * (0.94 + 0.19 * cos(6 * v * TAU))
    return [r * cos(TAU * v), -0.624 + 0.358 * u, r * sin(TAU * v)]
  })
  const cap = surface(24, 24, (u, v) => {
    const r = 0.133 * sin(pi * u) * (0.78 + 0.43 * cos(6 * u) + 0.14 * cos(6 * v * TAU))
    return [r * cos(TAU * v), 0.309 + u * 0.368, r * sin(TAU * v)]
  })
  return mergeGeometries([bell, cap, pearl])
}
export function makeVesperFX({ make, put, hero, wave, waveGeo, gem, gold, glow }) {
  const mobile = matchMedia('(pointer: coarse)').matches,
    rand = rng(1529)
  const seeds = Array.from({ length: 244 }, () => [rand(), rand(), rand(), rand(), rand()])
  const trails = [iris, peach, lilac, peach, iris].map((p, i) => silk(make, p, i + 3))
  const notes = mothBatch(make, iris, 8, 10),
    swarm = mothBatch(make, peach, 42, 8)
  const queen = mothBatch(make, iris, 1, 12, true)
  const spark = make(gem, 3, gold, mobile ? 91 : 182, 16)
  const bells = make(bellGeometry(), 16, iris, 5, 9)
  const ripple = [iris, peach, lilac].map((p, i) => make(waveGeo, 0, p, 0, i + 4))
  const disc = make(
    surface(192, 24, (u, v) => {
      const a = u * TAU,
        r = v * (0.91 + 0.09 * cos(12 * a))
      return [r * cos(a), 0.021 + 0.042 * v ** 3 * (1 + sin(12 * a)), r * sin(a)]
    }),
    17,
    iris,
    0,
    1,
  )
  const plume = surface(37, 10, (u, v) => {
    const m = 2 * v - 1,
      b = Math.pow(sin(pi * u), 0.63)
    const w = b * (0.56 + 0.64 * u) * (0.92 + 0.08 * cos(u * 20))
    return [
      w * m,
      0.74 * u + 0.26 * sin(1.64 * u),
      (0.24 * m * m - 0.47 * Math.abs(m) + 0.16) * w + 0.55 * u ** 3,
    ]
  })
  const petals = make(plume, 18, iris, 42, 6)
  const splinters = make(gem, 1, [0x341553, 0xb037ac, 0xffdb92], 56, 7)
  const whirl = make(plume, 18, lilac, 24, 7)
  const chimes = make(
    surface(56, 6, (u, v) => {
      const a = u * TAU,
        b = v * TAU,
        r = 1 + 0.041 * cos(b) + 0.034 * cos(a * 8)
      return [r * cos(a), 0.039 * sin(b) + 0.061 * cos(a * 8), r * sin(a)]
    }),
    3,
    gold,
    5,
    10,
  )
  const motes = make(plume, 18, peach, 67, 11)
  const start = Array.from({ length: 6 }, () => new V()),
    p = new V(),
    s = new V(),
    q = new V()
  const transform = new T.Object3D()
  let previous,
    previousTime = 0
  function flower(t, size, a) {
    if (a <= 0.003) return
    disc.scale.set(size, 1, size)
    disc.rotation.y = t * 0.442
    disc.on(a, t)
  }
  function blossom(t, scale, opacity) {
    if (opacity < 0.005) return
    const unfurl = ease(t)
    for (let i = 0; i < 42; i++) {
      const a = (TAU * (i % 14)) / 14 + Math.floor(i / 14) * 0.227 + 0.32 * t
      const tier = Math.floor(i / 14),
        side = sin(a),
        front = cos(a)
      const lean = 0.27 + 0.89 * unfurl - 0.232 * tier
      transform.position.set(side * 0.093, 0.04, front * 0.093)
      transform.rotation.set(lean, a, 0.17 * sin(i * 4 + t * 7), 'YXZ')
      const l = scale * (1 - 0.136 * tier) * (0.92 + 0.13 * cos(5 * a))
      transform.scale.set(l * 0.219, l, l * 0.316)
      transform.updateMatrix()
      petals.setMatrixAt(i, transform.matrix)
    }
    petals.on(opacity)
  }
  function dust(t, r, h, amount, alpha, spin, swirl = false) {
    if (alpha < 0.009) return
    let n = Math.floor((mobile ? 90 : 180) * amount),
      j = 0
    for (let i = 0; i < n; i++) {
      const [a, b, c, d, e] = seeds[i],
        age = (a + t * 0.74) % 1,
        ang = TAU * c + spin * (0.51 + d) + age
      const k = swirl ? 1 - age : age
      const f = (0.12 + 0.88 * b) * r * (swirl ? k : ease(k)),
        y = 0.22 + h * (swirl ? age : 4 * age * (1 - age)) * (0.43 + 0.57 * d)
      const w = (0.009 + 0.036 * e) * sin(pi * age) * Math.min(1.65, 0.74 + r * 0.12)
      put(
        spark,
        i,
        f * sin(ang),
        y,
        f * cos(ang),
        cos(ang) + sin(ang),
        swirl ? 1 : 2 - 4 * age,
        cos(ang) - sin(ang),
        w,
        w * (2 + 4 * d),
        w,
        i + spin,
      )
      if (i % 3 === 0)
        put(
          motes,
          j++,
          f * sin(ang + 0.25),
          y + 0.13,
          f * cos(ang + 0.25),
          sin(ang + age * 5),
          cos(ang * 2),
          cos(ang),
          w * 2,
          w * 6,
          w * 2,
          spin + age * 16 + i,
        )
    }
    spark.count = n
    motes.count = j
    spark.on(alpha)
    motes.on(alpha * 0.94)
  }
  return (g) => {
    const a = g.action
    if (!a?.vesper || a.id === 'dash') {
      previous = null
      return
    }
    const { id, t, dir } = a,
      { hit, notes: score, length } = g.moves[id]
    const right = cos(dir),
      front = sin(dir)
    function local(out, x, y, z) {
      return out.set(x * right + z * front, y, z * right - x * front)
    }
    const onset = previous !== a
    if (onset) {
      previous = a
      previousTime = 0
      for (const v of start) v.copy(hero.vesper.point)
    }
    const light = env(t, 0.037, 0.174, hit.at(-1), length - 0.05)
    glow.color.set(0xff65b8)
    glow.position.copy(hero.vesper.point)
    glow.intensity = light * (id === 'r' ? lerp(0.77, 3.08, smooth(1.012, 1.4, t)) : 1.43)
    const basic = 'abc'.includes(id)
    // Latch the moving socket on release so neither a turn nor a dash
    // pulls a note that is already in flight back toward the character.
    if (basic || id === 'q' || id === 'e') {
      const count = id === 'e' ? 5 : hit.length
      for (let i = 0; i < count; i++) {
        const launch = score[id === 'c' ? 2 : i][0],
          strike = hit[i],
          anchor = start[i]
        if (previousTime < launch) {
          anchor
            .set((score[id === 'c' ? 2 : i][1] - 3) * 0.065, 0.083, -0.013)
            .applyMatrix4(hero.vesper.focus.matrixWorld)
        }
        const u = clamp((t - launch) / (strike - launch)),
          visibility = env(t, launch, launch + 0.063, strike, strike + 0.196)
        if (visibility < 0.005) continue
        const side = id === 'b' || i % 2 ? -1 : 1
        const path = (v, out) => {
          const arc = sin(pi * v),
            x = side * (basic ? 0.675 : id === 'e' ? 0.94 : i === 2 ? 0.437 : 1.867) * arc
          const y = 1.17 + arc * (basic ? 0.578 : id === 'e' ? 1.45 : i === 2 ? 1.658 : 0.54 + i * 0.49)
          local(out, 0, 1.17, -0.21).lerp(anchor, 1 - v)
          out.x += x * right
          out.z -= x * front
          out.y += y - 1.17
          return out
        }
        path(u, p)
        const size = (id === 'c' ? 0.491 : basic ? 0.247 : id === 'q' ? 0.51 : 0.208) * visibility
        notes.add(
          p.x,
          p.y,
          p.z,
          size,
          dir + 0.37 * cos(u * pi),
          -0.33 + 0.28 * u,
          side * (0.77 - u * 1.45),
        )
        trails[i](path, clamp((t - strike) / 0.244), u, size * 0.576, visibility, side * 0.477)
      }
      previousTime = t
      if (basic || id === 'q') {
        const fin = hit.at(-1)
        if (t >= fin) wave(ripple[0], t - fin, 0.4, basic ? 1.53 : 2.51, 0.33, iris)
        if (!basic || id === 'c')
          dust(t, 1.79, 2.13, 0.29, env(t, hit[0] - 0.16, hit[0], fin + 0.063, length - 0.05), t * 2)
      }
    }
    if (id === 'e') {
      const amp = env(t, 0.125, 0.458, 1.51, 1.837)
      flower(t, 2.92 * ease((t - 0.125) * 2.31), env(t, 0.119, 0.57, 1.53, 1.91))
      let n = 0,
        rings = 0
      for (let i = 0; i < 5; i++) {
        const dt = t - hit[i],
          birth = ease((dt + 0.351) * 3.7),
          pop = ease((t - 1.321) * 4.51)
        const ang = (i * TAU) / 5 + 0.45 + t * 0.57 + 1.44 * pop,
          r = (1.89 - 0.37 * birth) * (1 - pop)
        const size = birth * (1.07 + 0.31 * Math.exp(-Math.abs(dt) * 15)) * (1 - 0.76 * pop)
        if (size < 0.002) continue
        local(
          p,
          sin(ang) * r,
          (1.47 + 0.61 * birth + i * 0.18 + 0.132 * cos(5 * t + i)) * (1 - 0.56 * pop),
          cos(ang) * r,
        )
        put(
          bells,
          n++,
          p.x,
          p.y,
          p.z,
          0.39 * sin(ang + dt * 11),
          1,
          0.26 * cos(ang + dt * 8),
          size,
          size,
          size,
          t + i,
        )
        if (dt > 0 && dt < 0.384) {
          const size = 0.27 + 0.624 * ease(dt / 0.384)
          put(
            chimes,
            rings++,
            p.x,
            p.y - 0.29 - dt * 2,
            p.z,
            0.35 * sin(ang),
            1,
            0.38 * cos(ang),
            size,
            size * (1 - dt / 0.384),
            size,
            t,
          )
          wave(ripple[i % 3], dt, 0.384, 2.62, 0.39, i % 2 ? peach : lilac)
        }
      }
      chimes.count = rings
      if (rings) chimes.on(amp * 0.63, 0, 0.67)
      bells.count = n
      bells.on(amp, 0, 1.23)
      dust(t, 3.16, 3.4, 0.56, env(t, 0.256, 0.72, 1.61, 1.958), t * 1.71, true)
      if (t >= 1.503) {
        const h = (t - 1.503) * 2.07
        for (let i = 0; i < 56; i++) {
          const [a, b, c, d] = seeds[i],
            phi = a * TAU,
            r = (0.7 + b * 2.81) * ease(h),
            k = (1 - h) * ease(h * 8)
          const width = 0.104 * k * (1 + 0.74 * c)
          put(
            splinters,
            i,
            r * sin(phi),
            0.347 + h * (2.39 + c * 5.8) - 5.6 * h * h,
            r * cos(phi),
            sin(phi) * b,
            0.9 - h,
            cos(phi) * b,
            width,
            (0.41 + 0.84 * d) * k,
            width * 0.59,
            i + 5 * h,
          )
        }
        splinters.on(1 - smooth(0.56, 1, h), 0, 1.04)
        wave(ripple[2], t - 1.543, 0.46, 4.64, 0.72, peach)
      }
    }
    if (id === 'f' || id === 'r') {
      const ult = id === 'r',
        base = ult ? 1.04 : 0.259,
        end = hit.at(-1),
        dt = t - end
      const u = clamp((t - base) / (end - base))
      const amp = env(t, base, base + 0.31, end - 0.102, end + 0.084)
      const big = ult ? 1.45 : 1
      flower(t, big * (3.55 + u) * ease((t - base) * 2.3), env(t, base, base + 0.523, end, end + 0.664))
      if (amp > 0.001) {
        for (let i = 0; i < (ult ? 4 : 3); i++) {
          const path = (v, out) => {
            const a = v * 9.12 + (i * TAU) / (ult ? 4 : 3) + t * 0.87
            const r =
              (1.24 + 1.83 * v + 0.27 * sin(v * 15 + t * 4)) * big * (1 - 0.83 * smooth(0.784, 1, u))
            return local(
              out,
              r * cos(a),
              0.31 + v * (ult ? 4.57 : 3.26) + 0.34 * sin(a * 2 + t),
              r * sin(a),
            )
          }
          const height = 0.35 + 0.62 * smooth(0, 0.46, u) - 0.73 * smooth(0.81, 1, u)
          trails[i](
            path,
            Math.max(0, height - 0.649),
            height,
            (ult ? 0.261 : 0.292) * amp,
            amp * 0.94,
            i * pi * 0.34 + t * 0.81,
          )
          path(height, p)
          notes.add(p.x, p.y, p.z, 0.388 * amp, dir + 0.34 * sin(i + t), -0.38, i * 2 + t)
        }
        for (let i = 0; i < (mobile ? 14 : 27); i++) {
          const [a, b, c, d] = seeds[i],
            v = (u * 1.54 + a) % 1,
            angle = t * 4.65 + v * 6.45 + c * TAU
          const r = (1.31 + v * 1.36 + b * 0.682) * big * (1 - smooth(0.871, 1, u))
          local(p, r * sin(angle), 0.21 + v * big * 3.96, r * cos(angle))
          swarm.add(
            p.x,
            p.y,
            p.z,
            amp * (0.084 + 0.163 * d) * sin(pi * v),
            dir + sin(angle) * 0.931,
            0.62 * cos(t * 5 + i),
            angle * 1.4,
          )
        }
      }
      if (t >= base) dust(t, 4.16 * big, 4.41 * big, 0.72, amp, t * 3.576, true)
      for (let i = 0; i < hit.length - 1; i++) {
        const age = t - hit[i]
        if (age >= 0 && age < 0.51)
          wave(ripple[i % 3], age, 0.51, big * (2.37 + i * 0.52), 0.65, i % 2 ? iris : peach)
      }
      if (ult) {
        const close = env(t, 0.123, 0.481, 0.926, 1.125)
        if (close > 0) {
          const focus = hero.vesper.focus
          p.set(0.501 + 0.073 * sin(3 * t), 0.445 + 0.046 * sin(8 * t), 0.058).applyMatrix4(
            focus.matrixWorld,
          )
          notes.add(p.x, p.y, p.z, 0.09 * close, dir + 0.24, -0.149, 0.482)
        }
        const birth = ease((t - 1.237) * 1.27),
          fall = smooth(3.053, 3.437, t),
          life = env(t, 1.221, 1.791, 3.271, 3.489)
        if (life > 0) {
          local(
            s,
            0.43 * sin(t * 3.81) * (1 - birth),
            0.45 + birth * (4.06 + 0.29 * sin(t * 6.32)) - 3.65 * fall,
            1.54 - 0.92 * fall,
          )
          queen.add(
            s.x,
            s.y,
            s.z,
            life * (2.68 + 1.24 * smooth(1.93, 2.767, t)),
            dir - 0.282 * smooth(1.9, 2.88, t) + 0.13 * sin(t * 3.65),
            0.15 - 0.68 * fall,
            0.09 * sin(t * 3.71),
          )
          queen.draw((t - 1.54) * 6.83, 0.88 - 0.68 * smooth(2.357, 2.871, t) + 0.74 * fall, life)
        }
      }
      if (dt >= -0.063) {
        const age = dt + 0.063,
          w = clamp(age / (ult ? 1.37 : 0.566))
        const k = 1 - smooth(0.37, 1, w)
        if (ult) blossom(w, 7.76 * ease(w * 5.18), k)
        else {
          for (let i = 0; i < 24; i++) {
            const ang = (i * TAU) / 24 + w * 3.62,
              r = (i % 2 ? 2.12 : 2.71) * ease(w * 1.5)
            transform.position.set(r * sin(ang), 0.039, r * cos(ang))
            transform.rotation.set(0.17 + 0.85 * w, ang + pi * 0.45, 0.63, 'YXZ')
            const l = (2.41 + 1.71 * seeds[i][0]) * ease(w * 6.3) * (1 - w * w)
            transform.scale.set(0.19 * l, l, 0.45 * l)
            transform.updateMatrix()
            whirl.setMatrixAt(i, transform.matrix)
          }
          whirl.on(k)
        }
        dust(age, (ult ? 8.81 : 5.73) * ease(w * 4), (ult ? 7.4 : 4.88) * ease(w * 5), 1, k, t * 2.2)
        wave(ripple[0], dt, ult ? 1.423 : 0.522, big * 6.71, 1.162, iris)
        wave(ripple[1], dt - 0.057, ult ? 1.17 : 0.44, big * 4.83, 1.484, peach)
        if (ult) {
          for (let i = 0; i < 34; i++) {
            const [a, b, c, d] = seeds[i],
              ang = TAU * a,
              r = (2.18 + d * 5.95) * ease(w)
            local(q, sin(ang) * r, 0.46 + (1 + 5.2 * c) * ease(w) - 1.57 * w * w, cos(ang) * r)
            swarm.add(
              q.x,
              q.y,
              q.z,
              (0.135 + 0.36 * b) * k * ease(8 * w),
              dir + sin(ang),
              -0.5 * cos(8 * w + i),
              3 * w + ang,
            )
          }
        }
      }
    }
    notes.draw(t * 21.6, 0.84)
    swarm.draw(g.time * 26.6, 0.98)
  }
}
