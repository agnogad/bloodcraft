// Connects a real 1.21.4 protocol client to Bloodcraft and walks the whole
// handshake: status ping, login, configuration, play. Prints what arrived.
//
//   node tools/smoke_client.js [port]

const path = require('path')
const root = path.resolve(__dirname, '../../minecraft-web-client')
const mc = require(path.join(root, 'node_modules/minecraft-protocol'))

const port = Number(process.argv[2] || 25599)
const host = '127.0.0.1'

function log (...a) { console.log(new Date().toISOString().slice(11, 23), ...a) }

async function ping () {
  const res = await mc.ping({ host, port, version: '1.21.4' })
  log('PING ok:', JSON.stringify(res))
}

function login () {
  return new Promise((resolve, reject) => {
    const client = mc.createClient({ host, port, username: 'Saffron', version: '1.21.4', auth: 'offline' })
    const seen = { login: 0, registry: 0, chunks: 0, chat: [], pos: null, keepAlive: 0 }
    const timer = setTimeout(() => { log('TIMEOUT', JSON.stringify(seen)); client.end(); reject(new Error('timeout')) }, 15000)

    client.on('error', (e) => log('client error:', e.message))
    client.on('packet', (data, meta) => {
      if (meta.state === 'play' && meta.name === 'login') { seen.login++; log('PLAY login packet: entityId', data.entityId, 'flat', data.worldState.isFlat) }
      if (meta.name === 'registry_data') seen.registry++
      if (meta.name === 'map_chunk') seen.chunks++
      if (meta.name === 'system_chat') { seen.chat.push(JSON.stringify(data.content)); log('CHAT:', JSON.stringify(data.content)) }
      if (meta.name === 'position') { seen.pos = { x: data.x, y: data.y, z: data.z }; log('POSITION', JSON.stringify(seen.pos)) }
      if (meta.name === 'keep_alive') { seen.keepAlive++; client.write('keep_alive', { keepAliveId: data.keepAliveId }) }
    })
    client.on('login', () => {
      log('LOGIN event: username', client.username, 'uuid', client.uuid)
      setTimeout(() => {
        log('SUMMARY', JSON.stringify({ ...seen, chat: seen.chat.length }))
        clearTimeout(timer)
        client.end()
        resolve(seen)
      }, 4000)
    })
    client.on('end', (r) => log('client end:', r))
  })
}

;(async () => {
  try {
    await ping()
    const seen = await login()
    const ok = seen.login > 0 && seen.registry >= 12 && seen.chunks > 0 && seen.pos !== null
    log(ok ? 'SMOKE PASS' : 'SMOKE FAIL', JSON.stringify({ login: seen.login, registry: seen.registry, chunks: seen.chunks, pos: seen.pos }))
    process.exit(ok ? 0 : 1)
  } catch (e) {
    log('SMOKE ERROR', e.message)
    process.exit(1)
  }
})()
