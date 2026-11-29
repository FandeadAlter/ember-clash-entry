// Ember Clash — keyboard and mouse input.
// Two players share one keyboard: P1 on A/D/W/S + F/G/H, P2 on arrows + J/K/L.
// The game reads a plain action object per player each tick; the AI feeds the
// same shape, so a staged screenshot and a human play the same rules.
export const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  jab: 'KeyF',
  kick: 'KeyG',
  special: 'KeyH',
};
export const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  jab: 'KeyJ',
  kick: 'KeyK',
  special: 'KeyL',
};

export function emptyActions() {
  return { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false };
}

export function createInput() {
  const down = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, clicked: false, clickedAt: null };

  function onKeyDown(event) {
    if (event.repeat) return;
    down.add(event.code);
    pressed.add(event.code);
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  }
  function onKeyUp(event) {
    down.delete(event.code);
  }
  function onMouseMove(event) {
    const rect = event.target.getBoundingClientRect();
    mouse.x = event.clientX - rect.left;
    mouse.y = event.clientY - rect.top;
  }
  function onMouseDown(event) {
    const rect = event.target.getBoundingClientRect();
    mouse.x = event.clientX - rect.left;
    mouse.y = event.clientY - rect.top;
    mouse.clicked = true;
    mouse.clickedAt = { x: mouse.x, y: mouse.y };
  }

  function actionsFor(keys) {
    const out = emptyActions();
    out.left = down.has(keys.left);
    out.right = down.has(keys.right);
    out.jump = pressed.has(keys.jump);
    out.block = down.has(keys.block);
    out.jab = pressed.has(keys.jab);
    out.kick = pressed.has(keys.kick);
    out.special = pressed.has(keys.special);
    return out;
  }

  return {
    down,
    pressed,
    mouse,
    attach(canvas) {
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      canvas.addEventListener('mousemove', onMouseMove);
      canvas.addEventListener('mousedown', onMouseDown);
    },
    playerActions() {
      return [actionsFor(P1_KEYS), actionsFor(P2_KEYS)];
    },
    anyPressed() {
      return pressed.size > 0 || mouse.clicked;
    },
    endFrame() {
      pressed.clear();
      mouse.clicked = false;
      mouse.clickedAt = null;
    },
  };
}
