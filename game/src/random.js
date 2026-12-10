// A small seeded random number generator (mulberry32) with the helpers the world
// needs: the same seed gives the same mountain, which is what makes every run and
// every screenshot scene repeatable.

export function createRandom(seed) {
  let a = seed | 0;
  function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    /** A whole number from 0 to n - 1. */
    int(n) {
      return Math.floor(next() * n);
    },
    /** A whole number from a to b, both ends included. */
    range(a, b) {
      return a + Math.floor(next() * (b - a + 1));
    },
    /** True with probability p (0 to 1). */
    chance(p) {
      return next() < p;
    },
    /** One element of the array, at random. */
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    /** A shuffled copy of the array. */
    shuffle(list) {
      const out = list.slice();
      for (let i = out.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        const tmp = out[i];
        out[i] = out[j];
        out[j] = tmp;
      }
      return out;
    },
  };
}
