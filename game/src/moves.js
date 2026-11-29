// Ember Clash — the move list: what each attack is, and when it can land.
// A move has startup (vulnerable, no hitbox yet), active (the hitbox is out)
// and recovery (punishable). Range is measured from the attacker's front edge.
import { MOVES } from './config.js';

export const MOVE_NAMES = Object.keys(MOVES);

export function moveDef(kind) {
  return MOVES[kind];
}

// Which phase a move is in at `elapsed` seconds since it started.
export function movePhase(kind, elapsed) {
  const def = MOVES[kind];
  if (elapsed < def.startup) return 'startup';
  if (elapsed < def.startup + def.active) return 'active';
  if (elapsed < def.startup + def.active + def.recovery) return 'recovery';
  return 'done';
}

export function moveTotal(kind) {
  const def = MOVES[kind];
  return def.startup + def.active + def.recovery;
}

// Can this fighter start `kind` right now (not mid-move, not stunned, grounded
// for specials, and with the meter to pay for it)?
export function canStartMove(fighter, kind) {
  if (fighter.state !== 'idle' && fighter.state !== 'walk' && fighter.state !== 'air') return false;
  const def = MOVES[kind];
  if (kind === 'special') {
    if (fighter.meter < (def.meterCost || 0)) return false;
    if (fighter.state === 'air') return false;
  }
  return true;
}

// The hitbox of an active attack: a rectangle in front of the fighter.
export function attackHitbox(fighter, kind) {
  const def = MOVES[kind];
  const reach = def.range + (fighter.spec.reachBonus || 0);
  const front = fighter.facing === 1 ? fighter.x + fighter.width / 2 : fighter.x - fighter.width / 2;
  const top = fighter.y - fighter.height + 26;
  if (fighter.facing === 1) {
    return { x: front, y: top, width: reach, height: 58 };
  }
  return { x: front - reach, y: top, width: reach, height: 58 };
}
