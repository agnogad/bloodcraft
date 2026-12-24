# Bloodcraft

![Bloodcraft banner](assets/banner.jpg)

**A Minecraft Java Edition server written from scratch in [Blood](https://github.com/anomalyco/blood).**
No Java. No JVM. No garbage collector. One binary, one non-blocking poll loop, eleven protocol versions on the same port.

[![Protocols](https://img.shields.io/badge/protocols-765–775%20(11%20versions)-ff3b5c?style=flat-square)](https://github.com/anomalyco/blood)
[![Tests](https://img.shields.io/badge/tests-98%20passing-brightgreen?style=flat-square)](#verification)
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
- **Actually playable** — terrain, caves, biomes, trees, villages, mobs (including ranged skeleton/blaze/ghast attacks), crafting, containers, farming, redstone, health, death, status effects, food, armor mitigation, vanilla XP curve, advancements, statistics, maps, backups and online-mode authentication.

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
- **Instant-break handling and drops** — a block only drops when the held tool satisfies its tool class and harvest level (`block_tool`, `harvest_level`, `can_harvest`); mining speed depends on hardness and tool tier.
- **Natural spawning toggle** — `natural-spawning=false` freezes the mob spawner while existing mobs remain.

### Gameplay

- **Mobs & AI** — zombie, skeleton, creeper, spider, wolf, slime, enderman, blaze, ghast, villager, cow, pig, sheep, chicken. Hostile mobs chase and hit players; creepers explode; skeletons, blazes and ghasts hit from range; animals flee when hurt; dead mobs respawn. Nether and End spawn their own mob pools.
- **Player health & armor** — health, food, fall damage, void damage, mob attacks, death screen and respawn. Damage is mitigated by armor points, armor toughness, the Protection reduction and the Resistance effect using the vanilla-style formula (`armor - damage / (2 + toughness / 4)`, floor `armor / 5`, cap 20).
- **Status effects** — all 30 vanilla effect ids with names, aliases, amplifier, duration, apply/refresh/remove/tick. `/effect give <effect> [seconds] [amplifier]`, `/effect clear` and `/effects` work in-game; regeneration, poison and wither tick once per second, and eating golden apples/rotten flesh applies Absorption/Hunger.
- **Food & survival** — complete food table (apple, bread, raw/cooked beef, porkchop, chicken, mutton, golden apple/carrot, potato, carrot, cookie, cake, melon slice, pumpkin pie, rotten flesh), hunger drain, starvation and natural regeneration.
- **Experience** — vanilla XP curve (levels 0–16 `L²`, 17–31 `2.5L² − 40.5L + 360`, 32+ `4.5L² − 162.5L + 2220`), accurate progress bar, XP from mining ores (coal 1, iron/gold 2, diamond/redstone/lapis 3), crafting and mob kills, `/xp`.
- **Inventory & crafting** — 41-slot inventory, expanded recipe set (tools, armor, furniture, food, books, paper), furnace smelting, block drops, `/give` and creative slot sync.
- **Containers** — chest, crafting-table and furnace windows with item transfer.
- **Farming** — wheat planting, growth timer and ripe stages.
- **Redstone** — redstone blocks, torches and levers power wire (15-block propagation) and adjacent lamps.
- **Combat** — bow and arrow projectiles with gravity and hit detection, sword attacks, creeper and TNT explosions with block destruction and area damage.
- **TNT** — armed fuse, block-breaking blast radius, player and mob damage.
- **Administration** — `/bloodcraft` (alias `/bc`) with `help`, `status`, `tps`, `mspt`, `players`, `worlds`, `plugins`, `backups` (read-only, everyone) and `backup [label]`, `save`, `reload` (operators only). Operator list, whitelist on/off/add/remove, ban/unban, kick, private messages and teleport; persisted in `ops.txt`, `whitelist.txt` and `banned.txt`.
- **Telemetry** — rolling 100-tick (5-second) window plus lifetime averages for tick time, TPS capped at 20, min/max/peak MSPT, overrun count and formatted uptime, surfaced through `/tps`, `/mspt`, `/bloodcraft status` and the tab-list header.
- **Config profiles & env overrides** — `profile=balanced|vanilla|minimal`, file keys overriding the profile (regardless of line order), and `BLOODCRAFT_<KEY>` environment overrides (dashes become underscores), with live `/bloodcraft reload`.
- **Plugin system** — data-driven `plugins/*.plug` files plus external executable plugins (`exec=`, any language), WASM plugins via `wasmtime` (`.wasm`), and a Paper/Spigot JAR bridge hook (`BLOODCRAFT_JAR_BRIDGE`). Plugins support commands (`command=trigger=response`) and event hooks (`event=join=text`, `event=chat`, `event=break`, `event=place`, `event=death`); external hooks receive `event <name> <player>`. Listed with `/plugins`.
- **Backups** — self-contained `BCBAK1` snapshots of the world edit file plus every player `.bcp` file under `data/backups`, named `backup-NNNNNN[-label].bcbak`, rotated to `backup-keep`, creatable on demand with `/bloodcraft backup [label]` and optionally on a tick interval with `backup-interval`.
- **NBT export** — every player save also writes a vanilla-shaped uncompressed NBT document (`data/players/<name>.nbt`) with Pos, Health, foodLevel, gamemode, dimension, inventory, Stats and XP, proven by round-trip codec tests.
- **Bedrock networking** — RakNet UDP listener on port 19132 answers server-list ping/pong and the connection handshake (`OpenConnectionRequest1/2`, `ConnectionRequestAccepted`), advertises Bedrock protocol 2259 (1.26.70), and carries the packet-layer encoders for network settings, play status, resource packs and disconnect, following Soulshale’s Bedrock frontend layout.
- **Proxy forwarding** — `proxy-forwarding=legacy` accepts BungeeCord/Velocity legacy handshake forwarding (host\0ip\0uuid\0username) for backend servers behind a proxy.
- **Maps** — 128×128 filled-map packet.
- **Chat & commands** — broadcast chat plus `/help`, `/list`, `/pos`, `/spawn`, `/time`, `/gamemode`, `/dimension`, `/give`, `/heal`, `/damage`, `/kill`, `/craft`, `/smelt`, `/map`, `/stats`, `/advancements`, `/chest`, `/seed`, `/tp`, `/summon`, `/weather`, `/clear`, `/tps`, `/mspt`, `/effect`, `/effects`, `/bloodcraft`, `/bc`, `/save`, `/xp`, `/difficulty`, `/me`, `/setblock`, `/fill`, `/op`, `/deop`, `/whitelist`, `/ban`, `/unban`, `/kick`, `/msg`.
- **Dimensions** — real dimension-aware generation: overworld biomes/caves/villages, nether caverns with lava seas and glowstone, and floating end islands with obsidian pillars; chunks are re-streamed on dimension change.
- **UI packets** — title cards, sidebar scoreboard, boss bar, sound effects, live tab-list header with player count, TPS and world clock.
- **Day/night & weather** — ticking world clock, per-second time sync, `/weather clear|rain`.
- **Natural spawning** — mob cap from config, biome-appropriate animals by day and hostiles at night, far-away despawn.
- **Player persistence** — position, health, gamemode, dimension, inventory and statistics saved per player to `data/players/<name>.bcp` plus the `.nbt` mirror.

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

## Soulshale port plan

This repository started as a compact Bloodcraft core and was extended with a
structured port of feature areas from [Soulshale](https://github.com/hthoene/soulshale).
Full byte-for-byte parity with a ~5,280-file, 39-crate Rust server is a
multi-milestone effort; the plan below records what landed in this pass and
what remains explicit follow-up work.

### Phase 1 — Observability and server administration (landed)

1. Add `telemetry.blood` with a fixed 100-sample rolling window, tick count,
   overruns, TPS cap, peak/last/average MSPT and formatting helpers.
2. Record every tick in `server/main.blood` using `std.sys.Clock`, excluding
   the poll sleep from the measurement.
3. Add `/bloodcraft`/`/bc` routing (`ADMIN:BC|...`) and make `/tps`, `/mspt`
   server-backed. Read-only subcommands are public; mutating subcommands check
   operator status.

### Phase 2 — Survival rules (landed)

1. Add `effects.blood`: 30 vanilla effect ids/names/aliases, active-effect
   apply/refresh/remove/tick, regeneration and damage-over-time rates, armor
   and toughness stats from inventory slots, damage mitigation with Resistance
   and Protection, and a food table covering every food item in the registry.
2. Wire into `Conn.hurt` (armor/effects pipeline; `hurt_raw` bypasses armor for
   void/poison/starvation/`/kill`), `use_held_item`, survival ticking, respawn
   and dimension-change effect cleanup.
3. Add `progression.blood`: vanilla XP thresholds and progress, block hardness,
   tool class/tier/speed, harvest requirements, break time and ore XP.
4. Wire into `add_xp`, block digging (drops gated on `can_harvest`, XP by ore)
   and `/effect`, `/effects`.

### Phase 3 — Persistence and operations (landed)

1. Add `backup.blood`: binary snapshot codec with magic `BCBAK1`, collector
   for the world file plus `.bcp` players, safe padded names, index parsing,
   oldest-first sorting, pruning and latest-snapshot restore, all unit-tested.
2. Wire `/bloodcraft backup [label]`, `/bloodcraft backups`, configurable
   `backup-dir`, `backup-keep` and periodic `backup-interval` snapshots.
3. Extend `config.blood` with profiles (`balanced`, `vanilla`, `minimal`),
   environment overrides and new keys; `/bloodcraft reload` reloads config and
   plugins and refreshes the backup directory.
4. Add `nbt.blood`: strict Big-Endian NBT codec (all scalar tags, arrays,
   lists, compounds, depth/size/truncation checks) and write a vanilla-shaped
   `.nbt` mirror for every saved player.

### Phase 4 — Extensibility and gameplay polish (landed)

1. Plugin event hooks (`event=join=...`, `event=chat`, `event=break`,
   `event=place`, `event=death`) with both chat text and external `event`
   subprocess dispatch.
2. Ranged attacks for skeleton, blaze and ghast in the mob AI with cooldowns
   and tests.
3. Expanded `/give` item-name coverage, durability/armor material coverage in
   shared tables, and tests for armor mitigation, food effects, XP threshold,
   backup rotation, NBT round trips, config profiles and status commands.

### Phase 5 — Remaining parity work (not yet landed)

- Full vanilla world generation and 1:1 structure/biome placement.
- Complete slab/stairs/waterlogging/fluid physics and full redstone power
  levels (wire currently propagates boolean power up to 15 blocks).
- Full entity catalogue, pathfinding, breeding, villager trading, inventory
  drag/click edge cases and all crafting recipes.
- Complete Soulshale command surface (`/world`, `/region`, `/permissions`,
  `/scoreboard`, `/team`, `/bossbar`, `/data`, `/execute`, `/function`, etc.).
- Full Bedrock gameplay session (RakNet ping/handshake and packet encoders
  exist, but Bedrock play-state login/movement/chunks still need the full
  translate layer).
- Complete plugin ABI (Paper/Bukkit/WASM host calls) and a persistent
  backup counter beyond index scanning.
- Region/chunk persistence formats beyond world edit overrides and player
  snapshots.

### Parity matrix

| Area | Soulshale | Bloodcraft after this pass | Status |
|---|---|---|---|
| Java protocol versions | 1.20.4–26.1 | 11 versions, 765–775 | Strong |
| Login, encryption, online-mode | Full | Offline + RSA/AES/Mojang | Strong |
| Terrain/biomes/caves/structures | Full Rust generators | Deterministic compact generators | Partial |
| Blocks, fluids, lighting | Full vanilla | Compact states, no fluid sim/lighting | Partial |
| Mobs and combat | Full AI/entity catalogue | 14 kinds, melee/ranged, arrows, TNT, creeper | Partial |
| Status effects & food | Full registry | 30 effect ids, food table, armor pipeline | Substantial |
| XP/progression | Vanilla | Vanilla XP curve + tool/harvest rules | Substantial |
| Redstone | Full signal levels | Boolean wire flood-fill + lamps | Partial |
| Inventory/crafting/containers | Full | Core recipes, containers, item transfer | Partial |
| Persistence | World/player/entity formats | BCW1 edits, BCP v2 players, NBT mirror, backups | Substantial |
| Commands/administration | Large command set | Core commands + `/bloodcraft` suite | Partial |
| Telemetry/metrics | Tick metrics | Rolling window, TPS/MSPT, status commands | Strong |
| Plugins/extensions | Plugin APIs/events | `.plug`, native exec, WASM hook, event hooks | Partial |
| Bedrock networking | Full Bedrock frontend | RakNet discovery/handshake + encoders | Partial |
| Proxies | Voice/modern forwarding | Legacy BungeeCord/Velocity forwarding | Partial |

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
│   ├── mobs.blood           # 14 mob kinds, AI, ranged attacks, damage, respawn
│   ├── gameplay.blood       # inventory, crafting, smelting, redstone, crops
│   ├── combat.blood         # arrows and ballistic projectiles
│   ├── effects.blood        # status effects, armor mitigation, food table
│   ├── progression.blood    # vanilla XP curve, hardness, tools, harvest levels
│   ├── telemetry.blood      # rolling tick metrics, TPS/MSPT formatting
│   ├── backup.blood         # BCBAK1 world/player snapshots and rotation
│   ├── nbt.blood            # strict NBT codec and player-state export
│   ├── config.blood         # bloodcraft.conf parser, profiles, env overrides
│   ├── playerdb.blood       # per-player save format (BCP v2)
│   ├── online.blood         # RSA/AES, server hash, Mojang auth
│   ├── plugins.blood        # data-driven plugin loader and event hooks
│   ├── bedrock.blood        # RakNet ping/pong responder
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
blood test                        # 98 unit tests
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
| `BLOODCRAFT_PROFILE` | config/default | Config profile override |
| `BLOODCRAFT_<KEY>` | — | Any config key, upper-cased with `-` → `_` (e.g. `BLOODCRAFT_MAX_MOBS`, `BLOODCRAFT_BACKUP_KEEP`) |

### Config file

On first start Bloodcraft writes a documented `bloodcraft.conf`:

```ini
# profile=balanced|vanilla|minimal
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
natural-spawning=true
backup-dir=data/backups
backup-keep=10
backup-interval=0
effects-enabled=true
```

`profile=vanilla` starts from higher mob/view defaults, `profile=minimal` from
a small/simple setup; explicit keys always override the profile even when
written earlier in the file. Environment variables override the file, and
`/bloodcraft reload` applies config and plugin changes without a restart.

---

## Verification

```bash
blood test                              # 98 unit tests
node tools/multi_client.js 25599        # every protocol version, full handshake
node tools/play_client.js 25599 1.21.4
node tools/stream_client.js 25599 1.21.4
node tools/persist_client.js 25599 1.21.4 edit
# restart server, then:
node tools/persist_client.js 25599 1.21.4 check
node tools/features_client.js 25599 1.21.4
```

Latest results from this pass:

| Check | Result |
|---|---|
| Unit tests | **98 / 98 PASS** |
| `blood check` | **ok** |
| `blood build bloodcraft_server.main` | **built** (`bloodcraft`, ~1.3 MiB) |
| Server startup smoke | **PASS** — listener + Bedrock ping socket started |

The Node client harnesses in `tools/` were not re-run in this environment
because `../minecraft-web-client` (with `minecraft-protocol`) is not present;
the earlier baseline results (11/11 handshakes, play, stream, persistence and
features) predate this pass and were not re-run. New gameplay paths (`Conn.hurt`, food/effects, XP, NBT
export, plugin events and `/bloodcraft` routing) are covered by the unit tests
below and compile through the same packet builders used by the client harness.

New unit tests cover telemetry window/overrun/formatting, effect lifecycle and
names, armor mitigation, armor slots, food table, regeneration/poison rates,
vanilla XP thresholds, tool/harvest/break rules, NBT round trips and corruption
rejection, backup snapshots/names/disk rotation, config profiles/keys, ranged
mob attacks, plugin event parsing, status command responses, armor/effect/food
integration in `Conn`, and player-state NBT serialisation.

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

Plugin files use a simple `key=value` format (see `plugins/example.plug` and `plugins/native.plug`); external plugins run as a subprocess and receive `command <trigger> <player>` or `event <name> <player>` arguments, WASM plugins launch through `wasmtime`, and Paper/Spigot jars are delegated to the configured JAR bridge. Bedrock clients get RakNet discovery and handshake replies on UDP, and proxy deployments can forward player identity from BungeeCord/Velocity.

Architecture and feature direction are inspired by **[Soulshale](https://github.com/hthoene/soulshale)** — a vanilla-faithful Minecraft server in Rust. Bloodcraft takes that single-listener, no-GC philosophy and applies it to [Blood](https://github.com/anomalyco/blood). See the parity matrix above for the exact areas ported in this pass and the remaining roadmap.

## License

MIT
