// The mountain itself: a seeded pass of nine connected regions, the quest the seed
// sets, the gear that opens the way, the things that live in it, and the pass
// changing behind you on the way back. No drawing here, no keys: the world only
// knows the rules and answers one question at a time.

import { COLS, ENEMIES, GEAR, MAP, PLAYER, QUESTS, REGIONS, ROOM, ROWS, TILE } from './config.js';
import { createRandom } from './random.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_QUEST = 4;
export const EVENT_PICKUP = 8;
export const EVENT_READ = 16;

/** The shrine is a terrain feature, not an item: you bump it to break the curse. */
const SHRINE = 'S';
const QUEST_IDS = ['relic', 'curse', 'beast'];
/** Where four rooms meet, a wall crossing a wall: the return leg can open one. */
const WALL_CROSSINGS = [[19, 9], [38, 9], [19, 18], [38, 18]];

function roomOrigin(region) {
  const col = (region - 1) % COLS;
  const row = Math.floor((region - 1) / COLS);
  return { x0: 1 + col * (ROOM.w + 1), y0: 1 + row * (ROOM.h + 1) };
}

export function regionAt(x, y) {
  if (x < 1 || x > MAP.width - 2 || y < 1 || y > MAP.height - 2) return 0;
  const col = x < 19 ? 0 : x < 38 ? 1 : 2;
  const row = y < 9 ? 0 : y < 18 ? 1 : 2;
  return row * COLS + col + 1;
}

