import { useState } from 'react'
import { Btn, Choice, Label, Log, Panel } from '../components/ui'
import { DIRECTIVE_INFO, FOUNDATION_STATS } from '../lib/directives'
import { STATUS_LABEL, type StatLine } from '../lib/scoring'
import { BODY_COMP_GOALS, DIRECTIVES, type BodyCompGoal, type Directive } from '../lib/types'

const BODY_COMP = BODY_COMP_GOALS.map((g) => ({ value: g, label: g }))

export function DirectiveSelect({
  stats,
  onConfirm,
}: {
  stats: StatLine[]
  onConfirm: (directive: Directive, bodyComp: BodyCompGoal) => void
}) {
  const [directive, setDirective] = useState<Directive | null>(null)
  const [bodyComp, setBodyComp] = useState<BodyCompGoal>('None')

  return (
    <>
      <Panel title="Directive select">
        <Log lines={['Baseline established.', 'Select primary directive.']} />
      </Panel>

      <div className="space-y-2" role="radiogroup" aria-label="Primary directive">
        {DIRECTIVES.map((d, i) => {
          const info = DIRECTIVE_INFO[d]
          const active = directive === d
          return (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setDirective(d)}
              style={{ animationDelay: `${700 + i * 120}ms` }}
              className={`animate-log block w-full border p-3 text-left transition ${
                active
                  ? 'border-sys bg-sys/15 shadow-[0_0_16px_rgb(47_230_255/0.4)]'
                  : 'border-sys/30 bg-panel/80 hover:border-sys/60'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className={`text-sm tracking-[0.15em] uppercase ${active ? 'glow-text' : ''}`}>{d}</span>
                <span className="text-[10px] tracking-[0.2em] text-sys/60 uppercase">{active ? 'Selected' : ''}</span>
              </div>
              <p className="mt-1 text-xs text-sys/65">{info.brief}</p>
              <ul className="mt-2 space-y-0.5 border-t border-sys/15 pt-2 text-xs">
                {info.raises.map((name) => {
                  const s = stats.find((x) => x.stat === name)
                  return (
                    <li key={name} className="flex justify-between gap-2">
                      <span className="text-sys/60">Raises: {name}</span>
                      <span>
                        Current: <b>{s?.rank ?? '?'}</b>
                        {s && !s.rank && <span className="text-sys/50"> {STATUS_LABEL[s.status]}</span>}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </button>
          )
        })}
      </div>

      <Panel title="Foundation" aside="No directive">
        <ul className="space-y-0.5 text-xs">
          {FOUNDATION_STATS.map((name) => {
            const s = stats.find((x) => x.stat === name)
            return (
              <li key={name} className="flex justify-between gap-2">
                <span className="text-sys/60">{name}</span>
                <span>
                  Current: <b>{s?.rank ?? '?'}</b>
                  {s && !s.rank && <span className="text-sys/50"> {STATUS_LABEL[s.status]}</span>}
                </span>
              </li>
            )
          })}
        </ul>
        <p className="mt-2 text-xs text-sys/65">Raised by Prep in every quest. Not selectable.</p>
      </Panel>

      <Panel title="Secondary" aside="Optional">
        <Label>Body composition</Label>
        <Choice options={BODY_COMP} value={bodyComp} onChange={setBodyComp} />
      </Panel>

      <Btn big disabled={!directive} onClick={() => directive && onConfirm(directive, bodyComp)}>
        Confirm directive
      </Btn>
    </>
  )
}
