import { createPodVoice } from '@/features/audio/PodVoice'
import useGamePauseStore from '@/game/state/GamePauseStore'
import { useOverlayStore } from '@/game/state/OverlayStore'
import systemInfoStore from '@/game/state/SystemInfoStore'
import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import styles from './OpeningCredits.module.css'
import { battleRadioLines as lines } from './OpeningDialogue'

export default function BattleRadio() {
  const t = useTranslations('battleRadio')
  const [cue, setCue] = useState<string | null>(null)
  const finished = systemInfoStore(state => !state.gameStarted || state.systemInfo.currentPhase === 'end')
  const setOverlay = useOverlayStore(state => state.setShowOverlay)

  useEffect(() => {
    const finish = () => setOverlay('titleScreenOverlay', false)
    if (finished) { finish(); return }
    let index = 0
    let voice: ReturnType<typeof createPodVoice> | undefined
    let unavailable = false
    let paused = true
    let timer: number | undefined
    let deadline = 0
    let remaining = lines[0].gapMs
    let pending: (() => void) | undefined = playLine

    function cancelTimer() {
      window.clearTimeout(timer)
      timer = undefined
      pending = undefined
    }

    function startTimer() {
      if (paused || !pending) return
      const action = pending
      deadline = performance.now() + remaining
      timer = window.setTimeout(() => { cancelTimer(); action() }, remaining)
    }

    function wait(ms: number, action: () => void) {
      cancelTimer()
      remaining = ms
      pending = action
      startTimer()
    }

    function endLine() {
      cancelTimer()
      voice?.stop()
      voice = undefined
      setCue(null)
      index++
      if (index === lines.length) finish()
      else wait(lines[index].gapMs, playLine)
    }

    function playLine() {
      const { file, durationMs } = lines[index]
      setCue(file.split('_')[0])
      unavailable = false
      // A missing or stalled recording still gets a readable subtitle.
      const fallback = () => wait(Math.max(200, durationMs - (voice?.currentTime ?? 0) * 1000), endLine)
      voice = createPodVoice('minigame/' + file, {
        duckMusic: false,
        onPlaying: cancelTimer,
        onWaiting: fallback,
        onError: () => { unavailable = true; fallback() },
        onEnded: endLine,
      })
      fallback()
      voice.play()
    }

    function syncPause() {
      const blocked = document.hidden || useGamePauseStore.getState().isPaused || useOverlayStore.getState().isShowOverlay.continueOverlay
      if (blocked === paused) return
      paused = blocked
      if (paused) {
        if (timer !== undefined) {
          window.clearTimeout(timer)
          remaining = Math.max(0, deadline - performance.now())
          timer = undefined
        }
        voice?.pause()
        setCue(null)
      } else {
        startTimer()
        if (voice) {
          setCue(lines[index].file.split('_')[0])
          if (!unavailable) voice.play()
        }
      }
    }

    const offPause = useGamePauseStore.subscribe(state => state.isPaused, syncPause)
    const offDeath = useOverlayStore.subscribe(state => state.isShowOverlay.continueOverlay, syncPause)
    document.addEventListener('visibilitychange', syncPause)
    syncPause()
    return () => {
      offPause()
      offDeath()
      document.removeEventListener('visibilitychange', syncPause)
      cancelTimer()
      voice?.stop()
    }
  }, [finished, setOverlay])

  return cue && !finished ? <p className={styles.radio} role="status">{t(cue)}</p> : null
}
