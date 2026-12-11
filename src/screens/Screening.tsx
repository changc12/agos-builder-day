import { useState } from 'react'
import { Alert, Btn, Choice, Label, Log, Panel } from '../components/ui'
import type { Screening } from '../lib/types'

const YES_NO = [
  { value: true, label: 'Yes' },
  { value: false, label: 'No' },
] as const

export function ScreeningScreen({ initial, onDone }: { initial: Screening | null; onDone: (s: Screening) => void }) {
  const [pain, setPain] = useState<boolean | null>(initial?.pain ?? null)
  const [hardCardio, setHardCardio] = useState<boolean | null>(initial?.hardCardio ?? null)

  return (
    <>
      <Panel title="Pre-trial screen">
        <Log lines={['Two checks before trials.', 'Answer accurately.']} />
      </Panel>

      <Panel title="Check 1 / 2">
        <Label>Any current pain?</Label>
        <Choice options={YES_NO} value={pain} onChange={setPain} />
      </Panel>
      {pain === true && (
        <Alert tone="warn" label="Warning">
          Pain flagged. Any trial may be skipped. Stop a trial the moment it hurts. The System does not diagnose.
        </Alert>
      )}

      <Panel title="Check 2 / 2">
        <Label>Hard cardio weekly?</Label>
        <Choice options={YES_NO} value={hardCardio} onChange={setHardCardio} />
      </Panel>
      {hardCardio === false && (
        <Alert tone="sys" label="Adjustment">
          Final trial set to gentle protocol: 5 minutes at talking pace.
        </Alert>
      )}

      <Btn
        big
        disabled={pain === null || hardCardio === null}
        onClick={() => pain !== null && hardCardio !== null && onDone({ pain, hardCardio })}
      >
        Start trials
      </Btn>
    </>
  )
}
