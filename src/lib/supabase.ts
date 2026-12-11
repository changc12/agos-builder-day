import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { overallRank, type StatLine } from './scoring'
import { TRIAL_IDS, type BodyCompGoal, type Directive, type Profile, type Results } from './types'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** Null when `.env` has no keys. The app still runs; saves report "offline". */
export const supabase: SupabaseClient | null = url && anonKey ? createClient(url, anonKey) : null

export type Sync =
  | { state: 'idle' }
  | { state: 'saving' }
  | { state: 'saved' }
  | { state: 'offline' }
  | { state: 'error'; message: string }

const failed = (message: string): Sync => ({ state: 'error', message })

function playerRow(id: string, profile: Profile) {
  return {
    id,
    name: profile.name.trim() || 'Unnamed',
    days_per_week: profile.daysPerWeek,
    equipment: profile.equipment,
    cardio_machine: profile.cardioMachine,
  }
}

/** Saves the player, every trial outcome, and the computed stats. */
export async function saveAssessment(
  playerId: string,
  profile: Profile,
  results: Results,
  stats: StatLine[],
): Promise<Sync> {
  if (!supabase) return { state: 'offline' }
  try {
    const player = await supabase
      .from('players')
      .insert({ ...playerRow(playerId, profile), overall_rank: overallRank(stats) })
    if (player.error) return failed(player.error.message)

    const trials = TRIAL_IDS.flatMap((trial) => {
      const outcome = results[trial]
      if (!outcome) return []
      return [
        {
          player_id: playerId,
          trial,
          value: outcome.status === 'done' ? outcome.value : null,
          pain: outcome.status === 'pain',
        },
      ]
    })
    if (trials.length > 0) {
      const saved = await supabase.from('trial_results').insert(trials)
      if (saved.error) return failed(saved.error.message)
    }

    const statRows = stats.map((s) => ({ player_id: playerId, stat: s.stat, rank: s.rank, status: s.status }))
    const saved = await supabase.from('stats').insert(statRows)
    if (saved.error) return failed(saved.error.message)

    return { state: 'saved' }
  } catch (e) {
    return failed(e instanceof Error ? e.message : 'Network failure')
  }
}

/** Writes the chosen directive onto the player row saved by saveAssessment. */
export async function saveDirective(
  playerId: string,
  directive: Directive,
  bodyCompGoal: BodyCompGoal,
): Promise<Sync> {
  if (!supabase) return { state: 'offline' }
  try {
    const updated = await supabase
      .from('players')
      .update({ directive, body_comp_goal: bodyCompGoal })
      .eq('id', playerId)
      .select('id')
    if (updated.error) return failed(updated.error.message)
    if (updated.data.length === 0) return failed('Player record not found. Assessment save did not complete.')
    return { state: 'saved' }
  } catch (e) {
    return failed(e instanceof Error ? e.message : 'Network failure')
  }
}
