// The match engine: two fighters, one rooftop, best of three rounds. It advances in fixed
// steps and knows nothing of keyboards or canvas — each step it takes the two players'
// intents and moves the fight: stances, strikes with startup/active/recovery, guarding,
// hit-stop, knockback, spirit meter, the ground wave of Boru's Tide Slam, the round clock
// and the banners the renderer will shout. All randomness comes from the seeded generator
// it is handed, so a staged fight replays frame for frame.
import { BODY, FIELD, HITSTOP, METER, ROUND, STEP } from './config.js';
import { FIGHTERS } from './fighters.js';
import { randomRange } from './random.js';

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

export const EVENT_HIT = 1;
export const EVENT_BLOCK = 2;
export const EVENT_KO = 4;
export const EVENT_FIGHT = 8;
export const EVENT_ROUND = 16;
export const EVENT_SWING = 32;
export const EVENT_SPECIAL = 64;

/** Frames of stun a landed blow of each kind deals, and of guard stun when it is blocked. */
const HITSTUN = { light: 11, crouch: 12, heavy: 16, air: 13, special: 18 };
const BLOCKSTUN = { light: 6, crouch: 7, heavy: 9, air: 7, special: 10 };

/** Which stances each arc can catch: a high slash passes over a crouching rival's head. */
function arcConnects(arc, defender) {
  if (arc === 'slash' || arc === 'swing') return !(defender.crouching && defender.y === 0);
  return true;
}

function createFighter(def, x, facing) {
  return {
    def,
    x,
    y: 0,
    vx: 0,
    vy: 0,
    facing,
    state: 'idle',
    stateStep: 0,
    move: null,
    moveStep: 0,
    moveHasHit: false,
    health: ROUND.health,
    ghost: ROUND.health,
    ghostDelay: 0,
    meter: 0,
    roundsWon: 0,
    crouching: false,
    blocking: false,
    flash: 0,
    koStep: 0,
  };
}

/** A fresh match: both fighters at their marks, round one about to be called. */
export function createMatch(random) {
  const fighters = [
    createFighter(FIGHTERS[0], 400, 1),
    createFighter(FIGHTERS[1], 880, -1),
  ];
  const match = {
    random,
    fighters,
    waves: [],
    sparks: [],
    lastImpact: null,
    phase: PHASE_INTRO,
    phaseStep: 0,
    round: 1,
    timer: ROUND.seconds,
    hitstop: 0,
    shake: 0,
    banner: { text: 'ROUND 1', sub: 'Kira the Emberblade  ·  Boru the Tidehammer', steps: ROUND.introSteps },
    winner: -1,
    events: EVENT_ROUND,
    steps: 0,
  };
  return match;
}

/** Put both fighters back at their marks for the next round; meter and round wins carry over. */
function resetRound(match) {
  const [a, b] = match.fighters;
  for (const [fighter, x, facing] of [[a, 400, 1], [b, 880, -1]]) {
    fighter.x = x;
    fighter.y = 0;
    fighter.vx = 0;
    fighter.vy = 0;
    fighter.facing = facing;
    fighter.state = 'idle';
    fighter.stateStep = 0;
    fighter.move = null;
    fighter.health = ROUND.health;
    fighter.ghost = ROUND.health;
    fighter.flash = 0;
    fighter.koStep = 0;
  }
  match.waves.length = 0;
  match.sparks.length = 0;
  match.lastImpact = null;
  match.timer = ROUND.seconds;
  match.hitstop = 0;
  match.phase = PHASE_INTRO;
  match.phaseStep = 0;
  match.banner = { text: `ROUND ${match.round}`, sub: '', steps: ROUND.introSteps };
  match.events |= EVENT_ROUND;
}

