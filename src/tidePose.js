import { paint, V, sin, cos } from './mesh'
import { smooth, lerp } from './combat'
import { prepareCurves, sampleCurve } from './curves'

// The two arm direction pairs are mirrored by the body solver. The extra
// channels choreograph the floating focus relative to the player's heading.
const rest = [-0.36, -0.91, -0.11, -0.3, -0.91, 0.29],
  cradle = [-0.61, -0.63, 0.15, 0.07, 0.49, 0.89],
  back = [-0.87, 0.14, -0.5, -0.63, 0.51, 0.26],
  reach = [-0.26, -0.1, 0.96, 0.27, 0.23, 0.97],
  wing = [-0.98, 0.09, 0.14, -0.89, 0.39, 0.16],
  high = [-0.64, 0.68, 0.3, -0.08, 0.93, 0.39],
  guard = [-0.42, -0.47, 0.59, 0.47, 0.61, 0.52],
  low = [-0.76, -0.52, 0.23, -0.49, -0.42, 0.8],
  sweep = [0.21, -0.29, 0.94, 0.86, 0.22, 0.46],
  clasp = [-0.39, -0.43, 0.66, 0.77, 0.58, 0.38],
  down = [-0.34, -0.65, 0.59, 0.3, -0.67, 0.69]
const idle = [-0.72, 1.34, -0.16, -0.12, -0.26, 0, 0.68, 0.19]
function key(t, h, pitch, twist, lean, stride, r, l, focus = idle, spin = 0, fold = 0, shift = 0) {
  return [
    t,
    [
      h,
      pitch,
      twist,
      lean,
      stride,
      0.185 + Math.max(0, -h) * 0.35,
      ...r,
      ...l,
      spin,
      fold,
      shift,
      ...focus,
    ],
  ]
}
const ready = (t, spin = 0) => key(t, -0.024, 1, -13, 2, 0.12, cradle, rest, idle, spin)
const push = (t) =>
  key(
    t,
    -0.119,
    20,
    27,
    -12,
    0.32,
    reach,
    back,
    [-0.32, 1.29, 0.94, 0.1, 0.18, 2, 0.53, 0.033],
    0,
    0,
    -0.087,
  )
const arc = (t) =>
  key(
    t,
    -0.089,
    10,
    -26,
    11,
    -0.22,
    wing,
    reach,
    [0.34, 1.47, 0.78, -0.14, -0.22, 4.4, 0.57, 0.025],
    0,
    0,
    0.07,
  )
const sink = (t, spin = 0) =>
  key(
    t,
    -0.25,
    40,
    21,
    -11,
    0.33,
    down,
    wing,
    [-0.64, 0.69, 0.61, -0.78, 0.29, 5.5, 0.72, 0.12],
    spin,
    0,
    -0.085,
  )
const gather = (t, h = 0) =>
  key(t, h, 5, 0, 0, 0.12, clasp, clasp, [0, 1.48 + h, 0.66, 0.05, 0, 0.3, 0.43, 0.35])
