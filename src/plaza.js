import * as T from 'three'
import { academy, build, places, seats, walls, pots } from './district.js'
import { visitor } from './guests.js'
import { games } from './tables.mjs'
const $ = (q) => document.querySelector(q),
  limit = T.MathUtils.clamp
const blocked = (x, z, r = 0.28) =>
  Math.abs(x) > 38.1 ||
  z < -41 ||
  z > 35.5 ||
  walls.some(([a, b, w, h]) => Math.abs(x - a) < w / 2 + r && Math.abs(z - b) < h / 2 + r) ||
  pots.some(([a, b, v]) => Math.hypot(x - a, z - b) < v + r)

function findPath(start, x, z) {
  if (blocked(x, z)) return []
  let q = [[Math.round(start.x), Math.round(start.z), null]],
    found = new Set()
  for (let i = 0; i < q.length; i++) {
    let next = q[i],
      [a, b] = next
    if (Math.hypot(a - x, b - z) < 0.77) {
      const trail = [[x, z]]
      while (next[2]) {
        trail.unshift(next.slice(0, 2))
        next = next[2]
      }
      return trail
    }
    for (const dx of [-1, 0, 1])
      for (const dz of [-1, 0, 1]) {
        let n = (a + dx) * 128 + b + dz
        if (found.has(n) || blocked(a + dx, b + dz, 0.36) || blocked(a + dx / 2, b + dz / 2, 0.34)) continue
        found.add(n)
        q.push([a + dx, b + dz, next])
      }
  }
  return []
}
export function plaza(host, play, toast) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(55, 1, 0.045, 230)
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.55))
  const canvas = renderer.domElement
  canvas.setAttribute('aria-label', 'Mirage Bay · Palm Plaza')
  host.append(canvas)
  const draw = build(scene)
  const me = visitor(0),
    pos = me.root.position
  pos.set(0, 0, 20)
  scene.add(me.root)
  const resize = () => {
    const w = host.clientWidth,
      h = host.clientHeight
    renderer.setSize(w, h)
    camera.aspect = w / h
    // Keep both pavilions in frame on landscape screens.
    camera.fov = limit(T.MathUtils.radToDeg(2 * Math.atan(0.94 / camera.aspect)), 55, 73)
    camera.updateProjectionMatrix()
  }
  resize()
  new ResizeObserver(resize).observe(host)
  // On portrait screens start by looking at the academy entrance.
  let yaw = camera.aspect < 1.16 ? Math.atan2(-academy[1], pos.z - academy[2]) : 0,
    pitch = -0.017,
    face = yaw,
    first = false,
    keys = {},
    drag = null,
    air = 0,
    dy = 0,
    path = [],
    target = null,
    near = -1,
    emote = 0
  const avatars = new Map(),
    locals = []
  for (let i = 0; i < 16; i++) {
    const a = visitor(i + 1)
    scene.add(a.root)
    locals.push(a)
  }

  function visitors(users) {
    for (const [k, actor] of avatars) {
      if (users.some((v) => v.id === k)) continue
      scene.remove(actor.root)
      actor.dispose()
      avatars.delete(k)
    }
    // Seat visitors still at the default spawn on separate spots along the
    // promenade, so a group entering the plaza does not occupy one avatar.
    let slot = 0
    for (const peer of users.slice().sort((a, b) => a.id.localeCompare(b.id))) {
      let row = peer
      if (peer.x === 0 && peer.z === 20) {
        const side = slot % 2 ? 1 : -1
        row = {
          ...peer,
          x: side * (1.35 + 2.1 * (Math.floor(slot / 2) % 3)),
          z: 18.4 - 1.65 * Math.floor(slot / 6),
        }
        slot++
      }
      if (!avatars.has(row.id)) {
        const actor = visitor(1 + (parseInt(row.id.slice(0, 2), 16) % 6))
        actor.root.position.set(row.x, 0, row.z)
        scene.add(actor.root)
        avatars.set(row.id, actor)
      }
      const actor = avatars.get(row.id)
      if (actor.dest?.name !== row.name) actor.label(row.name)
      actor.dest = row
    }
  }
  function stop() {
    path = []
    target = null
    $('#route').hidden = true
  }
  function go(dest, title) {
    const [x, z] = dest
    const course = findPath(pos, x, z)
    if (!course.length) return toast('Choose a spot on a clear walkway.')
    prev = performance.now()
    path = course
    target = { x, z, title }
    $('#route').hidden = false
  }
  function map(q, w, h) {
    const u = (x) => ((x + 44) * w) / 88,
      v = (z) => ((z + 46) * h) / 88
    q.fillStyle = '#133957'
    q.fillRect(0, 0, w, h)
    function rect(x, z, a, b, k, r = 0) {
      q.fillStyle = k
      q.beginPath()
      q.roundRect(u(x), v(z), (a * w) / 88, (b * h) / 88, r)
      q.fill()
    }
    rect(-39, -42, 78, 78, '#383656', 9)
    rect(-3, -42, 6, 78, '#69617a')
    rect(-39, -8, 78, 6, '#69617a')
    rect(-35, -35, 33, 24, '#a14474', 5)
    rect(2, -38, 32, 27, '#246859', 7)
    rect(-21, -12, 6, 7, '#b56a87')
    rect(15, -12, 6, 7, '#65b596')
    rect(-21.5, -2, 16, 7, '#24666d', 4)
    rect(5.5, -2, 16, 7, '#854265', 4)
    for (const [x, z] of pots) {
      q.fillStyle = '#439b88'
      q.beginPath()
      q.arc(u(x), v(z), w * 0.018, 0, 7)
      q.fill()
    }
    for (let j = 0; j < places.length; j++) {
      let [, x, z] = places[j]
      if (j === 2) z = -5
      q.fillStyle = ['#fc6b9f', '#50e4b6', '#fbd078', '#73bbef', '#c69afc', '#ff9854', '#61f4ea'][j]
      q.beginPath()
      q.arc(u(x), v(z), w * 0.041, 0, 7)
      q.fill()
      q.fillStyle = '#221936'
      q.textAlign = 'center'
      q.font = 'bold ' + w * 0.05 + 'px sans-serif'
      q.fillText(j + 1, u(x), v(z) + w * 0.017)
    }
    for (const actor of avatars.values()) {
      q.fillStyle = '#74fff3'
      q.beginPath()
      q.arc(u(actor.dest.x), v(actor.dest.z), w * 0.012, 0, Math.PI * 2)
      q.fill()
    }
    q.save()
    q.translate(u(pos.x), v(pos.z))
    q.rotate(-yaw)
    q.beginPath()
    q.moveTo(0, -0.046 * w)
    q.lineTo(0.03 * w, 0.031 * w)
    q.lineTo(0, 0.015 * w)
    q.lineTo(-0.03 * w, 0.031 * w)
    q.closePath()
    q.strokeStyle = '#1e1525'
    q.lineWidth = 4
    q.stroke()
    q.fillStyle = 'white'
    q.fill()
    q.restore()
  }
  const mini = $('#mini').getContext('2d')
  function view() {
    first = !first
    $('#camera').setAttribute('aria-label', first ? 'Third person' : 'First person')
    toast(first ? 'First person' : 'Third person')
  }
  const jump = () => {
    if (!air) dy = 5.6
  }
  window.addEventListener('keydown', (e) => {
    if ($('dialog').open) return
    const k = e.key.toLowerCase()
    if ([' ', 'arrowup', 'arrowdown', 'arrowright', 'arrowleft'].includes(k)) e.preventDefault()
    keys[k] = true
    if (!e.repeat) {
      if (k === 'c') view()
      if (k === 'e') {
        if (near === 'academy') $('#landmark button')?.click()
        else if (near >= 0) play(near)
      }
      if (k === ' ') jump()
      if (k === 'escape') stop()
    }
  })
  window.addEventListener('keyup', (e) => (keys[e.key.toLowerCase()] = false))
  window.addEventListener('blur', () => (keys = {}))
  document.querySelectorAll('[data-key]').forEach((el) => {
    el.onpointerdown = (e) => {
      el.setPointerCapture(e.pointerId)
      keys[el.dataset.key] = true
    }
    el.onlostpointercapture = () => (keys[el.dataset.key] = false)
  })
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    drag = { x: e.clientX, y: e.clientY, yaw, pitch, shift: false }
  }
  canvas.onpointermove = (e) => {
    if (!drag) return
    let dx = e.clientX - drag.x,
      dz = e.clientY - drag.y
    if (Math.abs(dx) + Math.abs(dz) > 5) drag.shift = true
    if (drag.shift) {
      yaw = drag.yaw - dx * 0.0048
      pitch = limit(drag.pitch - dz * 0.003, -0.67, 0.37)
      stop()
    }
  }
  canvas.onpointerup = (e) => {
    if (drag && !drag.shift) {
      const ray = new T.Raycaster()
      ray.setFromCamera(
        new T.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2),
        camera,
      )
      // Tapping a pavilion from the promenade guides the visitor to its entrance.
      const front = ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 0, 1), -3), new T.Vector3())
      if (
        camera.position.z > 3 &&
        front &&
        front.y > 0 &&
        front.y < 7.6 &&
        Math.abs(Math.abs(front.x) - 13.5) < 7.5
      ) {
        if (front.x < 0) go(academy.slice(1), academy[0])
        else {
          const index = front.x < 13.5 ? 7 : 8
          go(seats[index], games[index][0])
        }
      } else {
        const hit = ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), new T.Vector3())
        if (hit && !blocked(hit.x, hit.z)) go([hit.x, hit.z], 'Walk here')
      }
    }
    drag = null
  }
  canvas.onpointercancel = () => (drag = null)
  const angle = (v, goal, t) => v + Math.atan2(Math.sin(goal - v), Math.cos(goal - v)) * Math.min(1, t)
  let facingGoal = null
  function step(dt, time) {
    const modal = $('dialog').open
    if (modal) keys = {}
    const a = Number(!!(keys.w || keys.arrowup)) - Number(!!(keys.s || keys.arrowdown))
    const d = Number(!!(keys.d || keys.arrowright)) - Number(!!(keys.a || keys.arrowleft))
    let vx = d * Math.cos(yaw) - a * Math.sin(yaw),
      vz = -a * Math.cos(yaw) - d * Math.sin(yaw)
    let speed = keys.shift ? 7.9 : 4.8
    if (a || d || drag) {
      stop()
      facingGoal = null
    }
    if (path.length && !modal) {
      speed = 7.6
      let next = path[0]
      vx = next[0] - pos.x
      vz = next[1] - pos.z
      if (Math.hypot(vx, vz) < 0.28) {
        path.shift()
        if (!path.length) {
          if (target.title !== 'Walk here')
            facingGoal = target.z === 32 ? Math.PI : target.x === -30 ? Math.PI / 2 : 0
          stop()
          vx = vz = 0
        }
      }
      if (target) {
        const point = path[Math.min(4, path.length - 1)]
        yaw = angle(yaw, Math.atan2(pos.x - point[0], pos.z - point[1]), dt * 5)
        pitch += (-0.067 - pitch) * dt * 4
        $('#route').textContent =
          target.title + ' · ' + Math.ceil(Math.hypot(pos.x - target.x, pos.z - target.z)) + ' m  ×'
      }
    }
    if (facingGoal !== null && !path.length) {
      yaw = angle(yaw, facingGoal, dt * 6)
      face = yaw
      if (Math.cos(yaw - facingGoal) > 0.999) facingGoal = null
    }
    const dist = Math.hypot(vx, vz)
    if (dist) {
      const scale = Math.min(speed * dt, dist) / dist
      face = angle(face, Math.atan2(-vx, -vz), dt * 13)
      if (!blocked(pos.x + vx * scale, pos.z)) pos.x += vx * scale
      if (!blocked(pos.x, pos.z + vz * scale)) pos.z += vz * scale
    }
    dy -= dt * 15
    air = Math.max(0, air + dy * dt)
    if (!air) dy = 0
    me.root.rotation.y = face
    me.pose(dt, dist ? speed : 0, air, time < emote, time)
    const inside = pos.x < -1 && pos.z < -10 && pos.z > -35
    const zone =
      Math.abs(Math.abs(pos.x) - 13.5) < 7.6 && pos.z > -1.6 && pos.z < 6.5
        ? pos.x < 0
          ? academy[0]
          : 'Trading Arena'
        : inside
          ? 'Aurora Casino'
          : pos.x > 2 && pos.z < -10
            ? 'Royal Derby'
            : pos.z > 29
              ? 'Marina Walk'
              : pos.z < -35
                ? 'Sunset Point'
                : Math.hypot(pos.x, pos.z + 5) < 7
                  ? 'Diamond Fountain'
                  : 'Palm Plaza'
    if ($('#zone').textContent !== zone) $('#zone').textContent = zone
    const now =
      Math.hypot(pos.x - academy[1], pos.z - academy[2]) < 3.45
        ? 'academy'
        : seats.findIndex(([x, z]) => Math.hypot(pos.x - x, pos.z - z) < 3.45)
    if (now !== near) {
      near = now
      $('#landmark').innerHTML =
        near === 'academy'
          ? '<button data-do="academy" class="gold"><kbd>E</kbd> Trading Academy</button>'
          : near < 0
            ? ''
            : '<button data-game="' + near + '" class="gold"><kbd>E</kbd> ' + games[near][0] + '</button>'
    }
    let back = first ? 0 : inside ? 5.85 : 5.95
    for (let j = 0.2; j < back; j += 0.14) {
      const u = pos.x + Math.sin(yaw) * j,
        v = pos.z + Math.cos(yaw) * j
      if (blocked(u, v, 0.04)) {
        back = j - 0.15
        break
      }
    }
    me.body.visible = back > 0.64
    camera.position.set(
      pos.x + Math.sin(yaw) * back,
      air * 0.6 + (back > 0.6 ? Math.min(2.32, 1.48 + 0.148 * back) - Math.sin(pitch) * back : 1.64),
      pos.z + Math.cos(yaw) * back,
    )
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    for (let i = 0; i < locals.length; i++) {
      const a = locals[i],
        s = i % 2 ? 1 : -1,
        r = time * (0.21 + i * 0.005) + i * 4.21
      if (i < 8) {
        const z = i < 4 ? 9 : -8.9
        a.root.position.set(s * (10 + Math.sin(r) * 5.2), 0, z + Math.sin(r * 2) * 0.95)
        a.root.rotation.y = Math.atan2(-s * Math.cos(r), -0.35 * Math.cos(r * 2))
        a.pose(dt, 2.1, 0, false, time)
      } else {
        const [x, z, turn] = [
          [15, -16, 0],
          [-25, -30.35, 3.14],
          [-30.6, -23, 1.57],
          [-26, -21, 3.14],
          [-10, -21, 3.14],
          [-18, -30.35, 3.14],
          [-11, -30.35, 3.14],
          [21, -16, 0],
        ][i - 8]
        a.root.position.set(x, 0, z)
        a.root.rotation.y = turn
        a.pose(dt, 0, 0, false, time)
      }
    }
    for (const actor of avatars.values()) {
      let t = actor.dest,
        p = actor.root.position,
        dx = t.x - p.x,
        dz = t.z - p.z
      if (Math.hypot(dx, dz) > 0.15) actor.root.rotation.y = Math.atan2(-dx, -dz)
      p.x += dx * Math.min(1, dt * 4)
      p.z += dz * Math.min(1, dt * 4)
      actor.pose(dt, Math.hypot(dx, dz), 0, t.wave, time)
    }
    map(mini, 256, 256)
    draw(time, camera)
  }
  let prev = 0
  function frame(now) {
    requestAnimationFrame(frame)
    if (document.hidden || now - prev < 15 || ($('dialog').open && prev)) return
    // Keep collision checks small and let guided walks catch up on slow devices.
    let elapsed = Math.min(path.length ? 2 : 0.12, (now - prev) / 1000)
    prev = now
    while (elapsed > 0) {
      const dt = Math.min(0.05, elapsed)
      step(dt, now / 1000 - elapsed + dt)
      elapsed -= dt
    }
    renderer.render(scene, camera)
    $('#arrival').hidden = true
  }
  requestAnimationFrame(frame)
  return {
    view,
    jump,
    stop,
    go,
    map,
    visitors,
    position: pos,
    wave() {
      emote = performance.now() * 0.001 + 2.3
    },
  }
}
