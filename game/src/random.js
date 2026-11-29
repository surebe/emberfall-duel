// A small seeded random number generator (mulberry32): the same seed always deals the same
// sparks, embers and CPU whims, which is what makes the screenshot scenes repeatable frame
// for frame and keeps a staged fight identical on every machine.

export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random whole number from `min` to `max`, both included, drawn from `random`. */
export function randomInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

/** A random float in [min, max) drawn from `random`. */
export function randomRange(random, min, max) {
  return min + random() * (max - min);
}
