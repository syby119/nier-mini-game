import useAudioStore, { openingMusicLevel, setMusicDucking } from '@/features/audio/AudioStore'
import { startCreditsMusic } from '@/features/audio/CreditsMusic'
import { playOpeningMusic } from '@/features/audio/OpeningMusic'
import { playPodVoice } from '@/features/audio/PodVoice'
import usePlayerStore from '@/features/combat/player/PlayerStore'
import { startShooting } from '@/game/battleSession'
import { isSceneReady, prepareScene, useSceneLoad } from '@/game/gameMedia'
import PreLoadAssetsOverlay, { SceneMediaGate } from '@/game/PreLoadAssetsOverlay'
import { useOverlayStore } from '@/game/state/OverlayStore'
import systemInfoStore from '@/game/state/SystemInfoStore'
import { useMenuGamepad } from '@/shared/input/useMenuGamepad'
import DialoguePage from '@/shared/ui/DialoguePage'
import GameDialog from '@/shared/ui/GameDialog'
import { useTranslations } from 'next-intl'
import { useCallback, useEffect, useRef, useState } from 'react'
import BattleRadio from './BattleRadio'
import OpeningCredits from './OpeningCredits'
import styles from './OpeningCredits.module.css'
import { openingVoices } from './OpeningDialogue'
import OpeningSkipButton from './OpeningSkipButton'
import StoryPrologue from './StoryPrologue'

type Scene = 'prologue' | 'loadingCredits' | 'credits' | 'rewind' | 'ending' | 'declined' | 'battle'
type Cue = 'lead' | 'incomingReport' | 'silence' | 'request' | 'contact' | number

// Pod 153's first seven transmissions follow the scrolling staff roll.
const firstReportAtMs = 38250
const dialogueFadeMs = 800
const reportDurations = [4900, 4050, 2970, 2500, 3050, 2240, 3700]

function EndingCard({ ending }: { ending: 'C' | 'E' }) {
  return <div className={styles.card} data-ending={ending}>
    <h1>NieR:Automata</h1>
    <p>{ending === 'C' ? 'meaningless [C]ode' : 'the [E]nd of YoRHa'}</p>
  </div>
}

function BattleEntry() {
  const started = systemInfoStore(state => state.gameStarted)
  useEffect(() => {
    startCreditsMusic()
    startShooting()
    const reset = window.setTimeout(() => {
      if (!useOverlayStore.getState().isShowOverlay.continueOverlay) usePlayerStore.getState().respawnPlayer()
    }, 200)
    return () => window.clearTimeout(reset)
  }, [])
  return started ? <BattleRadio /> : null
}

