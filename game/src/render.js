// Drawing, and nothing else. The map is one <pre> of coloured spans; the side panel
// names the seed, the region, the quest, the clue and the gear, so the whole game
// reads at a glance — and so a screenshot can show all of it at once.

import { GEAR, MAP, PALETTE, PLAYER, REGIONS, TILE } from './config.js';
import { regionAt } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

/** How far you can see in the Murk without a torch, in tiles. */
const DARK_RADIUS = 4;

const TILE_STYLE = {
  [TILE.wall]: { ch: '#', color: '#4a5468' },
  [TILE.floor]: { ch: '.', color: '#5b6678' },
  [TILE.grass]: { ch: ',', color: '#4d6b4f' },
  [TILE.tree]: { ch: 'T', color: '#5da864' },
  [TILE.rock]: { ch: 'o', color: '#8b93a3' },
  [TILE.chasm]: { ch: '~', color: '#6aa5e8' },
  [TILE.trap]: { ch: '^', color: '#e5534b' },
  [TILE.gate]: { ch: 'D', color: '#e5c07b' },
  [TILE.rubble]: { ch: 'X', color: '#8a5a3b' },
  [TILE.stairs]: { ch: '>', color: '#56c8d8' },
  [TILE.tablet]: { ch: '!', color: '#e5c07b' },
  S: { ch: 'S', color: '#b48ce8' },
};

