import type { Results, ToeTouch, TrialOutcome } from './types'

/* Placeholder thresholds from the project brief. Tune later. */

export const STATS = [
  'Mobility',
  'Stability',
  'Strength (Push)',
  'Strength (Squat)',
  'Power',
  'Stamina',
  'Aerobic Base',
  'Aerobic Power',
] as const
export type StatName = (typeof STATS)[number]

export const STAT_SHORT: Record<StatName, string> = {
  Mobility: 'MOB',
  Stability: 'STB',
  'Strength (Push)': 'PUSH',
  'Strength (Squat)': 'SQT',
  Power: 'PWR',
  Stamina: 'STA',
  'Aerobic Base': 'BASE',
  'Aerobic Power': 'AER',
}

export type Rank = 'S' | 'A' | 'B' | 'C' | 'D' | 'E'

/**
 * estimated: ranked from a trial. sealed: no trial exists yet.
 * untested: trial skipped. pain: trial stopped for pain.
 * baseline: result recorded but not rankable (gentle protocol).
 */
export type StatStatus = 'estimated' | 'sealed' | 'untested' | 'pain' | 'baseline'

export interface StatLine {
  stat: StatName
  rank: Rank | null
  status: StatStatus
}

export const STATUS_LABEL: Record<StatStatus, string> = {
  estimated: 'Estimated',
  sealed: 'Sealed',
  untested: 'Untested',
  pain: 'Pain flagged',
  baseline: 'Baseline set',
}

export const RANK_COLOR: Record<Rank, string> = {
  S: '#ffd86b',
  A: '#f2ffff',
  B: '#2fe6ff',
  C: '#45d6a8',
  D: '#ffb224',
  E: '#ff5470',
}

const LADDER: Rank[] = ['E', 'D', 'C', 'B', 'A', 'S']
/** E = 1 … S = 6. Unknown = 0. */
export const rankValue = (r: Rank | null) => (r ? LADDER.indexOf(r) + 1 : 0)

const TOE_TOUCH_RANK: Record<ToeTouch, Rank> = { palms: 'A', fingertips: 'B', 'mid-shin': 'D', knees: 'E' }

/** Picks the rank for the first floor the value reaches; E below all of them. */
function band(value: number, floors: [number, Rank][]): Rank {
  for (const [floor, rank] of floors) if (value >= floor) return rank
  return 'E'
}

/** Mile time: under 6:30 A, 6:30-7:59 B, 8:00-9:29 C, 9:30-11:29 D, 11:30 or slower E. */
export function mileRank(seconds: number): Rank {
  if (seconds < 6 * 60 + 30) return 'A'
  if (seconds < 8 * 60) return 'B'
  if (seconds < 9 * 60 + 30) return 'C'
  if (seconds < 11 * 60 + 30) return 'D'
  return 'E'
}

function unresolved(stat: StatName, ...outcomes: (TrialOutcome | undefined)[]): StatLine {
  return { stat, rank: null, status: outcomes.some((o) => o?.status === 'pain') ? 'pain' : 'untested' }
}

const ranked = (stat: StatName, rank: Rank): StatLine => ({ stat, rank, status: 'estimated' })
const sealed = (stat: StatName): StatLine => ({ stat, rank: null, status: 'sealed' })

