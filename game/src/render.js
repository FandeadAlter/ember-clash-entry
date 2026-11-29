// Ember Clash — everything the eye sees: the dusk arena, the two fighters,
// the HUD, hit sparks, banners and the title screen. All art is drawn with
// canvas paths from the fighters' own colours: no image files at all.
import { ARENA, COLOURS, MOVES, VIEW } from './config.js';
import { movePhase } from './moves.js';

const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, width, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

// --- the stage ---------------------------------------------------------------

function drawStage(ctx, time, rng) {
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.floorY);
  sky.addColorStop(0, COLOURS.skyTop);
  sky.addColorStop(0.55, COLOURS.skyMid);
  sky.addColorStop(0.85, COLOURS.skyLow);
  sky.addColorStop(1, COLOURS.horizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, ARENA.floorY + 2);

  // Low sun and far mountains.
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(640, 470, 74, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 179, 71, 0.25)';
  ctx.beginPath();
  ctx.arc(640, 470, 110, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#241533';
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.lineTo(180, 420);
  ctx.lineTo(340, 520);
  ctx.lineTo(520, 400);
  ctx.lineTo(700, 540);
  ctx.lineTo(900, 430);
  ctx.lineTo(1080, 530);
  ctx.lineTo(1280, 450);
  ctx.lineTo(1280, 612);
  ctx.lineTo(0, 612);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1b1035';
  ctx.beginPath();
  ctx.moveTo(0, 580);
  ctx.lineTo(240, 490);
  ctx.lineTo(460, 560);
  ctx.lineTo(700, 480);
  ctx.lineTo(960, 570);
  ctx.lineTo(1280, 500);
  ctx.lineTo(1280, 612);
  ctx.lineTo(0, 612);
  ctx.closePath();
  ctx.fill();

  // Stone floor with perspective seams and a glowing centre line.
  ctx.fillStyle = COLOURS.floor;
  ctx.fillRect(0, ARENA.floorY, VIEW.width, VIEW.height - ARENA.floorY);
  ctx.strokeStyle = COLOURS.floorLine;
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i += 1) {
    const x = 100 + i * 140;
    ctx.beginPath();
    ctx.moveTo(x, ARENA.floorY);
    ctx.lineTo(x - 60 + i * 12, VIEW.height);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, 660);
  ctx.lineTo(VIEW.width, 660);
  ctx.stroke();
  const glow = ctx.createLinearGradient(0, ARENA.floorY - 4, 0, ARENA.floorY + 10);
  glow.addColorStop(0, 'rgba(255, 157, 0, 0.55)');
  glow.addColorStop(1, 'rgba(255, 157, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, ARENA.floorY - 4, VIEW.width, 14);

  drawTorch(ctx, 130, ARENA.floorY, time);
  drawTorch(ctx, 1150, ARENA.floorY, time + 1.7);

  // Drifting embers.
  ctx.fillStyle = 'rgba(255, 170, 60, 0.7)';
  for (let i = 0; i < 24; i += 1) {
    const seed = i * 137.5;
    const x = (seed * 7 + time * (12 + (i % 5) * 4)) % VIEW.width;
    const y = ARENA.floorY - ((seed * 3 + time * (20 + (i % 4) * 7)) % 420);
    ctx.globalAlpha = 0.25 + 0.45 * Math.abs(Math.sin(time * 2 + i));
    ctx.beginPath();
    ctx.arc(x, y, 1.6 + (i % 3) * 0.7, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawTorch(ctx, x, floorY, time) {
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(x - 5, floorY - 74, 10, 74);
  ctx.fillStyle = '#5a4026';
  ctx.fillRect(x - 9, floorY - 80, 18, 8);
  const flick = Math.sin(time * 9 + x) * 3 + Math.sin(time * 17 + x * 2) * 2;
  const flame = ctx.createLinearGradient(0, floorY - 118, 0, floorY - 78);
  flame.addColorStop(0, '#ffe66d');
  flame.addColorStop(0.5, '#ff9d00');
  flame.addColorStop(1, '#e2481f');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.moveTo(x, floorY - 118 + flick * 0.4);
  ctx.quadraticCurveTo(x + 13, floorY - 96, x + 4, floorY - 80);
  ctx.quadraticCurveTo(x - 4, floorY - 80, x - 11, floorY - 96);
  ctx.quadraticCurveTo(x - 6, floorY - 104, x, floorY - 118 + flick * 0.4);
  ctx.fill();
}

// --- the fighters ------------------------------------------------------------

function drawFighter(ctx, f, time) {
  const s = f.spec;
  const h = f.height;
  const w = f.width;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing, 1);

  // KO: lying on the floor.
  if (f.state === 'ko') {
    ctx.rotate(-Math.PI / 2 * 0.94);
    ctx.translate(0, 6);
  }
  const bob = f.state === 'idle' ? Math.sin(time * 3 + f.x) * 2 : 0;
  const crouch = f.state === 'block' ? 12 : 0;
  const lean = f.state === 'hit' ? -0.22 : f.state === 'win' ? 0.06 : 0;
  ctx.translate(0, -crouch + bob);
  ctx.rotate(lean);

  const hipY = -62 + crouch * 0.4;
  const shoulderY = -h + 34;
  const headY = -h + 14;

  // Legs.
  const walkSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 16 : 0;
  const airTuck = f.onGround ? 0 : 14;
  limb(ctx, -6, hipY, -14 + walkSwing, -2 - airTuck, 13, s.dark);
  limb(ctx, 6, hipY, 14 - walkSwing, -2 - airTuck, 13, s.dark);
  ctx.fillStyle = s.dark;
  ctx.fillRect(-20 + walkSwing, -8 - airTuck, 16, 8);
  ctx.fillRect(6 - walkSwing, -8 - airTuck, 16, 8);

  // Torso: a tapered gi top with a sash.
  ctx.fillStyle = s.body;
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 4, shoulderY + 6);
  ctx.quadraticCurveTo(-w / 2 - 4, hipY + 4, -w / 2 + 8, hipY);
  ctx.lineTo(w / 2 - 8, hipY);
  ctx.quadraticCurveTo(w / 2 + 4, hipY + 4, w / 2 - 4, shoulderY + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = s.trim;
  ctx.fillRect(-w / 2 + 2, hipY - 12, w - 4, 7);
  ctx.fillStyle = s.dark;
  ctx.fillRect(-3, shoulderY + 8, 6, hipY - shoulderY - 18);

  // Arms: pose depends on state and the move in progress.
  const armBaseY = shoulderY + 12;
  let frontArm = { x: 20, y: armBaseY + 26 };
  let backArm = { x: -18, y: armBaseY + 30 };
  if (f.state === 'attack' && f.move) {
    const phase = movePhase(f.move, f.moveTime);
    const extend = phase === 'active' ? 1 : phase === 'startup' ? f.moveTime / MOVES[f.move].startup * 0.5 : 0.4;
    if (f.move === 'jab') {
      frontArm = { x: 20 + 58 * extend, y: armBaseY + 6 };
    } else if (f.move === 'kick') {
      // Kick: the leg does the work; arms pull back.
      frontArm = { x: 8, y: armBaseY + 34 };
      backArm = { x: -20, y: armBaseY + 20 };
    } else if (f.move === 'special') {
      frontArm = { x: 20 + 34 * extend, y: armBaseY - 4 };
      backArm = { x: 16 + 30 * extend, y: armBaseY + 2 };
    }
  } else if (f.state === 'block') {
    frontArm = { x: 26, y: armBaseY + 10 };
    backArm = { x: 24, y: armBaseY + 24 };
  } else if (f.state === 'win') {
    frontArm = { x: 22, y: armBaseY - 34 };
    backArm = { x: -16, y: armBaseY + 28 };
  } else if (f.state === 'hit') {
    frontArm = { x: -8, y: armBaseY + 8 };
    backArm = { x: -22, y: armBaseY + 26 };
  }
  limb(ctx, -8, armBaseY, backArm.x, backArm.y, 11, s.dark);
  limb(ctx, 8, armBaseY, frontArm.x, frontArm.y, 11, s.body);
  ctx.fillStyle = s.trim;
  ctx.beginPath();
  ctx.arc(frontArm.x, frontArm.y, 7, 0, TAU);
  ctx.fill();

  // Kick leg, extended when the kick is active.
  if (f.state === 'attack' && f.move === 'kick') {
    const phase = movePhase('kick', f.moveTime);
    const extend = phase === 'active' ? 1 : phase === 'startup' ? f.moveTime / MOVES.kick.startup * 0.55 : 0.35;
    limb(ctx, 6, hipY, 18 + 96 * extend, hipY - 26, 13, s.body);
    ctx.fillStyle = s.dark;
    ctx.fillRect(14 + 96 * extend, hipY - 34, 16, 9);
  }

  // Head with the fighter's crest.
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(4, headY, 15, 0, TAU);
  ctx.fill();
  ctx.fillStyle = s.dark;
  ctx.beginPath();
  ctx.arc(4, headY - 2, 15, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  if (s.id === 'pyra') {
    ctx.fillStyle = s.glow;
    ctx.beginPath();
    ctx.moveTo(-6, headY - 12);
    ctx.lineTo(2, headY - 34);
    ctx.lineTo(10, headY - 14);
    ctx.lineTo(16, headY - 26);
    ctx.lineTo(18, headY - 10);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = s.trim;
    ctx.beginPath();
    ctx.moveTo(-12, headY - 10);
    ctx.lineTo(-20, headY - 30);
    ctx.lineTo(-6, headY - 16);
    ctx.lineTo(0, headY - 34);
    ctx.lineTo(8, headY - 14);
    ctx.closePath();
    ctx.fill();
  }
  // Eyes look toward the foe.
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(12, headY - 2, 2.4, 0, TAU);
  ctx.fill();

  // (A hit reads through the star flash and sparks at the contact point;
  // the fighter itself is never whited out.)
  ctx.restore();
}

// --- projectiles, particles, floaters ----------------------------------------

function drawProjectiles(ctx, world) {
  for (const p of world.projectiles) {
    for (let i = 0; i < p.trail.length; i += 1) {
      const t = p.trail[i];
      ctx.globalAlpha = (i / p.trail.length) * 0.55;
      ctx.fillStyle = p.colour;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 10 * (i / p.trail.length) + 2, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 26);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, p.colour);
    g.addColorStop(1, 'rgba(255, 90, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 26, 0, TAU);
    ctx.fill();
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const a = 1 - p.age / p.life;
    ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = p.colour;
    if (p.flash) {
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - p.size);
      ctx.lineTo(p.x + p.size * 0.32, p.y - p.size * 0.32);
      ctx.lineTo(p.x + p.size, p.y);
      ctx.lineTo(p.x + p.size * 0.32, p.y + p.size * 0.32);
      ctx.lineTo(p.x, p.y + p.size);
      ctx.lineTo(p.x - p.size * 0.32, p.y + p.size * 0.32);
      ctx.lineTo(p.x - p.size, p.y);
      ctx.lineTo(p.x - p.size * 0.32, p.y - p.size * 0.32);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * a + 0.5, 0, TAU);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / f.life);
    ctx.fillStyle = f.colour;
    ctx.fillText(f.text, f.x, f.y - f.age * 46);
  }
  ctx.globalAlpha = 1;
}

// --- HUD ---------------------------------------------------------------------

function bar(ctx, x, y, w, h, frac, colour, flip) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  rr(ctx, x, y, w, h, 6);
  ctx.fill();
  const inner = Math.max(0, Math.min(1, frac));
  const fillW = (w - 6) * inner;
  ctx.fillStyle = colour;
  if (flip) rr(ctx, x + w - 3 - fillW, y + 3, fillW, h - 6, 4);
  else rr(ctx, x + 3, y + 3, fillW, h - 6, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1.5;
  rr(ctx, x, y, w, h, 6);
  ctx.stroke();
}

function drawHud(ctx, world) {
  const [a, b] = world.fighters;
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = COLOURS.text;
  ctx.fillText(a.spec.name, 60, 46);
  ctx.textAlign = 'right';
  ctx.fillText(b.spec.name, 1220, 46);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = COLOURS.muted;
  ctx.textAlign = 'left';
  ctx.fillText(a.spec.title, 60, 68);
  ctx.textAlign = 'right';
  ctx.fillText(b.spec.title, 1220, 68);

  const hpColour = (hp) => (hp > 30 ? COLOURS.hpFull : COLOURS.hpLow);
  bar(ctx, 56, 76, 470, 24, a.hp / 100, hpColour(a.hp), false);
  bar(ctx, 754, 76, 470, 24, b.hp / 100, hpColour(b.hp), true);
  bar(ctx, 56, 106, 300, 10, a.meter / 100, COLOURS.meter, false);
  bar(ctx, 924, 106, 300, 10, b.meter / 100, COLOURS.meter, true);
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = COLOURS.muted;
  ctx.textAlign = 'left';
  ctx.fillText('METER — H for Burst', 56, 132);
  ctx.textAlign = 'right';
  ctx.fillText('METER — L for Burst', 1224, 132);

  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < a.roundsWon ? COLOURS.hudEdge : 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.arc(66 + i * 24, 152, 8, 0, TAU);
    ctx.fill();
    ctx.fillStyle = i < b.roundsWon ? COLOURS.hudEdge : 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.arc(1214 - i * 24, 152, 8, 0, TAU);
    ctx.fill();
  }

  // Timer.
  ctx.fillStyle = COLOURS.hudBack;
  ctx.beginPath();
  ctx.arc(640, 62, 34, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = COLOURS.hudEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = COLOURS.text;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(world.timer))), 640, 73);
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = COLOURS.muted;
  ctx.fillText(`ROUND ${world.round}`, 640, 116);
}

