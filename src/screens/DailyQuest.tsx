import { useState, type ReactNode } from 'react'
import { Alert, Btn, Log, Panel } from '../components/ui'
import type { Quest } from '../lib/quests'

export function DailyQuest({ quest, footer }: { quest: Quest; footer?: ReactNode }) {
  const [done, setDone] = useState<ReadonlySet<string>>(new Set())
  const [closed, setClosed] = useState(false)
  const total = quest.blocks.reduce((n, b) => n + b.items.length, 0)

  const toggle = (key: string) => {
    if (closed) return
    const next = new Set(done)
    if (!next.delete(key)) next.add(key)
    setDone(next)
  }

  return (
    <>
      <Panel title="Daily quest" aside={`${done.size} / ${total}`}>
        <Log lines={[`Directive accepted: ${quest.directive}.`, 'Daily quest issued.', ...quest.notes]} />
      </Panel>
      {footer}

      {quest.blocks.map((block, b) => (
        <Panel key={block.name} title={`${b + 1}. ${block.name}`}>
          <ul className="space-y-2">
            {block.items.map((item, i) => {
              const key = `${block.name}-${i}`
              const checked = done.has(key)
              return (
                <li key={key}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() => toggle(key)}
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
      ))}

      {closed ? (
        <Alert tone="sys" label="Quest complete">
          Result logged. Next quest issues tomorrow.
        </Alert>
      ) : (
        <Btn big disabled={done.size < total} onClick={() => setClosed(true)}>
          {done.size < total ? `${total - done.size} tasks remaining` : 'Complete quest'}
        </Btn>
      )}
    </>
  )
}
