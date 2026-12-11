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
 * Every stat has a trial, so every stat is ranked at onboarding unless its
 * trial was not completed.
 * estimated: ranked from a trial. sealed: trial skipped. pain: trial stopped for pain.
 */
export type StatStatus = 'estimated' | 'sealed' | 'pain'

export interface StatLine {
  stat: StatName
  rank: Rank | null
  status: StatStatus
}

export const STATUS_LABEL: Record<StatStatus, string> = {
  estimated: 'Estimated',
  sealed: 'Sealed',
  pain: 'Pain flagged',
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

/** Higher is better: the rank for the first floor the value reaches; E below all of them. */
function band(value: number, floors: [number, Rank][]): Rank {
  for (const [floor, rank] of floors) if (value >= floor) return rank
  return 'E'
}

const time = (minutes: number, seconds: number) => minutes * 60 + seconds
export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`

/** All-out mile: under 6:30 A, 6:30-7:59 B, 8:00-9:29 C, 9:30-11:29 D, 11:30 or slower E. */
export function mileRank(seconds: number): Rank {
  if (seconds < time(6, 30)) return 'A'
  if (seconds < time(8, 0)) return 'B'
  if (seconds < time(9, 30)) return 'C'
  if (seconds < time(11, 30)) return 'D'
  return 'E'
}

/** Zone 2 mile: 9:30 or faster A, to 11:00 B, to 12:30 C, to 14:30 D, slower E. */
export function zone2Rank(seconds: number): Rank {
  if (seconds <= time(9, 30)) return 'A'
  if (seconds <= time(11, 0)) return 'B'
  if (seconds <= time(12, 30)) return 'C'
  if (seconds <= time(14, 30)) return 'D'
  return 'E'
}

/** A stat whose trial was not completed: stopped for pain, or skipped (sealed). */
function unresolved(stat: StatName, ...outcomes: (TrialOutcome | undefined)[]): StatLine {
  return { stat, rank: null, status: outcomes.some((o) => o?.status === 'pain') ? 'pain' : 'sealed' }
}

const ranked = (stat: StatName, rank: Rank): StatLine => ({ stat, rank, status: 'estimated' })

export function computeStats(results: Results): StatLine[] {
  const {
    toe_touch: toe,
    wall_angel: wall,
    side_plank: plank,
    push_ups: push,
    goblet_squat: squat,
    wall_sit: sit,
    broad_jump: jump,
    zone2_mile: zone2,
    all_out_mile: mile,
  } = results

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

  // Strength (Squat): heaviest goblet squat for 8 reps, as a percentage of bodyweight.
  const squatStat =
    squat?.status === 'done' && squat.value.bodyweightLb > 0
      ? ranked(
          'Strength (Squat)',
          band((squat.value.loadLb / squat.value.bodyweightLb) * 100, [
            [60, 'A'],
            [45, 'B'],
            [30, 'C'],
            [15, 'D'],
          ]),
        )
      : unresolved('Strength (Squat)', squat)

  // Power: standing broad jump, inches.
  const power =
    jump?.status === 'done'
      ? ranked(
          'Power',
          band(jump.value.inches, [
            [96, 'A'],
            [84, 'B'],
            [72, 'C'],
            [60, 'D'],
          ]),
        )
      : unresolved('Power', jump)

  // Stamina: wall sit, seconds.
  const stamina =
    sit?.status === 'done'
      ? ranked(
          'Stamina',
          band(sit.value.seconds, [
            [120, 'A'],
            [90, 'B'],
            [60, 'C'],
            [30, 'D'],
          ]),
        )
      : unresolved('Stamina', sit)

  const aerobicBase =
    zone2?.status === 'done'
      ? ranked('Aerobic Base', zone2Rank(zone2.value.seconds))
      : unresolved('Aerobic Base', zone2)

  const aerobicPower =
    mile?.status === 'done'
      ? ranked('Aerobic Power', mileRank(mile.value.seconds))
      : unresolved('Aerobic Power', mile)

  return [mobility, stability, pushStat, squatStat, power, stamina, aerobicBase, aerobicPower]
}

export type WeaknessId = 'hinge' | 'overhead' | 'asymmetry' | 'trunk' | 'aerobic_base'

export interface Weakness {
  id: WeaknessId
  title: string
  detail: string
  /** Set for asymmetry only. */
  weakerSide?: 'left' | 'right'
}

/** Zone 2 mile slower than this multiple of the all-out mile = aerobic base deficit. */
const AEROBIC_BASE_RATIO = 1.5

export function computeWeaknesses(results: Results): Weakness[] {
  const found: Weakness[] = []
  const { toe_touch: toe, wall_angel: wall, side_plank: plank, zone2_mile: zone2, all_out_mile: mile } = results

  if (toe?.status === 'done' && (toe.value.reach === 'mid-shin' || toe.value.reach === 'knees')) {
    found.push({
      id: 'hinge',
      title: 'Limited hinge mobility',
      detail: `Toe touch stopped at ${toe.value.reach === 'knees' ? 'the knees' : 'mid-shin'}.`,
    })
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
  if (
    zone2?.status === 'done' &&
    mile?.status === 'done' &&
    zone2.value.seconds > AEROBIC_BASE_RATIO * mile.value.seconds
  ) {
    found.push({
      id: 'aerobic_base',
      title: 'Aerobic base deficit',
      detail: `Zone 2 mile ${mmss(zone2.value.seconds)}. All-out mile ${mmss(mile.value.seconds)}. More than ${AEROBIC_BASE_RATIO}× slower.`,
    })
  }
  return found
}

/** Overall rank (placeholder): average of the ranked stats, rounded down. Null if none are ranked. */
export function overallRank(stats: StatLine[]): Rank | null {
  const values = stats.filter((s) => s.rank).map((s) => rankValue(s.rank))
  if (values.length === 0) return null
  return LADDER[Math.floor(values.reduce((a, b) => a + b, 0) / values.length) - 1]
}
