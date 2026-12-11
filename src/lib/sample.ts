import type { Profile, Results, Screening } from './types'

export const EMPTY_PROFILE: Profile = {
  name: '',
  daysPerWeek: 3,
  equipment: [],
  cardioMachine: 'rower',
}

export const SAMPLE_PROFILE: Profile = {
  name: 'Sample Player',
  daysPerWeek: 4,
  equipment: ['Barbell', 'Dumbbells', 'Pull-up bar'],
  cardioMachine: 'rower',
}

export const SAMPLE_SCREENING: Screening = { pain: false, hardCardio: true }

/** Mid-shin, wall angel fail, side plank L 52 / R 38, 14 push-ups, rower 1180 m. */
export const SAMPLE_RESULTS: Results = {
  toe_touch: { status: 'done', value: { reach: 'mid-shin' } },
  wall_angel: { status: 'done', value: { pass: false } },
  side_plank: { status: 'done', value: { left: 52, right: 38 } },
  push_ups: { status: 'done', value: { reps: 14, incline: false } },
  calibration: { status: 'done', value: { machine: 'rower', output: 1180, unit: 'm', gentle: false } },
}
