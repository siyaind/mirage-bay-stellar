import * as T from 'three'
import { games } from './tables.mjs'
export const academy = ['Trading Academy', -13.5, 3]
export const places = [
  ['Aurora Casino', -18, -19],
  ['Royal Derby', 18, -16],
  ['Diamond Fountain', 0, 1],
  ['Marina Walk', 0, 32],
  ['Sunset Point', 0, -39],
  ['Trading Arena', 10, 3],
  academy,
]
export const seats = [
  [18, -16],
  [-24, -25],
  [-30, -20],
  [-25, -16.5],
  [-11, -16.5],
  [-18, -26],
  [-12, -25],
  [10, 3],
  [17, 3],
]
export const walls = [
  // The two teaching pavilions have open fronts facing the promenade.
  ...[-1, 1].flatMap((s) => [
    [s * 13.5, -0.6, 15.5, 2.6],
    [s * 6, 0.5, 0.5, 4.1],
    [s * 21, 0.5, 0.5, 4.1],
  ]),
  [13.5, 2.2, 0.45, 0.45],
  [-18.8, 0.8, 3.8, 3.4],
  [-8.2, 0.8, 3.8, 3.4],
  [-35, -23, 1, 25],
  [-1.9, -23, 0.8, 25],
  [-18, -35, 34, 1],
  [-28, -11, 14, 0.8],
  [-8, -11, 13, 0.8],
  [9, -11, 12, 2],
  [27, -11, 12, 2],
  [18, -29, 31, 19],
  [-18, -32, 20, 3],
  [-32, -23, 2, 16],
  [-4, -23, 2, 16],
  [-26, -19, 4.9, 3.4],
  [-10, -19, 4.9, 3.4],
  [-25, -28, 4.9, 3.3],
  [-11, -28, 4.9, 3.3],
  [-18, -28, 4.6, 2.2],
]
export const pots = [[0, -5, 3.85]]
for (let s of [-1, 1]) for (let z of [6, 16, 26]) pots.push([s * (z === 6 ? 21.5 : 8.8), z, 1.65])
export function build(scene) {
  const pi = Math.PI,
    gold = 0xffbc66,
    honey = 0xffebac,
    blue = 0x13142e,
    black = 0x211734,
    hot = 0xff266b,
    aqua = 0x45fbe7,
    jade = 0x094047
  let seed = 31415
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const geo = {
    b: new T.BoxGeometry(),
    c: new T.CylinderGeometry(1, 1, 1, 14),
    s: new T.SphereGeometry(1, 8, 6),
    leaf: new T.OctahedronGeometry(),
    tube: new T.CylinderGeometry(1, 1, 1, 6),
    gem: new T.OctahedronGeometry(),
  }
  const basic = new T.MeshBasicMaterial(),
    lit = new T.MeshLambertMaterial(),
    groups = {},
    obj = new T.Object3D()
  const put = (type, x, y, z, w, h, d, col, light = false, rz = 0, ry = 0, rx = 0) => {
    const list = (groups[type + light] ??= { g: geo[type], mat: light ? basic : lit, array: [] })
    obj.position.set(x, y, z)
    obj.scale.set(w, h, d)
    obj.rotation.set(rx, ry, rz, 'YXZ')
    obj.updateMatrix()
    list.array.push([obj.matrix.clone(), new T.Color(col)])
  }
  const b = (...v) => put('b', ...v)
  const c = (x, y, z, r, h, k, l = false) => put('c', x, y, z, r, h, r, k, l)
  const ball = (x, y, z, r, k, l = false) => put('s', x, y, z, r, r, r, k, l)
  function beam(x, y, z, X, Y, Z, w, k, light = true) {
    const dx = X - x,
      dy = Y - y,
      dz = Z - z
    put(
      'tube',
      (x + X) / 2,
      (y + Y) / 2,
      (z + Z) / 2,
      w,
      Math.hypot(dx, dy, dz),
      w,
      k,
      light,
      -Math.atan2(Math.hypot(dx, dz), dy),
      -Math.atan2(dz, dx),
    )
  }
  const canvas = (w, h, paint) => {
    const a = document.createElement('canvas')
    a.width = w
    a.height = h
    paint(a.getContext('2d'), w, h)
    const t = new T.CanvasTexture(a)
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = 4
    return t
  }
  function panel(x, y, z, w, h, map, angle = 0, floor = false, clear = false) {
    const item = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, transparent: clear, depthWrite: !clear }),
    )
    item.position.set(x, y, z)
    item.rotation.set(floor ? -pi / 2 : 0, angle, 0, 'YXZ')
    scene.add(item)
    return item
  }
  function sign(word, x, y, z, w, h, glow = gold, bg = black, serif = false, rot = 0) {
    const a = Math.min(2048, Math.round((240 * w) / h))
    const art = canvas(a, 240, (ctx, W, H) => {
      const color = (v) => '#' + v.toString(16).padStart(6, '0')
      ctx.fillStyle = color(bg)
      ctx.fillRect(0, 0, W, H)
      ctx.strokeStyle = color(gold)
      ctx.lineWidth = 3
      ctx.strokeRect(5, 5, W - 10, H - 10)
      ctx.fillStyle = serif ? '#ffeac2' : '#fff5eb'
      ctx.shadowColor = color(glow)
      ctx.shadowBlur = 19
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = serif ? 'bold 176px Georgia' : '500 192px Arial'
      ctx.letterSpacing = '12px'
      if (glow === hot || glow === aqua) {
        ctx.strokeStyle = color(glow)
        ctx.lineWidth = 8
        for (let i = 0; i < 3; i++) ctx.strokeText(word, W / 2, 131, W * 0.94)
        ctx.strokeStyle = '#fff2e4'
        ctx.lineWidth = 3.5
        ctx.strokeText(word, W / 2, 131, W * 0.94)
      } else ctx.fillText(word, W / 2, 129, W * 0.93)
    })
    panel(x, y, z, w, h, art, rot)
  }
  const glow = canvas(64, 64, (q) => {
    let g = q.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, '#fff6cc')
    g.addColorStop(0.15, '#ffb65199')
    g.addColorStop(1, '#ff943500')
    q.fillStyle = g
    q.fillRect(0, 0, 64, 64)
  })
  const lampMat = new T.SpriteMaterial({
    map: glow,
    blending: T.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  })
  function flare(x, y, z, r = 1) {
    let o = new T.Sprite(lampMat)
    o.position.set(x, y, z)
    o.scale.setScalar(r)
    scene.add(o)
  }
  // Pink sunset and distant skyline.
  const sky = new T.Mesh(
    new T.SphereGeometry(156, 48, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `
    varying vec3 dir;
    void main(){
     vec3 d=normalize(dir);float h=d.y;vec3 col=mix(vec3(1.,.82,.54),vec3(1.,.56,.72),smoothstep(.01,.25,h));
     col=mix(col,vec3(.33,.23,.67),smoothstep(.19,.58,h));
     float dist=distance(d,normalize(vec3(0.,.196,-1.)));
     col+=vec3(.5,.41,.26)*exp(-dist*10.);
     col=mix(col,vec3(1.,.984,.78),1.-smoothstep(.050,.052,dist));
     gl_FragColor=vec4(col,1.);
    }`,
    }),
  )
  scene.add(sky)
  scene.fog = new T.Fog(0xf1a1b3, 37, 115)
  scene.add(new T.HemisphereLight(0xffe8f6, 0xffbb99, 1.73))
  const sun = new T.DirectionalLight(0xffe3b5, 1.47)
  sun.position.set(12, 22, -19)
  scene.add(sun)
  for (let i = 0; i < 89; i++) {
    let a = rand() * 6.28,
      x = Math.sin(a) * 89,
      z = Math.cos(a) * 89
    put('s', x, 9 + rand() * 38, z, 4 + rand() * 17, 0.04 + rand() * 0.32, 1.6, 0xffd3bc, true, 0, a)
    put('leaf', x, -1, z, 20, 9 + rand() * 10, 16, 0x965d90)
  }
  for (let i = 0; i < 69; i++) {
    let x = (rand() - 0.5) * 160,
      z = (rand() - 0.5) * 160
    if ((Math.abs(x) < 45 && Math.abs(z) < 48) || Math.abs(x) < 9) continue
    let h = rand() * 21 + 5
    b(x, h / 2, z, 5, h, 4, 0x494069)
    b(x, h, z, 5.2, 0.17, 4.2, i % 2 ? hot : aqua, true)
    for (let j = 0; j < h - 1; j += 1.3)
      for (let l = -2; l <= 2; l++)
        if (rand() > 0.33)
          b(x + l, j + 1, z + (z < 0 ? 2.01 : -2.01), 0.61, 0.71, 0.1, rand() < 0.6 ? honey : 0xf3a2c1, true)
  }
  const tiles = canvas(512, 512, (q, w, h) => {
    q.fillStyle = '#b98d89'
    q.fillRect(0, 0, w, h)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        q.fillStyle = ['#e9bdab', '#e6bba8', '#edc2b4', '#e6bead'][Math.floor(rand() * 4)]
        q.fillRect(i * 128 + 1, j * 128 + 1, 127, 127)
        q.fillStyle = '#ffddc7'
        q.fillRect(i * 128 + 1, j * 128 + 1, 126, 1.2)
      }
    for (let i = 0; i < 23000; i++) {
      q.fillStyle = i % 2 ? '#ffffff15' : '#4314340e'
      q.fillRect(rand() * 512, rand() * 512, 1.8, 1.8)
    }
  })
  tiles.wrapS = tiles.wrapT = T.RepeatWrapping
  tiles.repeat.set(14, 14)
  panel(0, 0, -3, 80, 80, tiles, 0, true)
  b(0, -0.75, 0, 180, 0.2, 180, 0x3186a5, true)
  for (let i = 0; i < 550; i++)
    b(rand() * 145 - 72, -0.635, rand() * 145 - 72, rand() * 3, 0.01, 0.06, i % 2 ? 0x7bcbd8 : 0x529fbd, true)
  for (let s of [-1, 1]) {
    b(s * 39, 0.5, -3, 0.12, 1, 80, black)
    for (let z = -42; z < 37; z += 3) c(s * 39, 0.41, z, 0.09, 0.8, gold)
    for (let z of [-42, 36]) {
      b(0, 0.9, z, 79, 0.09, 0.14, gold, true)
      b(0, 0.48, z, 79, 0.07, 0.1, black)
      for (let j = -39; j <= 39; j += 2) c(j, 0.5, z, 0.055, 1, black)
    }
    for (let i = 0; i < 4; i++)
      b(s * (3.8 + i * 0.13), 0.012, 16.6, i % 2 ? 0.07 : 0.13, 0.012, 39, i % 2 ? gold : 0x7b3d54, true)
    for (let j = 3; j < 35; j += 1.5) b(4 * s, 0.028, j, 0.15, 0.012, 0.15, 0xffe298, true, 0, 0.785)
    for (let x = 3; x < 39; x += 1) b(s * x, 0.018, -5, 0.995, 0.01, 0.25, 0x6c3553)
    for (let i = 0; i < 5; i++)
      b(s * 17, 0.025 + i * 0.006, -6.8, 5 + i * 0.17, 0.006, 8.5, i % 2 ? gold : 0x9f1d43, true)
  }
  const medallion = canvas(768, 768, (q, w) => {
    q.translate(384, 384)
    for (let r of [378, 349, 343, 303, 296, 255]) {
      q.strokeStyle = r % 2 ? '#fdd391' : '#8d4650'
      q.lineWidth = 6
      q.beginPath()
      q.arc(0, 0, r, 0, 2 * pi)
      q.stroke()
    }
    for (let i = 0; i < 36; i++) {
      q.rotate(pi / 18)
      q.fillStyle = '#985264'
      q.beginPath()
      q.moveTo(0, 342)
      q.lineTo(12, 324)
      q.lineTo(0, 307)
      q.lineTo(-12, 324)
      q.fill()
    }
  })
  panel(0, 0.05, -5, 13, 13, medallion, 0, true, true)
  // Soft contact and sunset shadows on the promenade
  const shade = canvas(128, 128, (q) => {
    const g = q.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#4c274a73')
    g.addColorStop(0.6, '#55284b4a')
    g.addColorStop(1, '#6f364f00')
    q.fillStyle = g
    q.fillRect(0, 0, 128, 128)
  })
  function shadow(x, z, w, d) {
    panel(x, 0.044, z, w, d, shade, 0, true, true)
  }
  shadow(0, -4.45, 10, 11)
  // Fountain
  c(0, 0.2, -5, 3.85, 0.35, black)
  c(0, 0.365, -5, 3.89, 0.105, gold, true)
  c(0, 0.46, -5, 3.79, 0.12, 0x703b5f)
  c(0, 0.56, -5, 3.85, 0.115, aqua, true)
  c(0, 0.63, -5, 3.63, 0.075, 0x26b8ca, true)
  c(0, 0.95, -5, 1.35, 0.62, jade)
  c(0, 1.28, -5, 1.46, 0.14, gold, true)
  c(0, 1.38, -5, 1.42, 0.1, aqua, true)
  const crystal = new T.Mesh(
    geo.gem,
    new T.MeshStandardMaterial({
      flatShading: true,
      color: 0xffb343,
      emissive: 0xd64912,
      emissiveIntensity: 0.4,
    }),
  )
  crystal.scale.set(0.67, 1.14, 0.67)
  crystal.position.set(0, 2.8, -5)
  scene.add(crystal)
  const ring = new T.Mesh(new T.TorusGeometry(1.32, 0.035, 8, 52), new T.MeshBasicMaterial({ color: honey }))
  ring.position.copy(crystal.position)
  ring.rotation.x = 0.67
  scene.add(ring)
  const drops = []
  for (let i = 0; i < 20; i++) {
    let a = (i * pi) / 10
    const wp = (t) =>
      new T.Vector3(
        Math.sin(a) * (1.24 + 2 * t),
        0.68 + 0.69 * (1 - t) + (i % 2 ? 2.4 : 4.3) * t * (1 - t),
        Math.cos(a) * (1.24 + 2 * t) - 5,
      )
    for (let j = 0; j < 14; j++)
      beam(...wp(j / 14).toArray(), ...wp((j + 1) / 14).toArray(), 0.025, i % 2 ? 0x65ffff : 0xd7ffff)
    const drop = new T.Mesh(geo.s, new T.MeshBasicMaterial({ color: 0xffffff }))
    drop.scale.setScalar(0.071)
    scene.add(drop)
    drops.push({ drop, wp })
    ball(...wp(1).toArray(), 0.112, 0xbdf9ff, true)
  }
  function palm(x, z, h) {
    c(x, h * 0.5, z, 0.22, h, 0x623337)
    for (let j = 0; j < h; j += 0.37) c(x, j, z, 0.236, 0.035, j % 2 ? 0xffb251 : 0x40233a, true)
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4,
        len = h * (0.31 + 0.22 * rand()),
        slope = 0.19 + rand() * 0.7
      const at = (t) => [
        x + Math.sin(a) * len * t,
        h + len * (slope * t - t * t * 0.98),
        z + Math.cos(a) * len * t,
      ]
      for (let j = 0; j < 9; j++) {
        const A = at(j / 9),
          B = at((j + 1) / 9),
          mid = at((j + 0.5) / 9)
        beam(...A, ...B, 0.043, 0x15584f, false)
        const size = 0.08 + Math.sin(((j + 1) * pi) / 10) * 0.4
        put(
          'b',
          ...mid,
          size * 1.55,
          0.04,
          Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) * 1.16,
          [0x086452, 0x175049, 0x21764c][i % 3],
          false,
          0,
          a,
          Math.atan((j + 0.5) / 4.55 - slope),
        )
      }
    }
  }
  function planter(x, z, h) {
    shadow(x, z + 0.28, 5.7, 5.6)
    c(x, 0.27, z, 1.65, 0.54, 0x7f3e55)
    c(x, 0.56, z, 1.7, 0.1, honey, true)
    c(x, 0.65, z, 1.61, 0.09, 0x134734)
    for (let i = 0; i < 32; i++) {
      let a = i * 2.41,
        u = x + Math.sin(a) * (1.25 - rand() * 0.46),
        v = z + Math.cos(a) * (1.25 - rand() * 0.46)
      put('leaf', u, 0.87, v, 0.13, 0.39, 0.11, 0x168051, false, rand() - 0.5)
      put('s', u, 1 + rand() * 0.24, v, 0.11, 0.154, 0.11, i % 3 ? 0xff603c : 0xffab3b)
    }
    if (z > 0 || Math.abs(x) > 15) palm(x, z, h)
  }
  for (const [x, z] of pots.slice(1)) planter(x, z, 8.8)
  for (let side of [-1, 1]) {
    for (let x of [8, 14, 27, 34]) {
      const z = x < 20 ? -4.5 : -2.7
      planter(side * x, z, 6.6)
      pots.push([side * x, z, 1.7])
    }
    for (let i = 0; i < 7; i++) {
      const x = side * (i === 3 ? 8.75 : i === 2 ? 3.58 : i < 3 ? 4.35 : 6.65),
        z = 1 + i * 5.3
      shadow(x, z + 0.48, 0.7, 2.4)
      c(x, 1.6, z, 0.066, 3.2, black)
      c(x, 0.45, z, 0.15, 0.9, black)
      c(x, 2.97, z, 0.13, 0.23, gold)
      put('taper' in geo ? 'taper' : 'c', x, 3.33, z, 0.19, 0.5, 0.19, 0xfff0bc, true)
      c(x, 3.61, z, 0.26, 0.079, black)
      ball(x, 3.73, z, 0.117, gold)
      flare(x, 3.27, z, 1.38)
      if (i > 0 && i % 2 === 0) {
        shadow(side * 12.6, z + 0.8, 4.4, 2.6)
        for (let k = 0; k < 4; k++) {
          b(side * 12.6, 0.56, z + k * 0.158, 2.85, 0.08, 0.14, 0x9b4626)
          b(side * 12.6, 0.69 + k * 0.17, z + 0.64, 2.85, 0.14, 0.079, 0xbc6534)
        }
        for (let k of [-1, 1]) b(side * 12.6 + k, 0.39, z + 0.37, 0.12, 0.78, 0.56, black)
      }
    }
  }
  // Two walk-in pavilions face Palm Plaza. The academy's open book and
  // arena's rising chart are also recognizable at a distance.
  function marquee(academy) {
    return canvas(1536, 408, (q, w, h) => {
      const color = academy ? '#57fadd' : '#ff618e'
      const backdrop = q.createLinearGradient(0, 0, 0, h)
      backdrop.addColorStop(0, academy ? '#103944' : '#442039')
      backdrop.addColorStop(1, '#17142d')
      q.fillStyle = backdrop
      q.fillRect(0, 0, w, h)
      q.lineWidth = 4
      q.strokeStyle = '#ffd28d'
      q.strokeRect(12, 12, w - 24, h - 24)
      for (const side of [-1, 1]) {
        for (let i = -1; i <= 1; i++)
          q.fillRect(w / 2 + side * 358, 88 + i * 13, side * (318 - 58 * Math.abs(i)), 3)
      }
      q.textAlign = 'center'
      q.textBaseline = 'middle'
      q.font = 'bold 88px Arial'
      q.letterSpacing = '24px'
      q.fillStyle = '#ffe3ab'
      q.fillText('TRADING', w / 2 + 12, 96)
      q.font = 'bold 267px Arial'
      q.letterSpacing = academy ? '12px' : '40px'
      const label = academy ? 'ACADEMY' : 'ARENA'
      const center = w / 2 + (academy ? 6 : 20)
      q.shadowBlur = 27
      q.shadowColor = q.strokeStyle = color
      q.lineWidth = 9
      for (let i = 0; i < 3; i++) q.strokeText(label, center, 264, 1380)
      q.shadowBlur = 0
      q.strokeStyle = '#fff6e8'
      q.lineWidth = 3.5
      q.strokeText(label, center, 264, 1380)
    })
  }
  function crestArt(academy) {
    return canvas(384, 384, (q) => {
      q.translate(192, 192)
      q.fillStyle = '#17142d'
      q.strokeStyle = '#ffd385'
      q.lineWidth = 7
      q.beginPath()
      q.arc(0, 0, 185, 0, 2 * pi)
      q.fill()
      q.stroke()
      q.beginPath()
      q.arc(0, 0, 169, 0, 2 * pi)
      q.lineWidth = 2
      q.stroke()
      q.strokeStyle = academy ? '#66ffdd' : '#ff738e'
      q.shadowColor = q.strokeStyle
      q.shadowBlur = 14
      q.lineWidth = 10
      q.lineCap = q.lineJoin = 'round'
      if (academy) {
        for (const s of [-1, 1]) {
          q.beginPath()
          q.moveTo(0, 80)
          q.lineTo(0, -37)
          q.quadraticCurveTo(50 * s, -69, 107 * s, -55)
          q.lineTo(107 * s, 57)
          q.quadraticCurveTo(47 * s, 45, 0, 80)
          q.stroke()
          q.beginPath()
          q.moveTo(0, 102)
          q.quadraticCurveTo(62 * s, 67, 132 * s, 84)
          q.lineTo(132 * s, -33)
          q.stroke()
        }
        q.fillStyle = '#ffe2a0'
        q.fillRect(-4, -131, 8, 51)
        q.fillRect(-29, -110, 58, 8)
      } else {
        q.beginPath()
        q.moveTo(-111, 38)
        q.lineTo(-51, -27)
        q.lineTo(0, 8)
        q.lineTo(101, -94)
        q.lineTo(46, -94)
        q.moveTo(101, -94)
        q.lineTo(101, -39)
        q.stroke()
        q.shadowBlur = 0
        q.fillStyle = '#ffe2a0'
        for (let i = 0; i < 4; i++) q.fillRect(-96 + i * 52, 96, 34, [-43, -72, -61, -125][i])
      }
    })
  }
  for (const side of [-1, 1]) {
    const academy = side < 0,
      x = side * 13.5,
      accent = academy ? aqua : hot,
      wall = academy ? 0x13344b : 0x371b42
    shadow(x, 2.6, 22, 6)
    b(x, 2.15, -0.6, 15.5, 4.3, 2.6, wall)
    b(x, 4.29, 0.55, 15.8, 0.4, 5.35, blue)
    for (let i = 0; i < 3; i++) {
      const w = 16 - i * 1.27,
        y = 4.58 + i * 0.87
      b(x, y + 0.41, 0.3, w, 0.87, 4.9, wall)
      for (let k = 0; k < 2; k++) b(x, y + 0.1 + k * 0.24, 0.3, w + 0.09, 0.065, 5, k ? accent : gold, true)
    }
    b(x, 5.87, 2.92, 12.59, 3.35, 0.42, blue)
    panel(x, 5.87, 3.14, 12.6, 3.35, marquee(academy))
    panel(x, 8.68, 2.65, 3.56, 3.56, crestArt(academy), 0, false, true)
    for (const s of [-1, 1]) {
      b(x + s * 7.5, 2.1, 0.45, 0.5, 4.2, 4.1, wall)
      for (let j = 0; j < 3; j++) {
        const px = x + s * (7.62 - 0.26 * j)
        c(px, 2.08, 2.38, 0.12, 4.18, j === 1 ? accent : gold, true)
        c(px, 0.25, 2.38, 0.15, 0.5, 0x95495b)
      }
      for (let j = 0; j < 5; j++) {
        const px = x + s * (1.2 + j * 0.84)
        const top = 8.46 - j * 0.31
        b(px, (top + 6) / 2, 1.96, 0.75, top - 6, 0.35, wall)
        b(px, top, 1.96, 0.75, 0.07, 0.39, gold, true)
        b(px, (top + 6) / 2, 2.15, 0.09, top - 6, 0.05, accent, true)
      }
    }
    for (let j = -17; j <= 17; j++) ball(x + j * 0.42, 4.25, 3.26, 0.067, honey, true)
    for (let j = -3; j <= 3; j++) b(x + j * 2, 4.06, 0.47, 0.045, 0.04, 4, honey, true)
    b(x, 0.055, 2.17, 14.7, 0.01, 7.1, wall, true)
    for (const s of [-1, 1]) {
      b(x, 0.07, 2.17 + s * 3.4, 14.45, 0.01, 0.055, gold, true)
      b(x + s * 7.2, 0.07, 2.17, 0.055, 0.01, 6.8, gold, true)
    }
  }
  // Academy reading room with bookshelves and a central lesson board.
  for (const side of [-1, 1]) {
    const x = -13.5 + side * 5.3
    b(x, 2.03, 0.3, 3.9, 4.06, 3.2, blue)
    for (let row = 0; row < 5; row++) {
      const y = 0.52 + 0.68 * row
      b(x, y, 2.13, 3.83, 0.085, 0.49, 0x9c584b)
      b(x, y, 2.38, 3.8, 0.03, 0.02, gold, true)
      for (let k = 0; k < 15; k++) {
        const height = 0.37 + ((row + k * 9) % 5) * 0.049
        const color = [0x9e405e, 0x64c7bd, 0xf2be7a, 0xce6774, 0x7e87c3][(k + row * 7) % 5]
        b(x - 1.65 + k * 0.23, y + height / 2 + 0.05, 2.13, 0.21, height, 0.36, color)
      }
    }
    c(x - side * 1.87, 2.04, 2.25, 0.15, 4.08, gold, true)
    b(x - side * 1.87, 2.04, 2.41, 0.07, 4.08, 0.04, aqua, true)
  }
  sign('Learn leverage', -13.5, 3.42, 2.19, 6.1, 0.98, gold, jade, true)
  const lesson = canvas(780, 366, (q, w, h) => {
    q.fillStyle = '#133c40'
    q.fillRect(0, 0, w, h)
    q.strokeStyle = '#ffc673'
    q.lineWidth = 7
    q.strokeRect(5, 5, w - 10, h - 10)
    q.fillStyle = '#fff4c4'
    q.font = 'bold 36px Arial'
    q.fillText('Move to liquidation', 50, 75)
    for (const [y, label, move, width, color] of [
      [160, '500×', '0.20%', 350, '#62f8d6'],
      [265, '2,000×', '0.05%', 87.5, '#ff7998'],
    ]) {
      q.fillStyle = '#fff'
      q.fillText(label, 50, y + 11)
      q.fillStyle = color
      q.fillRect(213, y - 19, width, 38)
      q.fillText(move, 605, y + 11)
    }
  })
  panel(-13.7, 1.67, 0.73, 5.1, 2.39, lesson)
  // Arena practice bays, each with a distinct entry mat and candlestick display.
  c(13.5, 2.04, 2.2, 0.2, 4.08, gold, true)
  for (const i of [7, 8]) {
    const x = seats[i][0],
      tint = i === 7 ? hot : aqua
    sign(games[i][0], x, 3.42, 2.19, 6.3, 0.98, gold, blue, true)
    // Illustrative candlesticks along the back walls.
    const levels =
      i === 7
        ? [4, 3, 5, 7, 6, 9, 13, 14, 11, 12, 9, 6, 7, 2]
        : [10, 13, 9, 7, 8, 5, 2, 6, 5, 8, 11, 9, 12, 14]
    b(x, 1.6, 0.75, 6.8, 2.6, 0.12, blue, true)
    for (let j = 0; j < 5; j++) b(x, 0.55 + j * 0.52, 0.86, 6.64, 0.017, 0.03, 0x473052, true)
    for (let j = 0; j < levels.length - 1; j++) {
      const open = levels[j],
        close = levels[j + 1]
      const px = x + (j - 6) * 0.43 + 0.31
      const y = 0.55 + (open + close) * 0.068
      const h = Math.abs(close - open) * 0.136
      const color = close > open ? aqua : hot
      b(px, y, 0.94, 0.28, h, 0.08, color, true)
      b(px, y, 0.94, 0.05, h + 0.37, 0.08, color, true)
    }
    for (let s of [-1, 1]) b(x + 3.26 * s, 0.083, 2.31, 0.064, 0.02, 6.41, tint, true)
  }
  // Aurora
  const ax = -18
  b(ax, 4.15, -34.7, 34, 8.4, 0.6, blue)
  b(ax, 8.34, -23, 34, 0.38, 24, black)
  for (const x of [-34.8, -1.9]) b(x, 4, -23, 0.6, 8, 24, black)
  for (const s of [-1, 1]) {
    const x = ax + s * 10.3
    b(x, 4, -11.4, 13.8, 8, 1.1, blue)
    for (let i = 0; i < 4; i++) {
      const u = ax + s * (4.1 + i * 3.32)
      b(u, 2.65, -10.66, 0.26, 5.3, 0.5, gold, true)
      b(u, 2.65, -10.35, 0.1, 5.3, 0.05, s > 0 ? aqua : hot, true)
      if (i === 3) continue
      for (let n = 0; n < 2; n++)
        for (let y of [-1, 1])
          for (let k of [-1, 1]) {
            const a = u + s * 1.62
            beam(
              a,
              2.58 + y * (2.14 - n * 0.6),
              -10.63,
              a + k * (1.22 - 0.37 * n),
              2.58,
              -10.63,
              0.042,
              n ? aqua : gold,
            )
          }
    }
    for (let l = 0; l < 5; l++) b(x, 5.34 + l * 0.52, -10.61, 13.8, 0.067, 0.13, l % 2 ? gold : hot, true)
  }
  b(ax, 6.8, -11.5, 34, 3, 1.1, blue)
  for (let j = -20; j <= 20; j++) {
    let h = 2 + Math.max(0, 11 - Math.abs(j) * 0.69)
    const x = -22.5 + j * 0.57
    b(x, 7.3 + h / 2, -13, 0.52, h, 0.83, blue)
    b(x, 7.3 + h / 2, -12.55, 0.114, h, 0.1, Math.abs(j) % 4 ? hot : aqua, true)
    b(x, 7.3 + h, -12.6, 0.35, 0.12, 0.6, gold, true)
  }
  const deco = canvas(1024, 518, (ctx, w, h) => {
    ctx.translate(w / 2, h)
    ctx.fillStyle = '#251736'
    ctx.strokeStyle = '#ffc475'
    ctx.lineWidth = 6
    for (let r of [509, 476, 270, 241]) {
      ctx.beginPath()
      ctx.arc(0, 0, r, pi, pi * 2)
      ctx.fill()
      ctx.stroke()
    }
    for (let i = 0; i < 25; i++) {
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(501 * Math.cos((i * pi) / 24), -501 * Math.sin((i * pi) / 24))
      ctx.stroke()
    }
    ctx.fillStyle = '#ffaf57'
    ctx.beginPath()
    ctx.arc(0, 0, 218, pi, pi * 2)
    ctx.fill()
    for (let y = -160; y < 0; y += 30) {
      ctx.fillStyle = '#e34575'
      ctx.fillRect(-Math.sqrt(218 ** 2 - y * y), y, 2 * Math.sqrt(218 ** 2 - y * y), 11)
    }
  })
  panel(-21.9, 13.56, -11.75, 14.2, 7.15, deco, 0, false, true)
  sign('AURORA CASINO', ax, 6.8, -10.3, 16.6, 2.67, hot)
  for (let s of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const x = ax + s * (3.69 + i * 0.48)
      c(x, 2.6, -10.34, 0.16, 5.18, i % 2 ? creamColor() : gold, true)
      c(x, 0.32, -10.34, 0.24, 0.65, 0xab603a)
    }
  function creamColor() {
    return 0xfff0db
  }
  // Carpet and playable casino interior
  const carpet = canvas(512, 512, (q, w) => {
    q.fillStyle = '#251630'
    q.fillRect(0, 0, w, w)
    q.strokeStyle = '#714368'
    q.lineWidth = 2
    for (let i = -4; i < 9; i++)
      for (let s of [-1, 1]) {
        q.beginPath()
        q.moveTo(0, i * 128)
        q.lineTo(512, i * 128 + 512 * s)
        q.stroke()
      }
    q.fillStyle = '#de9674'
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) if (i % 2 === j % 2) q.fillRect(i * 64 - 3, j * 64 - 3, 6, 6)
  })
  carpet.wrapS = carpet.wrapT = T.RepeatWrapping
  carpet.repeat.set(4, 3)
  panel(ax, 0.05, -23, 33.8, 24, carpet, 0, true)
  b(ax, 0.07, -19, 5.75, 0.04, 16, 0x901642, true)
  for (let s of [-1, 1])
    for (let k of [0, 1]) b(ax + s * (2.45 + k * 0.28), 0.1, -19, 0.05, 0.02, 16, gold, true)
  for (let j = 0; j < 15; j++) b(ax, 0.097, -11.6 - j, 0.16, 0.01, 0.16, gold, true, 0, pi / 4)
  for (let j = -4; j < 5; j++) b(ax + j * 3.65, 8.08, -23, 0.06, 0.06, 24, honey, true)
  for (let j = 0; j < 6; j++) b(ax, 8.08, -11 - j * 4, 33, 0.06, 0.066, gold, true)
  for (let z of [-14, -22, -29]) {
    for (let i = 0; i < 4; i++) {
      c(ax, 7.6 - i * 0.44, z, 2.2 - i * 0.4, 0.2, gold, true)
      for (let j = 0; j < 22; j++)
        c(
          ax + Math.cos((j * pi) / 11) * (2 - i * 0.4),
          7.31 - i * 0.44,
          z + Math.sin((j * pi) / 11) * (2 - i * 0.4),
          0.065,
          0.57,
          honey,
          true,
        )
    }
    for (let s of [-1, 1]) {
      let x = ax + s * 11.6
      c(x, 4, z, 0.37, 8, 0x811748)
      for (let y of [0.4, 7.6]) c(x, y, z, 0.49, 0.29, gold, true)
    }
  }
  for (let i = 0; i < 3; i++) {
    b(ax, 1.7 + i * 0.85, -33.5, 18, 0.14, 0.8, gold, true)
    for (let j = 0; j < 40; j++) {
      let x = ax - 8.5 + j * 0.44
      c(x, 2 + i * 0.85, -33.5, 0.13, 0.45, [hot, aqua, gold, 0x728bcd][Math.floor(rand() * 4)], true)
      c(x, 2.27 + i * 0.85, -33.5, 0.059, 0.18, gold)
    }
  }
  sign('AURORA', ax, 5.45, -34.28, 9, 2, hot)
  b(ax, 0.72, -32, 21, 1.42, 1.6, 0x73153e)
  b(ax, 1.51, -32, 21.3, 0.15, 1.7, gold)
  for (let x of [-33, -3])
    for (let i = 0; i < 8; i++) {
      let z = -15 - i * 2.38,
        d = x < -20 ? 1 : -1
      b(x, 1.43, z, 1.5, 2.78, 2.25, 0x5e2449)
      sign('★ 777 ★', x + d * 0.77, 2, z, 2.05, 1.03, i % 2 ? aqua : hot, blue, true, (d * pi) / 2)
      b(x + d * 0.8, 1.23, z, 0.36, 0.18, 2, gold, true)
      c(x + d * 1.69, 0.44, z, 0.21, 0.84, gold)
      c(x + d * 1.69, 0.88, z, 0.43, 0.18, hot)
    }
  for (let [i, [x, z]] of seats.entries()) {
    if (i < 1 || i === 2 || i > 6) continue
    const X = x < ax ? x - 1 : x > ax ? x + 1 : x,
      Z = i === 1 || i === 6 ? -28 : z - 2
    c(X, 0.52, Z, 0.67, 0.92, 0x792848)
    c(X, 1, Z, 2.11, 0.29, black)
    c(X, 1.16, Z, 2.09, 0.09, gold, true)
    c(X, 1.22, Z, 2.01, 0.08, 0x047960)
    for (let j = 0; j < 7; j++) {
      const u = X + Math.cos((j * 2 * pi) / 7) * 2.6,
        v = Z + Math.sin((j * 2 * pi) / 7) * 2.6
      if (v < Z + 2) {
        c(u, 0.39, v, 0.146, 0.72, gold)
        c(u, 0.74, v, 0.43, 0.23, 0xa12351)
      }
      const px = X + Math.cos((j * 2 * pi) / 7) * 1.42,
        pz = Z + Math.sin((j * 2 * pi) / 7) * 1.42
      for (let k = 0; k < j + 1; k++)
        c(px, 1.28 + k * 0.034, pz, 0.1, 0.032, [hot, blue, gold, aqua][j % 4], true)
      b(px + 0.25, 1.283, pz, 0.24, 0.02, 0.36, honey, true, 0, rand() * 3)
    }
    if (i === 3)
      for (let j = 0; j < 24; j++)
        b(
          X + 0.49 * Math.sin((j * pi) / 12),
          1.35,
          Z + 0.49 * Math.cos((j * pi) / 12),
          0.117,
          0.11,
          0.25,
          j % 2 ? hot : black,
          true,
          0,
          (j * pi) / 12,
        )
    sign(games[i][0], X, 2.64, Z, 3.4, 0.68, gold, black, true)
  }
  const dx = 18
  for (let s of [-1, 1]) {
    const x = dx + s * 9
    b(x, 2.64, -11.8, 12, 5.3, 1.45, jade)
    for (let j of [0, 1, 2]) b(x, 0.22 + j * 0.16, -11, 12, 0.09, 0.18, gold, true)
    for (let j = -2; j <= 2; j++) {
      b(x + j * 1.82, 2.04, -11, 1.76, 2.21, 0.2, 0x173349)
      b(x + j * 1.82, 2.04, -10.86, 0.06, 2.21, 0.1, gold, true)
      b(x + j * 1.82, 2.89, -10.86, 1.76, 0.13, 0.1, 0x88d0bc, true)
    }
    sign(s < 0 ? 'TICKETS' : 'CLUB PASS', x - s, 3.97, -10.91, 6.8, 1.13, gold, jade, true)
    for (let side of [-1, 1])
      for (let k = 0; k < 3; k++)
        b(x + side * (5.1 + 0.26 * k), 2.58, -10.81, 0.13, 5.1, 0.14, k % 2 ? aqua : gold, true)
  }
  for (let i = -10; i <= 10; i++) {
    const x = dx + i * 0.96
    beam(dx, 7.35, -11.72, x, 11.95 - Math.abs(i) * 0.23, -11.7, 0.11, i % 2 ? gold : aqua)
  }
  b(dx, 6.6, -11.84, 31, 3, 2, jade)
  for (let h of [5.05, 5.34, 8.18]) b(dx, h, -10.68, 31, 0.062, 0.08, gold, true)
  sign('ROYAL DERBY', dx, 6.84, -10.77, 20, 2.48, gold, blue, true)
  for (let k = -38; k <= 38; k++) ball(dx + k * 0.395, 5.54, -10.67, 0.074, honey, true)
  const crest = canvas(512, 512, (q) => {
    q.fillStyle = '#17203a'
    q.strokeStyle = '#ffd57b'
    q.lineWidth = 10
    q.beginPath()
    q.arc(256, 256, 244, 0, 2 * pi)
    q.fill()
    q.stroke()
    q.fillStyle = '#ffda87'
    q.textAlign = 'center'
    q.font = '400px Georgia'
    q.fillText('♞', 256, 385)
  })
  panel(18, 9.16, -11.32, 3.2, 3.2, crest, 0, false, true)
  // Racecourse and grandstand
  const turf = canvas(1024, 512, (q) => {
    q.fillStyle = '#19765c'
    q.fillRect(0, 0, 1024, 512)
    for (let j = 0; j < 14; j++) {
      q.fillStyle = '#ffffff0d'
      q.fillRect(j * 80, 0, 39, 512)
    }
    q.beginPath()
    q.roundRect(83, 78, 858, 356, 179)
    q.strokeStyle = '#ae6543'
    q.lineWidth = 136
    q.stroke()
    for (let i = -2; i <= 2; i++) {
      q.beginPath()
      q.roundRect(83 + i * 32, 78 + i * 32, 858 - i * 64, 356 - i * 64, 179 - i * 32)
      q.lineWidth = 3
      q.strokeStyle = '#ffe8bb'
      q.stroke()
    }
  })
  panel(18, 0.031, -27.4, 32, 16, turf, 0, true)
  for (let x = 2; x <= 34; x += 2) c(x, 0.47, -19.41, 0.064, 0.91, honey, true)
  for (let y of [0.45, 0.94]) b(18, y, -19.41, 32, 0.057, 0.063, honey, true)
  for (let i = 0; i < 7; i++) {
    b(18, 0.28 + i * 0.48, -35.7 - i * 0.63, 32, 0.5, 0.7, jade)
    for (let j = 0; j < 67; j++)
      ball(2 + j * 0.48, 0.62 + i * 0.48, -35.7 - i * 0.63, 0.205, [hot, honey, aqua, 0xff7938][j % 4])
  }
  sign('MIDNIGHT DERBY', 18, 5.14, -38, 16, 1.67, gold, blue, true)
  for (let x of [4, 32]) {
    c(x, 5.3, -35, 0.16, 10.6, black)
    b(x, 10, -35, 3.4, 1.5, 0.3, blue)
    for (let k = 0; k < 6; k++)
      for (let j of [0, 1]) ball(x - 1.25 + k * 0.5, 9.73 + j * 0.52, -34.8, 0.2, honey, true)
  }
  // Slowly turning observation wheel with level gondolas.
  const wheel = new T.Group()
  wheel.position.set(14, 11.2, -41)
  scene.add(wheel)
  for (let s of [-1, 1]) beam(14 + s * 5, 0, -41, 14, 11.2, -41, 0.23, jade, false)
  const cars = []
  for (const r of [9.6, 10, 1.2]) {
    const t = new T.Mesh(
      new T.TorusGeometry(r, 0.11, 6, 88),
      new T.MeshBasicMaterial({ color: r === 10 ? gold : blue }),
    )
    wheel.add(t)
  }
  for (let i = 0; i < 20; i++) {
    const a = (i * pi) / 10
    const spoke = new T.Mesh(geo.b, new T.MeshLambertMaterial({ color: 0x905270 }))
    spoke.scale.set(0.08, 10, 0.09)
    spoke.position.set(Math.sin(a) * 5, Math.cos(a) * 5, 0)
    spoke.rotation.z = -a
    wheel.add(spoke)
    let car = new T.Group()
    car.position.set(Math.sin(a) * 9.88, Math.cos(a) * 9.88, 0)
    const color = new T.MeshBasicMaterial({ color: [hot, gold, aqua, 0xff8a52][i % 4] })
    for (const y of [-0.42, -1.15]) {
      const a = new T.Mesh(geo.c, color)
      a.scale.set(0.58, 0.28, 0.58)
      a.position.y = y
      car.add(a)
    }
    const window = new T.Mesh(geo.c, new T.MeshBasicMaterial({ color: blue }))
    window.position.y = -0.8
    window.scale.set(0.51, 0.68, 0.51)
    car.add(window)
    wheel.add(car)
    cars.push(car)
  }
  for (const { g, mat, array } of Object.values(groups)) {
    const m = new T.InstancedMesh(g, mat, array.length)
    array.forEach(([matrix, k], i) => {
      m.setMatrixAt(i, matrix)
      m.setColorAt(i, k)
    })
    scene.add(m)
  }
  return (time, camera) => {
    sky.position.copy(camera.position)
    crystal.rotation.y = time
    crystal.position.y = 2.87 + 0.13 * Math.sin(time * 2)
    ring.rotation.y = time * 0.7
    wheel.rotation.z = time * 0.065
    cars.forEach((car) => (car.rotation.z = -wheel.rotation.z))
    drops.forEach(({ drop, wp }, j) => drop.position.copy(wp((time * 1.35 + j * 0.386) % 1)))
  }
}
