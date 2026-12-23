// Two real clients: chat, a command, a block dig and a block place.
// Checks that the edit is broadcast to both players.
//
//   node tools/play_client.js [port] [version]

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
    client.chatLog = []
    client.blockChanges = []
    client.on('error', (e) => log(username, 'error:', e.message))
    client.on('packet', (data, meta) => {
      if (meta.name === 'system_chat') {
        const t = data.content?.value?.text?.value
        if (t) { client.chatLog.push(t); log(username, 'CHAT <-', JSON.stringify(t)) }
      }
      if (meta.name === 'block_change') {
        client.blockChanges.push(data)
        log(username, 'BLOCK <-', JSON.stringify(data))
      }
      if (meta.name === 'keep_alive') client.write('keep_alive', { keepAliveId: data.keepAliveId })
    })
    client.on('login', () => resolve(client))
    setTimeout(() => reject(new Error(username + ' login timeout')), 12000)
  })
}

;(async () => {
  const a = await connect('Saffron')
  const b = await connect('Quill')
  await new Promise(r => setTimeout(r, 1500))

  const send = (client, message) => client.write('chat_message', {
    message, timestamp: 0n, salt: 0n, signature: undefined, offset: 0, acknowledged: Buffer.alloc(3),
  })
  send(a, 'selam bloodcraft')
  await new Promise(r => setTimeout(r, 600))
  send(a, '/list')
  await new Promise(r => setTimeout(r, 600))
  send(a, '/pos')
  await new Promise(r => setTimeout(r, 600))

  // Dig the grass block at (0, 61, 0): status 2 = finish.
  const packed = (0n << 38n) | (0n << 12n) | 61n
  a.write('block_dig', { status: 2, location: { x: 0, y: 61, z: 0 }, face: 1, sequence: 1 })
  await new Promise(r => setTimeout(r, 800))

  // Place a block at (2, 61, 2): the server puts stone at y+1.
  a.write('block_place', {
    hand: 0, location: { x: 2, y: 61, z: 2 }, direction: 1,
    cursorX: 0.5, cursorY: 1, cursorZ: 0.5, insideBlock: false, worldBorderHit: false, sequence: 2,
  })
  await new Promise(r => setTimeout(r, 800))

  log('A chat:', JSON.stringify(a.chatLog))
  log('A blocks:', a.blockChanges.length, 'B blocks:', b.blockChanges.length)

  const chatOk = a.chatLog.some(t => t.includes('selam bloodcraft')) &&
                 b.chatLog.some(t => t.includes('selam bloodcraft')) &&
                 a.chatLog.some(t => t.includes('1 player online')) &&
                 a.chatLog.some(t => t.includes('Position:'))
  const editOk = a.blockChanges.length >= 2 && b.blockChanges.length >= 2
  log(chatOk && editOk ? 'PLAY PASS' : 'PLAY FAIL', JSON.stringify({ chatOk, editOk }))
  a.end(); b.end()
  process.exit(chatOk && editOk ? 0 : 1)
})().catch(e => { log('PLAY ERROR', e.message); process.exit(1) })