export function computeStats(results: Results): StatLine[] {
  const { toe_touch: toe, wall_angel: wall, side_plank: plank, push_ups: push, calibration: cal } = results

  // Mobility: average of both trials, rounded down. Needs both.
  let mobility: StatLine
  if (toe?.status === 'done' && wall?.status === 'done') {
    const avg = (rankValue(TOE_TOUCH_RANK[toe.value.reach]) + rankValue(wall.value.pass ? 'A' : 'E')) / 2
    mobility = ranked('Mobility', LADDER[Math.floor(avg) - 1])
  } else {
    mobility = unresolved('Mobility', toe, wall)
  }

  // Stability: weaker side plank, seconds.
  const stability =
    plank?.status === 'done'
      ? ranked(
          'Stability',
          band(Math.min(plank.value.left, plank.value.right), [
            [90, 'A'],
            [60, 'B'],
            [45, 'C'],
            [30, 'D'],
          ]),
        )
      : unresolved('Stability', plank)

  // Strength (Push): push-up reps to standard. Incline = E.
  const pushStat =
    push?.status === 'done'
      ? ranked(
          'Strength (Push)',
          push.value.incline
            ? 'E'
            : band(push.value.reps, [
                [30, 'A'],
                [20, 'B'],
                [10, 'C'],
                [1, 'D'],
              ]),
        )
      : unresolved('Strength (Push)', push)

  // The final trial is a 1-mile run and feeds one of two stats. All-out: Aerobic
  // Power, ranked on mile time. Gentle protocol: an Aerobic Base baseline, and
  // Aerobic Power stays sealed.
  let aerobic: StatLine
  let aerobicBase = sealed('Aerobic Base')
  if (cal?.status === 'skipped') {
    aerobic = sealed('Aerobic Power') // "Skip, seal stat"
  } else if (cal?.status !== 'done') {
    aerobic = unresolved('Aerobic Power', cal)
  } else if (cal.value.gentle) {
    aerobicBase = { stat: 'Aerobic Base', rank: null, status: 'baseline' }
    aerobic = sealed('Aerobic Power')
  } else {
    aerobic = ranked('Aerobic Power', mileRank(cal.value.mileSeconds))
  }

  return [
    mobility,
    stability,
    pushStat,
    sealed('Strength (Squat)'),
    sealed('Power'),
    sealed('Stamina'),
    aerobicBase,
    aerobic,
  ]
}

export type WeaknessId = 'hinge' | 'overhead' | 'asymmetry' | 'trunk'

export interface Weakness {
  id: WeaknessId
  title: string
  detail: string
  /** Set for asymmetry only. */
  weakerSide?: 'left' | 'right'
}

export function computeWeaknesses(results: Results): Weakness[] {
  const found: Weakness[] = []
  const { toe_touch: toe, wall_angel: wall, side_plank: plank } = results

  if (toe?.status === 'done' && (toe.value.reach === 'mid-shin' || toe.value.reach === 'knees')) {
    found.push({ id: 'hinge', title: 'Limited hinge mobility', detail: `Toe touch stopped at ${toe.value.reach === 'knees' ? 'the knees' : 'mid-shin'}.` })
  }
  if (wall?.status === 'done' && !wall.value.pass) {
    found.push({ id: 'overhead', title: 'Limited overhead reach', detail: 'Wall contact lost in the goalpost position.' })
  }
  if (plank?.status === 'done') {
    const { left, right } = plank.value
    const gap = Math.abs(left - right)
    const stronger = Math.max(left, right)
    if (gap > 5 || (stronger > 0 && gap / stronger > 0.1)) {
      const weakerSide = left < right ? 'left' : 'right'
      found.push({
        id: 'asymmetry',
        title: `Lateral stability asymmetry: ${weakerSide} side`,
        detail: `Left ${left} s. Right ${right} s. Gap ${gap} s.`,
        weakerSide,
      })
    }
    if (Math.min(left, right) < 45) {
      found.push({
        id: 'trunk',
        title: 'Trunk endurance deficit',
        detail: `Weaker side held ${Math.min(left, right)} s. Threshold 45 s.`,
      })
    }
  }
  return found
}

/** Overall rank (placeholder): average of the ranked stats, rounded down. Null if none are ranked. */
export function overallRank(stats: StatLine[]): Rank | null {
  const values = stats.filter((s) => s.rank).map((s) => rankValue(s.rank))
  if (values.length === 0) return null
  return LADDER[Math.floor(values.reduce((a, b) => a + b, 0) / values.length) - 1]
}
