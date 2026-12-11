import type { Profile, Results, ToeTouch } from './types'

export const EMPTY_PROFILE: Profile = {
  name: '',
  bodyweightLb: null,
  daysPerWeek: 3,
  equipment: [],
  cardioMachine: 'rower',
}

/** Used by the demo jumps (`#status` etc.), which need a name. */
export const SAMPLE_PROFILE: Profile = {
  name: 'Sample Player',
  bodyweightLb: 170,
  daysPerWeek: 4,
  equipment: ['Barbell', 'Dumbbells', 'Pull-up bar'],
  cardioMachine: 'rower',
}

/**
 * Fixed results for the demo jumps and tests: mid-shin, wall angel fail, side
 * plank L 52 / R 38, 14 push-ups, goblet squat 50 lb at 170 lb, wall sit 70 s,
 * broad jump 78 in, Zone 2 mile 11:40, all-out mile 8:40.
 */
export const SAMPLE_RESULTS: Results = {
  toe_touch: { status: 'done', value: { reach: 'mid-shin' } },
  wall_angel: { status: 'done', value: { pass: false } },
  side_plank: { status: 'done', value: { left: 52, right: 38 } },
  push_ups: { status: 'done', value: { reps: 14, incline: false } },
  goblet_squat: { status: 'done', value: { loadLb: 50, bodyweightLb: 170 } },
  wall_sit: { status: 'done', value: { seconds: 70 } },
  broad_jump: { status: 'done', value: { inches: 78 } },
  zone2_mile: { status: 'done', value: { seconds: 11 * 60 + 40 } },
  all_out_mile: { status: 'done', value: { seconds: 8 * 60 + 40 } },
}

/** Whole number from min to max, inclusive. */
const between = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1))
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

/** Best to worst. */
const REACHES: ToeTouch[] = ['palms', 'fingertips', 'mid-shin', 'knees']

/**
 * A fresh sample player for "Load sample player": a bodyweight and plausible
 * results for every trial.
 * Toe touch: any level. Wall angel: pass or fail. Side plank: 20-100 s per side,
 * uneven about 40% of the time. Push-ups: 0-40 (0 = incline). Goblet squat:
 * 10-70% of bodyweight. Wall sit: 15-150 s. Broad jump: 50-104 in. All-out
 * mile: 5:45-13:00. Zone 2 mile: always slower than the all-out mile.
 *
 * Each sample player gets a hidden fitness level and every trial lands near it.
 * Independent draws would average out to an overall rank of C or D every time;
 * this way whole players differ, from weak across the board to strong.
 */
export function randomSample(): { bodyweightLb: number; results: Results } {
  const level = Math.random()
  /** 0 to 1, near the player's level. */
  const near = () => clamp(level + (Math.random() - 0.5) * 0.6, 0, 1)
  const scaled = (min: number, max: number) => Math.round(min + near() * (max - min))

  const bodyweightLb = between(120, 220)

  const left = scaled(20, 100)
  const uneven = Math.random() < 0.4
  const gap = (uneven ? between(8, 25) : between(0, 3)) * (Math.random() < 0.5 ? -1 : 1)
  const right = clamp(left + gap, 20, 100)
  const reps = scaled(0, 40)

  // Dumbbells and kettlebells come in 5 lb steps.
  const loadLb = Math.max(5, Math.round((bodyweightLb * scaled(10, 70)) / 100 / 5) * 5)

  // A fitter player runs a faster mile, so the scale is reversed.
  const mile = scaled(13 * 60, 5 * 60 + 45)
  // Talking pace is 15-45% slower than all-out; about 1 player in 5 is slower
  // still, which trips the aerobic base deficit (more than 1.5×).
  const slowdown = Math.random() < 0.2 ? between(152, 170) : between(115, 145)
  const zone2 = Math.round((mile * slowdown) / 100)

  return {
    bodyweightLb,
    results: {
      toe_touch: { status: 'done', value: { reach: REACHES[Math.min(3, Math.floor((1 - near()) * 4))] } },
      wall_angel: { status: 'done', value: { pass: Math.random() < near() } },
      side_plank: { status: 'done', value: { left, right } },
      push_ups: { status: 'done', value: { reps, incline: reps === 0 } },
      goblet_squat: { status: 'done', value: { loadLb, bodyweightLb } },
      wall_sit: { status: 'done', value: { seconds: scaled(15, 150) } },
      broad_jump: { status: 'done', value: { inches: scaled(50, 104) } },
      zone2_mile: { status: 'done', value: { seconds: zone2 } },
      all_out_mile: { status: 'done', value: { seconds: mile } },
    },
  }
}
