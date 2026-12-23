// Generates the multi-version tables for Bloodcraft.
//
//   node tools/gen_versions.js [path-to-minecraft-web-client]
//
// Writes:
//   pkg/bloodcraft/versions.blood   — one Version record per protocol number
//   data/registry/<protocol>/NN.bin — framed registry packets for that version
//
// The packet ids and registry payloads come straight from minecraft-data, so
// nothing here is guessed.

const fs = require('fs')
const path = require('path')

const root = process.argv[2] || path.resolve(__dirname, '../../minecraft-web-client')
const mp = require(path.join(root, 'node_modules/minecraft-protocol'))
const mcData = require(path.join(root, 'node_modules/minecraft-data'))

// protocol -> [minecraft-data version to read, name shown in the server list]
const VERSIONS = [
  [765, '1.20.4', '1.20.4'],
  [766, '1.20.5', '1.20.6'],
  [767, '1.21.1', '1.21.1'],
  [768, '1.21.3', '1.21.3'],
  [769, '1.21.4', '1.21.4'],
  [770, '1.21.5', '1.21.5'],
  [771, '1.21.6', '1.21.6'],
  [772, '1.21.8', '1.21.8'],
  [773, '1.21.9', '1.21.9'],
  [774, '1.21.11', '1.21.11'],
  [775, '26.1', '26.1'],
]

const WANT = {
  'play.toClient': [
    'login', 'keep_alive', 'position', 'spawn_position', 'update_time', 'game_state_change',
    'system_chat', 'chunk_batch_start', 'chunk_batch_finished', 'map_chunk', 'update_view_distance',
    'update_view_position', 'player_info', 'abilities', 'difficulty', 'update_health', 'held_item_slot',
    'block_change', 'multi_block_change', 'unload_chunk', 'player_remove', 'spawn_entity',
    'entity_teleport', 'rel_entity_move', 'entity_move_look', 'entity_look', 'entity_head_rotation',
    'entity_metadata', 'entity_equipment', 'entity_destroy', 'set_slot', 'set_cursor_item', 'window_items', 'open_window',
    'close_window', 'set_player_inventory', 'player_chat', 'action_bar', 'set_title_text',
    'set_title_subtitle', 'set_title_time', 'clear_titles', 'boss_bar', 'world_particles', 'tab_complete', 'declare_commands',
    'tags', 'update_light', 'sound_effect', 'experience', 'kick_disconnect', 'respawn',
    'block_break_animation', 'acknowledge_player_digging', 'tile_entity_data', 'block_action',
    'playerlist_header', 'server_data', 'update_attributes', 'entity_velocity', 'set_passengers',
    'attach_entity', 'entity_status', 'animation', 'world_border_center', 'world_border_size',
    'world_border_lerp_size', 'world_border_warning_delay', 'world_border_warning_reach', 'camera',
    'stop_sound', 'remove_entity_effect', 'hurt_animation', 'damage_event', 'death_combat_event',
    'enter_combat_event', 'end_combat_event', 'scoreboard_objective', 'scoreboard_score',
    'scoreboard_display_objective', 'teams', 'reset_score', 'recipe_book_add', 'recipe_book_remove',
    'recipe_book_settings', 'select_advancement_tab', 'advancements', 'statistics', 'chunk_biomes',
    'open_book', 'open_sign_entity', 'trade_list', 'map', 'set_cooldown', 'chat_suggestions',
    'hide_message', 'debug_sample', 'sync_entity_position', 'move_minecart', 'vehicle_move',
    'open_horse_window', 'set_projectile_power', 'collect', 'nbt_query_response', 'ping',
    'ping_response', 'declare_recipes', 'explosion', 'initialize_world_border', 'start_configuration',
  ],
  'play.toServer': [
    'keep_alive', 'position', 'position_look', 'look', 'flying', 'abilities', 'set_difficulty',
    'held_item_slot', 'chat_message', 'chat_command', 'chat_command_signed', 'settings', 'block_dig',
    'block_place', 'teleport_confirm', 'client_command', 'chunk_batch_received',
    'configuration_acknowledged', 'set_slot_state', 'close_window', 'pong', 'custom_payload',
    'resource_pack_receive', 'tab_complete', 'vehicle_move', 'use_item', 'use_entity', 'arm_animation',
    'player_input', 'player_loaded', 'pick_item_from_block', 'pick_item_from_entity', 'query_block_nbt',
    'query_entity_nbt', 'generate_structure', 'lock_difficulty', 'select_bundle_item',
    'message_acknowledgement', 'chat_session_update', 'enchant_item', 'window_click', 'edit_book',
    'advancement_tab', 'select_trade', 'update_command_block', 'update_jigsaw_block',
    'update_structure_block', 'update_sign', 'spectate', 'set_creative_slot', 'set_beacon_effect',
    'name_item', 'displayed_recipe', 'recipe_book', 'ping_request', 'craft_recipe_request',
    'debug_sample_subscription', 'cookie_response', 'tick_end',
  ],
  'login.toClient': ['disconnect', 'success', 'compress', 'cookie_request', 'login_plugin_request'],
  'login.toServer': ['login_start', 'login_acknowledged', 'encryption_begin', 'login_plugin_response', 'cookie_response'],
  'configuration.toClient': [
    'registry_data', 'finish_configuration', 'keep_alive', 'disconnect', 'ping', 'tags',
    'cookie_request', 'store_cookie', 'transfer', 'select_known_packs', 'custom_payload',
    'remove_resource_pack', 'add_resource_pack', 'server_links', 'custom_report_details',
    'reset_chat', 'feature_flags',
  ],
  'configuration.toServer': [
    'settings', 'finish_configuration', 'keep_alive', 'pong', 'select_known_packs', 'custom_payload',
    'resource_pack_receive', 'server_links', 'custom_report_details', 'cookie_response',
  ],
  'status.toClient': ['server_info', 'ping'],
  'status.toServer': ['ping_start', 'ping'],
  'handshaking.toServer': ['set_protocol', 'legacy_server_list_ping'],
}