/** Start a fighter's move: the state machine and the renderer both read the move from here. */
function startMove(match, fighter, moveKey) {
  const move = fighter.def.moves[moveKey];
  fighter.state = 'attack';
  fighter.move = moveKey;
  fighter.moveStep = 0;
  fighter.moveHasHit = false;
  if (moveKey === 'special') {
    fighter.meter = Math.max(0, fighter.meter - METER.specialCost);
    match.events |= EVENT_SPECIAL;
  } else {
    match.events |= EVENT_SWING;
  }
  // A lunge or a dash covers its distance evenly over the startup and active frames.
  const carry = move.arc === 'lunge' ? move.lunge : move.arc === 'dash' ? move.dash : 0;
  if (carry) fighter.vx = fighter.facing * (carry / ((move.startup + move.active) * STEP));
}

/** Is this fighter holding a guard — backing away from the rival, or crouched behind his arms? */
function isBlocking(fighter, foe, held) {
  if (fighter.y !== 0) return false;
  if (fighter.state !== 'idle' && fighter.state !== 'walk' && fighter.state !== 'crouch') return false;
  const away = foe.x > fighter.x ? held.left : held.right;
  return away || held.crouch;
}

/** Spawn a burst of impact sparks where a blow landed; `kind` is 'hit', 'block' or 'ko'. */
function spawnSparks(match, x, y, element, hot, kind, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = match.random() * Math.PI * 2;
    const speed = randomRange(match.random, 60, kind === 'ko' ? 520 : 340);
    match.sparks.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      life: 0,
      maxLife: randomRange(match.random, 12, kind === 'ko' ? 40 : 24),
      size: randomRange(match.random, 2, kind === 'hit' ? 5 : 4),
      colour: match.random() < 0.45 ? hot : element,
      kind,
    });
  }
}

/** Apply a landed blow from `attacker`'s current move to `defender`, guarded or clean. */
function applyHit(match, attacker, defender, move, guarded) {
  const kind = attacker.move;
  const impactX = defender.x - defender.facing * (defender.def.width / 2 + 4);
  const impactY = FIELD.groundY - defender.y - defender.def.height * (kind === 'crouch' ? 0.3 : 0.62);
  match.lastImpact = { x: impactX, y: impactY, kind: guarded ? 'block' : 'hit', age: 0 };
  if (guarded) {
    const chip = Math.max(1, Math.round(move.damage * 0.12));
    defender.health = Math.max(1, defender.health - chip);
    defender.state = 'blockstun';
    defender.stateStep = 0;
    defender.lastMoveKind = kind;
    defender.vx = attacker.facing * move.push * 0.45;
    attacker.vx = -attacker.facing * 60;
    attacker.meter = Math.min(METER.max, attacker.meter + METER.gainOnBlock);
    defender.meter = Math.min(METER.max, defender.meter + METER.gainOnBlock);
    spawnSparks(match, impactX, impactY, '#bcd8ff', '#ffffff', 'block', 10);
    match.events |= EVENT_BLOCK;
    match.hitstop = Math.max(match.hitstop, 2);
    return;
  }
  defender.health = Math.max(0, defender.health - move.damage);
  defender.flash = 5;
  defender.vx = attacker.facing * move.push;
  attacker.meter = Math.min(METER.max, attacker.meter + METER.gainOnHit);
  defender.meter = Math.min(METER.max, defender.meter + METER.gainOnHurt);
  spawnSparks(match, impactX, impactY, attacker.def.colours.element, attacker.def.colours.elementHot, 'hit', kind === 'heavy' || kind === 'special' ? 18 : 12);
  match.events |= EVENT_HIT;
  match.hitstop = Math.max(match.hitstop, HITSTOP[kind] ?? 3);
  if (kind === 'heavy' || kind === 'special') match.shake = Math.max(match.shake, kind === 'heavy' ? 5 : 7);
  if (defender.health <= 0) {
    defender.state = 'ko';
    defender.stateStep = 0;
    defender.koStep = 0;
    defender.vx = attacker.facing * 420;
    defender.vy = 620;
    match.winner = match.fighters.indexOf(attacker);
    attacker.roundsWon += 1;
    match.phase = PHASE_ROUND_END;
    match.phaseStep = 0;
    match.hitstop = HITSTOP.ko;
    match.shake = 10;
    match.banner = { text: 'K.O.!', sub: '', steps: ROUND.endSteps };
    match.lastImpact.kind = 'ko';
    spawnSparks(match, impactX, impactY, attacker.def.colours.element, attacker.def.colours.elementHot, 'ko', 30);
    match.events |= EVENT_KO;
  } else {
    defender.state = 'hitstun';
    defender.stateStep = 0;
    defender.stunTotal = HITSTUN[kind] ?? 11;
    defender.lastMoveKind = kind;
  }
}