// --- banners -----------------------------------------------------------------

function banner(ctx, main, sub, colour) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
  ctx.shadowBlur = 18;
  ctx.font = '900 96px system-ui, sans-serif';
  ctx.fillStyle = colour;
  ctx.fillText(main, 640, 330);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = COLOURS.text;
  ctx.fillText(sub, 640, 378);
  ctx.restore();
}

// --- title screen --------------------------------------------------------------

export function titleButtons() {
  return [
    { id: '2p', label: 'FIGHT — 2 PLAYERS', x: 340, y: 470, w: 280, h: 62 },
    { id: 'cpu', label: 'FIGHT — VS CPU', x: 660, y: 470, w: 280, h: 62 },
    { id: 'how', label: 'HOW TO PLAY', x: 490, y: 548, w: 300, h: 48 },
  ];
}

function drawTitle(ctx, world, mouse, showHelp) {
  drawStage(ctx, world.time, world.rng);
  const [a, b] = world.fighters;
  drawFighter(ctx, { ...a, x: 300, y: ARENA.floorY, facing: 1, state: 'idle', stateTime: 0, flash: 0 }, world.time);
  drawFighter(ctx, { ...b, x: 980, y: ARENA.floorY, facing: -1, state: 'idle', stateTime: 0, flash: 0 }, world.time);

  ctx.save();
  ctx.textAlign = 'center';
  const grad = ctx.createLinearGradient(0, 120, 0, 230);
  grad.addColorStop(0, '#ffe66d');
  grad.addColorStop(0.5, '#ff7a1a');
  grad.addColorStop(1, '#e2481f');
  ctx.font = '900 110px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = grad;
  ctx.fillText('EMBER CLASH', 640, 205);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = COLOURS.text;
  ctx.fillText('A two-player fighting game — first to two rounds takes the match', 640, 250);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = COLOURS.muted;
  ctx.fillText('PYRA, the Ember Fist  vs  RIME, the Frost Shard', 640, 284);
  ctx.restore();

  for (const btn of titleButtons()) {
    const hover = mouse.x >= btn.x && mouse.x <= btn.x + btn.w && mouse.y >= btn.y && mouse.y <= btn.y + btn.h;
    ctx.fillStyle = hover ? '#ff7a1a' : 'rgba(20, 12, 24, 0.85)';
    rr(ctx, btn.x, btn.y, btn.w, btn.h, 10);
    ctx.fill();
    ctx.strokeStyle = COLOURS.hudEdge;
    ctx.lineWidth = 2;
    rr(ctx, btn.x, btn.y, btn.w, btn.h, 10);
    ctx.stroke();
    ctx.fillStyle = hover ? '#1a0e06' : COLOURS.text;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 7);
  }

  if (showHelp) {
    ctx.fillStyle = 'rgba(10, 6, 14, 0.92)';
    rr(ctx, 240, 130, 800, 470, 14);
    ctx.fill();
    ctx.strokeStyle = COLOURS.hudEdge;
    ctx.lineWidth = 2;
    rr(ctx, 240, 130, 800, 470, 14);
    ctx.stroke();
    ctx.fillStyle = COLOURS.text;
    ctx.textAlign = 'center';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('HOW TO PLAY', 640, 178);
    ctx.font = '18px system-ui, sans-serif';
    ctx.textAlign = 'left';
    const lines = [
      ['PYRA (Player 1)', 'A / D move · W jump · S block'],
      ['', 'F jab (fast, short) · G kick (slow, long) · H Burst (50 meter)'],
      ['RIME (Player 2)', '← / → move · ↑ jump · ↓ block'],
      ['', 'J jab · K kick · L Burst (50 meter)'],
      ['Blocking', 'Hold block to cut a hit to 1 chip damage.'],
      ['Meter', 'Landing hits builds meter; a full bar fires a Burst projectile.'],
      ['Rounds', 'First to 2 round wins takes the match. 60 seconds a round.'],
      ['Mouse', 'Click the buttons on this screen; R rematches, T returns here.'],
    ];
    let y = 224;
    for (const [head, body] of lines) {
      if (head) {
        ctx.font = 'bold 19px system-ui, sans-serif';
        ctx.fillStyle = COLOURS.hudEdge;
        ctx.fillText(head, 280, y);
      }
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillStyle = COLOURS.text;
      ctx.fillText(body, head ? 470 : 280, y);
      y += 36;
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = COLOURS.muted;
    ctx.fillText('Click anywhere or press any key to close', 640, 566);
  } else {
    ctx.fillStyle = COLOURS.muted;
    ctx.font = '16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('P1: A/D move · W jump · S block · F jab · G kick · H Burst      P2: Arrows + J / K / L', 640, 640);
    ctx.fillText('Click FIGHT, or press Enter for 2 players — M mutes sound', 640, 666);
  }
}

