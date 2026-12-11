import { mmss, type Weakness } from './scoring'
import type { BodyCompGoal, Directive, Machine, Profile, Results } from './types'

/* Hard-coded first session per directive. Loads and volumes are placeholders. */

/** A rep-based exercise: the player logs reps and reps left for every set. */
export interface SetItem {
  kind: 'sets'
  name: string
  sets: number
  reps: number
  /** e.g. "per side". */
  unit?: string
  /** No external load: the set row shows "BW" instead of a weight field. */
  bodyweight: boolean
  note?: string
  /** Why this item is here, e.g. the weakness it targets. */
  tag?: string
}

/** Anything timed or continuous: done or not done. */
export interface TaskItem {
  kind: 'task'
  text: string
  tag?: string
}

export type QuestItem = SetItem | TaskItem

export interface QuestBlock {
  name: 'Prep' | 'Primary' | 'Accessory' | 'Conditioning'
  note?: string
  items: QuestItem[]
}

export interface Quest {
  directive: Directive
  blocks: QuestBlock[]
  notes: string[]
}

export const XP_PER_SET = 5
export const XP_PER_TASK = 10

export const itemXp = (item: QuestItem) => (item.kind === 'sets' ? item.sets * XP_PER_SET : XP_PER_TASK)
export const blockXp = (block: QuestBlock) => block.items.reduce((sum, item) => sum + itemXp(item), 0)

interface Context {
  profile: Profile
  results: Results
  weaknesses: Weakness[]
  directive: Directive
  bodyComp: BodyCompGoal
}

const MACHINE: Record<Machine, string> = { rower: 'Rower', bike: 'Bike', run: 'Run' }


/** Exercises done with no external load. Everything else gets a weight field. */
const BODYWEIGHT =
  /^(Push-up|Incline push-up|Explosive push-up|Broad jump|Squat jump|Air squat|Split squat|Dead bug|Prone Y raise|Band row|Toe-touch progression)/

const task = (text: string, tag?: string): TaskItem => ({ kind: 'task', text, tag })
const sets = (
  name: string,
  count: number,
  reps: number,
  extra: { unit?: string; note?: string; tag?: string } = {},
): SetItem => ({ kind: 'sets', name, sets: count, reps, bodyweight: BODYWEIGHT.test(name), ...extra })

