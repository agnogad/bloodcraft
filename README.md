# Bloodcraft

![Bloodcraft banner](assets/banner.jpg)

**A Minecraft Java Edition server written from scratch in [Blood](https://github.com/anomalyco/blood).**  
No Java. No JVM. No garbage collector. One binary, one non-blocking poll loop, eleven protocol versions on the same port.

[![Protocols](https://img.shields.io/badge/protocols-765–775%20(11%20versions)-ff3b5c?style=flat-square)](https://github.com/anomalyco/blood)
[![Tests](https://img.shields.io/badge/tests-69%20passing-brightgreen?style=flat-square)](#verification)
[![RSS](https://img.shields.io/badge/idle%20RSS-2.5%20MiB-ff8a5c?style=flat-square)](#benchmarks)
[![Startup](https://img.shields.io/badge/startup-2.4%20ms-ff3b5c?style=flat-square)](#benchmarks)
[![License](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](#license)

> **1.20.4 · 1.20.6 · 1.21.1 · 1.21.3 · 1.21.4 · 1.21.5 · 1.21.6 · 1.21.8 · 1.21.9 · 1.21.11 · 26.1**  
> Connect with any of these clients to `localhost:25565` — the handshake picks the version and every packet, block state id, item id, entity id and registry blob is emitted in that client's dialect.

---

## Why Bloodcraft?

- **Tiny footprint** — ~2.5 MiB RSS at idle, ~4 MiB with two players.
- **Instant boot** — listening in ~2.4 ms from process start.
- **Zero GC pauses** — compiled native binary, no managed runtime.
- **Multi-version by design** — one server codebase, eleven protocol tables.
- **Actually playable** — terrain, caves, biomes, trees, villages, mobs, crafting, containers, farming, redstone, health, death, advancements, statistics, maps and online-mode authentication.

![Architecture](assets/architecture.svg)

---

## Benchmarks

Measured on this machine — Linux x86-64, Blood 0.0.20.

| Metric | Bloodcraft | Reference |
|---|---:|---|
| **RSS at idle** | **2.5 MiB** | ~1.3 GiB (Paper 26.3) |
| **RSS with 2 players** | **4.0 MiB** | — |
| **Start to listening** | **2.4 ms** | seconds |
| **Idle CPU** | **~0.0 %** | — |
| **Binary size** | **1.12 MiB** | — |
| **GC pauses** | **none** | stop-the-world |

![Benchmarks](assets/benchmarks.svg)

---

## What works

### Networking & protocol

- **11 protocol versions at once** — 1.20.4 through 26.1 (protocols 765–775), with version-aware packet ids, registry data, block state ids, item ids and entity ids.
- **Full login flow** — offline mode plus optional online-mode encryption and Mojang session verification.
- **Compression** — zlib framing after login, threshold 256.
- **Configuration phase** — vanilla registry blobs per version (1 codec packet on 1.20.4; 11–28 registry packets on newer versions).
- **Chunk streaming** — 5×5 view around the player, incremental send/unload on chunk boundaries.
- **Keep-alive** — every 300 ticks (15 s).

### World

- **Deterministic terrain** — value-noise heightmap with rolling hills and ridged mountains.
- **9 biomes** — plains, forest, jungle, desert, snowy plains, windswept hills, ocean, beach, taiga — encoded per 4×4×4 biome cell.
- **3D-noise caves** carved underground.
- **Biome trees** — oak, birch and spruce that cross chunk borders without seams.
- **Structures** — village huts with crafting tables, chests, furnaces and torches, ruined nether portals and stone watchtowers.
- **Ore veins** — coal, iron, gold, diamond, lapis and redstone scattered by coordinate hash.
- **Block editing + persistence** — dig/place broadcast to all players and saved to `data/world.bcw` in the compact BCW1 format; `/setblock` and `/fill` for creative building.

### Gameplay

- **Mobs & AI** — zombie, skeleton, creeper, spider, wolf, slime, enderman, blaze, ghast, villager, cow, pig, sheep, chicken. Hostile mobs chase and hit players; creepers explode; animals flee when hurt; dead mobs respawn. Nether and End spawn their own mob pools.
- **Player health** — health, food, fall damage, void damage, mob attacks, death screen and respawn.
- **Inventory & crafting** — 41-slot inventory, expanded recipe set (tools, armor, furniture, food, books, paper), furnace smelting, block drops, `/give` and creative slot sync.
- **Containers** — chest, crafting-table and furnace windows with item transfer.
- **Farming** — wheat planting, growth timer and ripe stages.
- **Redstone** — redstone blocks, torches and levers power wire and adjacent lamps.
- **Experience** — XP bar, levels every 100 points, gain from mining, crafting and mob kills, `/xp`.
- **Combat** — bow and arrow projectiles with gravity and hit detection, sword attacks, creeper and TNT explosions with block destruction and area damage.
- **TNT** — armed fuse, block-breaking blast radius, player and mob damage.
- **Administration** — operator list, whitelist on/off/add/remove, ban/unban, kick, private messages, player teleport; persisted in `ops.txt`, `whitelist.txt` and `banned.txt`.
- **Plugin system** — data-driven `plugins/*.plug` files plus external executable plugins (`exec=`, any language), WASM plugins via `wasmtime` (`.wasm`), and a Paper/Spigot JAR bridge hook (`BLOODCRAFT_JAR_BRIDGE`); listed with `/plugins`.
- **Bedrock networking** — RakNet UDP listener on port 19132 answers server-list ping/pong and the connection handshake (`OpenConnectionRequest1/2`, `ConnectionRequestAccepted`), advertises Bedrock protocol 2259 (1.26.70), and carries the packet-layer encoders for network settings, play status, resource packs and disconnect, following Soulshale’s Bedrock frontend layout.
- **Proxy forwarding** — `proxy-forwarding=legacy` accepts BungeeCord/Velocity legacy handshake forwarding (host\0ip\0uuid\0username) for backend servers behind a proxy.
- **Maps** — 128×128 filled-map packet.
- **Chat & commands** — broadcast chat plus `/help`, `/list`, `/pos`, `/spawn`, `/time`, `/gamemode`, `/dimension`, `/give`, `/heal`, `/damage`, `/kill`, `/craft`, `/smelt`, `/map`, `/stats`, `/advancements`, `/chest`, `/seed`, `/tp`, `/summon`, `/weather`, `/clear`, `/tps`, `/save`, `/xp`, `/difficulty`, `/me`, `/setblock`, `/fill`, `/op`, `/deop`, `/whitelist`, `/ban`, `/unban`, `/kick`, `/msg`.
- **Dimensions** — real dimension-aware generation: overworld biomes/caves/villages, nether caverns with lava seas and glowstone, and floating end islands with obsidian pillars; chunks are re-streamed on dimension change.
- **UI packets** — title cards, sidebar scoreboard, boss bar, sound effects, live tab-list header with player count and world clock.
- **Day/night & weather** — ticking world clock, per-second time sync, `/weather clear|rain`.
- **Natural spawning** — mob cap from config, biome-appropriate animals by day and hostiles at night, far-away despawn.
- **Food & survival** — eating for all food items, hunger drain, starvation damage and natural regeneration.
- **Player persistence** — position, health, gamemode, dimension, inventory and statistics saved per player to `data/players/<name>.bcp`.
- **Config file** — `bloodcraft.conf` controls MOTD, max players, view distance, difficulty, PvP, hardcore, online mode, mob cap, day cycle and spawn protection.
- **Redstone wire** — flood-fill power propagation from blocks, torches and levers through wire to adjacent lamps.

### Online mode (optional)

```bash
BLOODCRAFT_ONLINE_MODE=1 BLOODCRAFT_KEYS=data/keys ./bloodcraft
```

Runs the real Minecraft encryption handshake:

- RSA-1024 key exchange via `openssl`
- AES-128 CFB8 encrypted stream in both directions
- Minecraft two's-complement SHA-1 server hash
- Mojang `sessionserver.mojang.com/session/minecraft/hasJoined` verification via `curl`

Requires `openssl` and `curl` on the host. Offline mode is the default.

---

## Layout

```text
bloodcraft/
├── workspace.blood
├── plugins/example.plug     # sample data-driven plugin
├── plugins/native.plug      # sample external executable plugin
├── plugins/hello.sh         # native plugin demo script
├── pkg/bloodcraft/          # the library
│   ├── protocol.blood       # varints, strings, packet framing, Reader/Writer
│   ├── versions.blood       # GENERATED: 11 protocol tables + ids
│   ├── world.blood          # section encoding, palettes, biome cells, heightmaps
│   ├── terrain.blood        # heightmap, biomes, caves, trees, village huts
│   ├── mobs.blood           # 8 mob kinds, AI, damage, respawn
│   ├── gameplay.blood       # inventory, crafting, smelting, redstone, crops
│   ├── config.blood         # bloodcraft.conf key=value parser
│   ├── playerdb.blood       # per-player save format (BCP v2)
│   ├── online.blood         # RSA/AES, server hash, Mojang auth
│   ├── plugins.blood        # data-driven plugin loader
│   ├── bedrock.blood        # RakNet ping/pong responder
│   ├── combat.blood         # arrow projectiles
│   ├── packets.blood        # every clientbound packet builder, version-aware
│   ├── compress.blood       # zlib packet framing
│   ├── persist.blood        # world edit file format (BCW1)
│   ├── conn.blood           # per-connection state machine
│   └── net.blood            # poll loop, connection table, streaming, broadcast
├── server/main.blood        # listener, tick loop, main
├── data/registry/<proto>/   # framed registry packets per protocol
├── assets/                  # README banner, architecture and benchmark art
├── tools/
│   ├── gen_versions.js      # regenerates versions.blood + data/registry
│   ├── multi_client.js      # full handshake on every supported version
│   ├── play_client.js       # two clients: chat, command, dig, place
│   ├── stream_client.js     # chunk streaming across a boundary
│   ├── persist_client.js    # block edit survives a restart
│   ├── features_client.js   # health, crafting, map, stats, containers, mobs
│   └── smoke_client.js      # single-version handshake smoke test
└── bloodcraft               # compiled binary
```

---

## Build & run

```bash
blood check
blood test                        # 69 unit tests
blood build bloodcraft_server.main -o ./bloodcraft

BLOODCRAFT_PORT=25565 BLOODCRAFT_DATA=data/registry ./bloodcraft
```

Connect with Minecraft Java Edition 1.20.4 → 26.1 to `localhost:25565`.

### Environment

| Variable | Default | Purpose |
|---|---|---|
| `BLOODCRAFT_PORT` | `25565` | Listen port |
| `BLOODCRAFT_DATA` | `data/registry` | Registry packet directory |
| `BLOODCRAFT_ONLINE_MODE` | `0` | Enable Mojang online-mode auth |
| `BLOODCRAFT_KEYS` | `data/keys` | Online-mode RSA key directory |
| `BLOODCRAFT_CONFIG` | `bloodcraft.conf` | Server config file path |
| `BLOODCRAFT_PLUGINS` | `plugins` | Plugin directory |
| `BLOODCRAFT_BEDROCK_PORT` | config | Bedrock UDP ping port override |

### Config file

On first start Bloodcraft writes a documented `bloodcraft.conf`:

```ini
motd=Bloodcraft
max-players=20
view-distance=8
difficulty=1
online-mode=false
pvp=true
hardcore=false
max-mobs=24
day-cycle=true
spawn-protection=16
proxy-forwarding=off
bedrock-port=19132
bedrock-enabled=true
```

---

## Verification

```bash
blood test                              # 69 unit tests
node tools/multi_client.js 25599        # every protocol version, full handshake
node tools/play_client.js 25599 1.21.4
node tools/stream_client.js 25599 1.21.4
node tools/persist_client.js 25599 1.21.4 edit
# restart server, then:
node tools/persist_client.js 25599 1.21.4 check
node tools/features_client.js 25599 1.21.4
```

Latest results:

| Check | Result |
|---|---|
| Unit tests | **69 / 69 PASS** |
| Multi-version handshake | **11 / 11 PASS** |
| Chat / commands / dig / place | **PLAY PASS** |
| Chunk streaming | **STREAM PASS** — 25 → 35 chunks, 10 unloaded |
| Persistence | **PERSIST PASS** |
| Health / crafting / map / stats / containers / mobs | **FEATURES PASS** |

---

## Regenerating version data

`versions.blood` and `data/registry/` are generated from `minecraft-data`:

```bash
node tools/gen_versions.js <path-to-minecraft-web-client>
```

Writes one `Version` record per protocol with packet ids, block states, item ids, entity ids, biome ids and registry packets.

---

## Scope & inspiration

Bloodcraft is a compact core implementation, not a byte-for-byte vanilla rewrite. Village huts and trees are deterministic procedural structures, the recipe table covers core survival recipes, redstone propagates through wire to adjacent lamps, and containers track 27-slot chests.

Plugin files use a simple `key=value` format (see `plugins/example.plug` and `plugins/native.plug`); external plugins run as a subprocess and receive `command <trigger> <player>` arguments, WASM plugins launch through `wasmtime`, and Paper/Spigot jars are delegated to the configured JAR bridge. Bedrock clients get RakNet discovery and handshake replies on UDP, and proxy deployments can forward player identity from BungeeCord/Velocity.

Architecture and feature direction are inspired by **[Soulshale](https://github.com/hthoene/soulshale)** — a vanilla-faithful Minecraft server in Rust. Bloodcraft takes that single-listener, no-GC philosophy and applies it to [Blood](https://github.com/anomalyco/blood).

## License

MIT
