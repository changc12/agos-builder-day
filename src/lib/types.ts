export type Machine = 'rower' | 'bike' | 'run'

export const EQUIPMENT = ['Barbell', 'Dumbbells', 'Kettlebell', 'Pull-up bar', 'Bands', 'Bench'] as const

export interface Profile {
  name: string
  /** Needed to rank the goblet squat. Required to start. */
  bodyweightLb: number | null
  daysPerWeek: number
  equipment: string[]
  cardioMachine: Machine
}

export type ToeTouch = 'palms' | 'fingertips' | 'mid-shin' | 'knees'

export const TRIAL_IDS = [
  'toe_touch',
  'wall_angel',
  'side_plank',
  'push_ups',
  'goblet_squat',
  'wall_sit',
  'broad_jump',
  'zone2_mile',
  'all_out_mile',
] as const
export type TrialId = (typeof TRIAL_IDS)[number]

export interface TrialValues {
  toe_touch: { reach: ToeTouch }
  wall_angel: { pass: boolean }
  side_plank: { left: number; right: number }
  push_ups: { reps: number; incline: boolean }
  /** Heaviest load for 8 good reps. Bodyweight is kept with it because the rank is load / bodyweight. */
  goblet_squat: { loadLb: number; bodyweightLb: number }
  wall_sit: { seconds: number }
  broad_jump: { inches: number }
  /** 1 mile at talking pace. */
  zone2_mile: { seconds: number }
  /** 1 mile, all-out. */
  all_out_mile: { seconds: number }
}

export type TrialOutcome<K extends TrialId = TrialId> =
  | { status: 'done'; value: TrialValues[K] }
  | { status: 'pain' }
  | { status: 'skipped' }

export type Results = { [K in TrialId]?: TrialOutcome<K> }

export const DIRECTIVES = ['Strength', 'Power', 'Muscular Endurance', 'Aerobic Base', 'Aerobic Power'] as const
export type Directive = (typeof DIRECTIVES)[number]

export const BODY_COMP_GOALS = ['Build muscle', 'Lose fat', 'None'] as const
export type BodyCompGoal = (typeof BODY_COMP_GOALS)[number]
