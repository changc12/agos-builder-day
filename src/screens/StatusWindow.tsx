import type { ReactNode } from 'react'
import { Alert, Btn, Log, Panel } from '../components/ui'
import {
  overallRank,
  RANK_COLOR,
  rankValue,
  STAT_SHORT,
  STATUS_LABEL,
  type StatLine,
  type Weakness,
} from '../lib/scoring'
import type { Profile } from '../lib/types'

const symbol = (s: StatLine) => s.rank ?? (s.status === 'baseline' ? '–' : '?')

/* ---------- Radar ---------- */

const W = 300
const H = 276
const CX = W / 2
const CY = 140
const R = 92
const RINGS = 6 // E … S

function point(i: number, n: number, radius: number): [number, number] {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / n
  return [CX + radius * Math.cos(a), CY + radius * Math.sin(a)]
}

const path = (pts: [number, number][]) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')

function Radar({ stats }: { stats: StatLine[] }) {
  const n = stats.length
  const shape = stats.map((s, i) => point(i, n, (R * rankValue(s.rank)) / RINGS))
  const summary = stats.map((s) => `${s.stat} ${s.rank ?? STATUS_LABEL[s.status]}`).join(', ')

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Stat radar. ${summary}.`}>
      {/* Rings E to S. The S ring is dashed: not reachable at onboarding. */}
      {Array.from({ length: RINGS }, (_, k) => (
        <polygon
          key={k}
          points={path(stats.map((_, i) => point(i, n, (R * (k + 1)) / RINGS)))}
          fill="none"
          stroke="#2fe6ff"
          strokeOpacity={k === RINGS - 1 ? 0.35 : 0.16}
          strokeDasharray={k === RINGS - 1 ? '3 4' : undefined}
        />
      ))}
      {stats.map((s, i) => {
        const [x, y] = point(i, n, R)
        return (
          <line
            key={s.stat}
            x1={CX}
            y1={CY}
            x2={x}
            y2={y}
            stroke="#2fe6ff"
            strokeOpacity={s.rank ? 0.3 : 0.14}
            strokeDasharray={s.rank ? undefined : '2 4'}
          />
        )
      })}

      <g className="animate-radar" style={{ transformOrigin: `${CX}px ${CY}px` }}>
        <polygon
          points={path(shape)}
          fill="#2fe6ff"
          fillOpacity={0.18}
          stroke="#2fe6ff"
          strokeWidth={1.5}
          strokeLinejoin="round"
          style={{ filter: 'drop-shadow(0 0 6px rgb(47 230 255 / 0.8))' }}
        />
        {stats.map((s, i) =>
          s.rank ? (
            <circle key={s.stat} cx={shape[i][0]} cy={shape[i][1]} r={3} fill={RANK_COLOR[s.rank]} />
          ) : null,
        )}
      </g>

      {stats.map((s, i) => {
        const [x, y] = point(i, n, R + 20)
        const cos = Math.cos(-Math.PI / 2 + (i * 2 * Math.PI) / n)
        const anchor = Math.abs(cos) < 0.3 ? 'middle' : cos > 0 ? 'start' : 'end'
        const nudge = anchor === 'middle' ? 0 : cos > 0 ? -6 : 6
        return (
          <text key={s.stat} x={x + nudge} y={y} textAnchor={anchor} dominantBaseline="middle" fontSize={10}>
            <tspan fill="#2fe6ff" fillOpacity={0.6} letterSpacing={1}>
              {STAT_SHORT[s.stat]}{' '}
            </tspan>
            <tspan fill={s.rank ? RANK_COLOR[s.rank] : '#2fe6ff'} fillOpacity={s.rank ? 1 : 0.45} fontSize={13} fontWeight={700}>
              {symbol(s)}
            </tspan>
          </text>
        )
      })}
    </svg>
  )
}

/* ---------- Locked teaser ---------- */

function GuildTeaser({ delay }: { delay: number }) {
  return (
    <section
      aria-label="Kettlebell Guild. Locked."
      className="animate-log relative overflow-hidden border border-dashed border-sys/30 bg-panel/60 p-4"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-center gap-4">
        <svg viewBox="0 0 24 24" className="h-10 w-10 shrink-0 text-sys/50" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
          <rect x="4.5" y="10.5" width="15" height="10" />
          <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
          <path d="M12 14.5v2.5" strokeLinecap="round" />
        </svg>
        <div className="min-w-0">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-sm tracking-[0.2em] text-sys/70 uppercase">Kettlebell Guild</h2>
            <span className="text-[10px] tracking-[0.2em] text-warn uppercase">Locked</span>
          </div>
          <p className="mt-1 text-xs text-sys/50">Access denied. Entry conditions not met.</p>
          <p className="text-xs text-sys/35">Unlock condition: ██████ ███ ████</p>
        </div>
      </div>
    </section>
  )
}

/* ---------- Screen ---------- */

export function StatusWindow({
  profile,
  stats,
  weaknesses,
  footer,
  onProceed,
}: {
  profile: Profile
  stats: StatLine[]
  weaknesses: Weakness[]
  footer?: ReactNode
  onProceed: () => void
}) {
  const rankedCount = stats.filter((s) => s.rank).length
  const overall = overallRank(stats)
  const rowsDone = 900 + stats.length * 140

  return (
    <>
      <Panel title="Assessment closed">
        <Log lines={['Trial data compiled.', 'Baseline established.']} />
      </Panel>

      <Panel title="Status window" aside="Estimated">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[10px] tracking-[0.2em] text-sys/60 uppercase">Player</div>
            <div className="glow-text truncate text-lg uppercase">{profile.name || 'Unnamed'}</div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="text-[10px] tracking-[0.2em] text-sys/60 uppercase">Overall</span>
            <span
              className="grid h-11 w-11 place-items-center border text-2xl font-bold"
              style={
                overall
                  ? { color: RANK_COLOR[overall], borderColor: RANK_COLOR[overall], textShadow: `0 0 10px ${RANK_COLOR[overall]}` }
                  : { color: 'rgb(47 230 255 / 0.4)', borderColor: 'rgb(47 230 255 / 0.2)', borderStyle: 'dashed' }
              }
            >
              {overall ?? '?'}
            </span>
          </div>
        </div>
        <p className="mt-2 text-[10px] tracking-[0.15em] text-sys/50 uppercase">
          {rankedCount} / {stats.length} stats ranked. Rank S locked.
        </p>

        <Radar stats={stats} />

        <ul className="mt-1 divide-y divide-sys/15 border-t border-sys/25">
          {stats.map((s, i) => (
            <li
              key={s.stat}
              className="animate-log flex items-center justify-between gap-3 py-2"
              style={{ animationDelay: `${900 + i * 140}ms` }}
            >
              <span className={`text-sm ${s.rank ? '' : 'text-sys/55'}`}>{s.stat}</span>
              <span className="flex items-center gap-3">
                <span
                  className={`text-[10px] tracking-[0.2em] uppercase ${
                    s.status === 'pain' ? 'text-bad' : s.status === 'estimated' ? 'text-sys/60' : 'text-sys/40'
                  }`}
                >
                  {STATUS_LABEL[s.status]}
                </span>
                <span
                  className="grid h-9 w-9 place-items-center border text-xl font-bold"
                  style={
                    s.rank
                      ? {
                          color: RANK_COLOR[s.rank],
                          borderColor: RANK_COLOR[s.rank],
                          textShadow: `0 0 10px ${RANK_COLOR[s.rank]}`,
                        }
                      : { color: 'rgb(47 230 255 / 0.4)', borderColor: 'rgb(47 230 255 / 0.2)', borderStyle: 'dashed' }
                  }
                >
                  {symbol(s)}
                </span>
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[10px] leading-relaxed text-sys/40">
          Ranks are estimates from one session. Sealed stats unlock in later trials.
        </p>
      </Panel>

      {weaknesses.length === 0 ? (
        <Alert tone="sys" delay={rowsDone}>
          No weakness detected in tested stats.
        </Alert>
      ) : (
        weaknesses.map((w, i) => (
          <Alert key={w.id} tone="warn" label="Weakness detected" delay={rowsDone + i * 350}>
            <div className="font-bold">{w.title}.</div>
            <div className="text-xs opacity-80">{w.detail}</div>
          </Alert>
        ))
      )}

      <GuildTeaser delay={rowsDone + Math.max(1, weaknesses.length) * 350} />

      {footer}

      <Btn big onClick={onProceed}>
        Proceed
      </Btn>
    </>
  )
}
