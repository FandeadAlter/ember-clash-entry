// Ember Clash — the match: two fighters, projectiles, particles, the round
// clock and the round/match flow. One tick steps the whole world forward.
// Phases: intro (ROUND n / FIGHT!) -> fight -> ko (slow banner) -> roundEnd
// -> intro of the next round, or matchEnd when someone has taken 2 rounds.
import { ARENA, MOVES, ROUND_TIME, ROUNDS_TO_WIN, STEP } from './config.js';
import { createFighter, hurtbox, overlaps, resetFighter, stepFighter } from './fighter.js';
import { makeRng } from './rng.js';
import { attackHitbox, movePhase } from './moves.js';

export function createWorld(seed, specA, specB) {
  const rng = makeRng(seed);
  const world = {
    rng,
    seed,
    fighters: [
      createFighter(specA, ARENA.left + 260, 1),
      createFighter(specB, ARENA.right - 260, -1),
    ],
    projectiles: [],
    particles: [],
    floaters: [],
    phase: 'intro',
    phaseTime: 0,
    round: 1,
    timer: ROUND_TIME,
    hitstop: 0,
    shake: 0,
    slowmo: 1,
    winner: null,
    matchWinner: null,
    roundWinner: null,
    events: [],
    time: 0,
  };
  return world;
}

export function resetRound(world) {
  const [a, b] = world.fighters;
  resetFighter(a, ARENA.left + 260, 1);
  resetFighter(b, ARENA.right - 260, -1);
  world.projectiles = [];
  world.particles = [];
  world.floaters = [];
  world.phase = 'intro';
  world.phaseTime = 0;
  world.timer = ROUND_TIME;
  world.hitstop = 0;
  world.shake = 0;
  world.slowmo = 1;
  world.winner = null;
  world.roundWinner = null;
  world.events = [];
}

// A hit spark: a burst of embers plus a star flash at the contact point.
export function spawnHitSparks(world, x, y, colour, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = world.rng() * Math.PI * 2;
    const speed = 120 + world.rng() * 320;
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      life: 0.28 + world.rng() * 0.25,
      age: 0,
      size: 2 + world.rng() * 4,
      colour,
      gravity: 500,
    });
  }
  world.particles.push({ x, y, vx: 0, vy: 0, life: 0.14, age: 0, size: 26, colour: '#ffffff', gravity: 0, flash: true });
}

export function spawnBlockSparks(world, x, y) {
  spawnHitSparks(world, x, y, '#7dd3fc', 6);
}

function applyHit(world, attacker, defender, def, contactX, contactY, blocked) {
  // Knockback pushes the defender away from the attacker, never into them.
  const away = defender.x >= attacker.x ? 1 : -1;
  if (blocked) {
    defender.hp = Math.max(1, defender.hp - 1);
    defender.blockstunTime = def.blockstun;
    defender.state = 'block';
    defender.stateTime = 0;
    defender.vx = away * def.knockback * 0.35;
    spawnBlockSparks(world, contactX, contactY);
    world.events.push({ type: 'block', attacker, defender });
  } else {
    defender.hp = Math.max(0, defender.hp - def.damage);
    defender.stunTime = def.hitstun;
    defender.state = 'hit';
    defender.stateTime = 0;
    defender.flash = 0.18;
    defender.vx = away * def.knockback;
    defender.meter = Math.min(100, defender.meter + 6);
    spawnHitSparks(world, contactX, contactY, attacker.spec.glow, def.damage >= 13 ? 16 : 10);
    world.floaters.push({ x: contactX, y: contactY - 30, text: `-${def.damage}`, life: 0.7, age: 0, colour: '#ffd23f' });
    world.events.push({ type: 'hit', attacker, defender, damage: def.damage });
  }
  attacker.meter = Math.min(100, attacker.meter + def.meterGain);
  world.hitstop = def.hitstop;
  world.shake = Math.max(world.shake, def.shake);
}

// Resolve one attacker's active frames against the defender.
function resolveAttack(world, attacker, defender) {
  if (attacker.state !== 'attack' || !attacker.move || attacker.moveHasHit) return;
  const def = MOVES[attacker.move];
  if (movePhase(attacker.move, attacker.moveTime) !== 'active') return;
  const box = attackHitbox(attacker, attacker.move);
  const body = hurtbox(defender);
  if (!overlaps(box, body)) return;
  attacker.moveHasHit = true;
  const contactX = attacker.facing === 1 ? box.x + box.width : box.x;
  const contactY = box.y + box.height / 2;
  const blocked = defender.state === 'block' || (defender.blocking && defender.onGround && defender.facing === -attacker.facing);
  applyHit(world, attacker, defender, def, contactX, contactY, blocked);
}

// Step projectiles: move, hit the foe, die on the floor or the wall.
function stepProjectiles(world, dt) {
  for (const p of world.projectiles) {
    p.x += p.vx * dt;
    p.life -= dt;
    p.trail.push({ x: p.x, y: p.y, age: 0 });
    if (p.trail.length > 14) p.trail.shift();
    const foe = world.fighters[p.owner === 0 ? 1 : 0];
    if (p.life > 0 && foe.state !== 'ko' && overlaps({ x: p.x - 14, y: p.y - 14, width: 28, height: 28 }, hurtbox(foe))) {
      const blocked = foe.state === 'block' || (foe.blocking && foe.onGround);
      applyHit(world, world.fighters[p.owner], foe, MOVES.special, p.x, p.y, blocked);
      p.life = 0;
    }
    if (p.x < ARENA.left || p.x > ARENA.right) p.life = 0;
  }
  world.projectiles = world.projectiles.filter((p) => p.life > 0);
}

