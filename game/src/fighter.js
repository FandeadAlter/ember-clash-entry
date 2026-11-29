// Ember Clash — one fighter: position, health, meter and state machine.
// States: idle, walk, jump, air (falling), attack, block, hit, ko, win.
// The fighter knows how to move and how to be hurt; combat.js decides hits.
import { ARENA, GRAVITY, JUMP_SPEED, MOVES, WALK_SPEED } from './config.js';
import { canStartMove, movePhase, moveTotal } from './moves.js';

export function createFighter(spec, x, facing) {
  return {
    spec,
    x,
    y: ARENA.floorY,
    vx: 0,
    vy: 0,
    facing,
    width: spec.width,
    height: spec.height,
    hp: 100,
    meter: 0,
    roundsWon: 0,
    state: 'idle',
    stateTime: 0,
    move: null,
    moveTime: 0,
    moveHasHit: false,
    blocking: false,
    onGround: true,
    walkPhase: 0,
    flash: 0,
  };
}

export function resetFighter(fighter, x, facing) {
  fighter.x = x;
  fighter.y = ARENA.floorY;
  fighter.vx = 0;
  fighter.vy = 0;
  fighter.facing = facing;
  fighter.hp = 100;
  fighter.meter = 0;
  fighter.state = 'idle';
  fighter.stateTime = 0;
  fighter.move = null;
  fighter.moveTime = 0;
  fighter.moveHasHit = false;
  fighter.blocking = false;
  fighter.onGround = true;
  fighter.flash = 0;
}

export function startMove(fighter, kind) {
  if (!canStartMove(fighter, kind)) return false;
  fighter.move = kind;
  fighter.moveTime = 0;
  fighter.moveHasHit = false;
  fighter.state = 'attack';
  fighter.stateTime = 0;
  if (kind === 'special') fighter.meter -= MOVES.special.meterCost;
  return true;
}

export function hurtbox(fighter) {
  return {
    x: fighter.x - fighter.width / 2,
    y: fighter.y - fighter.height,
    width: fighter.width,
    height: fighter.height,
  };
}

export function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

// Step one fighter for one tick. `actions` is the player's (or AI's) input;
// `foe` is the other fighter, used only to face the right way.
export function stepFighter(fighter, actions, foe, dt) {
  fighter.stateTime += dt;
  if (fighter.flash > 0) fighter.flash -= dt;

  if (fighter.state === 'ko' || fighter.state === 'win') {
    fighter.vx = 0;
    applyPhysics(fighter, dt);
    return;
  }

  // Stun wears off on its own clock. A held block is not a stun: it only
  // counts as blockstun while combat.js has set blockstunTime on the fighter.
  const inBlockstun = fighter.state === 'block' && fighter.blockstunTime !== undefined;
  if (fighter.state === 'hit' || inBlockstun) {
    const stun = fighter.state === 'hit' ? fighter.stunTime : fighter.blockstunTime;
    if (fighter.stateTime >= stun) {
      fighter.state = 'idle';
      fighter.stateTime = 0;
      fighter.blockstunTime = undefined;
    }
    applyPhysics(fighter, dt);
    return;
  }

  // Attack plays out on its own clock; movement is locked while it runs.
  if (fighter.state === 'attack' && fighter.move) {
    fighter.moveTime += dt;
    if (movePhase(fighter.move, fighter.moveTime) === 'done' || fighter.moveTime >= moveTotal(fighter.move)) {
      fighter.move = null;
      fighter.state = fighter.onGround ? 'idle' : 'air';
      fighter.stateTime = 0;
    }
    applyPhysics(fighter, dt);
    return;
  }

  // Face the foe when standing still enough to turn.
  fighter.facing = foe.x >= fighter.x ? 1 : -1;

  fighter.blocking = actions.block && fighter.onGround;
  if (fighter.blocking) {
    fighter.state = 'block';
    fighter.stateTime = 0;
    fighter.vx = 0;
    applyPhysics(fighter, dt);
    return;
  }
  if (fighter.state === 'block' && !actions.block) {
    fighter.state = 'idle';
    fighter.stateTime = 0;
  }

  // Attacks (edge-triggered inputs).
  if (actions.jab && startMove(fighter, 'jab')) return;
  if (actions.kick && startMove(fighter, 'kick')) return;
  if (actions.special && startMove(fighter, 'special')) return;

  // Jump.
  if (actions.jump && fighter.onGround) {
    fighter.vy = -JUMP_SPEED;
    fighter.onGround = false;
    fighter.state = 'jump';
    fighter.stateTime = 0;
  }

  // Walk: toward/away from the foe, never past the arena walls.
  const dir = (actions.right ? 1 : 0) - (actions.left ? 1 : 0);
  fighter.vx = dir * WALK_SPEED;
  if (dir !== 0 && fighter.onGround) {
    fighter.state = 'walk';
    fighter.walkPhase += dt * 11;
  } else if (fighter.onGround && fighter.state !== 'jump') {
    fighter.state = 'idle';
  }
  if (!fighter.onGround) fighter.state = fighter.vy < 0 ? 'jump' : 'air';

  applyPhysics(fighter, dt);
}

function applyPhysics(fighter, dt) {
  // Knockback slides and stops: friction while stunned or down.
  if (fighter.state === 'hit' || fighter.state === 'block' || fighter.state === 'ko') {
    fighter.vx *= 0.86;
    if (Math.abs(fighter.vx) < 4) fighter.vx = 0;
  }
  fighter.vy += GRAVITY * dt;
  fighter.x += fighter.vx * dt;
  fighter.y += fighter.vy * dt;
  const half = fighter.width / 2;
  if (fighter.x < ARENA.left + half) fighter.x = ARENA.left + half;
  if (fighter.x > ARENA.right - half) fighter.x = ARENA.right - half;
  if (fighter.y >= ARENA.floorY) {
    fighter.y = ARENA.floorY;
    fighter.vy = 0;
    fighter.onGround = true;
  } else {
    fighter.onGround = false;
  }
  // Walk off the floor edge back onto it: attacks keep their own clock.
  if (fighter.state === 'attack' && !fighter.onGround) {
    // air attacks keep falling; nothing special to do.
  }
}
