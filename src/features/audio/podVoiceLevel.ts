import useAudioStore from './AudioStore'
import { getGameAudioContext, rampGain } from './gameAudio'
import { podVoiceGain } from './podRecording'
import { podWordEnvelope } from './podWordLevels'

export function setUpPodVoiceLevel(audio: HTMLAudioElement, file: string, signal: AbortSignal) {
  const points = podWordEnvelope(file)
  const peak = Math.max(1, ...points.map(point => point.gain))
  const context = typeof AudioContext === 'undefined' ? undefined : getGameAudioContext()
  let source: MediaElementAudioSourceNode | undefined
  let words: GainNode | undefined
  let master: GainNode | undefined
  let level = useAudioStore.getState().initVolume * podVoiceGain
  let playing = false
  let timer = 0

  function syncWords() {
    window.clearTimeout(timer)
    const at = audio.currentTime
    const next = points.findIndex(point => point.time > at)
    let gain = 1
    if (next > 0) {
      const a = points[next - 1], b = points[next]
      gain = a.gain + (b.gain - a.gain) * ((at - a.time) / (b.time - a.time))
    }
    if (words && context) {
      const now = context.currentTime
      words.gain.cancelScheduledValues(now)
      words.gain.setValueAtTime(gain, now)
      if (playing && next >= 0 && audio.playbackRate > 0) {
        for (const point of points.slice(next)) {
          words.gain.linearRampToValueAtTime(point.gain, now + (point.time - at) / audio.playbackRate)
        }
      }
    } else if (!source) {
      // Native volume is capped at one. Reserve headroom for the same word-to-word contrast.
      audio.volume = Math.min(level, 1 / peak) * gain
      if (playing && next >= 0 && audio.playbackRate > 0) {
        const until = (points[next].time - at) * 1000 / audio.playbackRate
        timer = window.setTimeout(syncWords, points[next].gain === gain ? Math.max(1, until) : 20)
      }
    }
  }

  function connect() {
    if (context?.state !== 'running') return
    if (source) {
      syncWords()
      return
    }
    source = context.createMediaElementSource(audio)
    master = context.createGain()
    master.gain.value = playing ? Math.min(level, 1 / peak) : level
    if (playing) rampGain(master, level, .06)
    if (points.length) {
      words = context.createGain()
      source.connect(words).connect(master)
    } else source.connect(master)
    master.connect(context.destination)
    audio.volume = 1
    syncWords()
  }

  function hold() {
    playing = false
    syncWords()
  }
  function resume() {
    playing = !audio.paused
    if (context?.state === 'running') connect()
    else syncWords()
  }
  syncWords()
  connect()
  context?.addEventListener('statechange', connect, { signal })
  audio.addEventListener('playing', resume, { signal })
  audio.addEventListener('seeked', resume, { signal })
  audio.addEventListener('ratechange', syncWords, { signal })
  for (const type of ['pause', 'waiting', 'seeking', 'ended', 'error']) {
    audio.addEventListener(type, hold, { signal })
  }

  const unsubscribe = useAudioStore.subscribe((state, previous) => {
    if (state.initVolume === previous.initVolume) return
    level = state.initVolume * podVoiceGain
    if (master) rampGain(master, level, .025)
    else syncWords()
  })
  return () => {
    window.clearTimeout(timer)
    unsubscribe()
    source?.disconnect()
    words?.disconnect()
    master?.disconnect()
  }
}
