// Two keyboards on one desk. Every input source offers the engine the same thing once per
// step: for each player a `held` intent (directions and crouch, true while the key is down)
// and a `pressed` intent (jump and the three strikes, true only on the step the key went
// down). A press between two frames is queued, never lost and never counted twice.
import { CONTROLS } from './config.js';

/** A fresh, empty intent: nothing held, nothing pressed. */
export function emptyIntent() {
  return { left: false, right: false, jump: false, crouch: false, light: false, heavy: false, special: false };
}

/** Live keyboard input for both players, read once per engine step. */
export function createKeyboardInput() {
  const down = new Set();
  const queued = [emptyIntent(), emptyIntent()];
  const bindings = [CONTROLS.p1, CONTROLS.p2];

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    if (down.has(event.code)) return;
    down.add(event.code);
    for (let player = 0; player < 2; player += 1) {
      const keys = bindings[player];
      if (event.code === keys.light) queued[player].light = true;
      else if (event.code === keys.heavy) queued[player].heavy = true;
      else if (event.code === keys.special) queued[player].special = true;
      else if (event.code === keys.jump) queued[player].jump = true;
    }
  });
  window.addEventListener('keyup', (event) => down.delete(event.code));
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => down.clear());

  function read() {
    const pair = [];
    for (let player = 0; player < 2; player += 1) {
      const keys = bindings[player];
      const held = emptyIntent();
      held.left = down.has(keys.left);
      held.right = down.has(keys.right);
      held.crouch = down.has(keys.crouch);
      const pressed = queued[player];
      queued[player] = emptyIntent();
      pair.push({ held, pressed });
    }
    return pair;
  }

  return { read };
}

/**
 * A scripted input for the screenshot scenes: a timeline of rows
 * [fromStep, toStep, playerOne, playerTwo], each side a partial intent. Held keys stay down
 * for the whole row; strike and jump keys count as pressed on the row's first step only.
 * Deterministic — the same timeline always fights the same fight.
 */
export function createScriptedInput(timeline) {
  let step = 0;

  function read() {
    step += 1;
    const pair = [
      { held: emptyIntent(), pressed: emptyIntent() },
      { held: emptyIntent(), pressed: emptyIntent() },
    ];
    for (const [from, to, p1, p2] of timeline) {
      if (step < from || step > to) continue;
      for (let player = 0; player < 2; player += 1) {
        const source = player === 0 ? p1 : p2;
        if (!source) continue;
        for (const key of Object.keys(source)) {
          if (!source[key]) continue;
          if (key === 'left' || key === 'right' || key === 'crouch') pair[player].held[key] = true;
          else {
            pair[player].held[key] = true;
            if (step === from) pair[player].pressed[key] = true;
          }
        }
      }
    }
    return pair;
  }

  return { read };
}
