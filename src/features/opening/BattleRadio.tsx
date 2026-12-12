import { createPodVoice } from '@/features/audio/PodVoice'
import useGamePauseStore from '@/game/state/GamePauseStore'
import { useOverlayStore } from '@/game/state/OverlayStore'
import systemInfoStore from '@/game/state/SystemInfoStore'
import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import styles from './OpeningCredits.module.css'

// The ship appears at 1:04.17 in the finale recording. The first subtitle follows
// 3.70 s later, after the web game's 200 ms spawn delay. Subsequent gaps
// are measured from the preceding subtitle's exit.
const lines = [
  { gapMs: 3900, durationMs: 2876, file: '32_pod153_the_defense_program_has_initiated_a_purge.ogg' },
  { gapMs: 970, durationMs: 4177, file: '33_pod153_if_this_continues_our_consciousness_data_will_likely_be_deleted.ogg' },
  { gapMs: 770, durationMs: 2761, file: '34_pod042_pod042_to_pod153.ogg' },
  { gapMs: 930, durationMs: 5969, file: '35_pod042_we_were_created_to_execute_the_android_s_project_yorha_plan.ogg' },
  { gapMs: 600, durationMs: 2287, file: '36_pod042_we_had_no_capacity_for_emotion.ogg' },
  { gapMs: 1230, durationMs: 4903, file: '37_pod042_but_when_we_six_were_connected_and_exchanged_information_something_happened.ogg' },
  { gapMs: 1200, durationMs: 5545, file: '38_pod042_i_cannot_deny_the_feeling_of_something_resembling_consciousness_and_emotion_being_born.ogg' },
  { gapMs: 470, durationMs: 2151, file: '39_pod153_unable_to_reply.ogg' },
  { gapMs: 1070, durationMs: 7177, file: '40_pod042_perhaps_we_now_understand_that_not_everything_has_to_have_an_answer.ogg' },
]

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
