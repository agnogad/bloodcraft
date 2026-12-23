// Exercises the gameplay features: health/death/respawn, commands, crafting,
// map, statistics, advancements, containers and summoned mobs.
const path = require('path')
const root = path.resolve(__dirname, '../../minecraft-web-client')
const mc = require(path.join(root, 'node_modules/minecraft-protocol'))
const port = Number(process.argv[2] || 25599)
const version = process.argv[3] || '1.21.4'
const host = '127.0.0.1'

const seen = { chat: [], health: [], window: 0, items: 0, map: 0, adv: 0, stats: 0, spawns: 0, destroy: 0 }
const c = mc.createClient({ host, port, username: 'Tester', version, auth: 'offline' })
c.on('packet', (data, meta) => {
  if (meta.name === 'system_chat') {
    const t = data.content?.value?.text?.value
    if (t) seen.chat.push(t)
  }
  if (meta.name === 'update_health') seen.health.push(data.health)
  if (meta.name === 'open_window') seen.window++
  if (meta.name === 'window_items') seen.items++
  if (meta.name === 'map') seen.map++
  if (meta.name === 'advancements') seen.adv++
  if (meta.name === 'statistics') seen.stats++
  if (meta.name === 'spawn_entity') seen.spawns++
  if (meta.name === 'entity_destroy') seen.destroy++
  if (meta.name === 'keep_alive') c.write('keep_alive', { keepAliveId: data.keepAliveId })
})
const wait = ms => new Promise(r => setTimeout(r, ms))
const say = async (msg) => {
  c.write('chat_message', { message: msg, timestamp: 0n, salt: 0n, signature: undefined, offset: 0, acknowledged: Buffer.alloc(3) })
  await wait(250)
}
c.on('login', async () => {
  await wait(1200)
  await say('/give chest 1')
  await say('/chest')
  await say('/craft planks')
  await say('/craft stick')
  await say('/smelt')
  await say('/map')
  await say('/stats')
  await say('/advancements')
  await say('/ken')
  await say('/damage 5')
  await say('/heal')
  await say('/summon cow')
  await say('/kill')
  await wait(300)
  c.write('client_command', { payload: 0 })
  await wait(500)
  // Place the chest from the hotbar: it should open a window.
  c.write('block_place', { hand: 0, location: { x: 1, y: 61, z: 1 }, direction: 1, cursorX: 0.5, cursorY: 1, cursorZ: 0.5, insideBlock: false, worldBorderHit: false, sequence: 2 })
  await wait(700)
  const ok = seen.health.includes(0) && seen.health.includes(20) &&
    seen.map > 0 && seen.adv > 0 && seen.stats > 0 &&
    seen.chat.some(t => t.includes('Gave 1 chest')) &&
    seen.chat.some(t => t.includes('Crafted')) &&
    seen.chat.some(t => t.includes('Stats:')) &&
    seen.window > 0 && seen.items > 0
  console.log(JSON.stringify(seen))
  console.log(ok ? 'FEATURES PASS' : 'FEATURES FAIL', JSON.stringify({ ok }))
  c.end()
  process.exit(ok ? 0 : 1)
})
setTimeout(() => { console.log('TIMEOUT', JSON.stringify(seen)); process.exit(1) }, 15000)
