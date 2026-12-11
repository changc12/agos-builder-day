import type { StatName } from './scoring'
import type { Directive } from './types'

/** What each directive is, and the stat(s) it raises. */
export const DIRECTIVE_INFO: Record<Directive, { brief: string; raises: StatName[] }> = {
  Strength: { brief: 'Heavy loads. Low reps. Long rest.', raises: ['Strength (Push)', 'Strength (Squat)'] },
  Power: { brief: 'Fast force. Few reps. Full recovery.', raises: ['Power'] },
  'Muscular Endurance': { brief: 'Sustained output under fatigue.', raises: ['Stability'] },
  'Aerobic Base': { brief: 'Long, easy volume at talking pace.', raises: ['Stamina'] },
  'Aerobic Power': { brief: 'Hard intervals near the limit.', raises: ['Aerobic Power'] },
}
