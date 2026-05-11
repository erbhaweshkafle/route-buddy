/**
 * Seeded pseudo-random generator (mulberry32).
 *
 * Using a deterministic RNG makes `npm run seed` produce the same dataset
 * on every developer's machine — which matters for demos: screenshots and
 * walkthroughs line up with what the engineer saw in their environment.
 *
 * If you want fresh randomness, change SEED. Otherwise leave it alone.
 */

const SEED = 0xC0FFEE;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export function makeRng(seed: number = SEED) {
  const rand = mulberry32(seed);
  return {
    /** float in [0, 1) */
    next: rand,
    /** int in [min, max] inclusive */
    int(min: number, max: number): number {
      return Math.floor(rand() * (max - min + 1)) + min;
    },
    pick<T>(arr: readonly T[]): T {
      return arr[Math.floor(rand() * arr.length)] as T;
    },
    /** weighted pick: items with their weights summed */
    weightedPick<T>(items: Array<{ value: T; weight: number }>): T {
      const total = items.reduce((s, it) => s + it.weight, 0);
      let r = rand() * total;
      for (const it of items) {
        r -= it.weight;
        if (r <= 0) return it.value;
      }
      return items[items.length - 1]!.value;
    },
    /** true with probability p (0..1) */
    chance(p: number): boolean {
      return rand() < p;
    },
    /** ISO timestamp between `daysAgoMax` and `daysAgoMin` ago */
    timestampBetweenDaysAgo(daysAgoMin: number, daysAgoMax: number): Date {
      const now = Date.now();
      const from = now - daysAgoMax * 86_400_000;
      const to = now - daysAgoMin * 86_400_000;
      return new Date(from + rand() * (to - from));
    },
  };
}
