import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { surface, V, TAU, sin, cos } from './mesh'
import { clamp, smooth } from './combat'

// All parts share a longitudinal coordinate. Nose = 0, fork tips = -1.5.
// Color is baked per vertex, including the metallic piping on every fin.
export function koiGeometry() {
  const parts = []
  const add = (n, m, fn) => parts.push(surface(n, m, fn))
  const ivory = new T.Color(0xfff4d8),
    gold = new T.Color(0xffb32e),
    sun = new T.Color(0xffef99),
    ink = new T.Color(0x072451),
    sea = new T.Color(0x048593),
    jade = new T.Color(0x28ecd1),
    fire = new T.Color(0xfc4720)
  const mix = (a, b, v) => a.clone().lerp(b, clamp(v))
  function skin(u, theta, lift, color) {
    const rr =
      0.178 * Math.sqrt(Math.max(0.000001, sin(Math.PI * u))) * (1.42 - 1.41 * u) +
      0.032 * smooth(0.56, 0.94, u)
    return [(rr + lift) * cos(theta), 0.021 * sin(u * 5.36) + (rr * 1.22 + lift) * sin(theta), -u, color]
  }
  add(66, 44, (u, v) => {
    const a = v * TAU,
      h = sin(a)
    const cap = u + 0.054 * h + 0.026 * cos(4 * a)
    let c = mix(ivory, sea, smooth(-0.75, 0.92, h))
    if (cap < 0.236) c = ivory
    if (cap < 0.146 && h > 0.26) c = fire
    if (Math.abs(cap - 0.226) < 0.015) c = gold
    if (u < 0.018) c = gold
    return skin(u, a, 0, c)
  })
  // Overlapping scallops with raised, gilded margins and darker roots.
  for (let i = 0; i < 11; i++)
    for (let j = 0; j < 15; j++) {
      const u0 = 0.195 + 0.057 * i + 0.029 * (j % 2),
        theta = -0.63 + 0.316 * j
      if (u0 > 0.78) continue
      add(7, 8, (u, v) => {
        const w = 2 * v - 1,
          a = theta + 0.23 * w
        const t = u0 + 0.09 * u * Math.sqrt(Math.max(0.001, 1 - w * w))
        const color =
          u > 0.84
            ? j % 3 === 0
              ? sun
              : gold
            : mix(ink, j % 3 === 0 ? jade : mix(sea, jade, 0.36), 0.34 + 0.65 * u)
        if (u < 0.8) color.lerp(ivory, 0.54 * smooth(0.02, 0.83, -sin(a)))
        return skin(t, a, 0.004 + 0.01 * u * (1 - w * w), color)
      })
    }
  for (const sign of [-1, 1]) {
    // Eye surround, iris, pupil and highlight follow the slope of the cheek.
    add(18, 24, (u, v) => {
      const a = v * TAU,
        r = u * 0.049
      let color = u < 0.47 ? ink : u < 0.72 ? fire : u < 0.94 ? gold : ink
      if ((u * cos(a) - 0.27) ** 2 + (u * sin(a) - 0.3) ** 2 < 0.038) color = ivory
      return [
        sign * (0.153 - 0.039 * u * u - 0.36 * r * cos(a)),
        0.036 + r * sin(a),
        -0.117 + r * cos(a),
        color,
      ]
    })
    add(46, 8, (u, v) => {
      const w = 0.0057 * (1 - 0.86 * u),
        a = v * TAU
      return [
        sign * (0.052 + u * 0.25 + 0.042 * sin(8 * u) + w * sin(a)),
        -0.03 - 0.121 * sin(3.9 * u) + w * cos(a),
        -0.02 - u * u * 0.51,
        u > 0.73 ? sun : gold,
      ]
    })
    // Pectoral sails, lower fins and the two lobes of the tail.
    for (let fin = 0; fin < 3; fin++)
      add(44, 20, (u, v, i, j) => {
        const w = v * 2 - 1,
          l = sin(Math.PI * u) ** 0.68
        const z = u * (1 - 0.128 * w * w) + 0.01 * l * sin(41 * v)
        const curl = 0.023 * l * sin(v * 28 + u * 4)
        const c =
          j === 0 || j === 20
            ? gold
            : j % 5 === 0
              ? sun
              : mix(sea, ivory, 0.5 + 0.48 * sin(5 * u - 6 * v) + 0.1 * cos(42 * v))
        if (fin === 2)
          return [
            0.097 * sign * sin(4 * u) + curl,
            sign * (0.011 + 0.315 * u + 0.13 * l * w + 0.054 * sin(6 * u)) - 0.019,
            -0.86 - 0.69 * z,
            c,
          ]
        const k = fin ? 0.46 : 0.88
        return [
          sign * ((fin ? 0.082 : 0.133) + k * (0.33 * u + 0.137 * l * w + 0.057 * sin(5.2 * u))),
          -0.064 + k * (curl + 0.11 * w * l - 0.145 * sin(5 * u)),
          (fin ? -0.55 : -0.253) - 0.48 * k * z,
          c,
        ]
      })
  }
  add(58, 14, (u, v, i, j) => {
    const y = skin(0.22 + 0.6 * u, Math.PI * 0.5, 0, null)[1]
    return [
      0.014 * cos(13 * u) * v,
      y - 0.01 + (0.168 + 0.032 * sin(21 * u)) * v * sin(u * Math.PI),
      -0.22 - 0.6 * u - 0.154 * v * sin(Math.PI * u),
      j === 14 ? gold : i % 6 === 0 ? sun : mix(sea, jade, v),
    ]
  })
  const geo = mergeGeometries(parts)
  parts.forEach((p) => p.dispose())
  return geo
}

