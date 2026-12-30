import * as T from 'three'
const geo = {
  ball: new T.SphereGeometry(1, 12, 10),
  tube: new T.CylinderGeometry(1, 1, 1, 12),
  taper: new T.CylinderGeometry(1, 0.82, 1, 12),
  box: new T.BoxGeometry(),
}
const mats = new Map()
function fabric(tint) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 256
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#' + tint.toString(16).padStart(6, '0')
  ctx.fillRect(0, 0, 512, 256)
  for (let i = 0; i < 33; i++) {
    ctx.save()
    ctx.translate((i * 151) % 512, (i * 81) % 256)
    ctx.rotate(i * 1.35)
    if (i % 3 === 0) {
      for (let n = 0; n < 5; n++) {
        ctx.rotate(1.256)
        ctx.fillStyle = '#ffebce'
        ctx.beginPath()
        ctx.ellipse(0, 10, 5, 9, 0.3, 0, 6.29)
        ctx.fill()
      }
      ctx.fillStyle = '#ffc87c'
      ctx.beginPath()
      ctx.arc(0, 0, 4, 0, 6.3)
      ctx.fill()
    } else {
      for (let n = 0; n < 6; n++)
        for (let j of [1, -1]) {
          ctx.fillStyle = n % 2 ? '#ade8ca' : '#81d8b4'
          ctx.beginPath()
          ctx.ellipse(7 * j, n * 6 - 16, 2.1, 11, j * 0.91, 0, 6.3)
          ctx.fill()
        }
    }
    ctx.restore()
  }
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return new T.MeshLambertMaterial({ map: tex })
}
export function visitor(index = 0) {
  const root = new T.Group(),
    body = new T.Group()
  root.add(body)
  const skin = [0xd78858, 0x935532, 0xf5ac7c, 0xd08757][index % 4],
    hair = [0x21162b, 0x362032, 0x773726, 0x201529][index % 4],
    shirt = [0x008e92, 0xce3f67, 0x705bc7, 0xf7e2ba, 0x1974a7, 0xe78030][index % 6],
    pants = index % 3 === 2 ? 0xe5c092 : 0x202043
  function part(group, g, c, x, y, z, w, h, d) {
    if (typeof c === 'number' && !mats.has(c)) mats.set(c, new T.MeshLambertMaterial({ color: c }))
    const obj = new T.Mesh(geo[g], typeof c === 'number' ? mats.get(c) : c)
    obj.position.set(x, y, z)
    obj.scale.set(w, h, d)
    group.add(obj)
    return obj
  }
  const joint = (parent, x, y, z) => {
    let g = new T.Group()
    parent.add(g)
    g.position.set(x, y, z)
    return g
  }
  const head = joint(body, 0, 1.635, 0)
  part(body, 'tube', skin, 0, 1.475, 0, 0.083, 0.15, 0.084)
  part(head, 'ball', skin, 0, 0.01, -0.016, 0.155, 0.199, 0.159)
  part(head, 'ball', hair, 0, 0.104, 0.02, 0.176, 0.158, 0.17)
  part(head, 'ball', hair, 0, 0.043, 0.086, 0.151, 0.146, 0.095)
  for (let i = 0; i < 11; i++)
    part(
      head,
      'ball',
      hair,
      Math.cos(i * 1.7) * 0.102,
      0.19 + 0.026 * Math.sin(i * 37),
      Math.sin(i * 1.7) * 0.099,
      0.088,
      0.077,
      0.081,
    )
  if (index && index % 3 === 0) {
    part(head, 'tube', 0xebbb7a, 0, 0.197, 0, 0.247, 0.035, 0.24)
    part(head, 'taper', 0xffd58f, 0, 0.25, 0, 0.15, 0.112, 0.15)
    part(head, 'tube', hair, 0, 0.22, 0, 0.157, 0.045, 0.158)
  }
  const cloth = index === 0 ? fabric(shirt) : shirt
  part(body, 'taper', cloth, 0, 1.185, 0, 0.232, 0.523, 0.146)
  part(body, 'ball', cloth, 0, 1.415, 0, 0.23, 0.088, 0.14)
  part(body, 'tube', pants, 0, 0.914, 0, 0.189, 0.14, 0.124)
  let limbs = []
  for (let s of [-1, 1]) {
    part(head, 'ball', skin, 0.15 * s, 0, 0, 0.029, 0.046, 0.03)
    part(head, 'ball', hair, 0.065 * s, 0.003, -0.163, 0.013, 0.024, 0.012)
    let arm = joint(body, s * 0.224, 1.395, 0),
      elbow = joint(arm, 0, -0.283, 0)
    part(arm, 'ball', cloth, 0, 0, 0, 0.088, 0.083, 0.097)
    part(arm, 'tube', skin, 0, -0.16, 0, 0.054, 0.27, 0.054)
    part(arm, 'tube', cloth, 0, -0.09, 0, 0.09, 0.183, 0.093)
    part(elbow, 'ball', skin, 0, 0, 0, 0.056, 0.063, 0.056)
    part(elbow, 'taper', skin, 0, -0.118, 0, 0.056, 0.235, 0.055)
    part(elbow, 'ball', skin, 0, -0.268, -0.005, 0.047, 0.086, 0.047)
    part(elbow, 'tube', s > 0 ? 0x302839 : 0xffce77, 0, -0.21, 0, 0.055, 0.04, 0.056)
    const thigh = joint(body, s * 0.099, 0.89, 0),
      knee = joint(thigh, 0, -0.39, 0)
    part(thigh, 'taper', pants, 0, -0.165, 0, 0.108, 0.35, 0.125)
    part(thigh, 'tube', skin, 0, -0.34, 0, 0.073, 0.137, 0.076)
    part(knee, 'ball', skin, 0, 0, 0, 0.072, 0.085, 0.073)
    part(knee, 'taper', skin, 0, -0.182, 0, 0.07, 0.371, 0.07)
    part(knee, 'tube', 0xfff5d9, 0, -0.33, 0, 0.06, 0.15, 0.061)
    part(knee, 'tube', shirt, 0, -0.275, 0, 0.061, 0.027, 0.063)
    part(knee, 'ball', 0xfff8e9, 0, -0.416, -0.053, 0.087, 0.081, 0.155)
    part(knee, 'ball', shirt, 0, -0.388, 0.015, 0.084, 0.049, 0.079)
    part(knee, 'ball', 0xebddd2, 0, -0.454, -0.053, 0.09, 0.041, 0.156)
    limbs.push({ arm, elbow, thigh, knee, s })
  }
  const shade = new T.Mesh(
    new T.CircleGeometry(1, 18),
    new T.MeshBasicMaterial({ color: 0x412048, transparent: true, opacity: 0.21, depthWrite: false }),
  )
  shade.rotation.x = -Math.PI / 2
  shade.scale.set(0.35, 0.64, 1)
  shade.position.set(-0.07, 0.025, 0.21)
  root.add(shade)
  let stride = 0,
    pace = 0
  function pose(dt, speed, air, wave, time) {
    pace += (Math.min(1, speed / 3) - pace) * Math.min(1, dt * 13)
    stride += dt * (6 + speed * 0.79)
    body.position.y = air + Math.abs(Math.sin(stride)) * 0.045 * pace + 0.006 * Math.sin(time * 2.6)
    body.rotation.x = -pace * 0.066
    body.rotation.y = Math.sin(stride) * pace * 0.086
    head.rotation.y = Math.sin(time * 1.1 + index) * 0.08
    for (const { arm, elbow, thigh, knee, s } of limbs) {
      let step = stride + (s < 0 ? Math.PI : 0)
      thigh.rotation.x = air > 0 ? (s > 0 ? 0.66 : -0.14) : Math.sin(step) * pace * 0.63
      knee.rotation.x = air > 0 ? -0.68 : -0.08 - Math.max(0, -Math.cos(step)) * pace * 0.85
      arm.rotation.x = -Math.sin(step) * pace * 0.65
      arm.rotation.z = s * (0.12 + (wave && s > 0 ? 2.3 + Math.sin(time * 10) * 0.32 : air > 0 ? 0.85 : 0))
      elbow.rotation.x = 0.14 + pace * 0.55
    }
  }
  // Geometry and clothing are shared. Each remote visitor owns its name tag and shadow.
  let tag
  function clearTag() {
    if (!tag) return
    root.remove(tag)
    tag.material.map.dispose()
    tag.material.dispose()
  }
  function label(name) {
    clearTag()
    const c = document.createElement('canvas')
    c.width = 384
    c.height = 72
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#0a142ce6'
    ctx.beginPath()
    ctx.roundRect(0, 0, 384, 72, 32)
    ctx.fill()
    ctx.fillStyle = '#98ffdc'
    ctx.font = 'bold 34px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(name, 192, 48, 348)
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    tag = new T.Sprite(new T.SpriteMaterial({ map, depthWrite: false }))
    tag.scale.set(1.92, 0.36, 1)
    tag.position.y = 2.17
    root.add(tag)
  }
  function dispose() {
    clearTag()
    shade.geometry.dispose()
    shade.material.dispose()
  }
  return { root, pose, body, label, dispose }
}