function idsFor (d) {
  const out = {}
  for (const [key, names] of Object.entries(WANT)) {
    const [state, dir] = key.split('.')
    const types = d.protocol[state] && d.protocol[state][dir] && d.protocol[state][dir].types
    if (!types || !types.packet) continue
    for (const field of types.packet[1]) {
      if (field.name !== 'name') continue
      const mappings = field.type[1].mappings
      for (const [hex, name] of Object.entries(mappings)) {
        if (names.includes(name)) out[key + '.' + name] = parseInt(hex, 16)
      }
    }
  }
  return out
}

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

// ---- registry blobs --------------------------------------------------

const regRoot = path.resolve(__dirname, '../data/registry')
fs.mkdirSync(regRoot, { recursive: true })

function writeRegistry (protocol, dataVersion) {
  const dir = path.join(regRoot, String(protocol))
  fs.rmSync(dir, { recursive: true, force: true })
  fs.mkdirSync(dir, { recursive: true })

  const d = mcData(dataVersion)
  const codec = d.loginPacket && d.loginPacket.dimensionCodec
  if (!codec) throw new Error('no dimensionCodec for ' + dataVersion)

  const ser = mp.createSerializer({ state: 'configuration', isServer: true, version: dataVersion })
  const packets = []

  if (protocol < 766) {
    // 1.20.4: one registry_data packet holding the whole codec NBT.
    const payload = ser.createPacketBuffer({ name: 'registry_data', params: { codec } })
    packets.push(Buffer.concat([varint(payload.length), payload]))
  } else {
    // 1.20.5+: one registry_data packet per registry.
    for (const key of Object.keys(codec)) {
      const payload = ser.createPacketBuffer({ name: 'registry_data', params: codec[key] })
      packets.push(Buffer.concat([varint(payload.length), payload]))
    }
  }

  let total = 0
  packets.forEach((buf, i) => {
    fs.writeFileSync(path.join(dir, String(i).padStart(2, '0') + '.bin'), buf)
    total += buf.length
  })
  return { count: packets.length, bytes: total }
}

// ---- emit versions.blood --------------------------------------------

const rows = []
const allKeys = new Set()

for (const [protocol, dataVersion, name] of VERSIONS) {
  const d = mcData(dataVersion)
  const ids = idsFor(d)
  for (const k of Object.keys(ids)) allKeys.add(k)
  const reg = writeRegistry(protocol, dataVersion)
  rows.push({ protocol, dataVersion, name, ids, reg })
  console.log(protocol, name, 'ids', Object.keys(ids).length, 'registry', reg.count, 'packets', reg.bytes, 'bytes')
}

const keys = [...allKeys].sort()
const fieldName = (k) => k.replace(/\./g, '_')
const NEWEST = VERSIONS[VERSIONS.length - 1][0]
const OLDEST = VERSIONS[0][0]

