import useAudioStore from './AudioStore'
import { getGameAudioContext, rampGain } from './gameAudio'
import { podVoiceGain } from './podRecording'

export function setUpPodVoiceLevel(audio: HTMLAudioElement) {
  const context = typeof AudioContext === 'undefined' ? undefined : getGameAudioContext()
  const initialLevel = useAudioStore.getState().initVolume * podVoiceGain
  let source: MediaElementAudioSourceNode | undefined
  let master: GainNode | undefined

  // Keep the same output path for the whole line, even if Web Audio unlocks mid-sentence.
  if (context?.state === 'running') {
    source = context.createMediaElementSource(audio)
    master = context.createGain()
    master.gain.value = initialLevel
    source.connect(master).connect(context.destination)
  } else {
    audio.volume = Math.min(1, initialLevel)
  }

  const unsubscribe = useAudioStore.subscribe((state, previous) => {
    if (state.initVolume === previous.initVolume) return
    const level = state.initVolume * podVoiceGain
    if (master) rampGain(master, level, .025)
    else audio.volume = Math.min(1, level)
  })
  return () => {
    unsubscribe()
    source?.disconnect()
    master?.disconnect()
  }
}
