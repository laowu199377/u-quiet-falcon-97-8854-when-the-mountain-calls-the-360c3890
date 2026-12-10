// The screenshot scenes behind ?shot=start|play|return|end. Each one plays the real
// rules forward from a fresh world for a fixed goal, steered by a simple autopilot
// that walks the shortest way to what it needs (breadth-first, around the things
// that live here), so the frame is what a short game really looks like and the same
// seed always gives the same frame.
//
// The autopilot is a careful climber, not a brave one: it takes the sword before
// it picks a fight, it eats herbs when it is hurt, and it never walks into a
// doorway it cannot win.

import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function enemyBeside(world) {
  const s = world.state;
  for (const [dx, dy] of DIRS) {
    const foe = world.enemyAt(s.player.x + dx, s.player.y + dy);
    if (foe) return foe;
  }
  return null;
}

/** One step toward (tx, ty) along the shortest way, fighting what stands in it. */
function stepToward(world, tx, ty) {
  const s = world.state;
  if (s.over) return false;
  if (s.player.x === tx && s.player.y === ty) return true;
  // An enemy beside you is in the way: hit it instead of walking around it.
  // Routing around a foe that shadows you flips the shortest path back and
  // forth every turn and you never get anywhere — the wolf taught us that.
  const foe = enemyBeside(world);
  if (foe) {
    world.step(foe.x - s.player.x, foe.y - s.player.y);
    return true;
  }
  // Enemies are not walls in the plan: walk straight at the goal and fight
  // what stands on the way. A wandering bat on the path used to flip the
  // shortest route every turn and leave the climber pacing in place.
  const path = world.findPath(s.player.x, s.player.y, tx, ty, {
    rope: s.gear.has('rope'), key: s.gear.has('key'), trapsOk: true, blocked: new Set(),
  });
  if (!path || path.length < 2) {
    return false;
  }
  const [nx, ny] = path[1];
  world.step(nx - s.player.x, ny - s.player.y);
  return true;
}

/** Walk to (tx, ty), up to maxTurns turns. True when you arrive. */
function driveTo(world, tx, ty, maxTurns) {
  for (let i = 0; i < maxTurns; i += 1) {
    const s = world.state;
    if (s.over) return false;
    if (s.player.x === tx && s.player.y === ty) return true;
    if (!stepToward(world, tx, ty)) {
      // Stuck behind something that will move: wait a turn and try again.
      world.step(0, 0);
    }
  }
  const s = world.state;
  return s.player.x === tx && s.player.y === ty;
}

/** Walk to a cell beside (tx, ty): for things you bump instead of stepping on. */
function driveBeside(world, tx, ty, maxTurns) {
  const s = world.state;
  for (const [dx, dy] of DIRS) {
    const cx = tx + dx;
    const cy = ty + dy;
    if (world.findPath(s.player.x, s.player.y, cx, cy, {
      rope: s.gear.has('rope'), key: s.gear.has('key'), trapsOk: true, blocked: new Set(),
    })) {
      return driveTo(world, cx, cy, maxTurns);
    }
  }
  return false;
}

/** Hurt and herbs still on the ground: go and eat before the next leg. */
function healIfHurt(world) {
  const s = world.state;
  if (s.player.hp >= 14 || s.over) return;
  const herb = s.items.find((it) => it.kind === 'herb');
  if (herb) driveTo(world, herb.x, herb.y, 120);
}

/** The thing waiting at the Summit, dealt with by the quest's own rule. */
function doTarget(world) {
  const s = world.state;
  if (s.quest.id === 'relic') {
    const relic = s.items.find((it) => it.kind === 'relic');
    if (relic) driveTo(world, relic.x, relic.y, 250);
  } else if (s.quest.id === 'curse') {
    driveBeside(world, s.target.x, s.target.y, 250);
    const dx = s.target.x - s.player.x;
    const dy = s.target.y - s.player.y;
    if (Math.abs(dx) + Math.abs(dy) === 1) world.step(dx, dy);
  } else {
    for (let i = 0; i < 14 && !s.over; i += 1) {
      const beast = s.enemies.find((e) => e.kind === 'beast');
      if (!beast) break;
      const dx = beast.x - s.player.x;
      const dy = beast.y - s.player.y;
      if (Math.abs(dx) + Math.abs(dy) === 1) world.step(dx, dy);
      else if (!driveBeside(world, beast.x, beast.y, 30)) break;
    }
  }
}

/** Play the quest through: clue, gear, the Summit, and the thing waiting there. */
function playQuest(world) {
  const s = world.state;
  if (s.tablet) driveTo(world, s.tablet.x, s.tablet.y, 120);
  // The sword first: with it, a wolf falls in one hit and never hits back.
  for (const kind of ['torch', 'sword', 'rope', 'key']) {
    healIfHurt(world);
    const item = s.items.find((it) => it.kind === kind);
    if (item) driveTo(world, item.x, item.y, 150);
  }
  if (s.quest.id === 'curse') {
    healIfHurt(world);
    const charm = s.items.find((it) => it.kind === 'charm');
    if (charm) driveTo(world, charm.x, charm.y, 150);
  }
  if (s.quest.id === 'beast') {
    healIfHurt(world);
    const spear = s.items.find((it) => it.kind === 'spear');
    if (spear) driveTo(world, spear.x, spear.y, 150);
  }
  healIfHurt(world);
  doTarget(world);
  if (!s.objectiveDone && !s.over) {
    // One more try at the Summit: the first attempt can be turned back by a fight.
    healIfHurt(world);
    doTarget(world);
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: the title over a fresh mountain. play: mid-game, beside a wolf in a
 * doorway, with a real choice. return: the quest done, the pass changed, on the
 * way home. end: the run's end, won or lost, with its outcome.
 */
export function stageShot(name, world) {
  world.reset();
  const s = world.state;
  if (name === 'play') {
    if (s.tablet) driveTo(world, s.tablet.x, s.tablet.y, 120);
    const torch = s.items.find((it) => it.kind === 'torch');
    if (torch) driveTo(world, torch.x, torch.y, 150);
    for (let i = 0; i < 160 && !s.over; i += 1) {
      const foe = enemyBeside(world);
      if (foe) {
        s.log.push(`A ${foe.name} bars the doorway — fight it, or step back and find another way.`);
        break;
      }
      const rope = s.items.find((it) => it.kind === 'rope');
      if (!rope || !stepToward(world, rope.x, rope.y)) break;
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'return') {
    playQuest(world);
    // Walk home until the Summit is behind you, then a little further, so the
    // changed pass — the sealed doors, the goat trail, the wolves — is in view.
    for (let i = 0; i < 120 && !s.over; i += 1) {
      if (world.regionAt(s.player.x, s.player.y) !== 9) {
        for (let j = 0; j < 6 && !s.over; j += 1) stepToward(world, s.stairs.x, s.stairs.y);
        break;
      }
      if (!stepToward(world, s.stairs.x, s.stairs.y)) world.step(0, 0);
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    playQuest(world);
    // Walk home until the run ends. Only a finished run gets an end screen.
    for (let i = 0; i < 2000 && !s.over; i += 1) {
      if (!stepToward(world, s.stairs.x, s.stairs.y)) world.step(0, 0);
    }
    return { screen: s.won ? SCREEN_WIN : s.over ? SCREEN_OVER : SCREEN_PLAY };
  }
  return { screen: SCREEN_TITLE };
}
