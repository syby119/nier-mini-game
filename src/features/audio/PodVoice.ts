import { setMusicDucking } from './AudioStore'
import { podRecordingUrl } from './podRecording'
import { setUpPodVoiceLevel } from './podVoiceLevel'

const duckingVoices = new Set<HTMLAudioElement>()
let restoreTimer: number | undefined

type VoiceOptions = {
  duckMusic?: boolean
  onPlaying?: () => void
  onWaiting?: () => void
  onEnded?: () => void
  onError?: () => void
}

export function createPodVoice(file: string, options: VoiceOptions = {}) {
  const { duckMusic = true, onPlaying, onWaiting, onEnded, onError } = options
  const audio = new Audio(podRecordingUrl(file))
  audio.lang = 'ja'
  const events = new AbortController()
  const { signal } = events
  const stopLevel = setUpPodVoiceLevel(audio)
  let playAttempt = 0
  function releaseMusic() {
    if (!duckingVoices.delete(audio) || duckingVoices.size) return
    // Keep the music down over the gaps between consecutive Pod lines.
    restoreTimer = window.setTimeout(() => setMusicDucking('pod', false), 600)
  }
  function failed() {
    if (signal.aborted) return
    releaseMusic()
    onError?.()
  }

  audio.addEventListener('playing', () => {
    // The ellipsis clips are authored silence with subtitle timing.
    if (duckMusic && !file.endsWith('_ellipsis.ogg')) {
      window.clearTimeout(restoreTimer)
      duckingVoices.add(audio)
      setMusicDucking('pod', true)
    }
    onPlaying?.()
  }, { signal })
  audio.addEventListener('ended', () => {
    releaseMusic()
    onEnded?.()
  }, { signal })
  audio.addEventListener('pause', releaseMusic, { signal })
  audio.addEventListener('waiting', () => {
    releaseMusic()
    onWaiting?.()
  }, { signal })
  audio.addEventListener('error', failed, { signal })
  return {
    get currentTime() { return audio.currentTime },
    play() {
      const attempt = ++playAttempt
      void audio.play().catch(() => {
        if (attempt === playAttempt) failed()
      })
    },
    pause() { playAttempt++; audio.pause() },
    stop() {
      events.abort()
      stopLevel()
      releaseMusic()
      audio.pause()
    },
  }
}

export function playPodVoice(file: string, options?: VoiceOptions) {
  const voice = createPodVoice(file, options)
  voice.play()
  return voice.stop
}