export default function OpeningSequence({ fromSave = false, battleCanvasReady }: { fromSave?: boolean, battleCanvasReady: boolean }) {
  const t = useTranslations()
  const [scene, setScene] = useState<Scene>(fromSave ? 'battle' : 'prologue')
  const [cue, setCue] = useState<Cue>('lead')
  const openingMusic = useRef<ReturnType<typeof playOpeningMusic>>(undefined)
  const setOverlay = useOverlayStore(state => state.setShowOverlay)
  const frozen = cue === 'contact' || (typeof cue === 'number' && cue >= 8)
  const canSkip = scene === 'credits' || scene === 'rewind'
  const lowerMusicForPod = cue !== 'lead' && scene !== 'battle'
  const voiceIndex = openingVoices.findIndex(voice => voice.cue === cue)
  const voice = openingVoices[voiceIndex]
  const question = cue === 'request' || cue === 31
  const showEnding = useCallback(() => setScene('ending'), [])

  useMenuGamepad(canSkip, command => {
    if (command === 'start') showEnding()
  })

  useEffect(() => {
    if (!canSkip && scene !== 'ending') return
    // The last Pod choice loses focus when it disappears at the start of the rewind.
    function skipOnEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return
      event.preventDefault()
      if (canSkip && !event.repeat) showEnding()
    }
    window.addEventListener('keydown', skipOnEscape)
    return () => window.removeEventListener('keydown', skipOnEscape)
  }, [canSkip, scene, showEnding])

  const advance = useCallback(() => {
    setCue(current => {
      if (current !== cue) return current
      if (current === 4) return 'silence'
      if (current === 7) return 'request'
      if (typeof current === 'number' && current < 31) return openingVoices[voiceIndex + 1]?.cue ?? current
      return current
    })
  }, [cue, voiceIndex])

  useEffect(() => {
    if (fromSave) return
    openingMusic.current = playOpeningMusic()
    prepareScene('credits')
    return () => {
      openingMusic.current?.stop()
      openingMusic.current = undefined
    }
  }, [fromSave])

  useEffect(() => {
    if (!lowerMusicForPod) return
    openingMusic.current?.setLevel(openingMusicLevel, dialogueFadeMs / 1000)
    setMusicDucking('opening', true, dialogueFadeMs)
    return () => setMusicDucking('opening', false)
  }, [lowerMusicForPod])

  useEffect(() => {
    if (scene !== 'credits') return
    let timer: number
    if (cue === 'lead') timer = window.setTimeout(() => setCue('incomingReport'), firstReportAtMs - dialogueFadeMs)
    if (cue === 'incomingReport') timer = window.setTimeout(() => setCue(1), dialogueFadeMs)
    if (cue === 'silence') timer = window.setTimeout(() => setCue(5), 5650)
    if (cue === 'contact') timer = window.setTimeout(() => setCue(8), 1080)
    return () => window.clearTimeout(timer)
  }, [cue, scene])

  useEffect(() => {
    if (!voice || typeof cue !== 'number' || scene !== 'credits') return
    let timer: number
    const timedReport = cue <= reportDurations.length
    const earliest = performance.now() + (timedReport ? reportDurations[cue - 1] : 0)
    function schedule(delay: number) {
      if (question) return
      window.clearTimeout(timer)
      timer = window.setTimeout(advance, Math.max(delay, earliest - performance.now()))
    }
    const fallback = () => schedule(voice.durationMs + (timedReport ? 0 : 1600))
    fallback()
    const stopVoice = playPodVoice(voice.file, {
      duckMusic: false,
      onPlaying: () => window.clearTimeout(timer),
      onWaiting: fallback,
      onError: fallback,
      onEnded: () => schedule(timedReport ? 0 : 220),
    })
    return () => {
      window.clearTimeout(timer)
      stopVoice()
    }
  }, [cue, scene, voice, question, advance])

  useEffect(() => {
    if (scene === 'declined') {
      const timer = window.setTimeout(() => {
        setOverlay('titleScreenOverlay', false)
        setOverlay('mainTitleOverlay', true)
      }, 1200)
      return () => window.clearTimeout(timer)
    }
    if (scene === 'rewind') {
      const { play, stop } = useAudioStore.getState()
      // The cue includes the first 0.51 s of silent movement and rings into the blackout.
      play('creditsRewind')
      const reveal = window.setTimeout(showEnding, 4400)
      return () => {
        window.clearTimeout(reveal)
        stop('creditsRewind')
      }
    }
    if (scene !== 'ending') return
    openingMusic.current?.stop(1.5)
    openingMusic.current = undefined
    prepareScene('battle')
    const launch = window.setTimeout(() => {
      setCue('lead')
      setScene('battle')
    }, 12700)
    return () => window.clearTimeout(launch)
  }, [scene, setOverlay, showEnding])

  function answer(index: number) {
    if (!question) advance()
    else if (index === 1) setScene('declined')
    else if (cue === 'request') {
      prepareScene('battle')
      setCue('contact')
    }
    else setScene('rewind')
  }

  const line = scene === 'credits' && (cue === 'request' || typeof cue === 'number') ? t(`opening.${cue}`) : ''
  if (scene === 'battle') return <SceneMediaGate scene="battle" canEnter={battleCanvasReady}><BattleEntry /></SceneMediaGate>
  if (scene === 'prologue') return <StoryPrologue onFinish={() => setScene(isSceneReady('credits') ? 'credits' : 'loadingCredits')} />
  if (scene === 'loadingCredits') return <CreditsEntrance onReady={() => setScene('credits')} />
  return (
    <GameDialog className={styles.opening} data-opening={scene} autoFocus aria-label={line || 'NieR:Automata'}>
      {scene === 'ending' ? <EndingCard ending="E" /> : <OpeningCredits motion={scene === 'rewind' ? 'rewind' : frozen ? 'hold' : 'roll'} />}
      {scene === 'credits' && cue === 'lead' && <EndingCard ending="C" />}
      {canSkip && <OpeningSkipButton position="top" label={t('opening.skipToEnding')} onClick={showEnding} />}
      {line &&
        <DialoguePage key={cue} line={line} speaker={voice?.speaker} duration={Math.min(1050, Array.from(line).length * 39)}
          allowEarlyAdvance choices={question ? [t('yes'), t('no')] : undefined} onConfirm={answer} />}
    </GameDialog>
  )
}

function CreditsEntrance({ onReady }: { onReady: () => void }) {
  const media = useSceneLoad('credits')
  return <PreLoadAssetsOverlay scene="credits" reveal={media?.status === 'ready'} onRevealed={onReady} />
}