const tracks = {
  a: [
    ready(0),
    key(0.099, -0.116, 12, -42, 11, 0.24, back, guard, [-0.85, 1.4, 0.24, -0.13, -0.19, 0.3, 0.58, 0.42]),
    push(0.229),
    key(0.346, -0.095, 14, 37, -6, 0.28, sweep, low, [-0.07, 1.29, 0.83, 0.14, 0.42, 2.81, 0.59, 0.04]),
    ready(0.56),
  ],
  b: [
    push(0),
    key(0.094, -0.16, 23, 43, -9, 0.31, sweep, back, [0.53, 1.03, 0.48, 0.31, 0.38, 2.76, 0.68, 0.35]),
    arc(0.267),
    key(0.387, -0.052, 5, -38, 11, -0.15, wing, sweep, [0.02, 1.66, 0.74, -0.24, -0.16, 5.5, 0.64, 0.09]),
    ready(0.61),
  ],
  c: [
    arc(0),
    key(0.164, -0.245, 26, -52, 16, 0.29, low, clasp, [-0.66, 1.11, 0.51, -0.55, -0.68, 0.7, 0.57, 0.49]),
    key(
      0.347,
      0.21,
      -16,
      -16,
      23,
      0.04,
      high,
      wing,
      [-0.46, 2.15, 0.3, -0.24, -0.56, 2.8, 0.87, 0.1],
      -223,
      0.61,
    ),
    key(
      0.484,
      0.074,
      20,
      24,
      -16,
      0.15,
      reach,
      sweep,
      [-0.12, 1.64, 0.81, 0.11, 0.13, 4.1, 0.85, 0.02],
      -360,
      0.32,
    ),
    sink(0.629, -360),
    ready(0.97, -360),
  ],
  q: [
    ready(0),
    key(
      0.18,
      -0.19,
      25,
      -51,
      15,
      0.28,
      back,
      guard,
      [-0.79, 1.52, 0.35, -0.42, -0.58, -0.51, 0.81, 0.48],
    ),
    push(0.357),
    key(0.486, -0.127, 16, 49, -10, 0.32, sweep, back, [0.7, 1.54, 0.26, -0.07, 0.48, 3.47, 0.76, 0.31]),
    arc(0.659),
    key(
      0.834,
      0.065,
      -14,
      -35,
      15,
      -0.1,
      wing,
      high,
      [-0.29, 1.94, 0.66, -0.55, -0.2, 5.68, 0.72, 0.026],
      0,
      0.15,
    ),
    key(1.02, -0.124, 17, -18, 5, 0.24, low, guard, [-0.82, 1.26, 0.29, -0.17, -0.41, 6.1, 0.66, 0.22]),
    ready(1.27),
  ],
  e: [
    ready(0),
    gather(0.21, -0.15),
    key(0.423, 0.072, -9, -45, 15, 0.18, high, low, [-0.9, 1.86, 0.38, -0.35, -0.5, 1.27, 0.67, 0.06]),
    push(0.603),
    key(
      0.789,
      0.15,
      -15,
      39,
      -11,
      -0.03,
      back,
      high,
      [0.94, 1.92, 0.27, -0.26, 0.3, 3.41, 0.73, 0.06],
      0,
      0.28,
    ),
    arc(0.949),
    key(
      1.134,
      0.22,
      -20,
      -5,
      1,
      0.03,
      high,
      high,
      [0, 2.43, 0.26, -0.85, 0.04, 4.71, 1.04, 0.19],
      0,
      0.52,
    ),
    sink(1.347),
    key(1.51, -0.19, 25, 16, -6, 0.31, low, wing, [-0.87, 1.18, 0.37, -0.51, -0.19, 6.13, 0.77, 0.12]),
    ready(1.89),
  ],
  f: [
    ready(0),
    gather(0.17, -0.14),
    key(0.337, -0.21, 21, -27, 7, 0.3, guard, clasp, [-0.32, 1.25, 0.66, -0.1, -0.24, 0.85, 0.76, 0.53]),
    key(0.5, -0.109, 18, 7, -4, 0.35, reach, reach, [0, 1.32, 1.02, 0, 0, 1.71, 1.13, 0.03]),
    key(0.664, -0.184, 2, -9, 5, 0.36, cradle, reach, [0, 1.29, 0.82, 0.04, 0.05, 2.82, 1.23, 0.18]),
    key(1.35, -0.141, 13, 11, -5, 0.34, reach, reach, [0, 1.36, 0.99, -0.01, -0.03, 9.7, 1.06, 0.04]),
    key(1.55, -0.189, 6, 0, 0, 0.32, guard, guard, [0, 1.34, 0.71, 0, 0, 11.84, 0.74, 0.47]),
    key(1.69, -0.141, 26, 9, -5, 0.39, reach, reach, [0, 1.23, 1.1, 0, 0, 13.8, 1.51, 0.02]),
    key(
      1.884,
      -0.194,
      -13,
      -19,
      8,
      0.3,
      wing,
      cradle,
      [-0.55, 1.58, 0.66, -0.29, -0.84, 16.27, 0.76, 0.06],
    ),
    ready(2.25),
  ],
  r: [
    ready(0),
    key(0.24, -0.075, 6, -6, 2, 0.15, cradle, guard, [-0.56, 1.32, 0.38, -0.19, -0.31, 0.18, 0.57, 0.39]),
    key(0.702, -0.04, 2, 7, -4, 0.14, guard, cradle, [-0.44, 1.47, 0.42, 0.07, 0.12, 1.66, 0.53, 0.12]),
    key(0.939, -0.207, 28, -32, 12, 0.27, low, clasp, [-0.54, 1.21, 0.72, -0.72, -0.24, 2.4, 0.77, 0.52]),
    key(
      1.41,
      0.72,
      -26,
      10,
      -7,
      0.05,
      high,
      wing,
      [-0.71, 2.91, 0.38, -0.46, 0.15, 6, 1.03, 0.035],
      0,
      0.98,
    ),
    key(
      1.849,
      1.13,
      -12,
      -20,
      10,
      0,
      wing,
      high,
      [0.82, 3.02, 0.36, -0.42, 0.08, 7.52, 0.74, 0.16],
      -171,
      1.15,
    ),
    key(
      2.297,
      1.46,
      -16,
      14,
      -19,
      0,
      high,
      wing,
      [-0.71, 3.59, 0.42, -0.2, -0.18, 9.72, 1.07, 0.04],
      -360,
      0.88,
    ),
    key(
      2.677,
      1.63,
      -22,
      0,
      -2,
      0.05,
      high,
      high,
      [0, 4.02, 0.31, -0.69, 0, 12.68, 1.45, 0.17],
      -360,
      0.74,
    ),
    key(
      2.908,
      1.47,
      4,
      -34,
      13,
      0,
      back,
      guard,
      [-0.7, 3.37, 0.46, -0.11, 0.14, 13.13, 0.89, 0.57],
      -360,
      1.28,
    ),
    key(
      3.148,
      0.08,
      39,
      24,
      -18,
      0.26,
      down,
      wing,
      [-0.34, 1.1, 0.74, -0.99, 0.14, 15.9, 1.1, 0.032],
      -360,
      0.19,
    ),
    sink(3.239, -360),
    sink(3.503, -360),
    key(
      3.975,
      -0.14,
      16,
      31,
      -7,
      0.3,
      low,
      wing,
      [-0.94, 1.06, 0.53, -0.32, 0.24, 6.21, 0.84, 0.11],
      -360,
    ),
    key(
      4.41,
      0.015,
      -7,
      -28,
      6,
      0.14,
      wing,
      rest,
      [-1.02, 1.68, 0.04, -0.32, -0.42, 7.24, 0.7, 0.13],
      -360,
    ),
    ready(4.96, -360),
  ],
}
// Each turn finishes at the equivalent angle closest to the last key.
for (const track of Object.values(tracks)) {
  if (track === tracks.r) for (const [t, p] of track) if (t > 3.2 && t < 4.9) p[26] += Math.PI * 4
  const last = track.at(-1)[1]
  last[26] = Math.round(track.at(-2)[1][26] / (2 * Math.PI)) * 2 * Math.PI
}
prepareCurves(tracks)
export function tidePose(a, t, p) {
  if (a) {
    sampleCurve(tracks[a.id], a.t, p)
    if (a.travel < 0) {
      const lift = smooth(0.062, 0.205, a.t) * (1 - smooth(0.205, 0.374, a.t)) * Math.min(1, -a.travel)
      p[0] += 0.367 * lift
      p[19] += 0.56 * lift
      p[22] += 0.32 * lift
    }
    return
  }
  p.set(tracks.a[0][1])
  p[0] += 0.012 * sin(2.48 * t)
  p[1] += 1.83 * cos(2.48 * t)
  p[10] += 0.15 * sin(2.48 * t - 0.32)
  p[16] += 0.063 * cos(2.48 * t)
  p[20] = 0.034 * sin(1.24 * t)
}
export function makeTideglass(asset, obj, nodes) {
  const focus = asset.scene,
    style = paint(focus, 1.4)
  obj.add(focus)
  const point = new V(),
    hand = new V(),
    target = new V()
  let prev = -1,
    ready = false
  function update(g, dt, p, run) {
    focus.visible = g.tide
    if (!g.tide) {
      ready = false
      return
    }
    const a = g.action,
      t = g.time,
      idleMotion = !a || a.id === 'dash',
      dash = a?.id === 'dash' ? 1 : 0
    const weight = idleMotion
      ? 1
      : 1 - smooth(0, 0.16, a.t) + smooth(g.moves[a.id].length - 0.29, g.moves[a.id].length, a.t)
    const d = run + dash
    target.set(p[21] - 0.095 * d, p[22] + weight * (0.076 * sin(t * 2.69) + 0.154 * d), p[23] - 0.47 * d)
    if (!idleMotion) {
      nodes.RightHand.getWorldPosition(hand)
      obj.worldToLocal(hand)
      const nearHand =
        a.id === 'r' ? 0.113 + 0.107 * (1 - smooth(0.78, 0.94, a.t)) : a.id === 'f' ? 0 : 0.113
      target.lerp(hand, nearHand * (1 - weight))
    }
    const prime = !ready || t < prev
    const s = prime ? 1 : 1 - Math.exp(-dt * (idleMotion ? 16 : 35))
    focus.position.lerp(target, s)
    const r = focus.rotation
    r.x = lerp(r.x, p[24] + weight * (0.14 * sin(t * 1.93) - 0.18 * d), s)
    // Turn the enamel face to the lens for the close-up.
    const turn = a?.id === 'r' ? smooth(0, 0.16, a.t) * (1 - smooth(0.93, 1.24, a.t)) : 0
    r.y = lerp(r.y, Math.PI * (1 - turn) + p[25] + weight * 0.38 * sin(t * 1.5), s)
    const angle = p[26] + weight * 0.24 * sin(t * 1.28)
    r.z += Math.atan2(sin(angle - r.z), cos(angle - r.z)) * s
    focus.scale.setScalar(lerp(focus.scale.x, p[27], s))
    focus.getWorldPosition(point)
    style.rim.value = 0.095 + 0.52 * (1 - weight)
    style.flash.value = 0.052 * (1 - weight)
    prev = t
    ready = true
  }
  return { focus, point, update }
}