export function buildQuest({ profile, results, weaknesses, directive, bodyComp }: Context): Quest {
  const has = (item: string) => profile.equipment.includes(item)
  const tier = has('Barbell') ? 'barbell' : has('Dumbbells') || has('Kettlebell') ? 'weights' : 'bodyweight'
  const weight = has('Dumbbells') ? 'Dumbbell' : 'Kettlebell'
  const machine = MACHINE[profile.cardioMachine]

  const push = results.push_ups?.status === 'done' ? results.push_ups.value : null
  const plank = results.side_plank?.status === 'done' ? results.side_plank.value : null
  const mile = results.all_out_mile?.status === 'done' ? results.all_out_mile.value : null

  // Working numbers taken from the player's own trial results.
  const pushName = push?.incline ? 'Incline push-up' : 'Push-up'
  const pushReps = push && push.reps > 0 ? Math.max(3, Math.round(push.reps * 0.6)) : 5
  const plankHold = plank ? Math.max(15, Math.round((Math.min(plank.left, plank.right) * 0.6) / 5) * 5) : 20

  const row: QuestItem = has('Barbell')
    ? sets('Barbell row', 3, 8)
    : has('Dumbbells') || has('Kettlebell')
      ? sets(`${weight} single-arm row`, 3, 10, { unit: 'per side' })
      : has('Pull-up bar')
        ? task('Bar hang 3 × 20 s.')
        : has('Bands')
          ? sets('Band row', 3, 15)
          : sets('Prone Y raise', 3, 12)

  const squat = {
    barbell: 'Back squat',
    weights: `${weight} goblet squat`,
    bodyweight: 'Split squat, rear foot raised',
  }[tier]
  const sidePlank = task(`Side plank 3 × ${plankHold} s per side.`)

  /* ----- Prep: general, then one drill per detected weakness ----- */
  const prep: QuestItem[] = [task(`${machine}, easy, 3 min.`)]
  for (const w of weaknesses) {
    if (w.id === 'hinge')
      prep.push(sets('Toe-touch progression', 2, 8, { note: 'Toes raised, then heels raised.', tag: w.title }))
    if (w.id === 'overhead') prep.push(task('Wall angel hold, 3 × 20 s.', w.title))
    if (w.id === 'asymmetry') prep.push(task(`Side plank, ${w.weakerSide} side only, 2 × ${plankHold} s.`, w.title))
    if (w.id === 'trunk') prep.push(task('Suitcase carry or kneeling side plank 2 × 30 s per side.', w.title))
  }
  if (weaknesses.length === 0) prep.push(task('Cat-camel × 8. Deep squat hold 2 × 20 s.'))

  /* ----- Main blocks by directive ----- */
  let primary: QuestItem[]
  let primaryNote: string | undefined
  let accessory: QuestItem[]
  let conditioning: QuestItem[]

  switch (directive) {
    case 'Strength':
      primary = [
        sets(squat, 5, 5),
        tier === 'barbell' && has('Bench')
          ? sets('Bench press', 5, 5)
          : tier === 'barbell'
            ? sets('Overhead press', 5, 5)
            : tier === 'weights'
              ? sets(`${weight} floor press`, 5, 6)
              : sets(pushName, 5, pushReps, { note: '3 s lowering.' }),
      ]
      primaryNote = 'Leave 2 reps in every set. Rest 2 to 3 min between sets.'
      accessory = [row, sidePlank]
      conditioning = [task(`${machine}, easy, 10 min. Nose breathing.`)]
      break

    case 'Power':
      primary = [
        sets('Broad jump', 5, 3, { note: 'Full reset each rep.' }),
        tier === 'barbell'
          ? sets('Speed deadlift', 6, 2, { note: 'Light bar, maximum speed.' })
          : tier === 'weights'
            ? has('Kettlebell')
              ? sets('Kettlebell swing', 6, 8, { note: 'Snap the hips.' })
              : sets('Dumbbell squat jump', 5, 4, { note: 'Light.' })
            : sets('Squat jump', 5, 4, { note: 'Land quiet.' }),
      ]
      primaryNote = 'Rest until fully recovered. Quality over volume.'
      accessory = [
        sets(push?.incline ? 'Incline push-up' : 'Explosive push-up', 4, Math.min(5, pushReps)),
        sets('Dead bug', 3, 8, { unit: 'per side' }),
      ]
      conditioning = [task(`${machine}: 6 × 10 s sprint, 50 s easy.`)]
      break

    case 'Muscular Endurance':
      primary = [
        sets(pushName, 3, pushReps),
        tier === 'bodyweight' ? sets('Air squat', 3, 20) : sets(squat, 3, 15),
        row,
      ]
      primaryNote = 'Run as a circuit: one set of each, then rest 90 s. 3 rounds.'
      accessory = [sidePlank, task(tier === 'bodyweight' ? 'Wall sit 3 × 40 s.' : 'Farmer carry 3 × 40 m.')]
      conditioning = [task(`${machine}, steady, 8 min.`)]
      break

    case 'Aerobic Base':
      primary = [task(`${machine}, 30 min at talking pace.`)]
      primaryNote = 'Full sentences must stay possible. Slow down if they are not.'
      accessory = [sets(squat, 2, 10), sets(pushName, 2, pushReps)]
      conditioning = [task(`${machine}: 4 × 20 s brisk, 100 s easy.`)]
      break

    case 'Aerobic Power': {
      // A player with an all-out mile time runs the intervals, 5 to 10 s per
      // 400 m faster than their mile pace (mile time / 4).
      const lap = mile ? mile.seconds / 4 : null
      primary = lap
        ? [task(`Run: 4 × 4 min hard, 3 min easy. Hold ${mmss(lap - 10)} to ${mmss(lap - 5)} per 400 m.`)]
        : [task(`${machine}: 4 × 4 min hard, 3 min easy.`)]
      primaryNote = 'Every interval at the same pace. If pace drops, stop the set.'
      accessory = [sets(squat, 3, 8), row]
      conditioning = [task(`${machine}, easy, 5 min.`)]
      break
    }
  }

  let accessoryNote: string | undefined
  if (bodyComp === 'Build muscle') {
    accessory = accessory.map((item) => (item.kind === 'sets' ? { ...item, sets: item.sets + 1 } : item))
    accessoryNote = 'Build muscle: one set added to each exercise.'
  }
  if (bodyComp === 'Lose fat') conditioning.push(task('Walk, easy, 10 min.', 'Lose fat'))
  // Not a prep drill: the fix for a weak aerobic base is easy volume.
  const baseDeficit = weaknesses.find((w) => w.id === 'aerobic_base')
  if (baseDeficit) conditioning.push(task('Zone 2, 20 min at talking pace.', baseDeficit.title))

  const notes = [`Session 1 of ${profile.daysPerWeek} this week.`]
  const painFlagged = Object.values(results).some((o) => o.status === 'pain')
  if (painFlagged) notes.push('Pain on record. Skip any movement that reproduces it.')

  return {
    directive,
    notes,
    blocks: [
      { name: 'Prep', note: 'Prep raises foundation stats: Stability.', items: prep },
      { name: 'Primary', note: primaryNote, items: primary },
      { name: 'Accessory', note: accessoryNote, items: accessory },
      { name: 'Conditioning', items: conditioning },
    ],
  }
}
