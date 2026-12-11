import type { Profile, Results, Screening, ToeTouch } from './types'

export const EMPTY_PROFILE: Profile = {
  name: '',
  daysPerWeek: 3,
  equipment: [],
  cardioMachine: 'rower',
}

/** Used by the demo jumps (`#status` etc.), which need a name. */
export const SAMPLE_PROFILE: Profile = {
  name: 'Sample Player',
  daysPerWeek: 4,
  equipment: ['Barbell', 'Dumbbells', 'Pull-up bar'],
  cardioMachine: 'rower',
}

/** The standard protocol. There are no pre-trial questions, so every player gets this. */
export const SAMPLE_SCREENING: Screening = { pain: false, hardCardio: true }

/** Fixed results for the demo jumps and tests: mid-shin, wall angel fail, side plank L 52 / R 38, 14 push-ups, rower 1180 m. */
export const SAMPLE_RESULTS: Results = {
  toe_touch: { status: 'done', value: { reach: 'mid-shin' } },
  wall_angel: { status: 'done', value: { pass: false } },
  side_plank: { status: 'done', value: { left: 52, right: 38 } },
  push_ups: { status: 'done', value: { reps: 14, incline: false } },
  calibration: { status: 'done', value: { machine: 'rower', output: 1180, unit: 'm', gentle: false } },
}

/** Whole number from min to max, inclusive. */
const between = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1))
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

/** Best to worst. */
const REACHES: ToeTouch[] = ['palms', 'fingertips', 'mid-shin', 'knees']

/**
 * A fresh set of plausible trial results for "Load sample player".
 * Toe touch: any level. Wall angel: pass or fail. Side plank: 20-100 s per side,
 * uneven about 40% of the time. Push-ups: 0-40 (0 = incline). Rower: 900-1500 m.
 *
 * Each sample player gets a hidden fitness level and every trial lands near it.
 * Independent draws would average out to an overall rank of C or D every time;
 * this way whole players differ, from weak across the board to strong.
 */
export function randomSampleResults(): Results {
  const level = Math.random()
  /** 0 to 1, near the player's level. */
  const near = () => clamp(level + (Math.random() - 0.5) * 0.6, 0, 1)
  const scaled = (min: number, max: number) => Math.round(min + near() * (max - min))

  const left = scaled(20, 100)
  const uneven = Math.random() < 0.4
  const gap = (uneven ? between(8, 25) : between(0, 3)) * (Math.random() < 0.5 ? -1 : 1)
  const right = clamp(left + gap, 20, 100)
  const reps = scaled(0, 40)
  return {
    toe_touch: { status: 'done', value: { reach: REACHES[Math.min(3, Math.floor((1 - near()) * 4))] } },
    wall_angel: { status: 'done', value: { pass: Math.random() < near() } },
    side_plank: { status: 'done', value: { left, right } },
    push_ups: { status: 'done', value: { reps, incline: reps === 0 } },
    calibration: {
      status: 'done',
      value: { machine: 'rower', output: Math.round(scaled(900, 1500) / 5) * 5, unit: 'm', gentle: false },
    },
  }
}