export function createWorld(seed) {
  let rng = createRandom(seed);
  let state = null;

  function inside(x, y) {
    return x >= 0 && x < MAP.width && y >= 0 && y < MAP.height;
  }

  function tileAt(x, y) {
    return inside(x, y) ? state.grid[y][x] : TILE.wall;
  }

  function log(message) {
    state.log.push(message);
    if (state.log.length > 40) state.log.shift();
  }

  /** A random floor cell inside a region, avoiding the given "x,y" keys. */
  function freeCellIn(region, avoid) {
    const { x0, y0 } = roomOrigin(region);
    for (let tries = 0; tries < 200; tries += 1) {
      const x = x0 + rng.range(1, ROOM.w - 2);
      const y = y0 + rng.range(1, ROOM.h - 2);
      const key = `${x},${y}`;
      if (avoid.has(key)) continue;
      const tile = state.grid[y][x];
      if (tile !== TILE.floor && tile !== TILE.grass) continue;
      if (state.items.some((it) => it.x === x && it.y === y)) continue;
      if (state.enemies.some((en) => en.x === x && en.y === y)) continue;
      return { x, y };
    }
    return null;
  }

  function carveRooms() {
    state.grid = [];
    for (let y = 0; y < MAP.height; y += 1) {
      state.grid.push(new Array(MAP.width).fill(TILE.wall));
    }
    for (let region = 1; region <= 9; region += 1) {
      const { x0, y0 } = roomOrigin(region);
      for (let y = y0; y < y0 + ROOM.h; y += 1) {
        for (let x = x0; x < x0 + ROOM.w; x += 1) {
          state.grid[y][x] = rng.chance(0.12) ? TILE.grass : TILE.floor;
        }
      }
    }
  }

  /** Doors between neighbouring rooms. The two doors into region 9 are iron gates. */
  function carveDoors() {
    state.doors = [];
    function door(x, y, a, b) {
      const gated = b === 9;
      state.grid[y][x] = gated ? TILE.gate : TILE.floor;
      state.doors.push({ x, y, a, b, gated });
    }
    for (let row = 0; row < ROWS; row += 1) {
      for (let col = 0; col < COLS - 1; col += 1) {
        const left = row * COLS + col + 1;
        const right = left + 1;
        const { y0 } = roomOrigin(left);
        // The gate into region 9 sits low, on the near side of its chasm.
        const off = right === 9 ? rng.range(1, 3) : rng.range(2, 5);
        door(1 + col * (ROOM.w + 1) + ROOM.w, y0 + off, left, right);
      }
    }
    for (let col = 0; col < COLS; col += 1) {
      for (let row = 0; row < ROWS - 1; row += 1) {
        const top = row * COLS + col + 1;
        const bottom = top + COLS;
        const { x0 } = roomOrigin(top);
        door(x0 + rng.range(3, 14), 1 + row * (ROOM.h + 1) + ROOM.h, top, bottom);
      }
    }
  }

  function scatterObstacles() {
    for (let region = 1; region <= 9; region += 1) {
      const { x0, y0 } = roomOrigin(region);
      const count = rng.range(4, 6);
      for (let i = 0; i < count; i += 1) {
        const x = x0 + rng.range(1, ROOM.w - 2);
        const y = y0 + rng.range(1, ROOM.h - 2);
        if (state.grid[y][x] !== TILE.floor && state.grid[y][x] !== TILE.grass) continue;
        // Never crowd a doorway: the tile beside a door stays clear.
        let nearDoor = false;
        for (const d of state.doors) {
          if (Math.abs(d.x - x) + Math.abs(d.y - y) <= 1) nearDoor = true;
        }
        if (nearDoor) continue;
        state.grid[y][x] = rng.chance(0.5) ? TILE.rock : TILE.tree;
      }
    }
  }

  function placeChasmAndTarget() {
    // Region 9: a chasm cuts the room in two. The quest waits on the far side.
    const { x0, y0 } = roomOrigin(9);
    for (let x = x0; x < x0 + ROOM.w; x += 1) {
      state.grid[y0 + 4][x] = TILE.chasm;
      state.grid[y0 + 5][x] = TILE.chasm;
    }
    const tx = x0 + rng.range(3, 14);
    const ty = y0 + rng.range(6, 7);
    state.target = { x: tx, y: ty };
    if (state.quest.id === 'relic') {
      state.items.push({ kind: 'relic', glyph: QUESTS.relic.targetGlyph, name: 'Sun Relic', x: tx, y: ty });
    } else if (state.quest.id === 'curse') {
      state.grid[ty][tx] = SHRINE;
    }
    // The beast dens on the far side too; other quests leave a golem there instead.
    if (state.quest.id === 'beast') {
      spawnEnemy('beast', tx, ty);
    } else {
      spawnEnemy('golem', tx, ty);
    }
  }

  function placeItems() {
    const avoid = new Set([`${state.stairs.x},${state.stairs.y}`]);
    for (const [kind, def] of Object.entries(GEAR)) {
      const cell = freeCellIn(def.where, avoid);
      if (!cell) continue;
      state.items.push({ kind, glyph: def.glyph, name: def.name, x: cell.x, y: cell.y });
      avoid.add(`${cell.x},${cell.y}`);
    }
    // The marked stone: step on it and it tells the truth about the quest.
    const tabletCell = freeCellIn(2, avoid);
    if (tabletCell) {
      state.grid[tabletCell.y][tabletCell.x] = TILE.tablet;
      state.tablet = tabletCell;
    }
    for (const region of [2, 5, 8]) {
      const cell = freeCellIn(region, avoid);
      if (!cell) continue;
      state.items.push({ kind: 'herb', glyph: '+', name: 'Mountain Herbs', x: cell.x, y: cell.y });
      avoid.add(`${cell.x},${cell.y}`);
    }
  }

  function spawnEnemy(kind, x, y) {
    const def = ENEMIES[kind];
    state.enemies.push({
      kind, glyph: def.glyph, name: def.name,
      hp: def.hp, maxHp: def.hp, damage: def.damage,
      sight: def.sight, move: def.move, x, y, tick: 0,
    });
  }

  function placeEnemies() {
    const spots = [
      ['wolf', 2], ['wolf', 2], ['wolf', 4], ['wolf', 4],
      ['wolf', 5], ['wolf', 7],
      ['bat', 6], ['bat', 6], ['bat', 6], ['bat', 6],
      ['golem', 8],
    ];
    for (const [kind, region] of spots) {
      const cell = freeCellIn(region, new Set());
      if (cell) spawnEnemy(kind, cell.x, cell.y);
    }
    for (let i = 0; i < 6; i += 1) {
      const region = rng.pick([2, 3, 4, 5, 7, 8]);
      const cell = freeCellIn(region, new Set());
      if (cell) state.grid[cell.y][cell.x] = TILE.trap;
    }
  }

  function build() {
    const questId = QUEST_IDS[seed % QUEST_IDS.length];
    const fresh = {
      seed,
      quest: QUESTS[questId],
      clueKnown: false,
      phase: 'out',
      grid: [],
      doors: [],
      items: [],
      enemies: [],
      stairs: { x: 2, y: 2 },
      tablet: null,
      target: null,
      player: { x: 3, y: 2, hp: PLAYER.maxHp },
      gear: new Set(),
      log: [],
      turns: 0,
      kills: 0,
      regionsVisited: new Set([1]),
      objectiveDone: false,
      returnChanged: false,
      over: false,
      won: false,
      cause: '',
      lastHarm: '',
      chasmCrossed: false,
    };
    state = fresh;
    carveRooms();
    carveDoors();
    scatterObstacles();
    state.grid[2][2] = TILE.stairs;
    placeItems();
    placeChasmAndTarget();
    placeEnemies();
    // The true clue, written from where the quest really waits.
    const q = fresh.quest;
    if (q.id === 'relic') {
      fresh.clue = 'The Sun Relic sleeps beyond the chasm at the Summit (region 9). Bring rope to cross — and the iron key from the Old Camp opens the gate.';
    } else if (q.id === 'curse') {
      fresh.clue = 'The Cursed Shrine stands beyond the chasm at the Summit (region 9). Only the Ward Charm from the Old Shrine breaks it — and the iron key from the Old Camp opens the gate.';
    } else {
      fresh.clue = 'The Beast dens beyond the chasm at the Summit (region 9). Face it only with the Iron Spear from the Wind Gap — and the iron key from the Old Camp opens the gate.';
    }
    log(`Seed ${seed}. Quest: ${q.verb}.`);
    log('Find the marked stone (!) in the Pinewood — it tells the truth.');
    return fresh;
  }

  function reset() {
    // A fresh generator from the same seed: the same mountain, every time.
    rng = createRandom(seed);
    state = build();
  }

  function itemAt(x, y) {
    return state.items.find((it) => it.x === x && it.y === y) || null;
  }

  function enemyAt(x, y) {
    return state.enemies.find((en) => en.x === x && en.y === y && en.hp > 0) || null;
  }

  function hurtPlayer(amount, source) {
    state.player.hp -= amount;
    state.lastHarm = source;
    if (state.player.hp <= 0) {
      state.player.hp = 0;
      state.over = true;
      state.won = false;
      state.cause = source;
      log(`You fall to ${source}. The mountain keeps you.`);
    }
  }

  function completeObjective() {
    state.objectiveDone = true;
    log(state.quest.doneLine);
    beginReturn();
  }

  /** The return leg: rubble seals doors, a goat trail opens, new wolves move in. */
  function beginReturn() {
    state.phase = 'return';
    state.returnChanged = true;
    log('The mountain shifts behind you — the pass has changed!');
    const home = findPath(state.player.x, state.player.y, state.stairs.x, state.stairs.y, {
      rope: state.gear.has('rope'), key: true, trapsOk: true, blocked: new Set(),
    });
    const homeDoors = new Set((home || []).map(([x, y]) => `${x},${y}`));
    const sealable = state.doors.filter(
      (d) => !homeDoors.has(`${d.x},${d.y}`) && state.grid[d.y][d.x] !== TILE.rubble,
    );
    const picked = rng.shuffle(sealable).slice(0, 2);
    for (const d of picked) {
      state.grid[d.y][d.x] = TILE.rubble;
    }
    if (picked.length > 0) log('Rubble crashes down, sealing a doorway behind you.');
    const crossing = rng.pick(WALL_CROSSINGS);
    for (let y = crossing[1] - 1; y <= crossing[1] + 1; y += 1) {
      for (let x = crossing[0] - 1; x <= crossing[0] + 1; x += 1) {
        if (state.grid[y][x] === TILE.wall) state.grid[y][x] = TILE.floor;
      }
    }
    log('A goat trail opens through the rock — a shorter way home.');
    let spawned = 0;
    for (let tries = 0; tries < 40 && spawned < 3; tries += 1) {
      const region = rng.pick([...state.regionsVisited].filter((r) => r !== regionAt(state.player.x, state.player.y)));
      if (!region) break;
      const cell = freeCellIn(region, new Set());
      if (!cell) continue;
      if (Math.abs(cell.x - state.player.x) + Math.abs(cell.y - state.player.y) < 4) continue;
      spawnEnemy('wolf', cell.x, cell.y);
      spawned += 1;
    }
    if (spawned > 0) log('Wolves slip into the pass behind you.');
  }

  /**
   * Breadth-first path from (x0, y0) to (x1, y1). `pass` says what the walker
   * can cross; `blocked` is a set of "x,y" keys no one may step on. Returns the
   * list of [x, y] cells from start to target, or null when there is no way.
   */
  function findPath(x0, y0, x1, y1, pass) {
    const blocked = pass.blocked || new Set();
    function walkable(x, y) {
      if (!inside(x, y)) return false;
      if (blocked.has(`${x},${y}`) && !(x === x1 && y === y1)) return false;
      const t = state.grid[y][x];
      if (t === TILE.wall || t === TILE.rock || t === TILE.tree || t === TILE.rubble) return false;
      if (t === TILE.chasm && !pass.rope) return false;
      if (t === TILE.gate && !pass.key) return false;
      if (t === TILE.trap && !pass.trapsOk) return false;
      if (t === SHRINE) return false;
      return true;
    }
    if (!walkable(x1, y1) && !(x1 === x0 && y1 === y0)) {
      // The target itself may be a feature (the shrine): stand beside it instead.
      const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [x1 + dx, y1 + dy]).find(([x, y]) => walkable(x, y));
      if (!near) return null;
      [x1, y1] = near;
    }
    const prev = new Map();
    const seen = new Set([`${x0},${y0}`]);
    const queue = [[x0, y0]];
    while (queue.length > 0) {
      const [cx, cy] = queue.shift();
      if (cx === x1 && cy === y1) {
        const path = [[cx, cy]];
        let key = `${cx},${cy}`;
        while (prev.has(key)) {
          const [px, py] = prev.get(key);
          path.unshift([px, py]);
          key = `${px},${py}`;
        }
        return path;
      }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx;
        const ny = cy + dy;
        const key = `${nx},${ny}`;
        if (seen.has(key) || !walkable(nx, ny)) continue;
        seen.add(key);
        prev.set(key, [cx, cy]);
        queue.push([nx, ny]);
      }
    }
    return null;
  }

  function attackEnemy(enemy) {
    let events = 0;
    if (enemy.kind === 'beast' && !state.gear.has('spear')) {
      hurtPlayer(5, 'the Beast');
      log('The Beast shrugs off your blow. You need the Iron Spear.');
      return EVENT_HIT;
    }
    const damage = state.gear.has('sword') ? PLAYER.swordAttack : PLAYER.attack;
    enemy.hp -= damage;
    log(`You hit the ${enemy.name} for ${damage}. (${Math.max(enemy.hp, 0)}/${enemy.maxHp})`);
    if (enemy.hp <= 0) {
      state.enemies = state.enemies.filter((en) => en !== enemy);
      state.kills += 1;
      log(`The ${enemy.name} falls.`);
      if (enemy.kind === 'beast') {
        completeObjective();
        events |= EVENT_QUEST;
      }
    }
    return events;
  }

  function pickUp(item) {
    let events = EVENT_PICKUP;
    if (item.kind === 'herb') {
      const healed = Math.min(PLAYER.maxHp - state.player.hp, PLAYER.herbHeal);
      state.player.hp += healed;
      log(`You chew the bitter mountain herbs. +${healed} HP.`);
    } else if (item.kind === 'relic') {
      state.items = state.items.filter((it) => it !== item);
      completeObjective();
      return EVENT_PICKUP | EVENT_QUEST;
    } else {
      state.gear.add(item.kind);
      const def = GEAR[item.kind];
      log(`You take the ${def.name}. It lets you ${def.gate}.`);
    }
    state.items = state.items.filter((it) => it !== item);
    return events;
  }

  function enemiesAct() {
    let events = 0;
    const occupied = new Set(state.enemies.filter((e) => e.hp > 0).map((e) => `${e.x},${e.y}`));
    for (const enemy of state.enemies.slice()) {
      if (state.over || enemy.hp <= 0) continue;
      const dist = Math.abs(enemy.x - state.player.x) + Math.abs(enemy.y - state.player.y);
      if (dist === 1) {
        hurtPlayer(enemy.damage, enemy.kind === 'beast' ? 'the Beast' : `a ${enemy.name}`);
        log(`The ${enemy.name} hits you for ${enemy.damage}.`);
        events |= EVENT_HIT;
        if (state.over) events |= EVENT_OVER;
        continue;
      }
      if (enemy.move === 'slow') {
        enemy.tick += 1;
        if (enemy.tick % 2 === 1) continue;
      }
      if (dist <= enemy.sight) {
        occupied.delete(`${enemy.x},${enemy.y}`);
        const path = findPath(enemy.x, enemy.y, state.player.x, state.player.y, {
          rope: false, key: false, trapsOk: false, blocked: occupied,
        });
        if (path && path.length > 1) {
          const [nx, ny] = path[1];
          if (!enemyAt(nx, ny) && !(nx === state.player.x && ny === state.player.y)) {
            enemy.x = nx;
            enemy.y = ny;
          }
        }
        occupied.add(`${enemy.x},${enemy.y}`);
      } else if (enemy.move === 'wander') {
        const dir = rng.pick([[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]]);
        const nx = enemy.x + dir[0];
        const ny = enemy.y + dir[1];
        const t = tileAt(nx, ny);
        if ((t === TILE.floor || t === TILE.grass) && !enemyAt(nx, ny) && !(nx === state.player.x && ny === state.player.y)) {
          enemy.x = nx;
          enemy.y = ny;
        }
      }
    }
    return events;
  }

  /**
   * One keyboard turn. Moving, attacking, reading and waiting all cost a turn;
   * bumping a wall does not. Returns the events the turn caused.
   */
  function step(dx, dy) {
    if (state.over) return 0;
    if (dx === 0 && dy === 0) {
      state.turns += 1;
      return enemiesAct();
    }
    const px = state.player.x;
    const py = state.player.y;
    const nx = px + dx;
    const ny = py + dy;
    if (!inside(nx, ny)) return 0;
    const tile = state.grid[ny][nx];
    const enemy = enemyAt(nx, ny);
    if (enemy) {
      state.turns += 1;
      let events = attackEnemy(enemy);
      if (!state.over) events |= enemiesAct();
      if (state.over) events |= EVENT_OVER;
      return events;
    }
    if (tile === SHRINE) {
      state.turns += 1;
      let events = 0;
      if (state.gear.has('charm')) {
        state.grid[ny][nx] = TILE.floor;
        completeObjective();
        events |= EVENT_QUEST;
      } else {
        hurtPlayer(3, "the shrine's ward");
        log("The shrine's ward burns you. You need the Ward Charm.");
        events |= EVENT_HIT;
      }
      if (!state.over) events |= enemiesAct();
      if (state.over) events |= EVENT_OVER;
      return events;
    }
    if (tile === TILE.wall || tile === TILE.rock || tile === TILE.tree || tile === TILE.rubble) {
      log(tile === TILE.rubble ? 'Rubble blocks the way.' : 'The way is blocked.');
      return 0;
    }
    if (tile === TILE.gate) {
      if (!state.gear.has('key')) {
        log('An iron gate. It needs the Iron Key.');
        return 0;
      }
      state.grid[ny][nx] = TILE.floor;
      log('The iron key turns. The gate swings open.');
    }
    if (tile === TILE.chasm && !state.gear.has('rope')) {
      log('A chasm gapes. You need a rope to cross.');
      return 0;
    }
    if (tile === TILE.tablet) {
      state.turns += 1;
      state.clueKnown = true;
      log(`The marked stone reads: "${state.clue}"`);
      state.player.x = nx;
      state.player.y = ny;
      state.regionsVisited.add(regionAt(nx, ny));
      let events = EVENT_READ | enemiesAct();
      if (state.over) events |= EVENT_OVER;
      return events;
    }
    // The step itself.
    state.player.x = nx;
    state.player.y = ny;
    state.regionsVisited.add(regionAt(nx, ny));
    state.turns += 1;
    let events = 0;
    if (tile === TILE.trap) {
      state.grid[ny][nx] = TILE.floor;
      hurtPlayer(2, 'a spike trap');
      log('A spike trap! -2 HP.');
      events |= EVENT_HIT;
    }
    if (tile === TILE.chasm && !state.chasmCrossed) {
      state.chasmCrossed = true;
      log('You rig the rope and cross the chasm.');
    }
    const item = itemAt(nx, ny);
    if (item) events |= pickUp(item);
    if (tile === TILE.stairs && state.objectiveDone && !state.over) {
      state.over = true;
      state.won = true;
      state.cause = 'victory';
      log('You step out of the pass. The mountain lets you go.');
      return events | EVENT_OVER;
    }
    if (!state.over) events |= enemiesAct();
    if (state.over) events |= EVENT_OVER;
    return events;
  }

  state = build();
  return {
    get state() {
      return state;
    },
    reset,
    step,
    regionAt,
    findPath,
    tileAt,
    itemAt,
    enemyAt,
  };
}
