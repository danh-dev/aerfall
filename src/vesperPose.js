import * as T from 'three'
import { V, TAU, sin, cos, paint, surface } from './mesh'
import { smooth, clamp, lerp } from './combat'
import { prepareCurves, sampleCurve } from './curves'
import { vesperMoves } from './vesper'

const rest = [-0.42, -0.89, -0.13, -0.31, -0.92, 0.24],
  cradle = [-0.61, -0.64, 0.25, 0.66, 0.52, 0.83],
  ready = [-0.77, -0.36, 0.01, 0.54, 0.28, 0.71],
  wide = [-0.94, 0.02, -0.29, -0.74, 0.34, 0.21],
  up = [-0.72, 0.58, 0.13, -0.15, 0.95, 0.49],
  sweep = [0.32, -0.27, 0.96, 0.73, 0.31, 0.58],
  drop = [-0.64, -0.58, 0.39, 0.32, -0.71, 0.66],
  push = [-0.28, 0.06, 0.84, 0.32, 0.08, 0.94],
  trail = [-0.87, -0.26, -0.56, -0.62, -0.13, -0.74]
// Pelvis, upper body, split stance, arms, turn, knee tuck, weight,
// then the instrument pose in the dancer's spinning local frame.
const drift = [-0.643, 1.19, 0.055, -0.19, -0.38, 0.18, 0.61, 0.18]
const play = [-0.056, 1.255, 0.378, -0.135, -0.125, 0.071, 0.633, 0.22]
function key(t, y, pitch, turn, bank, stance, R, L, prop = play, spin = 0, tuck = 0, shift = 0) {
  return [
    t,
    [
      y,
      pitch,
      turn,
      bank,
      stance,
      0.155 + Math.max(0, -y) * 0.43,
      ...R,
      ...L,
      spin,
      tuck,
      shift,
      ...prop,
    ],
  ]
}
const idle = (t, spin = 0) => key(t, -0.022, 3, -13, 3, 0.137, rest, rest, drift, spin)
const prep = (t, twist = 9) => key(t, -0.083, 7, twist, 5, 0.195, ready, cradle, play, 0, 0, 0.03)
const open = (t, side = 1) =>
  key(
    t,
    -0.04,
    -7,
    -29 * side,
    -6 * side,
    0.214,
    wide,
    cradle,
    [-0.23, 1.348, 0.435, 0.06, -0.43, 0.4, 0.701, 0.095],
    0,
    0,
    -0.029,
  )
const down = (t, spin = 0) =>
  key(
    t,
    -0.264,
    38,
    27,
    -15,
    0.314,
    drop,
    wide,
    [-0.39, 0.92, 0.686, -0.94, -0.08, -0.48, 0.77, 0.025],
    spin,
    0,
    -0.069,
  )