const vert = `
attribute vec3 color;
uniform mat4 joints[17];
uniform float beat;
varying vec3 tint,normalV;
varying float along;
void main(){
 float s=clamp(-position.z*10.,0.,15.999);
 int i=int(floor(s));
 mat4 m=joints[i]*(1.-fract(s))+joints[i+1]*fract(s);
 vec2 p=position.xy;
 p.x+=.014*sin(18.*s-beat)*smoothstep(2.,5.,s)*smoothstep(.12,.3,length(p));
 vec4 world=m*vec4(p,0.,1.);
 gl_Position=projectionMatrix*viewMatrix*world;
 normalV=mat3(viewMatrix)*mat3(m)*normal;
 tint=color;
 along=s;
}`
const frag = `
uniform float beat,amber,deep;
varying vec3 tint,normalV;
varying float along;
void main(){
 vec3 n=normalize(normalV+vec3(1e-5));
 float rim=pow(max(.0001,1.-abs(n.z)),2.7);
 float l=dot(n,vec3(-.36,.51,.79));
 float glint=pow(max(.0001,.5+.5*cos(along*1.73+beat*.81)),10.);
 vec3 c=tint;
 float blue=clamp((c.g-c.r)*3.+c.b*.8,0.,1.);
 c=mix(c,vec3(.95,.23,.045)*(.36+.61*c.g)+vec3(.65,.5,.04)*c.g,amber*blue);
 c*=.74+.31*smoothstep(-.11,.15,l)+.15*l;
 c+=mix(vec3(.23,1.34,1.56),vec3(1.72,.64,.11),amber)*(rim*.8+glint*.36);
 c+=vec3(1.5,1.03,.24)*smoothstep(.69,.97,tint.r)*(1.-smoothstep(.12,.42,tint.b))*(.45+glint);
 gl_FragColor=vec4(c*mix(vec3(1.),vec3(4.16,3.38,2.06),deep),1.);
}`
// Follow the flight curve in equal arc-length steps. A travelling lateral wave
// grows from the shoulder toward the tail. The fins share the same spine.
export function makeKoi(world, geo, amber) {
  const joints = Array.from({ length: 17 }, () => new T.Matrix4())
  const mat = new T.ShaderMaterial({
    uniforms: {
      joints: { value: joints },
      amber: { value: amber },
      beat: { value: 0 },
      deep: { value: 0 },
    },
    vertexShader: vert,
    fragmentShader: frag,
    side: T.DoubleSide,
  })
  const fish = new T.Mesh(geo, mat)
  world.add(fish)
  fish.frustumCulled = false
  fish.visible = false
  const pts = Array.from({ length: 18 }, () => new V()),
    left = new V(),
    up = new V(),
    forward = new V(),
    axis = new V(),
    test = new V()
  return {
    fish,
    pts,
    swim(path, t, clock, scale, yaw, deep, side = 1) {
      if (scale < 0.01) return
      fish.visible = true
      mat.uniforms.beat.value = clock * 10
      mat.uniforms.deep.value = deep
      if (deep) axis.set(-side * sin(yaw), 0, -side * cos(yaw))
      else axis.set(0, 1, 0)
      let s = t
      const step = scale * 0.1
      path(s, pts[0])
      for (let i = 1; i < pts.length; i++) {
        const p = pts[i - 1]
        path(s - 0.003, test)
        let ds = (step * 0.003) / Math.max(0.001, test.distanceTo(p))
        ds = Math.min(ds, 0.088)
        path(s - ds, test)
        ds *= step / Math.max(0.001, test.distanceTo(p))
        s -= Math.min(0.095, ds)
        path(s, pts[i])
      }
      for (let i = 0; i < 17; i++) {
        const p = pts[i]
        forward.subVectors(pts[Math.max(0, i - 1)], pts[i + 1]).normalize()
        if (deep) {
          left.copy(axis).addScaledVector(forward, -axis.dot(forward)).normalize()
          up.crossVectors(forward, left)
        } else {
          left.crossVectors(axis, forward).normalize()
          up.crossVectors(forward, left)
        }
        const wave = sin(clock * (deep ? 8 : 17) - i * 0.53 + amber * 2)
        const swell = 0.016 + 0.17 * (i / 16) ** 2
        test.copy(p).addScaledVector(left, swell * scale * wave)
        left.applyAxisAngle(forward, 0.36 * wave + 0.18)
        up.crossVectors(forward, left)
        joints[i]
          .makeBasis(left.multiplyScalar(scale), up.multiplyScalar(scale), forward.multiplyScalar(scale))
          .setPosition(test)
      }
    },
  }
}
