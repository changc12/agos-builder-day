import { useState } from 'react'
import { Frame, Log, Panel } from './components/ui'
import { EMPTY_PROFILE, SAMPLE_PROFILE, SAMPLE_RESULTS, SAMPLE_SCREENING } from './lib/sample'
import type { Profile, Results, Screening } from './lib/types'
import { Boot } from './screens/Boot'
import { ScreeningScreen } from './screens/Screening'

type ScreenId = 'boot' | 'screening' | 'pending'

export default function App() {
  const [screen, setScreen] = useState<ScreenId>('boot')
  const [profile, setProfile] = useState<Profile>(EMPTY_PROFILE)
  const [screening, setScreening] = useState<Screening | null>(null)
  const [, setResults] = useState<Results>({})
  const [sampleLoaded, setSampleLoaded] = useState(false)

  const loadSample = () => {
    setProfile(SAMPLE_PROFILE)
    setScreening(SAMPLE_SCREENING)
    setResults(SAMPLE_RESULTS)
    setSampleLoaded(true)
  }

  const reset = () => {
    setProfile(EMPTY_PROFILE)
    setScreening(null)
    setResults({})
    setSampleLoaded(false)
    setScreen('boot')
  }

  if (screen === 'boot') {
    return (
      <Frame tag="Boot">
        <Boot
          profile={profile}
          onChange={setProfile}
          sampleLoaded={sampleLoaded}
          onLoadSample={loadSample}
          onBegin={() => setScreen('screening')}
          onSkipToStatus={() => setScreen('pending')}
        />
      </Frame>
    )
  }

  if (screen === 'screening') {
    return (
      <Frame tag="Screen" onReset={reset}>
        <ScreeningScreen
          initial={screening}
          onDone={(s) => {
            setScreening(s)
            setScreen('pending')
          }}
        />
      </Frame>
    )
  }

  return (
    <Frame tag="Standby" onReset={reset}>
      <Panel title="Standby">
        <Log lines={[`Player registered: ${profile.name}.`, 'Next module not installed.']} />
      </Panel>
    </Frame>
  )
}