/** Test the active frames of a fighter's move against his rival, once per move. */
function testMoveHit(match, attacker, defender) {
  const move = attacker.def.moves[attacker.move];
  if (attacker.moveHasHit) return;
  const stepInMove = attacker.moveStep;
  if (stepInMove < move.startup || stepInMove >= move.startup + move.active) return;
  if (attacker.move === 'special' && attacker.def.id === 'boru') {
    // The Tide Slam itself strikes nothing: at its first active frame it raises the wave.
    if (stepInMove === move.startup) {
      match.waves.push({
        owner: match.fighters.indexOf(attacker),
        x: attacker.x + attacker.facing * (attacker.def.width / 2 + 26),
        dir: attacker.facing,
        travelled: 0,
        hasHit: false,
        damage: move.waveDamage,
        speed: move.waveSpeed,
        range: move.waveRange,
      });
      match.shake = Math.max(match.shake, 6);
      spawnSparks(match, attacker.x + attacker.facing * 50, FIELD.groundY - 8, attacker.def.colours.element, attacker.def.colours.elementHot, 'hit', 10);
    }
    return;
  }
  const front = attacker.x + attacker.facing * (attacker.def.width / 2);
  const reachEnd = front + attacker.facing * move.reach;
  const near = Math.min(front, reachEnd);
  const far = Math.max(front, reachEnd);
  const foeNear = defender.x - defender.def.width / 2;
  const foeFar = defender.x + defender.def.width / 2;
  if (far < foeNear || near > foeFar) return;
  if (defender.y > 118 && attacker.y === 0) return;
  if (!arcConnects(move.arc, defender)) return;
  attacker.moveHasHit = true;
  applyHit(match, attacker, defender, move, defender.blocking);
}

/** Advance the ground waves; a wave dies at its range or on the first body it meets. */
function stepWaves(match) {
  for (const wave of match.waves) {
    wave.x += wave.dir * wave.speed * STEP;
    wave.travelled += wave.speed * STEP;
    const defender = match.fighters[1 - wave.owner];
    const attacker = match.fighters[wave.owner];
    if (!wave.hasHit && Math.abs(defender.x - wave.x) < defender.def.width / 2 + 22 && defender.y < 52) {
      wave.hasHit = true;
      wave.travelled = wave.range;
      const fakeMove = { damage: wave.damage, push: 320 };
      const savedMove = attacker.move;
      attacker.move = 'special';
      applyHit(match, attacker, defender, fakeMove, defender.blocking);
      attacker.move = savedMove;
    }
  }
  match.waves = match.waves.filter((wave) => wave.travelled < wave.range);
}

