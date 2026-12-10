// Keyboard input for a turn-based game: every press is one turn, so there is no
// held-key repeat and no loop — a keydown is a move, and the game answers at once.
// Arrows, WASD and HJKL all move; . or Space waits; Enter starts; R restarts the
// same mountain; N rolls a new one.

const MOVES = {
  ArrowUp: [0, -1], KeyW: [0, -1], KeyK: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1], KeyJ: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0], KeyH: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0], KeyL: [1, 0],
};
const WAIT = new Set(['Period', 'Space']);
const CONFIRM = new Set(['Enter', 'NumpadEnter']);
const RESTART = new Set(['KeyR']);
const NEW_SEED = new Set(['KeyN']);

export function createInput(handlers) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const move = MOVES[event.code];
    if (move) {
      handlers.onMove(move[0], move[1]);
      event.preventDefault();
    } else if (WAIT.has(event.code)) {
      handlers.onWait();
      event.preventDefault();
    } else if (CONFIRM.has(event.code)) {
      handlers.onConfirm();
      event.preventDefault();
    } else if (RESTART.has(event.code)) {
      handlers.onRestart();
    } else if (NEW_SEED.has(event.code)) {
      handlers.onNewSeed();
    }
  });
  // Clicking anywhere also starts, so a mouse player is never stuck on the title.
  document.addEventListener('pointerdown', () => handlers.onConfirm());
}
