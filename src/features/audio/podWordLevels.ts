// Timings are seconds into the original Japanese cue. Only the marked syllables change level.
// The third value is gain in dB relative to the normal voice mix.
type WordRide = readonly [start: number, end: number, decibels: number]

const rides: Readonly<Partial<Record<number, readonly WordRide[]>>> = {
  1: [[.36, .55, 3.5], [2.16, 2.43, 3]],
  2: [[2.60, 2.82, 4]],
  3: [[2.17, 2.44, 3.5]],
  // Keep the closure in ポッド, ease the number accents, and bring the final へ back into the phrase.
  5: [[.01, .14, -1.5], [.24, .40, 2], [.75, 1.03, 2.5], [1.44, 1.65, -1.5], [1.67, 1.97, 5.5]],
  6: [[1.65, 2.08, 5.5]], // 混ざっている
  8: [[1.00, 1.27, 5], [2.06, 2.29, 5]],
  13: [[.96, 1.17, 4], [1.89, 2.12, 3.5]],
  17: [[.97, 1.25, 5]],
  18: [[4.22, 4.53, 4]],
  // The two weak vowels in 至った are separated by a consonant closure.
  20: [
    [1.89, 3.17, -2], [3.42, 3.70, 2], [4.31, 4.77, 3],
    [5.03, 5.22, 7], [5.30, 5.49, 6.5],
  ],
  22: [[1.01, 1.39, 3], [1.47, 1.80, 4]],
  23: [[2.32, 2.58, 4]],
  25: [[4.44, 4.72, 5]],
  27: [[.90, 1.23, 3]],
  // Settle the accented 我 and 権限, then follow the softer negative phrase through ない.
  29: [
    [.01, .20, -2], [.36, .69, 4], [.87, 1.62, -2],
    [1.66, 2.22, 3.5], [2.24, 2.48, 6.5], [2.49, 2.67, 1.5],
  ],
  30: [[2.77, 3.07, 4]],
  // それでも trails off into a long pause before 彼ら. Lift the soft consonant at 2.5 s into the next vowel.
  31: [
    [.39, .69, 4], [1.95, 2.28, -2.5], [2.42, 2.58, 4.5],
    [2.87, 3.16, 3], [3.40, 3.61, 5],
  ],
  32: [[2.55, 2.75, 2.5]],
  42: [[1.08, 1.27, 3.5]],
  44: [[3.52, 3.71, 3]],
  45: [[1.08, 1.30, 4]],
  48: [[1.99, 2.31, 3]],
  49: [[.93, 1.13, 4], [2.94, 3.14, 3]],
  52: [[1.41, 1.59, 5], [3.69, 3.97, 3], [4.76, 4.98, 4]],
  53: [[1.21, 1.44, 3.5], [3.66, 3.88, 3]],
  55: [[.79, 1.03, 2.5], [2.03, 2.38, 3]],
  56: [[1.11, 1.30, 2.5]],
  57: [[.97, 1.15, 3]],
  63: [[1.04, 1.23, 4.5]],
  66: [[3.52, 3.74, 4]],
  68: [[.99, 1.19, 3.5], [2.00, 2.16, 5]],
  72: [[1.16, 1.34, 3]],
  73: [[1.01, 1.14, 3], [3.06, 3.26, 4.5]],
  75: [[.71, 1.14, 5.5]], // 最後の言葉を
  77: [[1.36, 1.75, 5.5]],
  79: [[1.09, 1.30, 2.5]],
}

type LevelPoint = { time: number, gain: number }

export function podWordEnvelope(file: string): LevelPoint[] {
  const name = file.slice(file.lastIndexOf('/') + 1)
  const sections = rides[Number(name.split('_', 1)[0])] ?? []
  return sections.flatMap(([start, end, decibels]) => {
    const gain = 10 ** (decibels / 20)
    const fade = Math.min(.065, (end - start) / 3)
    return [
      { time: start, gain: 1 }, { time: start + fade, gain },
      { time: end - fade, gain }, { time: end, gain: 1 },
    ]
  })
}
