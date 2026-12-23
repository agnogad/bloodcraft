// Prints the reference sound_effect packet bytes for 1.21.4.
const mp = require('/home/agno/projects/minecraft-web-client/node_modules/minecraft-protocol')
const s = mp.createSerializer({ state: 'play', isServer: true, version: '1.21.4' })
const b = s.createPacketBuffer({
  name: 'sound_effect',
  params: { sound: { soundId: 0 }, soundCategory: 'master', x: 0, y: 64, z: 0, volume: 1, pitch: 1, seed: 0n },
})
console.log('ref len', b.length)
console.log([...b].map((x) => x.toString(16).padStart(2, '0')).join(' '))