function stepParticles(world, dt) {
  for (const p of world.particles) {
    p.age += dt;
    p.vy += (p.gravity || 0) * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  world.particles = world.particles.filter((p) => p.age < p.life);
  for (const f of world.floaters) f.age += dt;
  world.floaters = world.floaters.filter((f) => f.age < f.life);
}

function checkRoundEnd(world) {
  const [a, b] = world.fighters;
  let winner = null;
  if (a.hp <= 0 && b.hp <= 0) winner = a.hp === b.hp ? null : (a.hp > b.hp ? a : b);
  else if (a.hp <= 0) winner = b;
  else if (b.hp <= 0) winner = a;
  else if (world.timer <= 0) winner = a.hp === b.hp ? null : (a.hp > b.hp ? a : b);
  if (winner === null && world.timer > 0) return;
  if (winner === null) {
    // A drawn round: no one takes it, replay the round.
    world.roundWinner = null;
    world.phase = 'roundEnd';
    world.phaseTime = 0;
    world.events.push({ type: 'draw' });
    return;
  }
  world.roundWinner = winner;
  winner.roundsWon += 1;
  winner.state = 'win';
  winner.stateTime = 0;
  const loser = winner === a ? b : a;
  loser.state = 'ko';
  loser.stateTime = 0;
  loser.vx = (loser.x >= winner.x ? 1 : -1) * 140;
  world.phase = 'ko';
  world.phaseTime = 0;
  world.slowmo = 0.35;
  world.shake = 10;
  spawnHitSparks(world, loser.x, loser.y - loser.height / 2, '#ffffff', 26);
  world.events.push({ type: 'ko', winner });
}

// Step the world one tick. `actions` is [p1, p2] input; `onEvent` hears hits,
// blocks, KOs and round ends (the shell uses it for sound).
export function stepWorld(world, actions, onEvent) {
  world.time += STEP;
  world.events = [];
  if (world.hitstop > 0) {
    world.hitstop -= STEP;
    return world.events;
  }
  const dt = STEP * world.slowmo;
  world.phaseTime += STEP;

  if (world.phase === 'intro') {
    if (world.phaseTime >= 1.5) {
      world.phase = 'fight';
      world.phaseTime = 0;
      world.events.push({ type: 'fight' });
    }
  } else if (world.phase === 'fight') {
    world.timer -= STEP;
    const [a, b] = world.fighters;
    stepFighter(a, actions[0], b, dt);
    stepFighter(b, actions[1], a, dt);
    // Bodies never interpenetrate: push the fighters apart when they touch.
    if (Math.abs(a.y - b.y) < 100) {
      const minGap = a.width / 2 + b.width / 2 + 2;
      const gap = b.x - a.x;
      if (Math.abs(gap) < minGap) {
        const push = (minGap - Math.abs(gap)) / 2;
        const dir = gap >= 0 ? 1 : -1;
        a.x = Math.max(ARENA.left + a.width / 2, a.x - push * dir);
        b.x = Math.min(ARENA.right - b.width / 2, b.x + push * dir);
      }
    }
    // A special's startup finishing throws its projectile.
    for (let i = 0; i < 2; i += 1) {
      const f = world.fighters[i];
      if (f.state === 'attack' && f.move === 'special' && !f.projectileThrown && f.moveTime >= MOVES.special.startup) {
        f.projectileThrown = true;
        world.projectiles.push({
          x: f.x + f.facing * (f.width / 2 + 16),
          y: f.y - f.height + 58,
          vx: f.facing * MOVES.special.projectileSpeed,
          life: MOVES.special.projectileLife,
          owner: i,
          colour: f.spec.glow,
          trail: [],
        });
        world.events.push({ type: 'special', fighter: f });
      }
      if (f.move !== 'special') f.projectileThrown = false;
    }
    resolveAttack(world, a, b);
    resolveAttack(world, b, a);
    stepProjectiles(world, dt);
    checkRoundEnd(world);
  } else if (world.phase === 'ko') {
    world.slowmo = Math.min(1, world.slowmo + STEP * 0.8);
    if (world.phaseTime >= 1.6) {
      world.phase = 'roundEnd';
      world.phaseTime = 0;
      world.slowmo = 1;
      world.events.push({ type: 'roundEnd', winner: world.roundWinner });
    }
  } else if (world.phase === 'roundEnd') {
    if (world.phaseTime >= 1.8) {
      const winner = world.roundWinner;
      if (winner && winner.roundsWon >= ROUNDS_TO_WIN) {
        world.phase = 'matchEnd';
        world.phaseTime = 0;
        world.matchWinner = winner;
        world.events.push({ type: 'matchEnd', winner });
      } else {
        world.round += 1;
        resetRound(world);
        world.events.push({ type: 'round', round: world.round });
      }
    }
  }

  stepParticles(world, dt);
  if (world.shake > 0) world.shake = Math.max(0, world.shake - STEP * 26);

  const events = world.events;
  if (onEvent) for (const e of events) onEvent(e);
  return events;
}
