// Boot and the one loop. The game lives on three screens: the title, where an exhibition
// bout spars behind the menu; the fight itself, fed by two keyboards or by one keyboard
// and the CPU; and the pause. The engine advances in fixed 1/60 s steps whatever the
// display's rate, input is read once per step, and the renderer paints what is there.
//
// ?seed=N fixes the sparks and the CPU's whims. ?shot=start|play|special|end (with
// &seed=N) stages that screenshot scene instead of running the loop, paints it twice and
// sets window.__shotReady for the camera.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createMatch, PHASE_MATCH_END, resetMatch, stepMatch } from './match.js';
import { createKeyboardInput } from './input.js';
import { createExhibitionInput, createMixedInput } from './ai.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_FIGHT, SCREEN_PAUSED, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const audio = createAudio();

function runShot(name) {
  const match = createMatch(createRandom(seed));
  stageShot(name, match, seed);
  let painted = 0;
  function paint() {
    renderer.draw({ match, screen: SCREEN_FIGHT, menuIndex: 0, time: match.steps });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const keyboard = createKeyboardInput();
  const random = createRandom(seed);
  let match = createMatch(random);
  // A handle for the maker's own headless playtests (?debug=1): the live match object.
  if (params.has('debug')) window.__duel = match;
  let screen = SCREEN_TITLE;
  let menuIndex = 0;
  let mode = 'exhibition';
  let input = createExhibitionInput(random);
  let accumulator = 0;
  let last = performance.now();
  const menuKeys = new Set();

  function announce(message) {
    status.textContent = message;
  }

  function startBout(kind) {
    resetMatch(match);
    mode = kind;
    if (kind === 'versus') input = keyboard;
    else if (kind === 'cpu') input = createMixedInput(keyboard, 1, random);
    else input = createExhibitionInput(random);
    screen = SCREEN_FIGHT;
    announce(kind === 'versus' ? 'Two-player bout. Round one.' : 'One-player bout. Round one.');
  }

  function toTitle() {
    resetMatch(match);
    mode = 'exhibition';
    input = createExhibitionInput(random);
    screen = SCREEN_TITLE;
  }

  window.addEventListener('keydown', (event) => {
    audio.unlock();
    if (menuKeys.has(event.code)) return;
    menuKeys.add(event.code);
    if (screen === SCREEN_TITLE) {
      if (event.code === 'ArrowUp' || event.code === 'KeyW') menuIndex = (menuIndex + 2) % 3;
      else if (event.code === 'ArrowDown' || event.code === 'KeyS') menuIndex = (menuIndex + 1) % 3;
      else if (event.code === 'Enter' || event.code === 'Space') {
        startBout(menuIndex === 0 ? 'versus' : menuIndex === 1 ? 'cpu' : 'watch');
      }
    } else if (screen === SCREEN_FIGHT) {
      if (event.code === 'Escape' && match.phase === PHASE_MATCH_END) toTitle();
      else if (event.code === 'KeyP' || event.code === 'Escape') {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (event.code === 'Enter' && match.phase === PHASE_MATCH_END) {
        startBout(mode);
      }
    } else if (screen === SCREEN_PAUSED) {
      if (event.code === 'KeyP' || event.code === 'Escape' || event.code === 'Enter') {
        screen = SCREEN_FIGHT;
        announce('Fighting.');
      }
    }
  });
  window.addEventListener('keyup', (event) => menuKeys.delete(event.code));
  canvas.addEventListener('pointerdown', () => audio.unlock());

  function stepOnce() {
    const intents = input.read(match);
    const events = stepMatch(match, intents);
    audio.play(events);
    if (screen === SCREEN_TITLE && match.phase === PHASE_MATCH_END) resetMatch(match);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (screen !== SCREEN_PAUSED) {
      while (accumulator >= STEP) {
        stepOnce();
        accumulator -= STEP;
      }
    } else accumulator = 0;
    audio.heartbeat(screen === SCREEN_FIGHT && match.phase !== PHASE_MATCH_END);
    renderer.draw({ match, screen, menuIndex, time: match.steps });
  }

  announce('Emberfall Duel. Choose a bout and press Enter.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