function escapeHtml(text) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function createRenderer() {
  const mapEl = document.getElementById('map');
  const seedEl = document.getElementById('panel-seed');
  const turnEl = document.getElementById('panel-turn');
  const regionEl = document.getElementById('panel-region');
  const questEl = document.getElementById('panel-quest');
  const clueEl = document.getElementById('panel-clue');
  const gearEl = document.getElementById('panel-gear');
  const hpEl = document.getElementById('panel-hp');
  const logEl = document.getElementById('panel-log');
  const overlayEl = document.getElementById('overlay');
  const statusEl = document.getElementById('status');

  function tileColor(ch) {
    const found = TILE_STYLE[ch];
    return found ? found.color : PALETTE.text;
  }

  /** In the Murk without a torch, only the tiles near you are lit. */
  function lit(state, x, y) {
    if (state.gear.has('torch')) return true;
    if (regionAt(x, y) !== 6) return true;
    const dx = Math.abs(x - state.player.x);
    const dy = Math.abs(y - state.player.y);
    return Math.max(dx, dy) <= DARK_RADIUS;
  }

  function drawMap(state) {
    const rows = [];
    for (let y = 0; y < MAP.height; y += 1) {
      let line = '';
      for (let x = 0; x < MAP.width; x += 1) {
        const glyph = state.grid[y][x];
        const item = state.items.find((it) => it.x === x && it.y === y);
        const enemy = state.enemies.find((en) => en.x === x && en.y === y && en.hp > 0);
        const isPlayer = state.player.x === x && state.player.y === y;
        if (!lit(state, x, y) && !isPlayer) {
          line += '<span style="color:#1a2230">·</span>';
          continue;
        }
        if (isPlayer) {
          line += `<span style="color:${PALETTE.player};font-weight:700">@</span>`;
        } else if (enemy) {
          const color = enemy.kind === 'wolf' ? PALETTE.wolf : enemy.kind === 'bat' ? PALETTE.bat : enemy.kind === 'golem' ? PALETTE.golem : PALETTE.beast;
          line += `<span style="color:${color};font-weight:700">${enemy.glyph}</span>`;
        } else if (item) {
          const color = item.kind === 'relic' ? PALETTE.gold : item.kind === 'herb' ? PALETTE.green : PALETTE.cyan;
          line += `<span style="color:${color};font-weight:700">${item.glyph}</span>`;
        } else {
          line += `<span style="color:${tileColor(glyph)}">${glyph}</span>`;
        }
      }
      rows.push(line);
    }
    mapEl.innerHTML = rows.join('\n');
  }

  function drawPanel(state) {
    const region = regionAt(state.player.x, state.player.y);
    const regionName = region >= 1 ? REGIONS[region - 1].name : 'the pass';
    seedEl.textContent = `Seed ${state.seed}`;
    turnEl.textContent = `Turn ${state.turns}`;
    regionEl.textContent = `Region ${region} / 9 — ${regionName}`;
    if (state.phase === 'return') {
      questEl.textContent = state.objectiveDone
        ? 'Return to the Trailhead (region 1) — the mountain has changed behind you.'
        : `${state.quest.verb} — then return to the Trailhead.`;
    } else {
      questEl.textContent = `${state.quest.verb} — ${state.quest.targetName}, at the Summit (region 9).`;
    }
    clueEl.textContent = state.clueKnown
      ? `Clue: ${state.clue}`
      : 'Clue: not found yet — find the marked stone (!) in the Pinewood.';
    const owned = Object.entries(GEAR).map(([kind, def]) => {
      const has = state.gear.has(kind);
      return `<div class="gear-line">${has ? '✓' : '·'} ${def.name} <span class="muted">— ${def.gate}</span></div>`;
    }).join('');
    const herbs = state.items.filter((it) => it.kind === 'herb').length;
    gearEl.innerHTML = owned + (herbs > 0 ? `<div class="gear-line">· Mountain Herbs ×${herbs} <span class="muted">— still on the ground</span></div>` : '');
    const hp = state.player.hp;
    const filled = Math.round((hp / PLAYER.maxHp) * 10);
    hpEl.innerHTML = `HP ${hp}/${PLAYER.maxHp} <span class="hpbar">${'█'.repeat(filled)}${'░'.repeat(10 - filled)}</span>`;
    const lines = state.log.slice(-6).map((m) => `<div>${escapeHtml(m)}</div>`).join('');
    logEl.innerHTML = lines;
  }

  function drawOverlay(state, screen) {
    if (screen === SCREEN_PLAY) {
      overlayEl.classList.add('hidden');
      overlayEl.innerHTML = '';
      return;
    }
    overlayEl.classList.remove('hidden');
    if (screen === SCREEN_TITLE) {
      overlayEl.innerHTML = `
        <div class="card">
          <div class="card-kicker">AN ASCII ROGUELIKE</div>
          <h1>WHEN THE<br>MOUNTAIN CALLS</h1>
          <p>One adventurer. Nine regions. One quest, set by the seed.</p>
          <p><strong>Quest:</strong> ${escapeHtml(state.quest.verb)} — ${escapeHtml(state.quest.targetName)}, at the Summit (region 9).</p>
          <p class="muted">Seed ${state.seed} · Find the marked stone (!) for the true clue. Gear opens the way: rope for the chasm, the iron key for the gates, a sword for the wolves. Death ends the run.</p>
          <p><strong>Move:</strong> arrow keys, WASD or HJKL · <strong>Attack:</strong> walk into it · <strong>Wait:</strong> . or Space · <strong>R</strong> restart · <strong>N</strong> new mountain</p>
          <p class="cta">— Press ENTER to begin —</p>
        </div>`;
    } else if (screen === SCREEN_WIN) {
      overlayEl.innerHTML = `
        <div class="card">
          <div class="card-kicker">THE RUN ENDS</div>
          <h1>THE MOUNTAIN<br>LETS YOU GO</h1>
          <p>${escapeHtml(state.quest.verb)} — done. You walked out of the pass alive.</p>
          <p>Turns ${state.turns} · Regions visited ${state.regionsVisited.size} / 9 · Foes beaten ${state.kills} · HP left ${state.player.hp}/${PLAYER.maxHp}</p>
          <p class="cta">— Press R to climb again (same seed) · N for a new mountain —</p>
        </div>`;
    } else {
      overlayEl.innerHTML = `
        <div class="card">
          <div class="card-kicker">THE RUN ENDS</div>
          <h1>YOU DIED</h1>
          <p>${escapeHtml(state.cause ? `Slain by ${state.cause}.` : 'The mountain keeps you.')}</p>
          <p>Quest: ${escapeHtml(state.quest.verb)} — ${state.objectiveDone ? 'done, but the way home was too far' : 'unfinished'}. Turns ${state.turns} · Regions visited ${state.regionsVisited.size} / 9 · Foes beaten ${state.kills}</p>
          <p class="cta">— Press R to try again (same seed) · N for a new mountain —</p>
        </div>`;
    }
  }

  function announce(message) {
    if (statusEl) statusEl.textContent = message;
  }

  return {
    draw(state, screen) {
      drawMap(state);
      drawPanel(state);
      drawOverlay(state, screen);
    },
    announce,
  };
}
