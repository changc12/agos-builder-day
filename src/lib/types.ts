export type Machine = 'rower' | 'bike' | 'run'

export const EQUIPMENT = ['Barbell', 'Dumbbells', 'Kettlebell', 'Pull-up bar', 'Bands', 'Bench'] as const

export interface Profile {
  name: string
  daysPerWeek: number
  equipment: string[]
  cardioMachine: Machine
}

/** Protocol switches. The questions that set them were removed; the app always uses pain false, hardCardio true. */
export interface Screening {
  /** Any current pain. Unlocks "Skip trial" on every trial. */
  pain: boolean
  /** Does hard cardio weekly. If false, the final trial runs the gentle protocol. */
  hardCardio: boolean
}

export type ToeTouch = 'palms' | 'fingertips' | 'mid-shin' | 'knees'

export const TRIAL_IDS = ['toe_touch', 'wall_angel', 'side_plank', 'push_ups', 'calibration'] as const
export type TrialId = (typeof TRIAL_IDS)[number]

export interface TrialValues {
  toe_touch: { reach: ToeTouch }
  wall_angel: { pass: boolean }
  side_plank: { left: number; right: number }
  push_ups: { reps: number; incline: boolean }
  calibration: { machine: Machine; output: number; unit: string; gentle: boolean }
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
