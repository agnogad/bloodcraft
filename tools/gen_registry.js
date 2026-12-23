// Generates the 1.21.4 configuration-phase registry packets as raw framed
// bytes that Bloodcraft ships in data/registry/. Run from a checkout that has
// minecraft-protocol + minecraft-data available.
//
//   node tools/gen_registry.js <path-to-minecraft-web-client>
//
// Each output file is a complete framed packet (varint length + packet id +
// payload), ready to hand to the socket as-is.

const fs = require('fs')
const path = require('path')

const root = process.argv[2] || path.resolve(__dirname, '../../minecraft-web-client')
const mp = require(path.join(root, 'node_modules/minecraft-protocol'))
const mcData = require(path.join(root, 'node_modules/minecraft-data'))('1.21.4')

const outDir = path.resolve(__dirname, '../data/registry')
fs.mkdirSync(outDir, { recursive: true })

const ser = mp.createSerializer({ state: 'configuration', isServer: true, version: '1.21.4' })
const codec = mcData.loginPacket.dimensionCodec

// createPacketBuffer returns the payload only (packet id + fields, no length
// prefix). Bloodcraft sends these as-is, so prepend the varint length.
function varint (n) {
  const out = []
  let v = n
  while (true) {
    const low = v & 0x7f
    v >>>= 7
    if (v === 0) { out.push(low); break }
    out.push(low | 0x80)
  }
  return Buffer.from(out)
}

let index = []
let total = 0
for (const key of Object.keys(codec)) {
  const payload = ser.createPacketBuffer({ name: 'registry_data', params: codec[key] })
  const buf = Buffer.concat([varint(payload.length), payload])
  const safe = key.replace(/[^a-z0-9]+/gi, '_')
  fs.writeFileSync(path.join(outDir, safe + '.bin'), buf)
  index.push({ key, file: safe + '.bin', bytes: buf.length, entries: codec[key].entries.length })
  total += buf.length
}

fs.writeFileSync(path.join(outDir, 'index.json'), JSON.stringify({ version: '1.21.4', protocol: 769, total, packets: index }, null, 2))
console.log('wrote', index.length, 'registry packets,', total, 'bytes ->', outDir)
for (const e of index) console.log(' ', e.file, e.bytes)