// --- the frame -----------------------------------------------------------------

export function render(ctx, world, screen, mouse, showHelp) {
  ctx.save();
  if (world.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawStage(ctx, world.time, world.rng);
  if (screen === 'title') {
    drawTitle(ctx, world, mouse, showHelp);
    ctx.restore();
    return;
  }
  drawProjectiles(ctx, world);
  for (const f of world.fighters) drawFighter(ctx, f, world.time);
  drawParticles(ctx, world);
  drawHud(ctx, world);

  if (world.phase === 'intro') {
    const n = world.round;
    if (world.phaseTime < 0.9) banner(ctx, `ROUND ${n}`, 'Get ready…', '#ffd23f');
    else banner(ctx, 'FIGHT!', '', '#ff7a1a');
  } else if (world.phase === 'ko') {
    banner(ctx, 'K.O.!', world.roundWinner ? `${world.roundWinner.spec.name} takes the round` : 'Double K.O. — no one takes it', '#ff4d2e');
  } else if (world.phase === 'roundEnd') {
    if (world.roundWinner) {
      banner(ctx, `${world.roundWinner.spec.name} WINS`, `Round ${world.round} — ${world.roundWinner.spec.title}`, world.roundWinner.spec.glow);
    } else {
      banner(ctx, 'DRAW', 'The round is replayed', '#ffd23f');
    }
  } else if (world.phase === 'matchEnd') {
    const w = world.matchWinner;
    ctx.fillStyle = 'rgba(10, 6, 14, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    banner(ctx, `${w.spec.name} WINS THE MATCH`, `${w.spec.name}, ${w.spec.title} — ${w.roundsWon} rounds to ${world.fighters[1 - world.fighters.indexOf(w)].roundsWon}`, w.spec.glow);
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.text;
    ctx.textAlign = 'center';
    ctx.fillText('Press R or click REMATCH to fight again — T for the title screen', 640, 430);
  }
  if (screen === 'paused') {
    ctx.fillStyle = 'rgba(10, 6, 14, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    banner(ctx, 'PAUSED', 'Press P to resume', '#ffd23f');
  }
  ctx.restore();
}
