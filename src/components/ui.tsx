import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'
import type { Sync } from '../lib/supabase'

export function Frame({ tag, onReset, children }: { tag: string; onReset?: () => void; children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-svh max-w-sm flex-col gap-4 px-4 pt-4 pb-8">
      <header className="flex items-center justify-between text-[10px] tracking-[0.25em] text-sys/55 uppercase">
        <span>
          System<span className="animate-blink">_</span>
        </span>
        <span className="flex items-center gap-3">
          {tag}
          {onReset && (
            <button type="button" onClick={onReset} className="tracking-[0.25em] text-sys/40 uppercase hover:text-sys">
              [Reboot]
            </button>
          )}
        </span>
      </header>
      {children}
    </div>
  )
}

export function Panel({ title, aside, children }: { title?: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="panel p-4">
      {title && (
        <div className="mb-3 flex items-baseline justify-between gap-2 border-b border-sys/25 pb-2">
          <h2 className="glow-text text-xs tracking-[0.2em] uppercase">{title}</h2>
          {aside && <span className="shrink-0 text-[10px] tracking-[0.2em] whitespace-nowrap text-sys/60 uppercase">{aside}</span>}
        </div>
      )}
      {children}
    </section>
  )
}

/** System messages that log in one line at a time. */
export function Log({ lines, step = 380 }: { lines: string[]; step?: number }) {
  return (
    <div className="space-y-1 text-sm">
      {lines.map((line, i) => (
        <p key={line} className="animate-log" style={{ animationDelay: `${i * step}ms` }}>
          <span className="text-sys/40">&gt; </span>
          {line}
        </p>
      ))}
    </div>
  )
}

/** Slides in from the right. */
export function Alert({
  tone = 'warn',
  delay = 0,
  label,
  children,
}: {
  tone?: 'warn' | 'bad' | 'sys'
  delay?: number
  label?: string
  children: ReactNode
}) {
  const tones = {
    warn: 'border-warn bg-warn/10 text-warn',
    bad: 'border-bad bg-bad/10 text-bad',
    sys: 'border-sys bg-sys/10 text-sys',
  }
  return (
    <div
      role="status"
      className={`animate-alert border border-l-4 px-3 py-2 text-sm ${tones[tone]}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      {label && <div className="mb-0.5 text-[10px] tracking-[0.2em] uppercase opacity-70">{label}</div>}
      {children}
    </div>
  )
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger'; big?: boolean }

export function Btn({ variant = 'primary', big, className = '', ...rest }: BtnProps) {
  const variants = {
    primary: 'border-sys bg-sys/10 text-sys hover:bg-sys/20 shadow-[0_0_14px_rgb(47_230_255/0.3)]',
    ghost: 'border-sys/30 text-sys/70 hover:border-sys/60 hover:text-sys',
    danger: 'border-bad/60 text-bad hover:bg-bad/10',
  }
  return (
    <button
      type="button"
      className={`w-full border px-4 text-sm tracking-[0.18em] uppercase transition disabled:cursor-not-allowed disabled:opacity-30 disabled:shadow-none ${
        big ? 'py-4' : 'py-3'
      } ${variants[variant]} ${className}`}
      {...rest}
    />
  )
}

export function Label({ children }: { children: ReactNode }) {
  return <div className="mb-1.5 text-[10px] tracking-[0.2em] text-sys/60 uppercase">{children}</div>
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className="w-full border border-sys/30 bg-black/40 px-3 py-2.5 text-base text-sys outline-none placeholder:text-sys/25 focus:border-sys focus:shadow-[0_0_10px_rgb(47_230_255/0.3)]"
    />
  )
}

export function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`border px-2 py-2 text-xs tracking-wider uppercase transition ${
        active
          ? 'border-sys bg-sys/20 text-sys shadow-[0_0_10px_rgb(47_230_255/0.35)]'
          : 'border-sys/25 text-sys/50 hover:border-sys/50'
      }`}
    >
      {children}
    </button>
  )
}

/** Single-select row of chips. */
export function Choice<T extends string | number | boolean>({
  options,
  value,
  onChange,
  cols,
}: {
  options: readonly { value: T; label: string }[]
  value: T | null
  onChange: (v: T) => void
  cols?: number
}) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols ?? options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <Chip key={String(o.value)} active={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </Chip>
      ))}
    </div>
  )
}

/** One-line report of the last Supabase save. */
export function SyncLine({ sync }: { sync: Sync }) {
  if (sync.state === 'idle') return null
  const text =
    sync.state === 'saving'
      ? 'Writing record...'
      : sync.state === 'saved'
        ? 'Record synced.'
        : sync.state === 'offline'
          ? 'Link offline. Record held locally.'
          : `Sync failed. ${sync.message}`
  const tone = sync.state === 'error' ? 'text-bad' : sync.state === 'offline' ? 'text-warn/80' : 'text-sys/60'
  return (
    <p role="status" className={`animate-log text-xs ${tone}`}>
      &gt; {text}
    </p>
  )
}
