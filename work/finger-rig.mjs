import { Matrix4, Vector3, Quaternion } from 'three'
import assert from 'node:assert/strict'

// Meshy's include_fingers export is in metres and also changes the leg and spine
// binds. Carry the digit subtrees into the existing centimetre armature using
// bind-space transforms, retaining the exact running clip and collar indices.
export function graftHands(doc, source) {
  const root = doc.getRoot(),
    donor = source.getRoot()
  const skin = root.listSkins()[0],
    sourceSkin = donor.listSkins()[0]
  const dst = root.listMeshes()[0].listPrimitives()[0],
    src = donor.listMeshes()[0].listPrimitives()[0]
  const names = new Map(skin.listJoints().map((j) => [j.getName(), j]))
  const inverse = skin.getInverseBindMatrices()
  const matrices = Array.from(inverse.getArray())
  const clean = (name) => name.replace(/^mixamorig:/, '')
  const world = new Matrix4(),
    pos = new Vector3(),
    q = new Quaternion(),
    unit = new Vector3(1, 1, 1)
  function add(bone, parent) {
    // Reconstruct each local transform from its mesh-space bind. The parent's
    // world scale is 0.01. The child keeps a local unit scale.
    const name = clean(bone.getName())
    const node = doc.createNode(name)
    const rel = new Matrix4().fromArray(parent.getWorldMatrix()).invert()
    world.fromArray(bone.getWorldMatrix())
    rel.multiply(world).decompose(pos, q, unit)
    node.setTranslation(pos.toArray()).setRotation(q.normalize().toArray())
    parent.addChild(node)
    skin.addJoint(node)
    names.set(name, node)
    matrices.push(...new Matrix4().fromArray(node.getWorldMatrix()).invert().toArray())
    for (const c of bone.listChildren()) add(c, node)
  }
  for (const side of ['RightHand', 'LeftHand']) {
    const base = sourceSkin.listJoints().find((n) => n.getName() === side)
    for (const child of base.listChildren()) add(child, names.get(side))
  }
  inverse.setArray(new Float32Array(matrices))
  const joints = skin.listJoints(),
    idx = sourceSkin.listJoints().map((j) => joints.indexOf(names.get(clean(j.getName()))))
  const sourceP = src.getAttribute('POSITION'),
    targetP = dst.getAttribute('POSITION')
  const sj = src.getAttribute('JOINTS_0'),
    sw = src.getAttribute('WEIGHTS_0')
  const dj = dst.getAttribute('JOINTS_0'),
    dw = dst.getAttribute('WEIGHTS_0')
  const points = []
  for (let i = 0; i < sourceP.getCount(); i++) {
    const xyz = sourceP.getElement(i, [])
    if (Math.abs(xyz[0]) < 0.567) continue
    points.push([i, ...xyz])
  }
  let count = 0,
    worst = 0
  const histogram = new Map()
  for (let i = 0; i < targetP.getCount(); i++) {
    const [x, y, z] = targetP.getElement(i, [])
    if (Math.abs(x) < 0.572) continue
    let dist = Infinity,
      match
    for (const [j, a, b, c] of points) {
      const v = (x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2
      if (v < dist) {
        dist = v
        match = j
      }
      if (dist < 1e-15) break
    }
    worst = Math.max(worst, Math.sqrt(dist))
    const weights = sw.getElement(match, []),
      ids = sj.getElement(match, []).map((j, k) => (weights[k] > 0 ? idx[j] : 0))
    assert(
      ids.every((id) => id >= 0),
      'missing hand joint',
    )
    dj.setElement(i, ids)
    dw.setElement(i, weights)
    ids.forEach((j, k) => {
      if (weights[k] > 0.02) histogram.set(j, (histogram.get(j) || 0) + 1)
    })
    count++
  }
  const digits = joints.filter(
    (n, i) => /Hand(Thumb|Index|Middle|Ring|Pinky)[123]$/.test(n.getName()) && histogram.has(i),
  )
  console.log({ count, worst, weighted: digits.length, joints: joints.length })
  assert.equal(digits.length, 30)
  assert(worst < 0.00001)
}
