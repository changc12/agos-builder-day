import { useState, type ReactNode } from 'react'
import { Alert, Btn, Log, Panel } from '../components/ui'
import { blockXp, XP_PER_SET, XP_PER_TASK, type Quest, type QuestBlock, type SetItem } from '../lib/quests'

interface SetLog {
  reps: number
  /** Load in lb. Null for a bodyweight exercise, or when the player left it empty. */
  weightLb: number | null
}

/** Logged sets by item key. A missing entry is a set not yet logged. */
type SetLogs = Record<string, (SetLog | undefined)[]>

const itemKey = (block: number, item: number) => `${block}-${item}`

/** Everything logged at target reps, no weights. Used by the `#complete` demo jump. */
function allLogged(quest: Quest): { sets: SetLogs; tasks: Set<string> } {
  const sets: SetLogs = {}
  const tasks = new Set<string>()
  quest.blocks.forEach((block, b) =>
    block.items.forEach((item, i) => {
      if (item.kind === 'task') tasks.add(itemKey(b, i))
      else sets[itemKey(b, i)] = Array.from({ length: item.sets }, () => ({ reps: item.reps, weightLb: null }))
    }),
  )
  return { sets, tasks }
}

/* ---------- One set: type reps and weight, then log ---------- */

/** A whole number of reps. */
function parseReps(s: string): number | null {
  const n = Number(s)
  return s.trim() !== '' && Number.isInteger(n) && n >= 0 ? n : null
}

/** Weight is optional: empty is allowed, anything typed must be a positive number. */
function parseWeight(s: string): { ok: boolean; value: number | null } {
  if (s.trim() === '') return { ok: true, value: null }
  const n = Number(s)
  return Number.isFinite(n) && n > 0 ? { ok: true, value: n } : { ok: false, value: null }
}

const ROW = 'grid grid-cols-[2.5rem_1fr_1fr_3.5rem] items-center gap-2'

function SetRow({
  n,
  target,
  bodyweight,
  log,
  onLog,
  onEdit,
}: {
  n: number
  target: number
  bodyweight: boolean
  log: SetLog | undefined
  onLog: (log: SetLog) => void
  onEdit: () => void
}) {
  const [reps, setReps] = useState(String(log?.reps ?? target))
  const [weight, setWeight] = useState(log?.weightLb != null ? String(log.weightLb) : '')
  const r = parseReps(reps)
  const w = bodyweight ? { ok: true, value: null } : parseWeight(weight)
  const field =
    'w-full border border-sys/30 bg-black/40 px-2 py-2 text-center text-base text-sys tabular-nums outline-none placeholder:text-sys/25 focus:border-sys'

  if (log) {
    return (
      <div className={`animate-log ${ROW} text-sm text-sys/55`}>
        <span className="text-xs">S{n}</span>
        <span className="text-center tabular-nums">{log.reps}</span>
        <span className="text-center tabular-nums">{bodyweight ? 'BW' : (log.weightLb ?? '–')}</span>
        <button type="button" onClick={onEdit} className="py-2 text-[10px] tracking-[0.15em] uppercase hover:text-sys">
          ✓ Edit
        </button>
      </div>
    )
  }
  return (
    <div className={ROW}>
      <span className="text-xs text-sys/70">S{n}</span>
      <input
        className={field}
        inputMode="numeric"
        aria-label={`Set ${n} reps`}
        value={reps}
        onChange={(e) => setReps(e.target.value)}
      />
      {bodyweight ? (
        <span className="text-center text-sm tracking-[0.15em] text-sys/55">BW</span>
      ) : (
        <input
          className={field}
          inputMode="decimal"
          aria-label={`Set ${n} weight in pounds`}
          placeholder="lb"
          value={weight}
          onChange={(e) => setWeight(e.target.value)}
        />
      )}
      <button
        type="button"
        disabled={r === null || !w.ok}
        onClick={() => r !== null && w.ok && onLog({ reps: r, weightLb: w.value })}
        className="border border-sys bg-sys/10 py-2 text-xs tracking-[0.15em] uppercase hover:bg-sys/20 disabled:opacity-30"
      >
        Log
      </button>
    </div>
  )
}

