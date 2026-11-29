// Ember Clash — screenshot scenes behind ?shot=title|fight|special|ko.
// Each scene plays the real rules forward from a fresh world with a fixed
// seed, steered by the same autopilot the CPU uses, so the frame is what a
// real match looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { createWorld, stepWorld } from './combat.js';
import { autopilot } from './ai.js';
import { FIGHTERS } from './config.js';

const EMPTY = { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false };

function run(world, maxSteps, stopWhen) {
  for (let i = 0; i < maxSteps; i += 1) {
    const a = autopilot(world, 0, 1);
    const b = autopilot(world, 1, 1);
    stepWorld(world, [a, b], null);
    if (stopWhen && stopWhen(world)) return true;
  }
  return false;
}

function settle(world, steps) {
  for (let i = 0; i < steps; i += 1) {
    stepWorld(world, [EMPTY, EMPTY], null);
  }
}

/**
 * Stage `name` on a fresh world and return the screen to draw over it.
 * - title: both fighters idle on the stage behind the title card.
 * - fight: the first clean hit, frozen a blink later with the spark out.
 * - special: a Burst projectile mid-flight between the fighters.
 * - ko: the round-ending blow, frozen on the K.O. banner.
 */
export function stageShot(name, seed) {
  const world = createWorld(seed, FIGHTERS.pyra, FIGHTERS.rime);
  if (name === 'title') {
    return { world, screen: 'title' };
  }
  if (name === 'fight') {
    run(world, 60 * 40, (w) => {
      if (w.fighters[0].hp < 100 || w.fighters[1].hp < 100) return true;
      return false;
    });
    settle(world, 14);
    return { world, screen: 'fight' };
  }
  if (name === 'special') {
    // Give Pyra a full meter, then let the autopilot loose the Burst.
    run(world, 60 * 8, (w) => w.phase === 'fight');
    world.fighters[0].meter = 100;
    run(world, 60 * 10, (w) => w.projectiles.length > 0);
    settle(world, 6);
    return { world, screen: 'fight' };
  }
  // ko: play until a round ends, then freeze on the banner.
  run(world, 60 * 120, (w) => w.phase === 'ko');
  settle(world, 8);
  return { world, screen: 'fight' };
}

export { STEP };