// Item ids differ per version, so they ride in the same table.
const ITEMS = ['stone', 'dirt', 'diamond', 'oak_planks', 'diamond_sword', 'stick', 'wooden_pickaxe', 'wooden_axe', 'wooden_sword', 'apple', 'bread', 'wheat', 'wheat_seeds', 'coal', 'raw_iron', 'iron_ingot', 'oak_log', 'cobblestone', 'crafting_table', 'chest', 'furnace', 'torch', 'redstone_block', 'redstone_lamp', 'redstone_torch', 'lever', 'glass', 'bow', 'arrow', 'iron_sword', 'iron_pickaxe', 'golden_apple', 'cooked_beef', 'rotten_flesh', 'bone', 'string', 'gunpowder', 'leather', 'white_wool', 'egg', 'feather', 'iron_chestplate', 'sand', 'filled_map', 'wooden_hoe', 'stone_sword', 'stone_pickaxe', 'stone_axe', 'stone_shovel', 'stone_hoe', 'iron_axe', 'iron_shovel', 'iron_hoe', 'diamond_pickaxe', 'diamond_axe', 'diamond_shovel', 'diamond_hoe', 'golden_pickaxe', 'golden_sword', 'iron_helmet', 'iron_leggings', 'iron_boots', 'leather_helmet', 'leather_chestplate', 'leather_leggings', 'leather_boots', 'porkchop', 'beef', 'chicken', 'mutton', 'cooked_porkchop', 'cooked_chicken', 'cooked_mutton', 'potato', 'carrot', 'golden_carrot', 'melon_slice', 'pumpkin_pie', 'cake', 'cookie', 'sugar', 'paper', 'book', 'bucket', 'water_bucket', 'lava_bucket', 'flint', 'flint_and_steel', 'shears', 'fishing_rod', 'compass', 'clock', 'experience_bottle', 'ender_pearl', 'blaze_rod', 'nether_wart', 'ghast_tear', 'magma_cream', 'spider_eye', 'fermented_spider_eye', 'glowstone_dust', 'redstone', 'glowstone', 'gold_ingot', 'sugar_cane', 'bookshelf', 'raw_gold', 'tnt']
// Block state ids and entity type ids differ per version too.
const BLOCKS = ['air', 'stone', 'grass_block', 'dirt', 'bedrock', 'water', 'sand', 'gravel', 'oak_log', 'oak_leaves', 'coal_ore', 'iron_ore', 'cobblestone', 'oak_planks', 'crafting_table', 'chest', 'furnace', 'farmland', 'wheat', 'torch', 'redstone_block', 'redstone_lamp', 'redstone_torch', 'redstone_wire', 'lever', 'glass', 'snow_block', 'sandstone', 'cactus', 'obsidian', 'netherrack', 'end_stone', 'lava', 'stone_bricks', 'bricks', 'glass_pane', 'oak_door', 'oak_fence', 'ladder', 'bookshelf', 'enchanting_table', 'anvil', 'brewing_stand', 'hay_block', 'pumpkin', 'melon', 'sugar_cane', 'ice', 'clay', 'mossy_cobblestone', 'smooth_stone', 'iron_block', 'gold_block', 'diamond_block', 'coal_block', 'redstone_ore', 'gold_ore', 'diamond_ore', 'lapis_ore', 'birch_log', 'birch_leaves', 'spruce_log', 'spruce_leaves', 'podzol', 'mycelium', 'terracotta', 'red_sand', 'dead_bush', 'glowstone', 'soul_sand', 'magma_block', 'end_portal_frame', 'purpur_block', 'tnt', 'stone_slab']
const ENTITIES = ['player', 'zombie', 'cow', 'pig', 'sheep', 'item', 'armor_stand', 'skeleton', 'creeper', 'spider', 'chicken', 'villager', 'arrow', 'item_frame', 'boat', 'wolf', 'bat', 'slime', 'enderman', 'zombified_piglin', 'blaze', 'ghast']
const BIOMES = ['plains', 'forest', 'desert', 'ocean', 'snowy_plains', 'windswept_hills', 'beach', 'taiga', 'jungle']
const EXTRA_BLOCKS = ['redstone_lamp_lit', 'wheat_ripe', 'lever_on']
for (const r of rows) {
  const d = mcData(r.dataVersion)
  r.items = {}
  for (const name of ITEMS) {
    const item = Object.values(d.items).find((i) => i.name === name)
    r.items[name] = item ? item.id : 0
  }
  r.blocks = {}
  for (const name of BLOCKS) {
    const b = Object.values(d.blocks).find((x) => x.name === name)
    r.blocks[name] = b ? b.minStateId : 0
  }
  r.entities = {}
  for (const name of ENTITIES) {
    const e = Object.values(d.entities).find((x) => x.name === name)
    r.entities[name] = e ? e.id : 0
  }
  r.extraBlocks = {}
  const extraSource = { redstone_lamp_lit: 'redstone_lamp', wheat_ripe: 'wheat', lever_on: 'lever' }
  for (const name of EXTRA_BLOCKS) {
    const b = d.blocksByName[extraSource[name]]
    r.extraBlocks[name] = b ? b.maxStateId : 0
  }
  r.biomes = {}
  const codecBiome = d.loginPacket && d.loginPacket.dimensionCodec && d.loginPacket.dimensionCodec['minecraft:worldgen/biome']
  const biomeList = codecBiome && (codecBiome.entries || codecBiome.value || codecBiome)
  for (const name of BIOMES) {
    let id = 0
    if (Array.isArray(biomeList)) {
      const at = biomeList.findIndex((e) => (e.key || '') === 'minecraft:' + name)
      if (at >= 0) id = at
    }
    r.biomes[name] = id
  }
}

