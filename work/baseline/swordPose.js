import * as T from 'three'
import { V, paint, cos, sin } from './mesh'
import { smooth, lerp, clamp } from './combat'
// Body curves use the same solver as the base kit. The last three channels
// are the prop socket direction in the character's spinning reference frame.
const loose = [-0.46, -0.85, -0.12, -0.23, -0.94, 0.36],
  balance = [-0.85, -0.17, -0.37, -0.67, 0.13, -0.74],
  salute = [-0.24, -0.55, 0.57, 0.05, 0.76, 0.54],
  ward = [-0.4, -0.53, 0.53, 0.28, 0.74, 0.49],
  cock = [-0.94, 0.22, -0.32, -0.43, 0.66, 0.6],
  reach = [-0.34, -0.21, 0.84, 0.48, 0.26, 0.83],
  across = [0.34, -0.17, 0.84, 0.93, 0.05, 0.39],
  extend = [-0.81, -0.2, 0.43, -0.92, -0.1, 0.34],
  high = [-0.6, 0.81, 0.09, 0.28, 0.93, 0.35],
  low = [-0.51, -0.68, 0.6, 0.05, -0.83, 0.56],
  open = [-0.95, 0.24, 0.25, -0.53, 0.57, 0.69]
function key(t, y, p, yaw, bank, step, width, R, L, az, alt, roll, spin = 0, fold = 0, shift = 0) {
  return [t, [y, p, yaw, bank, step, width, ...R, ...L, spin, fold, shift, az, alt, roll]]
}
const rest = (t, spin = 0) =>
  key(
    t,
    -0.03,
    4,
    -18,
    2,
    0.16,
    0.185,
    [-0.54, -0.82, -0.09, -0.48, -0.79, 0.38],
    loose,
    -117,
    -31,
    49,
    spin,
  )
const coil = (t) => key(t, -0.155, 20, -49, 12, 0.32, 0.275, cock, ward, -122, 30, 22, 0, 0, 0.086)
const cleave = (t) => key(t, -0.17, 25, 21, -15, 0.36, 0.25, reach, balance, -4, -2, 67, 0, 0, -0.07)
const recoil = (t) => key(t, -0.1, 16, 39, -10, 0.31, 0.26, across, balance, 96, -21, 50, 0, 0, -0.07)
const reverse = (t) => key(t, -0.17, 21, 48, -6, -0.26, 0.27, across, open, 113, -18, 65, 0, 0, -0.1)
const rise = (t) => key(t, -0.08, -10, -33, 14, -0.25, 0.24, extend, ward, -94, 35, 26)
const kneel = (t, spin = 0) => key(t, -0.29, 43, 16, -9, 0.37, 0.31, low, balance, -24, -17, -8, spin)
const cast = (t) =>
  key(t, -0.06, 6, -16, -6, 0.19, 0.2, [-0.63, -0.67, 0.31, 0.12, 0.16, 0.85], salute, -49, 75, -21)
