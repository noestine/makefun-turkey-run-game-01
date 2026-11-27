// A small seeded random number generator (mulberry32): the same seed gives the same game,
// which is what makes the screenshot scenes repeatable.

export function createRandom(seed) {
  let a = seed | 0;
  const initial = a;
  function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  // Back to the seed's first value: the title backdrop burns random calls
  // before a run starts, so a run must re-seed on reset or the same ?seed=
  // plays a different game depending on how long the title sat there.
  random.reset = () => { a = initial; };
  return random;
}
