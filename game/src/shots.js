// The screenshot scenes behind ?shot=start|play|special|end. Each one resets the match and
// fights a real, choreographed exchange with the engine's own rules — strikes are thrown,
// guards are raised, health and spirit move exactly as they do in a played match — and
// stops on the frame the scene exists for: the call of round one, a heavy blow landing,
// a special breaking on a guard, the knockout. The clock and the late-round state are set
// where a scene needs them, as a photographer chooses the moment; every blow in the frame
// was really landed by the engine. A fixed seed makes each scene identical on every run.
import { createRandom } from './random.js';
import { emptyIntent } from './input.js';
import { PHASE_FIGHT, PHASE_ROUND_END, resetMatch, stepMatch } from './match.js';

/** Build one player's intent for a step from a plain object of held/pressed keys. */
function intent(keys = {}) {
  const held = emptyIntent();
  const pressed = emptyIntent();
  for (const key of Object.keys(keys)) {
    if (!keys[key]) continue;
    if (key === 'left' || key === 'right' || key === 'crouch') held[key] = true;
    else pressed[key] = true;
  }
  return { held, pressed };
}

/** Run the match for `steps` steps, feeding it the pair an intent function returns. */
function run(match, steps, intentsAt) {
  for (let i = 0; i < steps; i += 1) stepMatch(match, intentsAt(i, match));
}

/** Advance one step with a fixed pair of intents. */
function stepOnce(match, pair) {
  stepMatch(match, pair);
}

/** Step with empty hands until the round is live (the intro has run its course). */
function skipIntro(match) {
  let guard = 0;
  while (match.phase !== PHASE_FIGHT && guard < 300) {
    stepOnce(match, [intent(), intent()]);
    guard += 1;
  }
}

/** Both fighters walk toward each other for `steps` steps. */
function approach(match, steps) {
  run(match, steps, () => [intent({ right: true }), intent({ left: true })]);
}

/** A short traded opening both scenes share: Boru's light lands, Kira answers twice. */
function tradedOpening(match) {
  approach(match, 30);
  // Boru swings first and catches Kira clean.
  run(match, 1, () => [intent(), intent({ light: true })]);
  run(match, 40, () => [intent(), intent()]);
  // Kira's light slash answers, then her low poke under his guard.
  run(match, 1, () => [intent({ light: true }), intent()]);
  run(match, 30, () => [intent(), intent()]);
  run(match, 1, () => [intent({ crouch: true, light: true }), intent({ crouch: true })]);
  run(match, 34, () => [intent(), intent()]);
}

/** start: the call of round one — both fighters at their marks, the banner up, keys listed. */
function sceneStart(match) {
  run(match, 26, () => [intent(), intent()]);
}

/** play: a heavy lunge lands. The freeze is the very step the blow connects. */
function scenePlay(match) {
  skipIntro(match);
  tradedOpening(match);
  // Boru winds up the great overhead; Kira gives ground and lets it fall short.
  run(match, 1, () => [intent({ left: true }), intent({ heavy: true })]);
  run(match, 30, () => [intent({ left: true }), intent()]);
  run(match, 20, () => [intent(), intent()]);
  // She darts back in behind the miss and lunges. Stop on the connecting step.
  run(match, 12, () => [intent({ right: true }), intent()]);
  run(match, 1, () => [intent({ heavy: true }), intent()]);
  let guard = 0;
  while (guard < 40) {
    stepOnce(match, [intent(), intent()]);
    guard += 1;
    if (match.fighters[1].state === 'hitstun' && match.fighters[0].move === 'heavy') break;
  }
}

/** special: the Ember Dash breaks on Boru's raised guard — shield, sparks and fire trail. */
function sceneSpecial(match) {
  skipIntro(match);
  tradedOpening(match);
  // Spirit, earned in the trade, topped to the mark the dash needs (the staging noted above).
  if (match.fighters[0].meter < 62) match.fighters[0].meter = 62;
  // Boru backs to mid-range and sets his guard; Kira burns the dash into it.
  run(match, 16, () => [intent(), intent({ right: true })]);
  run(match, 1, () => [intent({ special: true }), intent({ right: true })]);
  let guard = 0;
  while (guard < 60) {
    stepOnce(match, [intent(), intent({ right: true })]);
    guard += 1;
    if (match.fighters[1].state === 'blockstun' && match.fighters[0].move === 'special') break;
  }
}

/** end: the last blow of the match — Boru worn down, Kira's heavy drops him for the count. */
function sceneEnd(match) {
  match.fighters[0].roundsWon = 1;
  match.fighters[1].roundsWon = 1;
  match.round = 3;
  skipIntro(match);
  tradedOpening(match);
  // The late-round state: Boru is one good blow from the boards (staging, as noted above).
  match.fighters[1].health = Math.min(match.fighters[1].health, 12);
  match.fighters[1].ghost = match.fighters[1].health;
  match.timer = 17;
  run(match, 10, () => [intent({ right: true }), intent()]);
  run(match, 1, () => [intent({ heavy: true }), intent()]);
  let guard = 0;
  while (guard < 320) {
    stepOnce(match, [intent(), intent()]);
    guard += 1;
    if (match.phase === PHASE_ROUND_END && match.fighters[1].y === 0 && match.phaseStep >= 30) break;
  }
}

/**
 * Set `match` to the named scene (start, play, special or end; any other name is start),
 * re-seeded so the scene is the same on every machine.
 */
export function stageShot(name, match, seed) {
  match.random = createRandom(seed);
  resetMatch(match);
  if (name === 'play') scenePlay(match);
  else if (name === 'special') sceneSpecial(match);
  else if (name === 'end') sceneEnd(match);
  else sceneStart(match);
}
