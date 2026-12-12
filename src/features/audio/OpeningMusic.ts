import { mediaUrl, musicFiles } from '@/shared/media'
import { getGameAudioContext, getMusicBus, rampGain } from './gameAudio'

export function playOpeningMusic() {
  if (typeof AudioContext === 'undefined') return
  const context = getGameAudioContext()
  const music = new Audio(mediaUrl(musicFiles.prologue))
  const source = context.createMediaElementSource(music)
  const gain = context.createGain()
  gain.gain.value = 0
  source.connect(gain).connect(getMusicBus())
  // The player can stay on a story page or a Pod question for the full recording.
  music.loop = true
  let level = 1
  const events = new AbortController()
  const { signal } = events
  function play() {
    if (context.state !== 'running') void context.resume().catch(() => { })
    if (music.paused) void music.play().catch(() => { })
  }
  music.addEventListener('playing', () => rampGain(gain, level, .8), { signal, once: true })
  window.addEventListener('pointerup', play, { signal, capture: true })
  window.addEventListener('keydown', play, { signal, capture: true })
  play()

  function setLevel(next: number, seconds: number) {
    level = next
    if (!music.paused) rampGain(gain, level, seconds)
  }

  function stop(fadeSeconds = .65) {
    if (signal.aborted) return
    events.abort()
    function disconnect() {
      music.pause()
      music.removeAttribute('src')
      music.load()
      source.disconnect()
      gain.disconnect()
    }
    if (music.paused || context.state !== 'running') { disconnect(); return }
    rampGain(gain, 0, fadeSeconds)
    window.setTimeout(disconnect, fadeSeconds * 1000)
  }
  return { setLevel, stop }
}
