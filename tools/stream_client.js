// Moves a player across a chunk boundary and checks that new chunks arrive
// and the old ones are unloaded.
//
//   node tools/stream_client.js [port] [version]

const path = require('path')
const root = path.resolve(__dirname, '../../minecraft-web-client')
const mc = require(path.join(root, 'node_modules/minecraft-protocol'))

const port = Number(process.argv[2] || 25599)
const version = process.argv[3] || '1.21.4'
const host = '127.0.0.1'

function log (...a) { console.log(new Date().toISOString().slice(11, 23), ...a) }

function connect (username) {
  return new Promise((resolve, reject) => {
    const client = mc.createClient({ host, port, username, version, auth: 'offline' })
    client.chunks = new Set()
    client.unloads = []
    client.on('error', (e) => log(username, 'error:', e.message))
    client.on('packet', (data, meta) => {
      if (meta.name === 'map_chunk') client.chunks.add(data.x + ',' + data.z)
      if (meta.name === 'unload_chunk') client.unloads.push(data.chunkX + ',' + data.chunkZ)
      if (meta.name === 'keep_alive') client.write('keep_alive', { keepAliveId: data.keepAliveId })
    })
    client.on('login', () => resolve(client))
    setTimeout(() => reject(new Error(username + ' login timeout')), 12000)
  })
}

;(async () => {
  const c = await connect('Saffron')
  await new Promise(r => setTimeout(r, 2000))
  const initial = c.chunks.size
  log('initial chunks:', initial, 'unloads:', c.unloads.length)

  // Walk 32 blocks east: two chunks over. Send position packets like a client.
  // 1.20.4 uses onGround; 1.20.5+ uses a MovementFlags bitfield.
  const flags = version === '1.20.4' ? { onGround: true } : { onGround: true, hasHorizontalCollision: false }
  for (let x = 0.5; x <= 32.5; x += 0.5) {
    if (version === '1.20.4') {
      c.write('position', { x, y: 62, z: 0.5, onGround: true })
    } else {
      c.write('position', { x, y: 62, z: 0.5, flags })
    }
    await new Promise(r => setTimeout(r, 40))
  }
  await new Promise(r => setTimeout(r, 1500))

  log('after move chunks:', c.chunks.size, 'unloads:', c.unloads.length)
  const ok = c.chunks.size > initial && c.unloads.length > 0
  log(ok ? 'STREAM PASS' : 'STREAM FAIL', JSON.stringify({ initial, now: c.chunks.size, unloads: c.unloads.length }))
  c.end()
  process.exit(ok ? 0 : 1)
})().catch(e => { log('STREAM ERROR', e.message); process.exit(1) })
