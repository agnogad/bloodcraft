// Checks that a block edit survives a server restart.
//
//   node tools/persist_client.js [port] [version] [phase]
//
// phase "edit" digs a block and exits; phase "check" connects and waits for the
// saved edit to be replayed. Run edit, restart the server, then check.

const path = require('path')
const root = path.resolve(__dirname, '../../minecraft-web-client')
const mc = require(path.join(root, 'node_modules/minecraft-protocol'))

const port = Number(process.argv[2] || 25599)
const version = process.argv[3] || '1.21.4'
const phase = process.argv[4] || 'edit'
const host = '127.0.0.1'

function log (...a) { console.log(new Date().toISOString().slice(11, 23), ...a) }

function connect (username) {
  return new Promise((resolve, reject) => {
    const client = mc.createClient({ host, port, username, version, auth: 'offline' })
    client.blockChanges = []
    client.on('error', (e) => log(username, 'error:', e.message))
    client.on('packet', (data, meta) => {
      if (meta.name === 'block_change') client.blockChanges.push(data)
      if (meta.name === 'keep_alive') client.write('keep_alive', { keepAliveId: data.keepAliveId })
    })
    client.on('login', () => resolve(client))
    setTimeout(() => reject(new Error(username + ' login timeout')), 12000)
  })
}

;(async () => {
  const c = await connect('Saffron')
  await new Promise(r => setTimeout(r, 1500))
  if (phase === 'edit') {
    // Dig the grass block at (4, 61, 4).
    c.write('block_dig', { status: 2, location: { x: 4, y: 61, z: 4 }, face: 1, sequence: 1 })
    await new Promise(r => setTimeout(r, 800))
    log('edit sent, blocks seen:', c.blockChanges.length)
    c.end()
    process.exit(0)
  }
  // check: the saved edit should be replayed on join.
  await new Promise(r => setTimeout(r, 1500))
  const found = c.blockChanges.some(b => b.location.x === 4 && b.location.y === 61 && b.location.z === 4 && b.type === 0)
  log('replayed blocks:', JSON.stringify(c.blockChanges))
  log(found ? 'PERSIST PASS' : 'PERSIST FAIL')
  c.end()
  process.exit(found ? 0 : 1)
})().catch(e => { log('PERSIST ERROR', e.message); process.exit(1) })
