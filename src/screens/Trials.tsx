import { useEffect, useState, type ReactNode } from 'react'
import { Alert, Btn, Chip, Choice, Label, Panel, TextInput } from '../components/ui'
import {
  TRIAL_IDS,
  type Profile,
  type Results,
  type Screening,
  type ToeTouch,
  type TrialId,
  type TrialOutcome,
  type TrialValues,
} from '../lib/types'

export type Report = <K extends TrialId>(id: K, outcome: TrialOutcome<K>) => void

interface TrialProps {
  profile: Profile
  screening: Screening
  results: Results
  report: Report
}

function prior<K extends TrialId>(results: Results, id: K): TrialValues[K] | null {
  const o = results[id] as TrialOutcome<K> | undefined
  return o?.status === 'done' ? o.value : null
}

/** Parses a typed result. Null unless it is a non-negative number. */
function num(s: string): number | null {
  const n = Number(s)
  return s.trim() !== '' && Number.isFinite(n) && n >= 0 ? n : null
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/* ---------- Timer and counter ---------- */

function Timer({
  mode,
  seconds = 0,
  rate,
  caption,
  onStop,
}: {
  mode: 'countdown' | 'stopwatch'
  seconds?: number
  /** Fast-forward speed multiplier. */
  rate: number
  caption?: string
  onStop?: (elapsed: number) => void
}) {
  const [elapsed, setElapsed] = useState(0)
  const [running, setRunning] = useState(false)
  const [fast, setFast] = useState(false)
  const finished = mode === 'countdown' && elapsed >= seconds
  const active = running && !finished

  useEffect(() => {
    if (!active) return
    let last = performance.now()
    const id = setInterval(() => {
      const now = performance.now()
      const dt = ((now - last) / 1000) * (fast ? rate : 1)
      last = now
      setElapsed((e) => (mode === 'countdown' ? Math.min(seconds, e + dt) : e + dt))
    }, 50)
    return () => clearInterval(id)
  }, [active, fast, rate, mode, seconds])

  const shown = mode === 'countdown' ? Math.ceil(seconds - elapsed) : elapsed
  const stop = () => {
    setRunning(false)
    setFast(false)
    onStop?.(Math.round(elapsed))
  }
  const reset = () => {
    setRunning(false)
    setFast(false)
    setElapsed(0)
  }

  return (
    <Panel title={mode === 'countdown' ? 'Timer' : 'Stopwatch'} aside={caption}>
      <div
        className={`glow-text text-center text-6xl tabular-nums ${finished ? 'text-warn' : ''}`}
        aria-live="off"
      >
        {clock(shown)}
      </div>
      <p className="mt-1 h-4 text-center text-[10px] tracking-[0.2em] text-sys/60 uppercase">
        {finished ? 'Time elapsed.' : active ? (fast ? `Fast forward ×${rate}` : 'Running') : elapsed > 0 ? 'Stopped' : 'Ready'}
      </p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {active ? (
          <Btn onClick={stop}>Stop</Btn>
        ) : (
          <Btn disabled={finished} onClick={() => setRunning(true)}>
            Start
          </Btn>
        )}
        <Btn
          variant="ghost"
          disabled={finished}
          aria-pressed={fast}
          onClick={() => {
            setFast(!fast || !active)
            setRunning(true)
          }}
        >
          {fast && active ? 'Normal' : 'Fast fwd'}
        </Btn>
        <Btn variant="ghost" disabled={elapsed === 0} onClick={reset}>
          Reset
        </Btn>
      </div>
    </Panel>
  )
}

function Counter({
  unit,
  value,
  target,
  ffStep,
  onChange,
}: {
  unit: string
  value: number
  target?: number
  /** Fast forward adds this many, or jumps to target when there is one. */
  ffStep?: number
  onChange: (n: number) => void
}) {
  const cap = (n: number) => (target === undefined ? n : Math.min(target, n))
  return (
    <Panel title="Counter" aside={unit}>
      <div className="glow-text text-center text-6xl tabular-nums">
        {value}
        {target !== undefined && <span className="text-2xl text-sys/50"> / {target}</span>}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <Btn onClick={() => onChange(cap(value + 1))}>+1</Btn>
        <Btn variant="ghost" onClick={() => onChange(target ?? value + (ffStep ?? 5))}>
          Fast fwd
        </Btn>
        <Btn variant="ghost" disabled={value === 0} onClick={() => onChange(0)}>
          Reset
        </Btn>
      </div>
    </Panel>
  )
}

/* ---------- Shared trial layout ---------- */

function Shell({
  n,
  name,
  boss,
  instruction,
  stopRule,
  canLog,
  onLog,
  onHurt,
  onSkip,
  skipLabel = 'Skip trial',
  children,
}: {
  n: number
  name: string
  boss?: boolean
  instruction: string
  stopRule: string
  canLog: boolean
  onLog: () => void
  onHurt: () => void
  onSkip?: () => void
  skipLabel?: string
  children: ReactNode
}) {
  return (
    <>
      <Panel title={`Trial ${n} / ${TRIAL_IDS.length}`} aside={boss ? 'Boss trial' : undefined}>
        <h1 className={`glow-text text-xl tracking-wider uppercase ${boss ? 'text-warn' : ''}`}>{name}</h1>
        <p className="mt-2 text-sm leading-relaxed text-sys/85">{instruction}</p>
        <p className="mt-3 border-t border-sys/20 pt-2 text-xs leading-relaxed text-warn">
          <span className="tracking-[0.2em] uppercase">Stop rule: </span>
          {stopRule}
        </p>
      </Panel>
      {children}
      <Btn big disabled={!canLog} onClick={onLog}>
        Log result
      </Btn>
      <div className={`grid gap-2 ${onSkip ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <Btn variant="danger" onClick={onHurt}>
          This hurt
        </Btn>
        {onSkip && (
          <Btn variant="ghost" onClick={onSkip}>
            {skipLabel}
          </Btn>
        )}
      </div>
    </>
  )
}

/* ---------- The five trials ---------- */

const REACH: { value: ToeTouch; label: string }[] = [
  { value: 'palms', label: 'Palms flat' },
  { value: 'fingertips', label: 'Fingertips to floor' },
  { value: 'mid-shin', label: 'Fingertips to mid-shin' },
  { value: 'knees', label: 'Fingertips to knees' },
]

function ToeTouchTrial({ results, screening, report }: TrialProps) {
  const [reach, setReach] = useState<ToeTouch | null>(prior(results, 'toe_touch')?.reach ?? null)
  return (
    <Shell
      n={1}
      name="Toe touch"
      instruction="Stand. Feet together, knees straight. Reach down slowly. Select the lowest point you reach."
      stopRule="Stop at the first stretch limit. No bouncing. No bent knees."
      canLog={reach !== null}
      onLog={() => reach && report('toe_touch', { status: 'done', value: { reach } })}
      onHurt={() => report('toe_touch', { status: 'pain' })}
      onSkip={screening.pain ? () => report('toe_touch', { status: 'skipped' }) : undefined}
    >
      <Panel title="Result">
        <Label>Lowest point reached</Label>
        <Choice options={REACH} value={reach} onChange={setReach} cols={1} />
      </Panel>
    </Shell>
  )
}

const PASS_FAIL = [
  { value: true, label: 'Pass' },
  { value: false, label: 'Fail' },
] as const

function WallAngelTrial({ results, screening, report }: TrialProps) {
  const [pass, setPass] = useState<boolean | null>(prior(results, 'wall_angel')?.pass ?? null)
  return (
    <Shell
      n={2}
      name="Wall angel"
      instruction="Stand with your back against the wall, arms in a goalpost position. Pass: the back of your head, upper back, butt, elbows and wrists all touch the wall at the same time, without your low back arching off it."
      stopRule="Position check only. Do not force a contact point onto the wall."
      canLog={pass !== null}
      onLog={() => pass !== null && report('wall_angel', { status: 'done', value: { pass } })}
      onHurt={() => report('wall_angel', { status: 'pain' })}
      onSkip={screening.pain ? () => report('wall_angel', { status: 'skipped' }) : undefined}
    >
      <Panel title="Result">
        <Label>All five points on the wall, low back flat</Label>
        <Choice options={PASS_FAIL} value={pass} onChange={setPass} />
      </Panel>
    </Shell>
  )
}

function SidePlankTrial({ results, screening, report }: TrialProps) {
  const before = prior(results, 'side_plank')
  const [left, setLeft] = useState(before ? String(before.left) : '')
  const [right, setRight] = useState(before ? String(before.right) : '')
  const [side, setSide] = useState<'left' | 'right'>('left')
  const l = num(left)
  const r = num(right)
  return (
    <Shell
      n={3}
      name="Side plank"
      instruction="Forearm side plank. Body straight, feet stacked, hips high. Time the left side, rest, then the right."
      stopRule="Stop the clock when the hips drop."
      canLog={l !== null && r !== null}
      onLog={() => l !== null && r !== null && report('side_plank', { status: 'done', value: { left: l, right: r } })}
      onHurt={() => report('side_plank', { status: 'pain' })}
      onSkip={screening.pain ? () => report('side_plank', { status: 'skipped' }) : undefined}
    >
      <div className="grid grid-cols-2 gap-2">
        <Chip active={side === 'left'} onClick={() => setSide('left')}>
          Timing left
        </Chip>
        <Chip active={side === 'right'} onClick={() => setSide('right')}>
          Timing right
        </Chip>
      </div>
      <Timer
        key={side}
        mode="stopwatch"
        rate={10}
        caption={`${side} side`}
        onStop={(s) => (side === 'left' ? setLeft(String(s)) : setRight(String(s)))}
      />
      <Panel title="Result">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Left (s)</Label>
            <TextInput inputMode="numeric" value={left} onChange={(e) => setLeft(e.target.value)} placeholder="0" />
          </div>
          <div>
            <Label>Right (s)</Label>
            <TextInput inputMode="numeric" value={right} onChange={(e) => setRight(e.target.value)} placeholder="0" />
          </div>
        </div>
      </Panel>
    </Shell>
  )
}

function PushUpTrial({ results, screening, report }: TrialProps) {
  const before = prior(results, 'push_ups')
  const [reps, setReps] = useState(before ? String(before.reps) : '')
  const [incline, setIncline] = useState(before?.incline ?? false)
  const n = num(reps)
  return (
    <Shell
      n={4}
      name="Push-ups"
      instruction="Chest to a rolled towel, body straight, full lockout at the top. Continuous reps, no resting on the floor."
      stopRule="Set ends at the first bad rep."
      canLog={n !== null}
      onLog={() =>
        n !== null &&
        report('push_ups', { status: 'done', value: { reps: Math.floor(n), incline: incline || n < 1 } })
      }
      onHurt={() => report('push_ups', { status: 'pain' })}
      onSkip={screening.pain ? () => report('push_ups', { status: 'skipped' }) : undefined}
    >
      <Chip active={incline} onClick={() => setIncline(!incline)}>
        Cannot complete one rep: use incline
      </Chip>
      {incline && (
        <Alert tone="sys" label="Incline protocol">
          Hands on a bench or counter. Same standard. Reps are logged, rank is fixed.
        </Alert>
      )}
      <Counter unit="Reps" value={Math.floor(n ?? 0)} ffStep={5} onChange={(v) => setReps(String(v))} />
      <Panel title="Result">
        <Label>{incline ? 'Incline reps to standard' : 'Reps to standard'}</Label>
        <TextInput inputMode="numeric" value={reps} onChange={(e) => setReps(e.target.value)} placeholder="0" />
      </Panel>
    </Shell>
  )
}

/** Fastest mile accepted. Anything quicker is a typing error. */
const MIN_MILE_SECONDS = 3 * 60 + 30

function CalibrationTrial({ results, screening, report }: TrialProps) {
  const before = prior(results, 'calibration')
  const gentle = !screening.hardCardio
  const [minutes, setMinutes] = useState(before ? String(Math.floor(before.mileSeconds / 60)) : '')
  const [seconds, setSeconds] = useState(before ? String(before.mileSeconds % 60).padStart(2, '0') : '')
  const m = num(minutes)
  const s = num(seconds)
  const total =
    m !== null && s !== null && Number.isInteger(m) && Number.isInteger(s) && s < 60 && m < 60 ? m * 60 + s : null
  const valid = total !== null && total >= MIN_MILE_SECONDS
  return (
    <Shell
      n={5}
      boss
      name="Final calibration"
      instruction={
        gentle
          ? 'Gentle protocol. Walk or jog 1 mile at talking pace. Full sentences must stay possible. Time it.'
          : 'Run 1 mile. All-out. Hold an even pace and finish empty. Time it.'
      }
      stopRule={
        gentle
          ? 'Slow down if you cannot speak a full sentence. Stop for chest pain or dizziness.'
          : 'Stop for chest pain, dizziness or sharp pain. Otherwise the distance decides.'
      }
      canLog={valid}
      onLog={() => valid && report('calibration', { status: 'done', value: { mileSeconds: total, gentle } })}
      onHurt={() => report('calibration', { status: 'pain' })}
      // The final trial is always optional. Skipping it seals the stat.
      onSkip={() => report('calibration', { status: 'skipped' })}
      skipLabel="Skip, seal stat"
    >
      <Panel title="Result" aside="1 mile">
        <Label>Mile time</Label>
        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
          <div>
            <TextInput
              inputMode="numeric"
              aria-label="Mile time, minutes"
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              placeholder="mm"
              maxLength={2}
            />
            <div className="mt-1 text-[10px] tracking-[0.2em] text-sys/45 uppercase">Minutes</div>
          </div>
          <span className="glow-text pb-7 text-2xl">:</span>
          <div>
            <TextInput
              inputMode="numeric"
              aria-label="Mile time, seconds"
              value={seconds}
              onChange={(e) => setSeconds(e.target.value)}
              placeholder="ss"
              maxLength={2}
            />
            <div className="mt-1 text-[10px] tracking-[0.2em] text-sys/45 uppercase">Seconds</div>
          </div>
        </div>
        {total !== null && !valid && (
          <p className="mt-2 text-xs text-warn/80">&gt; Time not accepted. Check the minutes.</p>
        )}
      </Panel>
    </Shell>
  )
}

/* ---------- Runner ---------- */

export function Trials({ index, notice, ...props }: TrialProps & { index: number; notice: string | null }) {
  const id = TRIAL_IDS[index]
  return (
    <>
      <div className="flex gap-1.5" aria-label={`Trial ${index + 1} of ${TRIAL_IDS.length}`}>
        {TRIAL_IDS.map((t, i) => {
          const past = i < index ? props.results[t]?.status : undefined
          const tone =
            i === index
              ? 'bg-sys shadow-[0_0_8px_rgb(47_230_255/0.8)]'
              : past === 'done'
                ? 'bg-sys/50'
                : past === 'pain'
                  ? 'bg-bad/70'
                  : past === 'skipped'
                    ? 'bg-warn/60'
                    : 'bg-sys/15'
          return <div key={t} className={`h-1 flex-1 ${tone}`} />
        })}
      </div>
      {notice && (
        <Alert key={index} tone={notice.startsWith('Pain') ? 'bad' : 'sys'}>
          {notice}
        </Alert>
      )}
      {id === 'toe_touch' && <ToeTouchTrial {...props} />}
      {id === 'wall_angel' && <WallAngelTrial {...props} />}
      {id === 'side_plank' && <SidePlankTrial {...props} />}
      {id === 'push_ups' && <PushUpTrial {...props} />}
      {id === 'calibration' && <CalibrationTrial {...props} />}
    </>
  )
}
