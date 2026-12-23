// Walks the full handshake against Bloodcraft for every supported version.
//
//   node tools/multi_client.js [port] [version ...]
//
// For each version: status ping, login, configuration, play. Prints a row per
// version and exits non-zero if any version fails.

const path = require('path')
const root = path.resolve(__dirname, '../../minecraft-web-client')
const mc = require(path.join(root, 'node_modules/minecraft-protocol'))

const port = Number(process.argv[2] || 25599)
const host = '127.0.0.1'
const ALL = ['1.20.4', '1.20.6', '1.21.1', '1.21.3', '1.21.4', '1.21.5', '1.21.6', '1.21.8', '1.21.9', '1.21.11', '26.1']
const versions = process.argv.length > 3 ? process.argv.slice(3) : ALL

function log (...a) { console.log(...a) }

async function ping (version) {
  try {
    const res = await mc.ping({ host, port, version })
    return { ok: true, protocol: res.version.protocol, name: res.version.name }
  } catch (e) {
    return { ok: false, err: e.message }
  }
}

function login (version) {
  return new Promise((resolve) => {
    const client = mc.createClient({ host, port, username: 'Saffron', version, auth: 'offline' })
    const seen = { login: 0, registry: 0, chunks: 0, chat: 0, pos: false }
    let done = false
    const finish = (ok, extra) => {
      if (done) return
      done = true
      try { client.end() } catch {}
      resolve({ ok, seen, ...extra })
    }
    const timer = setTimeout(() => finish(false, { err: 'timeout ' + JSON.stringify(seen) }), 15000)

    client.on('error', (e) => { /* logged below via timeout or end */ })
    client.on('packet', (data, meta) => {
      if (meta.state === 'play' && meta.name === 'login') seen.login++
      if (meta.name === 'registry_data') seen.registry++
      if (meta.name === 'map_chunk') seen.chunks++
      if (meta.name === 'system_chat') seen.chat++
      if (meta.name === 'position') seen.pos = true
      if (meta.name === 'keep_alive') client.write('keep_alive', { keepAliveId: data.keepAliveId })
    })
    client.on('login', () => {
      setTimeout(() => {
        clearTimeout(timer)
        const ok = seen.login > 0 && seen.registry > 0 && seen.chunks > 0 && seen.pos
        finish(ok, ok ? {} : { err: 'incomplete ' + JSON.stringify(seen) })
      }, 3000)
    })
    client.on('end', (reason) => {
      if (!done && seen.login === 0) finish(false, { err: 'ended early: ' + reason })
    })
  })
}

;(async () => {
  let failures = 0
  for (const version of versions) {
    const p = await ping(version)
    const l = await login(version)
    const ok = p.ok && l.ok
    if (!ok) failures++
    log(
      (ok ? 'PASS' : 'FAIL').padEnd(5),
      version.padEnd(9),
      'ping=' + (p.ok ? p.protocol + '/' + p.name : 'ERR ' + p.err),
      'login=' + l.seen.login,
      'registry=' + l.seen.registry,
      'chunks=' + l.seen.chunks,
      'chat=' + l.seen.chat,
      'pos=' + l.seen.pos,
      l.err ? 'err=' + l.err : ''
    )
  }
  log(failures === 0 ? 'ALL VERSIONS PASS' : failures + ' VERSION(S) FAILED')
  process.exit(failures === 0 ? 0 : 1)
})()
