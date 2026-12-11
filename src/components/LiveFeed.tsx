import { useEffect, useState } from 'react'
import { RANK_COLOR, type Rank } from '../lib/scoring'
import { supabase } from '../lib/supabase'
import { Panel } from './ui'

interface FeedRow {
  id: string
  name: string
  overall_rank: string | null
  created_at: string
}

const LIMIT = 10
/** "Tonight" = the last 12 hours, so the feed survives midnight. */
const WINDOW_MS = 12 * 60 * 60 * 1000
const REFRESH_MS = 15_000

/** Newest first, one row per player, capped at LIMIT. */
function merge(current: FeedRow[], incoming: FeedRow[]): FeedRow[] {
  const byId = new Map<string, FeedRow>()
  for (const row of [...current, ...incoming]) byId.set(row.id, row)
  return [...byId.values()].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, LIMIT)
}

const isRank = (r: string | null): r is Rank => r !== null && r in RANK_COLOR

const time = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

/** Latest players to finish the assessment, updated live over Supabase Realtime. */
export function LiveFeed() {
  const [rows, setRows] = useState<FeedRow[]>([])
  const [status, setStatus] = useState<'connecting' | 'live' | 'error'>('connecting')

  useEffect(() => {
    if (!supabase) return
    const client = supabase
    let cancelled = false

    const load = async () => {
      const { data, error } = await client
        .from('players')
        .select('id, name, overall_rank, created_at')
        .gte('created_at', new Date(Date.now() - WINDOW_MS).toISOString())
        .order('created_at', { ascending: false })
        .limit(LIMIT)
      if (cancelled) return
      if (error) setStatus('error')
      else setRows((current) => merge(current, data as FeedRow[]))
    }
    void load()

    const channel = client
      .channel('players-feed')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'players' }, (payload) => {
        if (payload.eventType === 'DELETE') return
        setRows((current) => merge(current, [payload.new as FeedRow]))
      })
      .subscribe((state) => {
        if (cancelled) return
        if (state === 'SUBSCRIBED') {
          setStatus('live')
          void load()
        } else if (state === 'CHANNEL_ERROR' || state === 'TIMED_OUT') setStatus('error')
      })

    // Realtime drops changes made in the first seconds after subscribing, and a
    // sleeping phone can lose the socket. Re-read on a slow timer to fill gaps.
    const refresh = setInterval(() => void load(), REFRESH_MS)

    return () => {
      cancelled = true
      clearInterval(refresh)
      void client.removeChannel(channel)
    }
  }, [])

  const aside = !supabase ? (
    'Offline'
  ) : status === 'live' ? (
    <span className="text-sys">
      <span className="animate-blink">●</span> Live
    </span>
  ) : status === 'error' ? (
    <span className="text-bad">Feed error</span>
  ) : (
    'Connecting'
  )

  return (
    <Panel title="Players assessed tonight" aside={aside}>
      {!supabase ? (
        <p className="text-xs text-warn/80">&gt; Link offline. Feed unavailable.</p>
      ) : rows.length === 0 ? (
        <p className="text-xs text-sys/50">
          &gt; {status === 'error' ? 'Feed could not be read.' : 'No players assessed yet.'}
        </p>
      ) : (
        <ol className="divide-y divide-sys/15">
          {rows.map((row) => (
            <li key={row.id} className="animate-alert flex items-center justify-between gap-3 py-1.5 text-sm">
              <span className="min-w-0 truncate">{row.name}</span>
              <span className="flex shrink-0 items-center gap-3">
                <span className="text-[10px] text-sys/45 tabular-nums">{time(row.created_at)}</span>
                <span
                  className="grid h-7 w-7 place-items-center border text-sm font-bold"
                  style={
                    isRank(row.overall_rank)
                      ? { color: RANK_COLOR[row.overall_rank], borderColor: RANK_COLOR[row.overall_rank] }
                      : { color: 'rgb(47 230 255 / 0.4)', borderColor: 'rgb(47 230 255 / 0.2)', borderStyle: 'dashed' }
                  }
                >
                  {isRank(row.overall_rank) ? row.overall_rank : '?'}
                </span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  )
}