function literal (r, indent) {
  let s = ''
  s += indent + 'Version {\n'
  s += indent + '    protocol: ' + r.protocol + 'u64,\n'
  s += indent + '    name: "' + r.name + '",\n'
  s += indent + '    registry_packets: ' + r.reg.count + 'u64,\n'
  for (const name of ITEMS) {
    s += indent + '    item_' + name + ': ' + r.items[name] + 'u64,\n'
  }
  for (const name of BLOCKS) {
    s += indent + '    block_' + name + ': ' + r.blocks[name] + 'u64,\n'
  }
  for (const name of ENTITIES) {
    s += indent + '    entity_' + name + ': ' + r.entities[name] + 'u64,\n'
  }
  for (const name of BIOMES) {
    s += indent + '    biome_' + name + ': ' + r.biomes[name] + 'u64,\n'
  }
  for (const name of EXTRA_BLOCKS) {
    s += indent + '    block_' + name + ': ' + r.extraBlocks[name] + 'u64,\n'
  }
  for (const k of keys) {
    const val = r.ids[k] === undefined ? 0 : r.ids[k]
    s += indent + '    ' + fieldName(k) + ': ' + val + 'u64,\n'
  }
  s += indent + '}'
  return s
}

let out = ''
out += 'namespace bloodcraft.versions\n\n'
out += '// GENERATED by tools/gen_versions.js — do not edit by hand.\n'
out += '// One Version record per protocol number, with the packet ids that\n'
out += '// version uses. `registry_packets` is how many framed registry_data\n'
out += '// blobs live in data/registry/<protocol>/.\n\n'
out += 'pub struct Version {\n'
out += '    pub protocol: u64,\n'
out += '    pub name: str,\n'
out += '    pub registry_packets: u64,\n'
for (const name of ITEMS) out += '    pub item_' + name + ': u64,\n'
for (const name of BLOCKS) out += '    pub block_' + name + ': u64,\n'
for (const name of ENTITIES) out += '    pub entity_' + name + ': u64,\n'
for (const name of BIOMES) out += '    pub biome_' + name + ': u64,\n'
for (const name of EXTRA_BLOCKS) out += '    pub block_' + name + ': u64,\n'
for (const k of keys) out += '    pub ' + fieldName(k) + ': u64,\n'
out += '}\n\n'

out += '/// The newest protocol Bloodcraft speaks.\n'
out += 'pub const NEWEST: u64 = ' + NEWEST + 'u64\n'
out += '/// The oldest protocol Bloodcraft speaks.\n'
out += 'pub const OLDEST: u64 = ' + OLDEST + 'u64\n\n'

out += '/// The version record for protocol `p`. An unknown protocol falls back to\n'
out += '/// the newest one, so callers that must reject it check `exists` first.\n'
out += 'pub fn of(p: u64) -> Version {\n'
out += '    match p {\n'
for (const r of rows) {
  out += '        ' + r.protocol + 'u64 => ' + literal(r, '        ') + ',\n'
}
out += '        _ => bloodcraft.versions.of(' + NEWEST + 'u64),\n'
out += '    }\n'
out += '}\n\n'

out += '/// Whether Bloodcraft speaks protocol `p`.\n'
out += 'pub fn exists(p: u64) -> bool {\n'
out += '    match p {\n'
for (const r of rows) out += '        ' + r.protocol + 'u64 => true,\n'
out += '        _ => false,\n'
out += '    }\n'
out += '}\n\n'

out += '/// Every protocol number Bloodcraft speaks, oldest first.\n'
out += 'pub fn supported() -> Vec<u64> {\n'
out += '    let out = Vec.with_capacity(' + rows.length + 'u64)\n'
for (const r of rows) out += '    out.push(' + r.protocol + 'u64)\n'
out += '    out\n'
out += '}\n\n'