function SetsItem({
  item,
  logs,
  onChange,
}: {
  item: SetItem
  logs: (SetLog | undefined)[]
  onChange: (logs: (SetLog | undefined)[]) => void
}) {
  const put = (i: number, log: SetLog | undefined) => {
    const next = Array.from({ length: item.sets }, (_, k) => logs[k])
    next[i] = log
    onChange(next)
  }
  const logged = logs.filter(Boolean).length
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className={`text-sm ${logged === item.sets ? 'text-sys/50' : ''}`}>{item.name}</span>
        <span className="shrink-0 text-xs text-sys/60 tabular-nums">
          {item.sets} × {item.reps}
          {item.unit ? ` ${item.unit}` : ''}
        </span>
      </div>
      {item.note && <p className="text-xs text-sys/55">{item.note}</p>}
      {item.tag && <p className="text-[10px] tracking-[0.15em] text-warn/80 uppercase">Target: {item.tag}</p>}
      <div className="mt-2 space-y-1.5">
        <div className={`${ROW} text-center text-[10px] tracking-[0.15em] text-sys/45 uppercase`}>
          <span />
          <span>Reps</span>
          <span>Weight (lb)</span>
          <span />
        </div>
        {Array.from({ length: item.sets }, (_, i) => (
          <SetRow
            key={`${i}-${logs[i] ? 'done' : 'open'}`}
            n={i + 1}
            target={item.reps}
            bodyweight={item.bodyweight}
            log={logs[i]}
            onLog={(log) => put(i, log)}
            onEdit={() => put(i, undefined)}
          />
        ))}
      </div>
    </div>
  )
}

/* ---------- Quest Complete ---------- */

function QuestComplete({
  quest,
  earned,
  total,
  blockEarned,
  setLogs,
  onExit,
}: {
  quest: Quest
  earned: number
  total: number
  blockEarned: number[]
  setLogs: SetLog[]
  onExit: () => void
}) {
  const full = earned === total
  const reps = setLogs.reduce((sum, s) => sum + s.reps, 0)
  /** Reps × weight, over the sets that have a weight. */
  const volume = setLogs.reduce((sum, s) => sum + s.reps * (s.weightLb ?? 0), 0)

  return (
    <>
      <Panel title={full ? 'Quest complete' : 'Quest closed'} aside={quest.directive}>
        <Log
          lines={[
            full ? 'Quest complete.' : 'Quest closed early. Partial credit.',
            `XP awarded: ${earned}.`,
            'Session logged.',
          ]}
        />
      </Panel>

      <Panel title="Reward">
        <div className="animate-radar glow-text text-center text-6xl font-bold tabular-nums">+{earned}</div>
        <div className="mt-1 text-center text-[10px] tracking-[0.25em] text-sys/60 uppercase">
          XP of {total} available
        </div>
        <ul className="mt-4 divide-y divide-sys/15 border-t border-sys/25">
          {quest.blocks.map((block, b) => {
            const max = blockXp(block)
            const got = blockEarned[b]
            return (
              <li
                key={block.name}
                className="animate-log flex items-center justify-between gap-3 py-2 text-sm"
                style={{ animationDelay: `${900 + b * 160}ms` }}
              >
                <span>{block.name}</span>
                <span className="flex items-center gap-3">
                  <span
                    className={`text-[10px] tracking-[0.2em] uppercase ${got === max ? 'text-sys/60' : 'text-warn'}`}
                  >
                    {got === max ? 'Cleared' : got === 0 ? 'Skipped' : 'Partial'}
                  </span>
                  <span className="w-16 text-right tabular-nums">+{got} XP</span>
                </span>
              </li>
            )
          })}
        </ul>
      </Panel>

      <Panel title="Session log">
        <dl className="grid grid-cols-3 gap-2 text-center">
          {[
            ['Sets', String(setLogs.length)],
            ['Reps', String(reps)],
            ['Volume (lb)', volume > 0 ? Math.round(volume).toLocaleString() : '–'],
          ].map(([label, value]) => (
            <div key={label}>
              <dd className="glow-text text-2xl tabular-nums">{value}</dd>
              <dt className="text-[10px] tracking-[0.15em] text-sys/60 uppercase">{label}</dt>
            </div>
          ))}
        </dl>
      </Panel>

      <Alert tone="sys" delay={1700}>
        Next quest issues tomorrow.
      </Alert>

      <Btn big onClick={onExit}>
        Return to status window
      </Btn>
    </>
  )
}

/* ---------- Quest player ---------- */

