// Two real 1.21.4 clients: one sends chat and a command, both should see it.
//
//   node tools/chat_client.js [port]

const path = require('path')
const root = path.resolve(__dirname, '../../minecraft-web-client')
const mc = require(path.join(root, 'node_modules/minecraft-protocol'))

const port = Number(process.argv[2] || 25599)
const host = '127.0.0.1'

function log (...a) { console.log(new Date().toISOString().slice(11, 23), ...a) }

function connect (username) {
  return new Promise((resolve, reject) => {
    const client = mc.createClient({ host, port, username, version: '1.21.4', auth: 'offline' })
    client.chatLog = []
    client.on('error', (e) => log(username, 'error:', e.message))
    client.on('packet', (data, meta) => {
      if (meta.name === 'system_chat') {
        const t = data.content?.value?.text?.value
        if (t) { client.chatLog.push(t); log(username, 'CHAT <-', JSON.stringify(t)) }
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
  await new Promise(r => setTimeout(r, 800))
  send(a, '/list')
  await new Promise(r => setTimeout(r, 1200))

  log('A chat:', JSON.stringify(a.chatLog))
  log('B chat:', JSON.stringify(b.chatLog))
  const ok = a.chatLog.some(t => t.includes('selam bloodcraft')) &&
             b.chatLog.some(t => t.includes('selam bloodcraft')) &&
             a.chatLog.some(t => t.includes('1 player online'))
  log(ok ? 'CHAT PASS' : 'CHAT FAIL')
  a.end(); b.end()
  process.exit(ok ? 0 : 1)
})().catch(e => { log('CHAT ERROR', e.message); process.exit(1) })
