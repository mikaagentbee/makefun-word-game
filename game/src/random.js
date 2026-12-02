// A tiny seeded random generator (mulberry32), so a screenshot scene or a playtest can
// replay the exact same words and cracks. A seed of 0 means "pick one at random".

export function createRandom(seed) {
  let state = (seed >>> 0) || Math.floor(Math.random() * 4294967296);
  return function random() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [0, max). */
export function pickInt(random, max) {
  return Math.floor(random() * max);
}

/** A shuffled copy of an array, drawn from the same seeded random. */
export function shuffled(random, items) {
  const copy = items.slice();
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = pickInt(random, index + 1);
    const held = copy[index];
    copy[index] = copy[other];
    copy[other] = held;
  }
  return copy;
}
