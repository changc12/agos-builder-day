import { useRef, useState } from 'react'
import { Frame, SyncLine } from './components/ui'
import { buildQuest } from './lib/quests'
import { computeStats, computeWeaknesses } from './lib/scoring'
import { saveAssessment, saveDirective, type Sync } from './lib/supabase'
import { EMPTY_PROFILE, randomSampleResults, SAMPLE_PROFILE, SAMPLE_RESULTS, SAMPLE_SCREENING } from './lib/sample'
import {
  TRIAL_IDS,
  type BodyCompGoal,
  type Directive,
  type Profile,
  type Results,
  type Screening,
} from './lib/types'
import { Boot } from './screens/Boot'
import { DailyQuest } from './screens/DailyQuest'
import { DirectiveSelect } from './screens/DirectiveSelect'
import { ScreeningScreen } from './screens/Screening'
import { StatusWindow } from './screens/StatusWindow'
import { Trials, type Report } from './screens/Trials'

type ScreenId = 'boot' | 'screening' | 'trials' | 'status' | 'directive' | 'quest'

/**
 * Demo shortcut: open the app at `#trial3` (1-5), `#status`, `#directive`, `#quest` or `#complete` to land on that
 * screen with the sample player loaded. No hash = normal boot.
 */
const JUMP = /^#trial([1-5])$/.exec(window.location.hash)
const HASH_SCREENS: Record<string, ScreenId> = { '#status': 'status', '#directive': 'directive', '#quest': 'quest', '#complete': 'quest' }
const JUMP_SCREEN: ScreenId | null = JUMP ? 'trials' : (HASH_SCREENS[window.location.hash] ?? null)

export default function App() {
  const [screen, setScreen] = useState<ScreenId>(JUMP_SCREEN ?? 'boot')
  const [profile, setProfile] = useState<Profile>(JUMP_SCREEN ? SAMPLE_PROFILE : EMPTY_PROFILE)
  const [screening, setScreening] = useState<Screening | null>(JUMP_SCREEN ? SAMPLE_SCREENING : null)
  const [results, setResults] = useState<Results>(JUMP_SCREEN ? SAMPLE_RESULTS : {})
  const [sampleLoaded, setSampleLoaded] = useState(JUMP_SCREEN !== null)
  const [trialIndex, setTrialIndex] = useState(JUMP ? Number(JUMP[1]) - 1 : 0)
  const [notice, setNotice] = useState<string | null>(null)
  const [playerId, setPlayerId] = useState<string | null>(null)
  const [choice, setChoice] = useState<{ directive: Directive; bodyComp: BodyCompGoal } | null>(null)
  const [sync, setSync] = useState<Sync>({ state: 'idle' })
  // Saves run one at a time, in order: the directive update must not reach
  // Supabase before the player insert it depends on has finished.
  const saveQueue = useRef<Promise<unknown>>(Promise.resolve())

  const loadSample = () => {
    // Everything except the name: each player types their own.
    setProfile((current) => ({ ...SAMPLE_PROFILE, name: current.name }))
    setScreening(SAMPLE_SCREENING)
    setResults(randomSampleResults())
    setSampleLoaded(true)
  }

  const reset = () => {
    setProfile(EMPTY_PROFILE)
    setScreening(null)
    setResults({})
    setSampleLoaded(false)
    setTrialIndex(0)
    setNotice(null)
    setPlayerId(null)
    setChoice(null)
    setSync({ state: 'idle' })
    setScreen('boot')
  }

  const finishAssessment = (final: Results) => {
    const id = crypto.randomUUID()
    setPlayerId(id)
    setSync({ state: 'saving' })
    saveQueue.current = saveAssessment(id, profile, final, computeStats(final)).then(setSync)
    window.scrollTo(0, 0)
    setScreen('status')
  }

  const report: Report = (id, outcome) => {
    const next = { ...results, [id]: outcome }
    setResults(next)
    const n = trialIndex + 1
    setNotice(
      outcome.status === 'done'
        ? `Trial ${n} complete. Result logged.`
        : outcome.status === 'pain'
          ? `Pain reported. Trial ${n} terminated. Stat unresolved.`
          : id === 'calibration'
            ? `Trial ${n} skipped. Stat sealed.`
            : `Trial ${n} skipped. Stat unresolved.`,
    )
    window.scrollTo(0, 0)
    if (n < TRIAL_IDS.length) setTrialIndex(n)
    else finishAssessment(next)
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
          onSkipToStatus={() => finishAssessment(results)}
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
            setTrialIndex(0)
            setNotice(null)
            setScreen('trials')
          }}
        />
      </Frame>
    )
  }

  if (screen === 'trials' && screening) {
    return (
      <Frame tag="Assessment" onReset={reset}>
        <Trials
          key={trialIndex}
          index={trialIndex}
          notice={notice}
          profile={profile}
          screening={screening}
          results={results}
          report={report}
        />
      </Frame>
    )
  }

  if (screen === 'status') {
    return (
      <Frame tag="Status" onReset={reset}>
        <StatusWindow
          profile={profile}
          stats={computeStats(results)}
          weaknesses={computeWeaknesses(results)}
          footer={<SyncLine sync={sync} />}
          onProceed={() => {
            window.scrollTo(0, 0)
            setScreen('directive')
          }}
        />
      </Frame>
    )
  }

  if (screen === 'directive') {
    return (
      <Frame tag="Directive" onReset={reset}>
        <DirectiveSelect
          stats={computeStats(results)}
          onConfirm={(directive, bodyComp) => {
            setChoice({ directive, bodyComp })
            if (playerId) {
              setSync({ state: 'saving' })
              saveQueue.current = saveQueue.current
                .then(() => saveDirective(playerId, profile, computeStats(results), directive, bodyComp))
                .then(setSync)
            }
            window.scrollTo(0, 0)
            setScreen('quest')
          }}
        />
      </Frame>
    )
  }

  const quest = buildQuest({
    profile,
    screening,
    results,
    weaknesses: computeWeaknesses(results),
    directive: choice?.directive ?? 'Strength',
    bodyComp: choice?.bodyComp ?? 'None',
  })
  return (
    <Frame tag="Quest" onReset={reset}>
      <DailyQuest
        quest={quest}
        footer={<SyncLine sync={sync} />}
        startComplete={window.location.hash === '#complete'}
        onExit={() => {
          window.scrollTo(0, 0)
          setScreen('status')
        }}
      />
    </Frame>
  )
}
