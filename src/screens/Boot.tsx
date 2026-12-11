import { useRef } from 'react'
import { LiveFeed } from '../components/LiveFeed'
import { Btn, Chip, Choice, Label, Log, Panel, TextInput } from '../components/ui'
import { EQUIPMENT, type Machine, type Profile } from '../lib/types'

const DAYS = [1, 2, 3, 4, 5, 6, 7].map((d) => ({ value: d, label: String(d) }))
const MACHINES: { value: Machine; label: string }[] = [
  { value: 'rower', label: 'Rower' },
  { value: 'bike', label: 'Bike' },
  { value: 'run', label: 'Run' },
]

export function Boot({
  profile,
  onChange,
  sampleLoaded,
  onLoadSample,
  onBegin,
  onSkipToStatus,
}: {
  profile: Profile
  onChange: (p: Profile) => void
  sampleLoaded: boolean
  onLoadSample: () => void
  onBegin: () => void
  onSkipToStatus: () => void
}) {
  const weight = profile.bodyweightLb
  const weightOk = weight !== null && weight >= 50 && weight <= 700
  const named = profile.name.trim().length > 0
  const ready = named && weightOk
  const nameInput = useRef<HTMLInputElement>(null)
  const loadSample = () => {
    onLoadSample()
    nameInput.current?.focus()
  }
  const toggle = (item: string) =>
    onChange({
      ...profile,
      equipment: profile.equipment.includes(item)
        ? profile.equipment.filter((e) => e !== item)
        : [...profile.equipment, item],
    })

  return (
    <>
      <Panel title="Boot sequence">
        <Log lines={['Player detected.', 'Baseline unknown.', 'Identify to begin assessment.']} />
      </Panel>

      <Btn big onClick={loadSample}>
        {sampleLoaded ? 'Reload sample player' : 'Load sample player'}
      </Btn>
      {sampleLoaded && (
        <div className="animate-log -mt-2 text-xs text-sys/60">
          &gt; Sample results loaded. {named ? 'Ready.' : 'Enter your name to continue.'}
        </div>
      )}

      <Panel title="Player registration">
        <div className="space-y-4">
          <div>
            <Label>Designation</Label>
            <TextInput
              ref={nameInput}
              value={profile.name}
              onChange={(e) => onChange({ ...profile, name: e.target.value })}
              placeholder="Enter name"
              autoComplete="off"
              maxLength={40}
            />
          </div>
          <div>
            <Label>Bodyweight (lb)</Label>
            <TextInput
              inputMode="numeric"
              value={weight ?? ''}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '').slice(0, 3)
                onChange({ ...profile, bodyweightLb: digits === '' ? null : Number(digits) })
              }}
              placeholder="Used to rank your squat"
              autoComplete="off"
            />
          </div>
          <div>
            <Label>Training days per week</Label>
            <Choice options={DAYS} value={profile.daysPerWeek} onChange={(d) => onChange({ ...profile, daysPerWeek: d })} />
          </div>
          <div>
            <Label>Equipment available</Label>
            <div className="grid grid-cols-3 gap-2">
              {EQUIPMENT.map((item) => (
                <Chip key={item} active={profile.equipment.includes(item)} onClick={() => toggle(item)}>
                  {item}
                </Chip>
              ))}
            </div>
            <p className="mt-1.5 text-[10px] text-sys/40">None selected = bodyweight only.</p>
          </div>
          <div>
            <Label>Cardio machine</Label>
            <Choice
              options={MACHINES}
              value={profile.cardioMachine}
              onChange={(m) => onChange({ ...profile, cardioMachine: m })}
            />
          </div>
        </div>
      </Panel>

      <Btn big disabled={!ready} onClick={onBegin}>
        Begin assessment
      </Btn>
      {sampleLoaded && (
        <Btn variant="ghost" disabled={!ready} onClick={onSkipToStatus}>
          Skip to status window
        </Btn>
      )}

      <LiveFeed />
    </>
  )
}
