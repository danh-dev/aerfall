import * as T from 'three'
export const V = T.Vector3,
  TAU = 2 * Math.PI,
  sin = Math.sin,
  cos = Math.cos
export function rng(s) {
  return () => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296
}
export function mesh(data, material, parent) {
  const obj = new T.Mesh(data, material)
  parent?.add(obj)
  return obj
}
export function buffer(p, indices, uv, color) {
  let g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  if (uv?.length) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  if (color?.length) g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  if (indices) g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
// Shared UV surface builder. Each row traces the contour of a loft or a plume.
export function surface(rows, cols, evalPoint) {
  let p = [],
    uv = [],
    idx = [],
    colors = []
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols; j++) {
      let u = i / rows,
        v = j / cols,
        k = i * (cols + 1) + j,
        l = k + cols + 1
      const [x, y, z, c] = evalPoint(u, v, i, j)
      p.push(x, y, z)
      uv.push(u, v)
      if (c) colors.push(c.r, c.g, c.b)
      if (i > 0 && j > 0) idx.push(k - cols - 2, k - cols - 1, k, k - cols - 2, k, k - 1)
    }
  return buffer(p, idx, uv, colors)
}
export function fit(obj, height) {
  const box = new T.Box3().setFromObject(obj),
    k = height / (box.max.y - box.min.y)
  obj.scale.multiplyScalar(k)
  obj.position.y -= box.min.y * k
  obj.traverse((m) => {
    if (m.isMesh) {
      m.castShadow = true
      m.receiveShadow = true
      m.frustumCulled = false
    }
  })
  return obj
}
export function paint(root, brightness = 1) {
  const flash = { value: 0 },
    rim = { value: 0 },
    shade = { value: 0 }
  root.traverse((m) => {
    if (!m.isMesh) return
    const map = m.material.map
    map.anisotropy = 4
    const mat = new T.MeshLambertMaterial({ map, side: T.DoubleSide })
    m.material = mat
    mat.customProgramCacheKey = () => String(brightness)
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { flash, rim, shade })
      s.fragmentShader =
        'uniform float flash,rim,shade;\n' +
        s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
    float facing=clamp(dot(normal,normalize(vViewPosition+vec3(.00001))),0.,1.);
    float edge=(1.-smoothstep(.08,.4,facing));
    vec3 soft=outgoingLight;
    float ndl=dot(normal,normalize((viewMatrix*vec4(-.55,.78,.35,0.)).xyz));
    vec3 tint=mix(vec3(.60,.68,.89),vec3(1.06,1.,.96),smoothstep(-.09,.05,ndl));
    outgoingLight=mix(diffuseColor.rgb*tint,soft,.32)*${brightness.toFixed(3)};
    outgoingLight+=edge*(.028+max(0.,ndl)*.25)*vec3(1.,.8,.50);
    outgoingLight=mix(outgoingLight,vec3(1.8,1.,.36),flash*.78);
    outgoingLight=outgoingLight*(1.-shade)+edge*rim*vec3(.55,1.3,1.45);
    #include <opaque_fragment>`,
        )
    }
  })
  return { flash, rim, shade }
}
