// Ember Clash — the autopilot: drives a fighter like a learning player.
// It closes distance, pokes with the jab in range, kicks when the foe is
// open, blocks sometimes, jumps to close a gap, and fires its Burst when the
// meter is full. The CPU opponent and the screenshot stager both use it.
import { MOVES } from './config.js';
import { emptyActions } from './input.js';

export function autopilot(world, index, skill) {
  const me = world.fighters[index];
  const foe = world.fighters[1 - index];
  const actions = emptyActions();
  if (me.state === 'ko' || me.state === 'hit' || me.state === 'block' || me.state === 'attack') {
    return actions;
  }
  const gap = foe.x - me.x;
  const dist = Math.abs(gap);
  const toward = gap > 0 ? 'right' : 'left';
  const away = gap > 0 ? 'left' : 'right';
  const rng = world.rng;
  const react = rng();

  // The foe is winding up a kick or a Burst: sometimes hold block.
  if (foe.state === 'attack' && foe.move && (foe.move === 'kick' || foe.move === 'special') && dist < 190) {
    if (react < 0.45 * skill) {
      actions.block = true;
      return actions;
    }
  }
  // The foe just whiffed a big move: punish with a kick.
  if (foe.state === 'attack' && foe.move === 'kick' && foe.moveTime > 0.3 && dist < 150) {
    actions.kick = true;
    return actions;
  }
  // Burst when the meter is full and the foe is at mid range.
  if (me.meter >= 50 && dist > 200 && dist < 620 && react < 0.5) {
    actions.special = true;
    return actions;
  }
  // In jab range: jab, and sometimes follow with a kick.
  if (dist < MOVES.jab.range + 30) {
    if (react < 0.55) actions.jab = true;
    else if (react < 0.75) actions.kick = true;
    else actions.block = true;
    return actions;
  }
  // In kick range: kick, or step in for a jab.
  if (dist < MOVES.kick.range + 20) {
    if (react < 0.5) actions.kick = true;
    else actions[toward] = true;
    return actions;
  }
  // Too far: walk in; occasionally hop the gap to stay unpredictable.
  actions[toward] = true;
  if (dist > 380 && react < 0.12 && me.onGround) {
    actions.jump = true;
  }
  // Back off briefly after a trade so the fight breathes.
  if (me.hp < foe.hp - 25 && react < 0.1) {
    actions[away] = true;
    actions[toward] = false;
  }
  return actions;
}
