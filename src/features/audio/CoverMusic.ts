import { musicFiles } from '@/shared/media'
import { handOffToCredits } from './CreditsMusic'
import { createMusicLoop, getGameAudioContext, getMusicBus, loadMusicBuffer, rampGain } from './gameAudio'

// Loop markers in the 48 kHz Quiet instrumental. Starting at zero plays the intro once.
const loop = { start: 874496 / 48000, end: 6403892 / 48000 }

export function playCoverMusic(fadeOutSeconds: number) {
  if (typeof AudioContext === 'undefined') return
  const audio = getGameAudioContext()
  const events = new AbortController()
  const { signal } = events
  const gain = audio.createGain()
  let source: AudioBufferSourceNode | undefined
  let loading = false

  async function prepare() {
    if (audio.state !== 'running') void audio.resume().catch(() => { })
    if (loading || source) return
    loading = true
    try {
      const buffer = await loadMusicBuffer(audio, musicFiles.cover, signal)
      if (signal.aborted) return
      const track = createMusicLoop(audio, buffer, loop)
      source = track
      gain.gain.value = 0
      track.connect(gain).connect(getMusicBus())
      track.onended = () => { track.disconnect(); gain.disconnect() }
      rampGain(gain, 1, .8)
      track.start()
    } catch (error) {
      if (!signal.aborted) console.warn('Could not load cover music', error)
    } finally {
      loading = false
    }
  }

  window.addEventListener('pointerup', prepare, { signal, capture: true })
  window.addEventListener('keydown', prepare, { signal, capture: true })
  void prepare()

  return (enteringGame: boolean) => {
    if (signal.aborted) return
    events.abort()
    const track = source
    if (!track) return
    const fadeOut = () => {
      const duration = audio.state === 'running' ? fadeOutSeconds : 0
      if (duration) rampGain(gain, 0, duration)
      else gain.disconnect()
      track.stop(audio.currentTime + duration)
    }
    if (enteringGame && audio.state === 'running') handOffToCredits(fadeOut)
    else fadeOut()
  }
}