export function DailyQuest({
  quest,
  footer,
  startComplete = false,
  onExit,
}: {
  quest: Quest
  footer?: ReactNode
  /** Demo only: open on the Quest Complete screen with everything logged at target. */
  startComplete?: boolean
  onExit: () => void
}) {
  const [sets, setSets] = useState<SetLogs>(() => (startComplete ? allLogged(quest).sets : {}))
  const [tasks, setTasks] = useState<ReadonlySet<string>>(() => (startComplete ? allLogged(quest).tasks : new Set()))
  const [closed, setClosed] = useState(startComplete)

  const earnedIn = (block: QuestBlock, b: number) =>
    block.items.reduce((sum, item, i) => {
      const key = itemKey(b, i)
      return sum + (item.kind === 'task' ? (tasks.has(key) ? XP_PER_TASK : 0) : (sets[key] ?? []).filter(Boolean).length * XP_PER_SET)
    }, 0)

  const blockEarned = quest.blocks.map(earnedIn)
  const earned = blockEarned.reduce((a, b) => a + b, 0)
  const total = quest.blocks.reduce((sum, block) => sum + blockXp(block), 0)

  if (closed) {
    return (
      <QuestComplete
        quest={quest}
        earned={earned}
        total={total}
        blockEarned={blockEarned}
        setLogs={Object.values(sets).flatMap((logs) => logs.filter((s) => s !== undefined))}
        onExit={onExit}
      />
    )
  }

  const toggleTask = (key: string) => {
    const next = new Set(tasks)
    if (!next.delete(key)) next.add(key)
    setTasks(next)
  }

  return (
    <>
      <Panel title="Daily quest" aside={`${earned} / ${total} XP`}>
        <Log lines={[`Path locked: ${quest.directive}.`, 'Daily quest issued.', ...quest.notes]} />
        <div
          className="mt-3 h-1.5 bg-sys/15"
          role="progressbar"
          aria-label="Quest XP"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={earned}
        >
          <div
            className="h-full bg-sys shadow-[0_0_8px_rgb(47_230_255/0.8)] transition-[width] duration-300"
            style={{ width: `${total > 0 ? (earned / total) * 100 : 0}%` }}
          />
        </div>
        <p className="mt-2 text-[10px] leading-relaxed text-sys/45">
          Log every set: reps done and weight used. {XP_PER_SET} XP per set. {XP_PER_TASK} XP per task.
        </p>
      </Panel>
      {footer}

      {quest.blocks.map((block, b) => {
        const max = blockXp(block)
        const cleared = blockEarned[b] === max
        return (
          <Panel
            key={block.name}
            title={`${b + 1}. ${block.name}`}
            aside={
              cleared ? <span className="glow-text text-sys">Cleared +{max} XP</span> : `${blockEarned[b]} / ${max} XP`
            }
          >
            {block.note && <p className="mb-3 text-xs text-sys/60">{block.note}</p>}
            <ul className="space-y-4">
              {block.items.map((item, i) => {
                const key = itemKey(b, i)
                if (item.kind === 'sets') {
                  return (
                    <li key={key}>
                      <SetsItem item={item} logs={sets[key] ?? []} onChange={(logs) => setSets({ ...sets, [key]: logs })} />
                    </li>
                  )
                }
                const checked = tasks.has(key)
                return (
                  <li key={key}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() => toggleTask(key)}
                      className="flex w-full items-start gap-3 text-left"
                    >
                      <span
                        className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center border text-xs ${
                          checked ? 'border-sys bg-sys/25 text-sys' : 'border-sys/40 text-transparent'
                        }`}
                      >
                        ✓
                      </span>
                      <span className="min-w-0">
                        <span className={`block text-sm leading-snug ${checked ? 'text-sys/40 line-through' : ''}`}>
                          {item.text}
                        </span>
                        {item.tag && (
                          <span className="mt-0.5 block text-[10px] tracking-[0.15em] text-warn/80 uppercase">
                            Target: {item.tag}
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </Panel>
        )
      })}

      {earned === total ? (
        <Btn
          big
          onClick={() => {
            window.scrollTo(0, 0)
            setClosed(true)
          }}
        >
          Complete quest
        </Btn>
      ) : (
        <Btn
          variant="ghost"
          disabled={earned === 0}
          onClick={() => {
            window.scrollTo(0, 0)
            setClosed(true)
          }}
        >
          {earned === 0 ? 'Log a set to begin' : `End quest early (${total - earned} XP unclaimed)`}
        </Btn>
      )}
    </>
  )
}