/** One fighter's step: intent in, physics and state machine forward. */
function stepFighter(match, index, intent) {
  const fighter = match.fighters[index];
  const foe = match.fighters[1 - index];
  const { held, pressed } = intent;
  fighter.stateStep += 1;
  if (fighter.flash > 0) fighter.flash -= 1;
  fighter.blocking = isBlocking(fighter, foe, held);
  fighter.crouching = fighter.y === 0 && held.crouch && (fighter.state === 'idle' || fighter.state === 'walk' || fighter.state === 'crouch');

  if (fighter.state === 'ko') {
    fighter.koStep += 1;
    fighter.vy -= BODY.gravity * STEP;
    fighter.y = Math.max(0, fighter.y + fighter.vy * STEP);
    fighter.x += fighter.vx * STEP;
    fighter.vx *= 0.9;
    return;
  }
  if (fighter.state === 'hitstun' || fighter.state === 'blockstun') {
    const total = fighter.state === 'hitstun' ? (fighter.stunTotal ?? 11) : (BLOCKSTUN[fighter.lastMoveKind] ?? 7);
    if (fighter.stateStep >= total) fighter.state = 'idle';
  } else if (fighter.state === 'attack') {
    const move = fighter.def.moves[fighter.move];
    fighter.moveStep += 1;
    if ((move.arc === 'lunge' || move.arc === 'dash') && fighter.moveStep <= move.startup + move.active) {
      // Lunging and dashing moves carry the body forward through startup and active frames.
      fighter.x += fighter.vx * STEP;
    }
    testMoveHit(match, fighter, foe);
    if (fighter.moveStep >= move.startup + move.active + move.recovery) {
      fighter.state = fighter.y > 0 ? 'jump' : 'idle';
      fighter.move = null;
    }
  } else if (match.phase === PHASE_FIGHT) {
    // Free to act: strike, leap, crouch or walk.
    if (pressed.special && fighter.meter >= METER.specialCost && fighter.y === 0) startMove(match, fighter, 'special');
    else if ((pressed.light || pressed.heavy) && fighter.y > 0) startMove(match, fighter, 'air');
    else if (pressed.heavy && fighter.y === 0) startMove(match, fighter, 'heavy');
    else if (pressed.light && fighter.y === 0) startMove(match, fighter, fighter.crouching ? 'crouch' : 'light');
    else if (pressed.jump && fighter.y === 0) {
      fighter.vy = BODY.jumpVelocity * fighter.def.jumpScale;
      fighter.state = 'jump';
    } else if (fighter.crouching) fighter.state = 'crouch';
    else if (held.left || held.right) {
      const dir = held.right ? 1 : -1;
      fighter.x += dir * BODY.walkSpeed * fighter.def.walkScale * STEP;
      fighter.state = 'walk';
    } else fighter.state = 'idle';
  }

  // Gravity and the floor.
  if (fighter.y > 0 || fighter.vy > 0) {
    fighter.y += fighter.vy * STEP;
    fighter.vy -= BODY.gravity * STEP;
    if (fighter.y <= 0) {
      fighter.y = 0;
      fighter.vy = 0;
      if (fighter.state === 'jump') fighter.state = 'idle';
      if (fighter.state === 'attack' && fighter.move === 'air') {
        fighter.state = 'idle';
        fighter.move = null;
      }
    }
  }
  // Knockback glide and the arena walls.
  if (fighter.state === 'hitstun' || fighter.state === 'blockstun') {
    fighter.x += fighter.vx * STEP;
    fighter.vx *= 0.82;
  }
  fighter.x = Math.min(FIELD.wallRight, Math.max(FIELD.wallLeft, fighter.x));
}

/** Keep the fighters from standing inside each other, and keep them facing off. */
function separateAndFace(match) {
  const [a, b] = match.fighters;
  const minGap = (a.def.width + b.def.width) / 2 + 6;
  const gap = b.x - a.x;
  if (Math.abs(gap) < minGap && a.y === 0 && b.y === 0) {
    const push = (minGap - Math.abs(gap)) / 2 * Math.sign(gap || 1);
    a.x -= push;
    b.x += push;
    a.x = Math.min(FIELD.wallRight, Math.max(FIELD.wallLeft, a.x));
    b.x = Math.min(FIELD.wallRight, Math.max(FIELD.wallLeft, b.x));
  }
  for (const [fighter, foe] of [[a, b], [b, a]]) {
    if (fighter.state !== 'attack' && fighter.state !== 'ko') fighter.facing = foe.x >= fighter.x ? 1 : -1;
  }
}