const body = {
  a: [idle(0), prep(0.092, -13), prep(0.154, 7), open(0.315), idle(0.564)],
  b: [
    idle(0),
    prep(0.131, 16),
    prep(0.179, 5),
    key(
      0.334,
      -0.098,
      16,
      34,
      11,
      -0.208,
      sweep,
      wide,
      [0.193, 1.14, 0.515, -0.345, 0.357, -0.54, 0.69, 0.081],
    ),
    idle(0.602),
  ],
  c: [
    idle(0),
    prep(0.178, -11),
    prep(0.31, 14),
    key(0.405, -0.17, 21, 27, 8, 0.286, sweep, cradle),
    key(
      0.52,
      0.126,
      -16,
      -29,
      -6,
      0.086,
      wide,
      up,
      [-0.28, 1.57, 0.59, -0.181, -0.07, 0.18, 0.88, 0.07],
      0,
      0.53,
    ),
    open(0.712),
    idle(1.025),
  ],
  q: [
    idle(0),
    prep(0.134, -12),
    prep(0.23, 8),
    prep(0.35, 0),
    prep(0.496, -10),
    prep(0.583, 12),
    key(
      0.732,
      -0.132,
      12,
      46,
      9,
      0.274,
      sweep,
      trail,
      [0.266, 1.411, 0.552, 0.38, 0.625, -0.7, 0.735, 0.084],
      0,
      0,
      0.063,
    ),
    key(0.877, 0.027, -11, 31, 3, 0.184, up, wide, [0.343, 1.62, 0.512, 0.09, 0.44, -1.11, 0.718, 0.093]),
    key(
      1.098,
      -0.06,
      -4,
      -8,
      -7,
      0.156,
      ready,
      wide,
      [-0.166, 1.407, 0.49, -0.18, 0.05, -0.34, 0.68, 0.25],
    ),
    idle(1.36),
  ],
  e: [
    idle(0),
    prep(0.17, -14),
    prep(0.331, 1),
    prep(0.565, 11),
    prep(0.776, -4),
    prep(0.988, 12),
    key(1.079, -0.164, 17, -15, -9, 0.24, cradle, cradle),
    prep(1.236, 2),
    key(
      1.405,
      0.362,
      -23,
      9,
      6,
      0.073,
      up,
      up,
      [0.03, 2.27, 0.17, -0.38, 0.07, 0.12, 0.784, 0.12],
      0,
      0.83,
    ),
    key(1.549, -0.212, 28, -7, 5, 0.283, drop, drop, [-0.12, 1.04, 0.74, -0.62, 0.13, 0.08, 0.77, 0.069]),
    key(
      1.692,
      -0.168,
      24,
      -14,
      9,
      0.241,
      drop,
      wide,
      [-0.51, 0.853, 0.62, -0.63, 0.2, 0.42, 0.682, 0.16],
    ),
    idle(2.01),
  ],
  f: [
    idle(0),
    prep(0.17, 12),
    prep(0.395, -14),
    key(
      0.516,
      -0.219,
      19,
      -43,
      12,
      0.305,
      wide,
      sweep,
      [-0.48, 1.134, 0.525, -0.21, -0.39, 0.49, 0.734, 0.13],
    ),
    key(
      0.729,
      0.402,
      -12,
      -15,
      14,
      0.054,
      wide,
      up,
      [-0.81, 1.839, 0.22, -0.27, -0.37, 0.735, 0.72, 0.074],
      -82,
      0.78,
    ),
    key(
      1.05,
      0.781,
      -21,
      13,
      8,
      0.048,
      wide,
      wide,
      [-0.94, 2.283, 0.084, -0.33, -0.283, 1.1, 0.77, 0.065],
      -248,
      1.24,
    ),
    key(
      1.43,
      0.696,
      -12,
      24,
      -7,
      0.091,
      up,
      wide,
      [-0.361, 2.716, 0.425, -0.38, -0.214, 0.431, 0.81, 0.087],
      -366,
      0.89,
    ),
    key(
      1.659,
      0.813,
      -28,
      -26,
      11,
      0.036,
      up,
      up,
      [-0.2, 2.94, 0.17, -0.45, 0.247, 0.053, 0.94, 0.28],
      -398,
      0.62,
    ),
    down(1.889, -360),
    down(1.975, -360),
    open(2.204),
    idle(2.41, -360),
  ],
  r: [
    idle(0),
    prep(0.213, -7),
    prep(0.309, -9),
    prep(0.501, 2),
    prep(0.751, 12),
    prep(0.996, 5),
    key(1.179, -0.2, 21, -28, 5, 0.29, cradle, cradle, [-0.025, 1.17, 0.47, -0.43, 0, 0, 0.711, 0.49]),
    key(
      1.469,
      0.509,
      -17,
      -31,
      11,
      0.08,
      up,
      wide,
      [-0.473, 2.643, 0.194, -0.116, 0.198, 0.26, 0.881, 0.062],
      0,
      0.88,
    ),
    key(
      1.988,
      1.21,
      -18,
      11,
      -9,
      0.03,
      wide,
      up,
      [-0.31, 3.44, 0.396, -0.23, 0.27, -0.38, 0.96, 0.087],
      129,
      1.22,
    ),
    key(
      2.476,
      1.62,
      -12,
      28,
      -6,
      0.05,
      wide,
      wide,
      [-0.071, 3.998, 0.28, -0.41, 0.12, 0.026, 1.11, 0.101],
      336,
      0.86,
    ),
    key(2.936, 1.53, -19, -8, -2, 0.03, up, up, [0, 3.91, 0.26, -0.18, 0, 0, 1.03, 0.081], 360, 0.76),
    key(
      3.186,
      1.557,
      -24,
      -31,
      11,
      0.051,
      up,
      ready,
      [-0.3, 3.85, 0.28, -0.23, -0.63, 0.67, 0.897, 0.48],
      360,
      1.22,
    ),
    down(3.43, 360),
    down(3.637, 360),
    key(
      4.03,
      -0.103,
      9,
      22,
      -3,
      0.221,
      sweep,
      wide,
      [-0.61, 1.23, 0.47, -0.21, -0.08, 0.44, 0.694, 0.12],
      360,
    ),
    key(
      4.507,
      0.021,
      -11,
      -18,
      8,
      0.122,
      wide,
      ready,
      [-0.719, 1.481, 0.192, -0.09, -0.14, -0.245, 0.651, 0.176],
      360,
    ),
    idle(5.18, 360),
  ],
}
body.f.at(-2)[1][18] = -360
prepareCurves(body)
const hand = {}
for (const [id, m] of Object.entries(vesperMoves)) {
  if (!m.notes) continue
  const notes = m.notes,
    [first, start] = notes[0],
    [last, end] = notes.at(-1)
  const direction = start > end || id === 'a' ? -1 : 1
  hand[id] = [
    [first - 0.124, [start - direction * 1.48, 0.082, -0.145, 0]],
    [first - 0.032, [start - direction * 0.59, 0.107, -0.023, 0.965]],
    ...notes.map(([time, string], i) => [time, [string, 0.076 + 0.034 * cos(i * 2.14), 0, 1]]),
    [last + 0.041, [end + direction * 0.61, 0.045, -0.017, 1]],
    [last + 0.137, [end + direction * 1.68, -0.019, -0.133, 0]],
  ]
}
prepareCurves(hand)
export function vesperPose(a, t, p) {
  if (a) {
    sampleCurve(body[a.id], a.t, p)
    if (a.id === 'r') p[22] -= 0.121 * smooth(0.021, 0.208, a.t) * (1 - smooth(0.99, 1.25, a.t))
    if (a.travel < 0) {
      const hop = smooth(0.129, 0.305, a.t) * (1 - smooth(0.305, 0.539, a.t)) * Math.min(1, -a.travel)
      p[0] += 0.26 * hop
      p[19] += 0.52 * hop
      p[22] += 0.26 * hop
    }
  } else {
    p.set(body.a[0][1])
    p[0] += 0.012 * sin(t * 2.4)
    p[1] += 1.71 * cos(t * 2.4)
    p[9] += 0.145 * sin(t * 2.4)
    p[20] += 0.026 * sin(1.29 * t)
  }
}
// Single draw, seven swept gold strings. Endpoint coordinates come from the
// Meshy bridge and tuning bar. Pin both ends while harmonics propagate.
function strings(parent) {
  const n = 32,
    segments = 6
  const geo = surface(7 * (n + 1) - 1, segments, () => [0, 0, 0, new T.Color()])
  const indices = []
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < n; j++)
      for (let k = 0; k < segments; k++) {
        const v = (i * (n + 1) + j) * (segments + 1) + k,
          w = v + segments + 1
        indices.push(v, v + 1, w + 1, v, w + 1, w)
      }
  geo.setIndex(indices)
  const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  mesh.frustumCulled = false
  mesh.name = 'Vesper strings'
  parent.add(mesh)
  const pos = geo.attributes.position,
    color = geo.attributes.color
  pos.setUsage(T.DynamicDrawUsage)
  color.setUsage(T.DynamicDrawUsage)
  return (a, notes) => {
    for (let i = 0; i < 7; i++) {
      let age = 9
      if (a && notes) for (const [at, key] of notes) if (key === i && a.t >= at) age = a.t - at
      const energy = Math.exp(-age * 7.2)
      for (let j = 0; j <= n; j++) {
        const u = j / n,
          bend = sin(Math.PI * u) * energy,
          ripple = sin(age * (63 + i * 2.8)) * bend
        const x = (i - 3) * 0.065 + 0.024 * ripple + 0.005 * sin(u * TAU * 1.5 + age * 44) * bend
        const y = lerp(Math.abs(i - 3) === 2 ? -0.204 : -0.18, 0.34, u),
          z = -0.013 + 0.012 * bend * cos(age * 59)
        const r = 0.0049 + 0.003 * energy + 0.005 * (1 - smooth(0.02, 0.089, Math.min(u, 1 - u)))
        const bright = energy * (1.42 + 3.2 * Math.exp(-((u - age * 2.5) ** 2) * 97))
        for (let k = 0; k <= segments; k++) {
          const angle = (TAU * k) / segments,
            index = (i * (n + 1) + j) * (segments + 1) + k
          pos.setXYZ(index, x + r * cos(angle), y, z + r * sin(angle))
          const shade = 0.85 + 0.38 * Math.abs(sin(angle))
          color.setXYZ(index, shade * 1.9 + bright, shade * 0.97 + bright * 0.48, 0.4 + bright * 1.43)
        }
      }
    }
    color.needsUpdate = pos.needsUpdate = true
  }
}
// Two-link solve in the unspun frame. Measure the posed fingertip to account
// for the curl of the Meshy finger joints before positioning the wrist.
function plucker(nodes) {
  const upper = nodes.RightArm,
    lower = nodes.RightForeArm,
    wrist = nodes.RightHand,
    index = nodes.RightHandIndex4
  const lenA = lower.position.length() * 0.01,
    lenB = wrist.position.length() * 0.01
  const shoulder = new V(),
    tip = new V(),
    goal = new V(),
    elbow = new V(),
    dir = new V(),
    bend = new V(),
    x = new V(),
    y = new V(),
    z = new V()
  const q = new T.Quaternion(),
    local = q.clone(),
    frame = q.clone(),
    m = new T.Matrix4()
  const saved = [upper, lower, wrist].map((n) => n.quaternion.clone())
  function orient(bone, world) {
    bone.quaternion.copy(bone.parent.getWorldQuaternion(local).invert()).multiply(world)
    bone.updateWorldMatrix(false, false)
  }
  function aim(bone, vector) {
    orient(bone, q.setFromUnitVectors(bone.axis, vector.normalize()).multiply(bone.rest))
  }
  return (focus, track) => {
    const [key, height, depth, weight] = track
    if (weight <= 0) return
    saved[0].copy(upper.quaternion)
    saved[1].copy(lower.quaternion)
    saved[2].copy(wrist.quaternion)
    upper.getWorldPosition(shoulder)
    goal.set((key - 3) * 0.065, height, depth - 0.013).applyMatrix4(focus.matrix)
    x.set(-0.42 - (key - 3) * 0.072, -0.23, -1).normalize()
    y.crossVectors(z.set(0, 1, 0), x).normalize()
    z.crossVectors(x, y)
    frame.setFromRotationMatrix(m.makeBasis(x, y, z)).multiply(wrist.rest)
    orient(wrist, frame)
    index.getWorldPosition(tip)
    goal.sub(tip.sub(wrist.getWorldPosition(dir)))
    dir.subVectors(goal, shoulder)
    const d = clamp(dir.length(), 0.07, lenA + lenB - 0.0002),
      h = (lenA * lenA - lenB * lenB + d * d) / (2 * d)
    dir.normalize()
    bend.set(-0.94, -1, -0.22)
    bend.addScaledVector(dir, -bend.dot(dir)).normalize()
    elbow
      .copy(shoulder)
      .addScaledVector(dir, h)
      .addScaledVector(bend, Math.sqrt(Math.max(0, lenA * lenA - h * h)))
    aim(upper, x.subVectors(elbow, shoulder))
    aim(lower, x.subVectors(goal, elbow))
    orient(wrist, frame)
    upper.quaternion.slerp(saved[0], 1 - weight)
    lower.quaternion.slerp(saved[1], 1 - weight)
    wrist.quaternion.slerp(saved[2], 1 - weight)
  }
}
export function makeVesper(asset, ctrl, nodes) {
  const focus = asset.scene,
    style = paint(focus, 1.45)
  focus.name = 'Vesper'
  ctrl.add(focus)
  const vibrate = strings(focus),
    solve = plucker(nodes),
    track = new Float32Array(4)
  const point = new V(),
    target = new V(),
    rotation = new T.Quaternion(),
    angle = new T.Euler()
  let last = -1
  return {
    focus,
    point,
    pose(g, p, run, dt) {
      focus.visible = g.vesper
      if (!g.vesper) {
        last = -1
        return
      }
      const a = g.action?.id === 'dash' ? null : g.action
      const motion = run + (g.action?.id === 'dash' ? 1 : 0)
      const idle = !a
        ? 1
        : 1 - smooth(0, 0.125, a.t) + smooth(g.moves[a.id].length - 0.24, g.moves[a.id].length, a.t)
      target.set(
        p[21] - 0.066 * motion,
        p[22] + idle * (0.073 * sin(g.time * 2.18) + motion * 0.154),
        p[23] - 0.386 * motion,
      )
      rotation.setFromEuler(
        angle.set(
          p[24] + idle * (0.134 * sin(g.time * 1.83) - motion * 0.32),
          p[25] + idle * 0.34 * sin(g.time * 1.3),
          p[26] + idle * 0.159 * cos(g.time * 2.45),
        ),
      )
      const k = last < 0 || last > g.time ? 1 : 1 - Math.exp(-dt * (a ? 43 : 16))
      focus.position.lerp(target, k)
      focus.quaternion.slerp(rotation, k)
      focus.scale.setScalar(lerp(focus.scale.x, p[27], k))
      const notes = a && g.moves[a.id].notes
      if (a) {
        sampleCurve(hand[a.id], a.t, track)
        focus.updateMatrix()
        solve(focus, track)
      }
      vibrate(a, notes)
      style.rim.value = 0.088 + 0.234 * (1 - idle)
      style.flash.value =
        a?.id === 'r' ? 0.192 * smooth(0.246, 1.16, a.t) * (1 - smooth(3.343, 4.253, a.t)) : 0
      last = g.time
    },
    update() {
      if (focus.visible) point.set(0, 0.076, -0.013).applyMatrix4(focus.matrixWorld)
    },
  }
}