export const poses = {
  idle: [rest(0)],
  a: [
    rest(0),
    coil(0.11),
    cleave(0.227),
    recoil(0.322),
    key(0.413, -0.08, 10, 24, -4, 0.2, 0.23, reach, loose, 42, -29, 15),
    rest(0.55),
  ],
  b: [
    recoil(0),
    reverse(0.115),
    key(0.249, -0.105, 9, -2, 12, -0.28, 0.27, reach, open, 3, 8, 56),
    rise(0.36),
    rest(0.59),
  ],
  c: [
    rise(0),
    key(0.16, -0.23, 33, -39, 17, 0.24, 0.3, extend, ward, -133, 3, 46),
    key(0.31, 0.195, -16, -9, 24, 0, 0.19, extend, open, -87, 28, 60, -154, 0.74),
    key(0.46, 0.03, 19, 22, -10, 0.18, 0.24, reach, balance, -6, 1, 40, -356, 0.25),
    kneel(0.565, -360),
    key(0.69, -0.18, 29, 18, 4, 0.25, 0.25, extend, balance, -91, -23, -9, -360),
    rest(0.91, -360),
  ],
  q: [
    rest(0),
    key(0.143, -0.25, 32, 37, -13, -0.27, 0.29, across, ward, 127, -23, 33),
    key(0.261, -0.08, 45, 22, -12, -0.14, 0.24, across, balance, 85, -22, 42, 0, 0.55),
    key(0.34, -0.12, 15, -6, 15, -0.33, 0.24, reach, balance, 8, 13, 53),
    rise(0.437),
    key(0.544, 0.125, -18, -41, 19, 0, 0.18, cock, open, -118, 53, 22, 0, 0.66),
    cleave(0.685),
    recoil(0.791),
    key(0.93, -0.09, 14, 24, -6, 0.28, 0.26, reach, balance, 21, -26, -2),
    rest(1.13),
  ],
  e: [
    rest(0),
    cast(0.198),
    key(0.381, -0.145, 14, -32, 4, 0.25, 0.28, [-0.9, -0.31, 0.12, 0.54, 0.47, 0.84], ward, -8, 87, 0),
    key(0.58, 0.086, -19, -24, -15, 0.12, 0.2, high, open, -28, 71, 5, 0, 0.16),
    key(0.864, 0.16, -17, 8, 9, 0, 0.16, high, extend, 20, 69, -14, 0, 0.33),
    key(1.21, 0.19, -22, -16, 10, 0, 0.15, high, ward, -11, 103, 16, 0, 0.54),
    key(1.34, 0.16, -25, -21, 11, 0, 0.16, high, ward, -18, 137, 25, 0, 0.54),
    kneel(1.49),
    key(1.62, -0.195, 33, 11, -5, 0.28, 0.3, extend, balance, -80, -15, 0),
    rest(1.85),
  ],
  f: [
    rest(0),
    key(0.19, -0.28, 31, -51, 17, 0.28, 0.29, extend, ward, -136, -23, 20),
    key(0.43, -0.09, 10, 0, -11, 0.26, 0.23, extend, open, -78, 2, 59, 82),
    key(0.767, 0.45, -13, -19, 18, 0, 0.16, extend, balance, -84, 9, 56, 445, 0.9),
    key(1.102, 0.91, -19, -6, 21, 0, 0.17, extend, open, -80, 16, 63, 801, 1.08),
    key(1.291, 1.07, -28, -29, -10, 0, 0.12, high, ward, -32, 109, 14, 1040, 1.19),
    key(1.41, 0.74, 8, -7, -8, 0.14, 0.16, high, balance, -6, 68, -21, 1080, 0.62),
    kneel(1.536, 1080),
    kneel(1.68, 1080),
    key(1.87, -0.097, 19, -29, 7, 0.26, 0.25, extend, ward, -108, 5, 16, 1080),
    rest(2.12, 1080),
  ],
  r: [
    rest(0),
    cast(0.28),
    key(
      0.68,
      -0.125,
      13,
      -10,
      7,
      0.22,
      0.24,
      [-0.48, -0.58, 0.38, 0.05, 0.34, 0.71],
      salute,
      -43,
      76,
      -28,
    ),
    key(
      0.913,
      -0.18,
      19,
      -27,
      9,
      0.25,
      0.27,
      [-0.62, -0.45, 0.41, -0.1, 0.47, 0.81],
      salute,
      -41,
      74,
      -9,
    ),
    key(1.28, 0.39, -18, -31, 6, 0, 0.16, high, extend, -29, 88, -7, 0, 0.9),
    key(1.65, 0.83, -21, -22, 11, 0, 0.14, high, open, -68, 73, 14, 0, 0.69),
    key(1.81, 0.89, -11, -38, 19, 0, 0.18, cock, ward, -117, 41, 30, 0, 0.91),
    key(1.94, 0.53, 14, 12, -19, 0.08, 0.22, reach, balance, -6, 1, 42, 0, 0.74),
    key(2.065, 0.31, 23, 45, -11, 0.07, 0.23, across, open, 126, -26, 34, 0, 0.65),
    key(2.22, 0.46, 8, -12, 10, -0.18, 0.21, reach, open, 4, 14, 57, 0, 0.86),
    key(2.38, 0.63, -17, -29, 13, 0, 0.15, extend, ward, -93, 26, 28, 0, 1),
    key(2.583, 0.89, -21, -29, 9, 0, 0.12, high, open, -16, 123, 19, 0, 1.16),
    key(2.691, 0.84, -7, -16, 7, 0, 0.17, high, balance, -8, 88, 13, 0, 0.81),
    kneel(2.837),
    kneel(3.15),
    key(3.47, -0.16, 26, 12, -4, 0.32, 0.29, low, balance, -50, -21, 21),
    key(3.84, -0.025, -4, -26, 9, 0.25, 0.23, extend, loose, -103, 6, 18),
    rest(4.48),
  ],
}
// Meshy assigned a single hand bone. Wrap the glove once in bind space and
// interpolate it as a morph, preserving the original mesh for the other kit.
function glove(skin) {
  const geo = skin.geometry,
    p = geo.attributes.position,
    morph = p.clone()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    if (x > -0.617 || Math.abs(y - 1.387) > 0.081) continue
    const a = clamp((-0.62 - x) / 0.037, 0, 3.76),
      r = 0.038 + y - 1.384
    morph.setXYZ(i, -0.62 - r * sin(a), 1.346 + r * cos(a), z)
  }
  geo.morphAttributes.position = [morph]
  skin.updateMorphTargets()
  return skin.morphTargetInfluences
}
const rad = Math.PI / 180
export function makeSword(asset, skin, nodes) {
  const grip = nodes.RightHand,
    weight = glove(skin)
  const sword = asset.scene.getObjectByProperty('isMesh', true)
  const geo = sword.geometry
  // Centre Nightbloom at the palm and scale uniformly along the long axis.
  geo.translate(0, 0.308, 0)
  geo.scale(1.23, 1.54, 1.4)
  geo.computeBoundingSphere()
  const style = paint(sword, 1.46)
  const socket = new T.Group()
  socket.name = 'NightbloomSocket'
  socket.scale.setScalar(100)
  socket.quaternion.copy(grip.rest).invert()
  socket.position.set(-7.4, -3.92, 0.7).applyQuaternion(socket.quaternion)
  grip.add(socket)
  socket.add(sword)
  sword.name = 'Nightbloom'
  sword.castShadow = true
  sword.frustumCulled = false
  const axis = new V(),
    across = new V(),
    out = new V(),
    matrix = new T.Matrix4(),
    q = new T.Quaternion(),
    last = new T.Quaternion(),
    target = new T.Quaternion(),
    offset = new T.Quaternion()
  const point = new V(),
    tip = new V(),
    heel = new V(),
    face = new V()
  const spin = new T.Euler()
  const longitudinal = new V(0, 1, 0)
  let visible = false,
    lastAction,
    blend = 0
  const source = new T.Quaternion()
  return {
    sword,
    tip,
    heel,
    point,
    face,
    pose(g, p, amount, dt) {
      socket.visible = g.sword
      weight[0] = g.sword ? 1 : 0
      if (!g.sword) {
        visible = false
        return
      }
      const a = g.action
      const running = amount * (0.92 + 0.08 * sin(g.gait.phase * 6.28))
      const az = rad * lerp(p[21], -143, running),
        el = rad * lerp(p[22], -19, running)
      target
        .setFromEuler(spin.set(Math.PI / 2 - el, az, 0, 'YXZ'))
        .multiply(offset.setFromAxisAngle(longitudinal, rad * lerp(p[23], 48, running)))
      if (lastAction !== a) {
        lastAction = a
        source.copy(last)
        blend = visible ? 0.097 : 0
      }
      if (blend > 0) {
        blend = Math.max(0, blend - dt)
        target.slerp(source, smooth(0, 0.097, blend))
      }
      if (visible && dt > 0) last.slerp(target, 1 - Math.exp(-dt * 67))
      else if (!visible) last.copy(target)
      visible = true
      axis.copy(longitudinal).applyQuaternion(last)
      // Aim the wrist from the elbow and project onto the plane of the palm.
      grip.getWorldPosition(point)
      nodes.RightForeArm.getWorldPosition(across).sub(point).normalize()
      out.crossVectors(axis, across)
      if (out.lengthSq() < 0.0001) out.set(0, 1, 0)
      out.normalize()
      across.crossVectors(out, axis).normalize()
      matrix.makeBasis(across, out, axis)
      q.setFromRotationMatrix(matrix)
      grip.parent.getWorldQuaternion(offset).invert()
      grip.quaternion.copy(offset).multiply(q).multiply(grip.rest)
      sword.quaternion.copy(q).invert().multiply(last)
      style.rim.value = a?.id === 'r' ? 1.35 : 0.23
      style.flash.value =
        a?.id === 'r' ? 0.44 * smooth(0.51, 1.35, a.t) * (1 - smooth(2.84, 3.66, a.t)) : 0
    },
    update() {
      if (!socket.visible) return
      sword.getWorldPosition(point)
      heel.set(0, 0.14, 0).applyMatrix4(sword.matrixWorld)
      tip.set(0, 1.207, 0).applyMatrix4(sword.matrixWorld)
      face.set(0, 0, 1).transformDirection(sword.matrixWorld)
    },
  }
}