/** Sparks fly and fade; the pale ghost of lost health drains toward the real bar. */
function stepEffects(match) {
  if (match.lastImpact) {
    match.lastImpact.age += 1;
    if (match.lastImpact.age > 9) match.lastImpact = null;
  }
  for (const spark of match.sparks) {
    spark.life += 1;
    spark.x += spark.vx * STEP;
    spark.y += spark.vy * STEP;
    spark.vy += 900 * STEP;
  }
  match.sparks = match.sparks.filter((spark) => spark.life < spark.maxLife);
  for (const fighter of match.fighters) {
    if (fighter.ghost > fighter.health) {
      if (fighter.ghostDelay > 0) fighter.ghostDelay -= 1;
      else fighter.ghost = Math.max(fighter.health, fighter.ghost - 26 * STEP);
    } else fighter.ghostDelay = 34;
  }
  if (match.shake > 0) match.shake = Math.max(0, match.shake - 0.6);
}

/**
 * Advance the whole match one fixed step. `intents` is the pair of {held, pressed} objects
 * an input source read this step. Returns (and clears) the step's event flags for sound.
 */
export function stepMatch(match, intents) {
  match.events = 0;
  match.steps += 1;
  if (match.hitstop > 0) {
    match.hitstop -= 1;
    return match.events;
  }
  match.phaseStep += 1;

  if (match.phase === PHASE_INTRO) {
    for (let i = 0; i < 2; i += 1) {
      match.fighters[i].blocking = false;
      match.fighters[i].state = 'idle';
    }
    if (match.phaseStep >= ROUND.introSteps) {
      match.phase = PHASE_FIGHT;
      match.phaseStep = 0;
      match.banner = { text: 'FIGHT!', sub: '', steps: 34 };
      match.events |= EVENT_FIGHT;
    }
    stepEffects(match);
    return match.events;
  }

  if (match.phase === PHASE_ROUND_END || match.phase === PHASE_MATCH_END) {
    for (let i = 0; i < 2; i += 1) stepFighter(match, i, { held: {}, pressed: {} });
    separateAndFace(match);
    stepEffects(match);
    if (match.phase === PHASE_ROUND_END && match.phaseStep >= ROUND.endSteps) {
      if (match.fighters[match.winner].roundsWon >= ROUND.winsNeeded) {
        match.phase = PHASE_MATCH_END;
        match.phaseStep = 0;
        const champ = match.fighters[match.winner];
        champ.state = 'win';
        match.banner = { text: `${champ.def.name} WINS`, sub: `${champ.def.name} ${champ.def.title} takes the rooftop`, steps: 99999 };
      } else {
        match.round += 1;
        resetRound(match);
      }
    }
    return match.events;
  }

  // PHASE_FIGHT.
  match.timer = Math.max(0, match.timer - STEP);
  for (let i = 0; i < 2; i += 1) stepFighter(match, i, intents[i]);
  stepWaves(match);
  separateAndFace(match);
  stepEffects(match);
  if (match.timer <= 0 && match.phase === PHASE_FIGHT) {
    const [a, b] = match.fighters;
    match.winner = a.health === b.health ? (a.roundsWon >= b.roundsWon ? 0 : 1) : (a.health > b.health ? 0 : 1);
    const loser = match.fighters[1 - match.winner];
    loser.state = 'ko';
    loser.koStep = 30;
    match.fighters[match.winner].roundsWon += 1;
    match.phase = PHASE_ROUND_END;
    match.phaseStep = 0;
    match.banner = { text: 'TIME UP', sub: `${match.fighters[match.winner].def.name} takes the round on health`, steps: ROUND.endSteps };
    match.events |= EVENT_KO;
  }
  return match.events;
}

/** A brand-new match from round one (the rematch button, the title exhibition reset). */
export function resetMatch(match) {
  const fresh = createMatch(match.random);
  match.fighters = fresh.fighters;
  match.waves = fresh.waves;
  match.sparks = fresh.sparks;
  match.phase = fresh.phase;
  match.phaseStep = 0;
  match.round = 1;
  match.timer = fresh.timer;
  match.hitstop = 0;
  match.shake = 0;
  match.banner = fresh.banner;
  match.winner = -1;
  match.steps = 0;
}
