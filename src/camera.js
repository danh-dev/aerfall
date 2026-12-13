import * as T from 'three'
import { V, sin, cos } from './mesh'
import { clamp, turn, lerp, smooth } from './combat'
export function director(camera) {
  let yaw = 0,
    pitch = 0.146,
    radius = 4.48,
    kick = 0,
    clock = 0,
    shake = 0,
    reduced = false
  const anchor = new V(),
    pivot = new V(),
    target = new V(),
    eye = new V(),
    path = new V(),
    look = new V()
  let first = true
  return {
    get yaw() {
      return yaw
    },
    reduce(v) {
      reduced = v
    },
    orbit(dx, dy) {
      yaw -= dx * 0.005
      pitch = clamp(pitch + dy * 0.004, -0.095, 1.12)
    },
    zoom(d) {
      radius = clamp(radius + d * 0.003, 2.98, 7)
    },
    impact(n) {
      shake = n
      kick = n
    },
    reset() {
      yaw = 0
      pitch = 0.146
      radius = 4.48
      first = true
    },
    update(g, dt, locked) {
      const { x, z, action: a } = g,
        id = a?.id,
        t = a?.t || 0,
        attack = a && id !== 'dash'
      clock += dt
      const portrait = camera.aspect < 1.1,
        slider = portrait ? 0.36 : 0.78
      const auto = locked || attack
      if (auto) pitch = lerp(pitch, 0.16, 1 - Math.exp(-dt * 4))
      if (auto)
        yaw = turn(
          yaw,
          Math.atan2(x, z) + (portrait ? 0.225 : Math.min(0.88, 1.65 / g.distance)),
          1 - Math.exp(-dt * (id === 'r' ? 8 : 4.5)),
        )
      let dx = sin(yaw),
        dz = cos(yaw)
      pivot.set(x, 0, z)
      if (first || pivot.distanceTo(anchor) > 8) {
        anchor.copy(pivot)
        first = false
      }
      anchor.lerp(pivot, 1 - Math.exp(-dt * (id === 'q' ? 16 : 11)))
      let r = radius + (portrait ? 1.65 : 0),
        offset = slider + 0.11
      if (auto) offset = slider
      const up =
        a?.sword && id === 'e'
          ? 0.75 * smooth(0, 0.4, t) * (1 - smooth(1.28, 1.85, t))
          : id === 'f'
            ? (a.sword ? 0.66 : 0.38) * Math.sin(t * 1.49)
            : 0
      let fov = portrait ? 51 : 43
      const wide = id === 'e' ? smooth(0, 0.53, t) * (1 - smooth(0.85, 1.33, t)) : 0
      fov += wide * 6
      if (a?.sword && (id === 'e' || id === 'f')) {
        const spread = smooth(0.05, 0.38, t) * (1 - smooth(1.52, id === 'e' ? 1.85 : 2.12, t))
        r += spread * 0.84
        fov += spread * 7
      }
      if (a?.tide && id !== 'dash') {
        const span =
          smooth(0.012, 0.36, t) * (1 - smooth(g.moves[id].cancel - 0.32, g.moves[id].cancel, t))
        r += span * (id === 'e' ? 1.32 : id === 'f' ? 0.94 : 0.54)
        fov += span * (id === 'e' ? 5 : 3)
        offset += span * 0.18
      }
      r += wide * 0.44
      // Retain one steady shoulder shot with enough headroom for the airborne pose.
      const steady =
        reduced && id === 'r'
          ? smooth(0.16, 1.15, t) *
            (1 - smooth(a.tide ? 3.4 : a.sword ? 2.95 : 2.1, a.tide ? 4.8 : a.sword ? 4.41 : 3.68, t))
          : 0
      r = lerp(r, portrait ? 8.5 : 7.5, steady)
      fov = lerp(fov, portrait ? 72 : 60, steady)
      offset *= 1 - steady
      target.copy(anchor)
      target.x += dz * offset - dx * 0.87
      target.y = 1.08 + up + steady * 2.18
      target.z -= dx * offset + dz * 0.87
      eye.copy(target)
      eye.x += dx * cos(pitch) * (r + 0.87)
      eye.y += sin(pitch) * (r + 0.87)
      eye.z += dz * cos(pitch) * (r + 0.87)
      eye.y = Math.max(0.33, eye.y)
      // Keep the channel visible in profile instead of aiming along the jet.
      if (a?.tide && id === 'f' && !reduced) {
        const w = smooth(0.025, 0.55, t) * (1 - smooth(1.61, 2.024, t))
        const az = a.dir + Math.PI + (portrait ? 0.57 : 1.1) + 0.13 * sin(2.8 * t)
        const near = Math.min(3.32, g.distance * 0.489)
        look.set(x + sin(a.dir) * near, 1.23, z + cos(a.dir) * near)
        const dist = (portrait ? 8.33 : 5.38) + Math.max(0, g.distance - 5) * 0.66
        path.set(look.x + sin(az) * dist, 2.14 + 0.6 * cos(t * 2.2), look.z + cos(az) * dist)
        eye.lerp(path, w)
        target.lerp(look, w)
        fov = lerp(fov, portrait ? 61 : 44, w)
      }
      let roll = 0
      if (id === 'r' && !reduced) {
        const f = a.tide
            ? 1 - smooth(3.99, 4.96, t)
            : a.sword
              ? 1 - smooth(3.39, 4.48, t)
              : 1 - smooth(3.0, 3.85, t),
          angle = a.dir
        function local(at, side, height, front) {
          at.set(
            x + cos(angle) * side + sin(angle) * front,
            height,
            z - sin(angle) * side + cos(angle) * front,
          )
        }
        if (t < 0.16) {
          path.copy(eye).lerp(target, 0.25 * smooth(0, 0.16, t))
          look.copy(target)
          look.y += 0.08
        } else if (a.tide) {
          if (t < 0.925) {
            const u = smooth(0.12, 0.97, t)
            local(
              path,
              -0.63 + 1.01 * u,
              1.35 + 0.14 * u,
              Math.min(g.distance * 0.49 + 0.23, 1.71 - 0.29 * u),
            )
            local(look, -0.174, 1.441 + 0.035 * u, 0.076)
            roll = -0.082 + 0.176 * u
            fov = lerp(g.distance < 1.92 ? 58 : 46, portrait ? 65 : g.distance < 1.92 ? 52 : 37, u)
          } else if (t < 2.864) {
            const u = smooth(0.885, 2.99, t)
            const lift = smooth(1.32, 2.3, t)
            const d = Math.min(g.distance, 3.8)
            local(path, -3.13 + 5.78 * u, 0.46 + 1.91 * u, d - 7.58 - 2.28 * lift - (portrait ? 4.5 : 0))
            local(look, 0.43 - 0.76 * u, 1.99 + 2.05 * lift, d + 0.13)
            fov = portrait ? 74 : 56 + 3 * lift
            roll = 0.092 - 0.15 * u
          } else {
            const dive = smooth(2.82, 3.24, t),
              crane = smooth(3.17, 4.39, t)
            local(
              path,
              3.98 - 5.49 * crane,
              2.02 + 5.12 * crane + 2.2 * dive,
              g.distance - 8.37 - 2.34 * crane - 1.42 * dive - (portrait ? 4.2 : 0),
            )
            local(look, 0, 4.06 - 1.93 * dive - 0.48 * crane, g.distance)
            roll = -0.085 + 0.132 * crane
            fov = lerp(fov, portrait ? 78 : 53 + 10 * dive, f)
          }
        } else if (a.sword) {
          if (t < 0.916) {
            const u = smooth(0.056, 0.958, t)
            local(
              path,
              -0.14 + 0.55 * u,
              1.29 + 0.14 * u,
              Math.min(1.6 - u * 0.24, g.distance * 0.49 + 0.22),
            )
            local(look, -0.14, 1.37 + u * 0.04, 0.06)
            roll = 0.13 - 0.21 * u
            fov = lerp(49, portrait ? 58 : g.distance < 1.74 ? 54 : 34, u)
          } else if (t < 1.833) {
            const u = smooth(0.875, 1.87, t)
            local(path, -2.36 + 3.96 * u, 0.48 + 0.42 * u, -3.74 - u * 1.51 - (portrait ? 1.6 : 0))
            local(look, 0, 3.15 + u * 0.71, Math.min(g.distance, 3.65))
            fov = portrait ? 74 : 57 + u * 4
            roll = 0.102 - 0.15 * u
          } else {
            const pull = smooth(1.82, 2.635, t),
              crane = smooth(2.783, 3.88, t)
            local(
              path,
              3.25 - 6.09 * pull + 1.79 * crane,
              1.18 + 0.85 * pull + 3.86 * crane,
              -3.57 - 1.64 * pull - 2.9 * crane - (portrait ? 1.59 : 0),
            )
            local(look, 0, 1.46 + 1.74 * pull - 1.89 * crane, Math.min(g.distance, 3.42))
            fov = lerp(fov, 54 + 12 * pull + (portrait ? 15 : 0), f)
            roll = 0.082 - 0.14 * pull + 0.082 * crane
          }
        } else if (t < 0.93) {
          let u = smooth(0.04, 0.94, t)
          local(
            path,
            1.05 - u * 1.76,
            1.38 - 0.18 * u,
            Math.min(g.distance * 0.46 + 0.18, 1.68 - 0.48 * u),
          )
          local(look, 0, 1.29 + smooth(0.57, 0.95, t) * 0.46, 0)
          roll = -0.105 + 0.18 * u
          fov = lerp(fov, g.distance < 1.65 ? 42 : 37, f)
        } else {
          let u = smooth(0.93, 2.18, t),
            p = smooth(1.88, 2.28, t)
          const side = lerp(-4.7, 3.65, u),
            back = lerp(3.65, 6.47, u)
          local(path, side, 1.14 + 2.9 * u, -back - 1.38 - (portrait ? 2.5 : 0))
          local(look, 0, 3.52 + 0.86 * u - 2.78 * p, Math.min(g.distance * (0.15 + p * 0.62), 6.25))
          if (t > 2.3) {
            let j = smooth(2.3, 3.42, t)
            local(path, 3.65 - j * 3.88, 4.04 + j * 1.85, -6.47 + j * 1.1)
          }
          roll = 0.086 * Math.cos(u * 3.14)
          fov = lerp(fov, 60 + 2 * p + (portrait ? 15 : 0), f)
        }
        eye.lerp(path, f)
        target.lerp(look, f)
        roll *= f
      }
      // Keep the cutaway within the garden, with a high crane shot when the player is near a wall.
      if (id === 'r' && !reduced) {
        let distance = Math.hypot(eye.x, eye.z),
          u = smooth(9.3, 13, distance) * smooth(1.35, 1.65, t) * (1 - smooth(3.2, 3.79, t))
        if (u > 0) {
          eye.y += u * (1.6 + Math.max(0, g.distance - 6) * 0.9)
          eye.x = lerp(eye.x, (eye.x * 8.68) / distance, u)
          eye.z = lerp(eye.z, (eye.z * 8.68) / distance, u)
        }
      }
      if (!reduced) {
        if (id === 'q') fov += 8 * smooth(0.13, 0.29, t) * (1 - smooth(0.4, 0.94, t))
        eye.x += shake * sin(clock * 109) * 0.099
        eye.y += shake * cos(clock * 132) * 0.087
        fov += kick * 4.0
        roll += shake * 0.014 * sin(clock * 82)
      }
      kick *= Math.exp(-dt * 12)
      shake *= Math.exp(-dt * 14)
      camera.fov = fov
      camera.position.copy(eye)
      camera.lookAt(target)
      camera.rotateZ(roll)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
    },
  }
}
