import type { Weakness } from './scoring'
import type { BodyCompGoal, Directive, Machine, Profile, Results, Screening } from './types'

/* Hard-coded first session per directive. Loads and volumes are placeholders. */

export interface QuestItem {
  text: string
  /** Why this item is here, e.g. the weakness it targets. */
  tag?: string
}

export interface QuestBlock {
  name: 'Prep' | 'Primary' | 'Accessory' | 'Conditioning'
  items: QuestItem[]
}

export interface Quest {
  directive: Directive
  blocks: QuestBlock[]
  notes: string[]
}

interface Context {
  profile: Profile
  screening: Screening | null
  results: Results
  weaknesses: Weakness[]
  directive: Directive
  bodyComp: BodyCompGoal
}

const MACHINE: Record<Machine, string> = { rower: 'Rower', bike: 'Bike', run: 'Run' }

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`

export function buildQuest({ profile, screening, results, weaknesses, directive, bodyComp }: Context): Quest {
  const has = (item: string) => profile.equipment.includes(item)
  const tier = has('Barbell') ? 'barbell' : has('Dumbbells') || has('Kettlebell') ? 'weights' : 'bodyweight'
  const weight = has('Dumbbells') ? 'Dumbbell' : 'Kettlebell'
  const machine = MACHINE[profile.cardioMachine]
  const gentle = screening ? !screening.hardCardio : false

  const push = results.push_ups?.status === 'done' ? results.push_ups.value : null
  const plank = results.side_plank?.status === 'done' ? results.side_plank.value : null
  const cal = results.calibration?.status === 'done' ? results.calibration.value : null

  // Working numbers taken from the player's own trial results.
  const pushName = push?.incline ? 'Incline push-up' : 'Push-up'
  const pushReps = push && push.reps > 0 ? Math.max(3, Math.round(push.reps * 0.6)) : 5
  const plankHold = plank ? Math.max(15, Math.round((Math.min(plank.left, plank.right) * 0.6) / 5) * 5) : 20

  const row = has('Barbell')
    ? 'Barbell row 3 × 8.'
    : has('Dumbbells') || has('Kettlebell')
      ? `${weight} single-arm row 3 × 10 per side.`
      : has('Pull-up bar')
        ? 'Bar hang 3 × 20 s.'
        : has('Bands')
          ? 'Band row 3 × 15.'
          : 'Prone Y raise 3 × 12.'

  const squat = {
    barbell: 'Back squat',
    weights: `${weight} goblet squat`,
    bodyweight: 'Split squat, rear foot raised',
  }[tier]

  /* ----- Prep: general, then one drill per detected weakness ----- */
  const prep: QuestItem[] = [{ text: `${machine}, easy, 3 min.` }]
  for (const w of weaknesses) {
    if (w.id === 'hinge') prep.push({ text: 'Toe-touch progression 2 × 8. Toes raised, then heels raised.', tag: w.title })
    if (w.id === 'overhead') prep.push({ text: 'Wall slide 2 × 8. Keep every contact point.', tag: w.title })
    if (w.id === 'asymmetry')
      prep.push({ text: `Side plank, ${w.weakerSide} side only, 2 × ${plankHold} s.`, tag: w.title })
    if (w.id === 'trunk') prep.push({ text: 'Suitcase carry or kneeling side plank 2 × 30 s per side.', tag: w.title })
  }
  if (weaknesses.length === 0) prep.push({ text: 'Cat-camel × 8. Deep squat hold 2 × 20 s.' })

  /* ----- Main blocks by directive ----- */
  let primary: QuestItem[]
  let accessory: QuestItem[]
  let conditioning: QuestItem[]

  switch (directive) {
    case 'Strength':
      primary = [
        { text: `${squat} 5 × 5. Stop 2 reps before failure.` },
        {
          text:
            tier === 'barbell' && has('Bench')
              ? 'Bench press 5 × 5. Stop 2 reps before failure.'
              : tier === 'bodyweight'
                ? `${pushName} 5 × ${pushReps}. 3 s lowering.`
                : tier === 'barbell'
                  ? 'Overhead press 5 × 5. Stop 2 reps before failure.'
                  : `${weight} floor press 5 × 6.`,
        },
        { text: 'Rest 2 to 3 min between sets.' },
      ]
      accessory = [{ text: row }, { text: `Side plank 3 × ${plankHold} s per side.` }]
      conditioning = [{ text: `${machine}, easy, 10 min. Nose breathing.` }]
      break

    case 'Power':
      primary = [
        { text: 'Broad jump 5 × 3. Full reset each rep.' },
        {
          text: {
            barbell: 'Speed deadlift 6 × 2. Light bar, maximum speed.',
            weights: has('Kettlebell') ? 'Kettlebell swing 6 × 8. Snap the hips.' : 'Dumbbell squat jump 5 × 4. Light.',
            bodyweight: 'Squat jump 5 × 4. Land quiet.',
          }[tier],
        },
        { text: 'Rest until fully recovered. Quality over volume.' },
      ]
      accessory = [
        { text: `${push?.incline ? 'Incline push-up' : 'Explosive push-up'} 4 × ${Math.min(5, pushReps)}.` },
        { text: 'Dead bug 3 × 8 per side.' },
      ]
      conditioning = [
        { text: gentle ? `${machine}, easy, 8 min.` : `${machine}: 6 × 10 s sprint, 50 s easy.` },
      ]
      break

    case 'Muscular Endurance':
      primary = [
        { text: '3 rounds. Rest 90 s between rounds.' },
        { text: `${pushName} × ${pushReps}.` },
        { text: `${tier === 'bodyweight' ? 'Air squat × 20' : `${squat} × 15`}.` },
        { text: row.replace(/ 3 × /, ' × ') },
      ]
      accessory = [
        { text: `Side plank 3 × ${plankHold} s per side.` },
        { text: tier === 'bodyweight' ? 'Wall sit 3 × 40 s.' : 'Farmer carry 3 × 40 m.' },
      ]
      conditioning = [{ text: `${machine}, steady, 8 min.` }]
      break

    case 'Aerobic Base':
      primary = [
        { text: `${machine}, 30 min at talking pace.` },
        { text: 'Full sentences must stay possible. Slow down if they are not.' },
      ]
      accessory = [{ text: `${squat} 2 × 10.` }, { text: `${pushName} 2 × ${pushReps}.` }]
      conditioning = [{ text: gentle ? 'Walk 5 min.' : `${machine}: 4 × 20 s brisk, 100 s easy.` }]
      break

    case 'Aerobic Power': {
      // Rower players get a pace target from their own 5-minute result.
      const target =
        cal && cal.machine === 'rower' && !cal.gentle && cal.output > 0
          ? ` Hold ${mmss(150000 / cal.output + 3)} per 500 m.`
          : ''
      primary = gentle
        ? [
            { text: `${machine}: 6 × 2 min brisk, 2 min easy.` },
            { text: 'Brisk means short sentences only. Not all-out.' },
          ]
        : [
            { text: `${machine}: 4 × 4 min hard, 3 min easy.${target}` },
            { text: 'Every interval at the same pace. If pace drops, stop the set.' },
          ]
      accessory = [{ text: `${squat} 3 × 8.` }, { text: row }]
      conditioning = [{ text: `${machine}, easy, 5 min.` }]
      break
    }
  }

  if (bodyComp === 'Build muscle') accessory.push({ text: 'Add one set to each accessory.', tag: 'Build muscle' })
  if (bodyComp === 'Lose fat') conditioning.push({ text: 'Add 10 min easy walking.', tag: 'Lose fat' })

  const notes = [`Session 1 of ${profile.daysPerWeek} this week.`]
  const painFlagged = screening?.pain || Object.values(results).some((o) => o.status === 'pain')
  if (painFlagged) notes.push('Pain on record. Skip any movement that reproduces it.')

  return {
    directive,
    notes,
    blocks: [
      { name: 'Prep', items: prep },
      { name: 'Primary', items: primary },
      { name: 'Accessory', items: accessory },
      { name: 'Conditioning', items: conditioning },
    ],
  }
}