out += '/// The newest version record.\n'
out += 'pub fn newest() -> Version { bloodcraft.versions.of(' + NEWEST + 'u64) }\n\n'
out += '/// The oldest version record.\n'
out += 'pub fn oldest() -> Version { bloodcraft.versions.of(' + OLDEST + 'u64) }\n\n'

// ---- feature flags ---------------------------------------------------

out += '/// 1.20.5+ sends one registry_data packet per registry instead of one codec blob.\n'
out += 'pub fn segmented_registry(v: Version) -> bool { v.protocol >= 766u64 }\n'
out += '/// 1.20.5+ join packet carries worldState and enforcesSecureChat.\n'
out += 'pub fn world_state_login(v: Version) -> bool { v.protocol >= 766u64 }\n'
out += '/// 1.20.5..1.21.1 login success carries strictErrorHandling.\n'
out += 'pub fn strict_error_handling(v: Version) -> bool { v.protocol >= 766u64 && v.protocol <= 767u64 }\n'
out += '/// 1.21.3+ teleport packet puts teleportId first and carries deltas.\n'
out += 'pub fn position_new(v: Version) -> bool { v.protocol >= 768u64 }\n'
out += '/// 1.20.5..1.21.1 teleport flags are a u32 bitfield; 1.20.4 is an i8.\n'
out += 'pub fn position_flags_u32(v: Version) -> bool { v.protocol >= 766u64 }\n'
out += '/// 1.21.4+ update_time carries tickDayTime.\n'
out += 'pub fn time_daylight(v: Version) -> bool { v.protocol >= 769u64 }\n'
out += '/// 1.21.4+ held_item_slot is a varint.\n'
out += 'pub fn held_item_varint(v: Version) -> bool { v.protocol >= 769u64 }\n'
out += '/// 1.21.5+ chunk heightmaps are an array and chunk containers drop the size prefix.\n'
out += 'pub fn chunk_array_heightmap(v: Version) -> bool { v.protocol >= 770u64 }\n'
out += '/// 1.21.6+ difficulty is a varint.\n'
out += 'pub fn difficulty_varint(v: Version) -> bool { v.protocol >= 771u64 }\n'
out += '/// 1.21.9+ spawn position is RespawnData.\n'
out += 'pub fn respawn_data(v: Version) -> bool { v.protocol >= 773u64 }\n'
out += '/// 26.1+ chunk sections carry a fluid count.\n'
out += 'pub fn chunk_fluid_count(v: Version) -> bool { v.protocol >= 775u64 }\n'
out += '/// 1.21.5+ chunk containers drop the size prefix.\n'
out += 'pub fn chunk_no_size_prefix(v: Version) -> bool { v.protocol >= 770u64 }\n'
out += '/// 1.21.3+ block_place carries a worldBorderHit bool before the sequence.\n'
out += 'pub fn block_place_world_border(v: Version) -> bool { v.protocol >= 768u64 }\n\n'

out += 'test "every protocol has a version record" {\n'
out += '    assert bloodcraft.versions.supported().len() == ' + rows.length + 'u64\n'
out += '    assert bloodcraft.versions.exists(769u64)\n'
out += '    assert !bloodcraft.versions.exists(9999u64)\n'
out += '}\n\n'
out += 'test "packet ids are present for the newest version" {\n'
out += '    let v = bloodcraft.versions.newest()\n'
out += '    assert v.play_toClient_login != 0u64\n'
out += '    assert v.play_toClient_map_chunk != 0u64\n'
out += '    assert v.login_toClient_success != 0u64\n'
out += '}\n\n'
out += 'test "feature flags split at the right protocols" {\n'
out += '    assert !bloodcraft.versions.segmented_registry(bloodcraft.versions.of(765u64))\n'
out += '    assert bloodcraft.versions.segmented_registry(bloodcraft.versions.of(766u64))\n'
out += '    assert !bloodcraft.versions.position_new(bloodcraft.versions.of(767u64))\n'
out += '    assert bloodcraft.versions.position_new(bloodcraft.versions.of(768u64))\n'
out += '    assert bloodcraft.versions.chunk_no_size_prefix(bloodcraft.versions.of(770u64))\n'
out += '    assert bloodcraft.versions.chunk_fluid_count(bloodcraft.versions.of(775u64))\n'
out += '}\n'

fs.writeFileSync(path.resolve(__dirname, '../pkg/bloodcraft/versions.blood'), out)
console.log('wrote pkg/bloodcraft/versions.blood', out.length, 'bytes,', keys.length, 'packet ids')