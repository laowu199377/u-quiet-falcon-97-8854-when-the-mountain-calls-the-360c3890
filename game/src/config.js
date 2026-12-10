// Every tuning number, name and colour in one place. The map is a fixed 58 by 28
// character grid; the renderer draws it at whatever size the window gives it, so no
// rule below depends on the screen size. Rooms are 18 by 8, three across and three
// down, with one-cell walls between them: region 1 is top-left, region 9 bottom-right.

export const MAP = { width: 58, height: 28 };
export const ROOM = { w: 18, h: 8 };
export const COLS = 3;
export const ROWS = 3;

/** The seed the screenshot scenes use, so every render repeats exactly. */
export const SHOT_SEED = 7;

export const PLAYER = {
  maxHp: 20,
  attack: 2,
  swordAttack: 5,
  herbHeal: 6,
};

/** Enemy kinds: glyph, hit points, damage, how far they notice you, and how they move. */
export const ENEMIES = {
  wolf: { glyph: 'w', name: 'grey wolf', hp: 4, damage: 2, sight: 8, move: 'chase' },
  bat: { glyph: 'b', name: 'cave bat', hp: 2, damage: 1, sight: 5, move: 'wander' },
  golem: { glyph: 'G', name: 'rock golem', hp: 10, damage: 3, sight: 7, move: 'slow' },
  beast: { glyph: 'B', name: 'the Beast of the Summit', hp: 14, damage: 5, sight: 10, move: 'chase' },
};

/** The nine regions of the pass, in order. The quest always ends in region 9. */
export const REGIONS = [
  { name: 'Trailhead', blurb: 'where the mountain path begins' },
  { name: 'Pinewood', blurb: 'tall pines, cold shade' },
  { name: 'Old Shrine', blurb: 'a quiet place, older than the trail' },
  { name: 'Scree Slope', blurb: 'loose stone underfoot' },
  { name: 'Old Camp', blurb: 'a cold fire ring, somebody\'s pack' },
  { name: 'The Murk', blurb: 'dark, even at noon' },
  { name: 'Ashen Hollow', blurb: 'grey dust, no birdsong' },
  { name: 'Wind Gap', blurb: 'the wind never stops here' },
  { name: 'The Summit', blurb: 'the mountain\'s answer' },
];

/** The three quests a seed can set. Each names what the seed hides at the Summit. */
export const QUESTS = {
  relic: {
    id: 'relic',
    verb: 'Recover the Sun Relic',
    targetGlyph: '*',
    targetName: 'the Sun Relic',
    doneLine: 'You lift the Sun Relic. It is warm as a held coal.',
  },
  curse: {
    id: 'curse',
    verb: 'Break the Curse',
    targetGlyph: 'S',
    targetName: 'the Cursed Shrine',
    doneLine: 'The Ward Charm flares. The curse breaks like thin ice.',
  },
  beast: {
    id: 'beast',
    verb: 'Drive out the Beast',
    targetGlyph: 'B',
    targetName: 'the Beast of the Summit',
    doneLine: 'The Beast falls. The Summit is quiet again.',
  },
};

/** Gear found in the pass. `where` is the region it waits in; `gate` is what it opens. */
export const GEAR = {
  torch: { glyph: 't', name: 'Torch', where: 2, gate: 'see in the dark of the Murk' },
  rope: { glyph: 'r', name: 'Rope', where: 4, gate: 'cross the chasm' },
  key: { glyph: 'k', name: 'Iron Key', where: 5, gate: 'open the iron gates to the Summit' },
  sword: { glyph: 's', name: 'Iron Sword', where: 6, gate: 'hit harder in a fight' },
  charm: { glyph: 'c', name: 'Ward Charm', where: 3, gate: 'break the curse' },
  spear: { glyph: 'p', name: 'Iron Spear', where: 8, gate: 'drive out the Beast' },
};

/** Terrain glyphs. */
export const TILE = {
  wall: '#',
  floor: '.',
  grass: ',',
  tree: 'T',
  rock: 'o',
  chasm: '~',
  trap: '^',
  gate: 'D',
  rubble: 'X',
  stairs: '>',
  tablet: '!',
};

export const PALETTE = {
  backdrop: '#0d1117',
  panel: '#151b24',
  panelEdge: '#2a3342',
  text: '#d8dee9',
  muted: '#7d8697',
  bright: '#f2f5f9',
  gold: '#e5c07b',
  green: '#7ec98f',
  red: '#e5534b',
  orange: '#e08a4b',
  cyan: '#56c8d8',
  violet: '#b48ce8',
  blue: '#6aa5e8',
  wolf: '#e08a4b',
  bat: '#b48ce8',
  golem: '#9aa3b2',
  beast: '#e5534b',
  player: '#ffffff',
};

export const FONT = 'ui-monospace, "Cascadia Mono", Menlo, Consolas, "Liberation Mono", monospace';
