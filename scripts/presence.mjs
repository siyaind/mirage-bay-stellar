const room = new Map()
// Only transient coordinates are shared within a single server instance.
export async function presence(req, res) {
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST' || req.headers['content-type'] !== 'application/json') {
    res.statusCode = 400
    return res.end('{}')
  }
  try {
    let input = req.body
    if (input === undefined) {
      input = ''
      for await (const chunk of req) {
        input += chunk
        if (input.length > 400) throw Error()
      }
    } else if (typeof input !== 'string') input = JSON.stringify(input)
    if (input.length > 400) throw Error()
    const { id, x, z, wave } = JSON.parse(input)
    if (
      typeof id !== 'string' ||
      !/^[a-f0-9]{8}$/.test(id) ||
      ![x, z].every((n) => Number.isFinite(n) && Math.abs(n) < 55)
    )
      throw Error()
    const now = Date.now()
    for (const [k, row] of room) if (now - row.time > 9000) room.delete(k)
    if (room.size < 60 || room.has(id))
      room.set(id, { id, x, z, time: now, wave: wave ? now : room.get(id)?.wave || 0 })
    res.end(
      JSON.stringify(
        [...room.values()].filter((a) => a.id !== id).map((a) => ({ ...a, wave: now - a.wave < 3000 })),
      ),
    )
  } catch {
    res.statusCode = 400
    res.end('{}')
  }
}
