// A corner-tavern CPU brain for the exhibition bout behind the title screen and the
// one-player mode. It thinks in short plans — close the distance, strike when a move's reach
// says it can land, guard when a blow is coming, leap the Tide Slam's wave, spend spirit on
// a special when the moment is fat — and it re-plans every few steps, so it reads as an
// opponent with habits rather than a metronome. Its whims come from the match's own seeded
// generator, so an exhibition replays the same way every time it is staged.
import { METER } from './config.js';
import { emptyIntent } from './input.js';

/**
 * Create a CPU controller for one fighter slot. `read(match)` is called once per engine
 * step in place of a keyboard read and returns that player's {held, pressed} intent.
 */
export function createCpuController(slot, random) {
  let plan = 'approach';
  let planStep = 0;
  let heldNow = emptyIntent();

  function distanceTo(match) {
    const me = match.fighters[slot];
    const foe = match.fighters[1 - slot];
    return Math.abs(foe.x - me.x);
  }

  function choosePlan(match) {
    const me = match.fighters[slot];
    const foe = match.fighters[1 - slot];
    const gap = distanceTo(match);
    planStep = 0;
    // A wave rolling at my feet is jumped, always: it is the one read the game teaches first.
    if (match.waves.some((wave) => wave.owner !== slot && Math.abs(wave.x - me.x) < 190)) plan = 'leap';
    else if (foe.state === 'attack' && gap < 240 && random() < 0.62) plan = 'guard';
    else if (me.meter >= METER.specialCost && gap < 330 && random() < 0.7) plan = 'special';
    else if (gap > 300) plan = random() < 0.22 ? 'leapIn' : 'approach';
    else if (gap > 150) plan = random() < 0.5 ? 'approach' : 'poke';
    else plan = ['strike', 'strike', 'heavy', 'retreat'][Math.floor(random() * 4)];
  }

  function read(match) {
    const me = match.fighters[slot];
    const foe = match.fighters[1 - slot];
    const held = emptyIntent();
    const pressed = emptyIntent();
    planStep += 1;
    if (planStep > 10 || me.state === 'hitstun' || me.state === 'ko') choosePlan(match);

    const toward = foe.x > me.x ? 'right' : 'left';
    const away = foe.x > me.x ? 'left' : 'right';
    switch (plan) {
      case 'guard':
        held[away] = true;
        break;
      case 'approach':
        held[toward] = true;
        break;
      case 'retreat':
        held[away] = true;
        if (planStep === 6) pressed.light = true;
        break;
      case 'leap':
        if (planStep === 1) pressed.jump = true;
        break;
      case 'leapIn':
        held[toward] = true;
        if (planStep === 1) pressed.jump = true;
        if (planStep === 5) pressed.light = true;
        break;
      case 'poke':
        held[toward] = true;
        if (distanceTo(match) <= me.def.moves.crouch.reach + 60) pressed.light = true;
        break;
      case 'strike':
        if (planStep === 1) pressed.light = true;
        break;
      case 'heavy':
        if (planStep === 1) pressed.heavy = true;
        break;
      case 'special':
        if (planStep === 1) pressed.special = true;
        break;
      default:
        break;
    }
    heldNow = held;
    return { held, pressed };
  }

  return { read, currentHeld: () => heldNow };
}

/**
 * An input source that pairs a live keyboard for one slot with a CPU controller for the
 * other — the one-player mode. The keyboard's pair is read once and the CPU's slot in it
 * is simply replaced by the controller's own read.
 */
export function createMixedInput(keyboard, cpuSlot, random) {
  const cpu = createCpuController(cpuSlot, random);
  return {
    read(match) {
      const pair = keyboard.read();
      pair[cpuSlot] = cpu.read(match);
      return pair;
    },
  };
}

/** An input source of two CPU controllers sparring — the title screen's exhibition bout. */
export function createExhibitionInput(random) {
  const brains = [createCpuController(0, random), createCpuController(1, random)];
  return {
    read(match) {
      return [brains[0].read(match), brains[1].read(match)];
    },
  };
}
