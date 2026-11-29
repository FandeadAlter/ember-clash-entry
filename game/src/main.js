// Ember Clash — the shell: screens, the fixed-step loop, input wiring and the
// ?shot= staging mode the screenshots are taken from. The game itself lives
// in combat.js (the match), fighter.js (one fighter), render.js (the eye)
// and ai.js (the CPU and the shot autopilot).
import { ARENA, FIGHTERS, STEP, VIEW } from './config.js';
import { createWorld, resetRound, stepWorld } from './combat.js';
import { createInput, emptyActions } from './input.js';
import { autopilot } from './ai.js';
import { createAudio } from './audio.js';
import { render, titleButtons } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '7');

const input = createInput();
input.attach(canvas);
const audio = createAudio();

let screen = 'title';
let showHelp = false;
let cpuMode = false;
let paused = false;
let world = createWorld(seed, FIGHTERS.pyra, FIGHTERS.rime);
let shot = null;

if (shotName) {
  // Screenshot mode: stage the scene from the seed and draw one frame.
  shot = stageShot(shotName, seed);
  world = shot.world;
  screen = shot.screen;
  render(ctx, world, screen, { x: -1, y: -1 }, false);
  document.title = `Ember Clash — ${shotName}`;
  window.__ember = { world, screen, shot: shotName };
} else {
  window.__ember = { get world() { return world; }, get screen() { return screen; } };
  requestAnimationFrame(frame);
}

function startMatch(vsCpu) {
  cpuMode = vsCpu;
  world = createWorld((Math.random() * 0xffffffff) >>> 0, FIGHTERS.pyra, FIGHTERS.rime);
  screen = 'fight';
  paused = false;
  audio.unlock();
  audio.play('bell');
  announce('Round 1. Pyra versus Rime. Fight!');
}

function rematch() {
  startMatch(cpuMode);
}

function toTitle() {
  world = createWorld(seed, FIGHTERS.pyra, FIGHTERS.rime);
  screen = 'title';
  showHelp = false;
  paused = false;
}

function announce(text) {
  if (status) status.textContent = text;
}

function soundFor(event) {
  if (event.type === 'hit') audio.play(event.damage >= 13 ? 'kick' : 'hit');
  else if (event.type === 'block') audio.play('block');
  else if (event.type === 'special') audio.play('special');
  else if (event.type === 'ko') audio.play('ko');
  else if (event.type === 'fight' || event.type === 'round') audio.play('bell');
}

let last = performance.now();
let accumulator = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;

  // Title screen: mouse buttons and Enter.
  if (screen === 'title') {
    world.time += STEP;
    if (input.mouse.clicked) {
      const at = input.mouse.clickedAt;
      if (showHelp) {
        showHelp = false;
      } else {
        for (const btn of titleButtons()) {
          if (at.x >= btn.x && at.x <= btn.x + btn.w && at.y >= btn.y && at.y <= btn.y + btn.h) {
            audio.unlock();
            if (btn.id === '2p') startMatch(false);
            else if (btn.id === 'cpu') startMatch(true);
            else if (btn.id === 'how') showHelp = true;
          }
        }
      }
    }
    if (input.pressed.has('Enter')) {
      audio.unlock();
      startMatch(false);
    }
    if (input.pressed.has('KeyH')) showHelp = true;
    if (input.pressed.has('Escape')) showHelp = false;
    if (input.pressed.has('KeyM')) audio.toggle();
    render(ctx, world, 'title', input.mouse, showHelp);
    input.endFrame();
    return;
  }

  // In a match.
  if (input.pressed.has('KeyP') && world.phase !== 'matchEnd') paused = !paused;
  if (input.pressed.has('KeyM')) audio.toggle();
  if (world.phase === 'matchEnd') {
    if (input.pressed.has('KeyR')) rematch();
    if (input.pressed.has('KeyT')) toTitle();
    if (input.mouse.clicked) {
      const at = input.mouse.clickedAt;
      if (at.y > 440 && at.y < 500) rematch();
    }
  }

  if (!paused) {
    accumulator += elapsed;
    let guard = 0;
    while (accumulator >= STEP && guard < 5) {
      accumulator -= STEP;
      guard += 1;
      const [p1, p2] = input.playerActions();
      const a2 = cpuMode ? autopilot(world, 1, 0.85) : p2;
      const events = stepWorld(world, [p1, a2], soundFor);
      for (const e of events) {
        if (e.type === 'ko') announce(`${e.winner.spec.name} takes round ${world.round}.`);
        if (e.type === 'matchEnd') announce(`${e.winner.spec.name} wins the match. Press R for a rematch.`);
      }
    }
    if (guard >= 5) accumulator = 0;
  }

  render(ctx, world, paused ? 'paused' : 'fight', input.mouse, false);
  input.endFrame();
}
