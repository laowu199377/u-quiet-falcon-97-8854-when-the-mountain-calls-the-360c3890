// Boot and the one turn: the world advances only when a key is pressed, and the
// renderer paints what is there. The game moves between four screens: title, play,
// game over and victory.
//
// ?seed=N fixes the mountain. ?shot=start|play|return|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for
// a screenshot. The scenes are real play: the autopilot drives the real rules.

import { createWorld, EVENT_OVER } from './world.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const world = createWorld(seed);
const renderer = createRenderer();
const status = document.getElementById('status');
// For the screenshot and smoke-test tooling: the live world, nothing more.
window.__world = world;

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let started = false;

  function announce(message) {
    if (status) status.textContent = message;
  }

  function startGame() {
    if (started) return;
    started = true;
    screen = SCREEN_PLAY;
    renderer.draw(world.state, screen);
    announce(`Playing. Quest: ${world.state.quest.verb}.`);
  }

  function restart() {
    world.reset();
    started = false;
    screen = SCREEN_TITLE;
    renderer.draw(world.state, screen);
    announce('A new run. Press Enter to begin.');
  }

  function newSeed() {
    const fresh = Math.floor(Math.random() * 4294967296);
    const url = new URL(window.location.href);
    url.searchParams.set('seed', String(fresh));
    window.location.href = url.toString();
  }

  function afterTurn(events) {
    if (events & EVENT_OVER) {
      screen = world.state.won ? SCREEN_WIN : SCREEN_OVER;
      announce(world.state.won ? 'You made it out of the pass.' : 'You died.');
    }
    renderer.draw(world.state, screen);
  }

  createInput({
    onMove(dx, dy) {
      if (!started || world.state.over) return;
      afterTurn(world.step(dx, dy));
    },
    onWait() {
      if (!started || world.state.over) return;
      afterTurn(world.step(0, 0));
    },
    onConfirm() {
      if (!started) startGame();
    },
    onRestart() {
      restart();
    },
    onNewSeed() {
      newSeed();
    },
  });

  announce('When the Mountain Calls. Press Enter to begin.');
  renderer.draw(world.state, screen);
}

if (shot) runShot(shot);
else runGame();
