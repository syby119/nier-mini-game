import { defaultAudioVolume } from '@/features/audio/gameAudio'
import { podRecordingUrl, podVoiceGain } from '@/features/audio/podRecording'
import { podWordEnvelope } from '@/features/audio/podWordLevels'
import { openingVoices } from '../OpeningDialogue'

export const preBattleVoices = openingVoices.filter(voice => voice.file.startsWith('before_minigame/'))

export type OpeningTrack = { buffer: AudioBuffer, starts: number[] }

export async function renderOpeningTrack(signal: AbortSignal): Promise<OpeningTrack> {
  const rate = 48000
  const decoder = new OfflineAudioContext(1, 1, rate)
  const buffers = await Promise.all(preBattleVoices.map(async ({ file }) => {
    const response = await fetch(podRecordingUrl(file), { signal })
    if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`)
    return decoder.decodeAudioData(await response.arrayBuffer())
  }))
  signal.throwIfAborted()

  // Leave the same short gap between replies as in the data-check dialogue.
  let frames = 0
  const starts = buffers.map((buffer, index) => {
    if (index) frames += Math.round(rate * .22)
    const start = frames / rate
    frames += buffer.length
    return start
  })
  const channels = Math.max(...buffers.map(buffer => buffer.numberOfChannels))
  const mix = new OfflineAudioContext(channels, frames, rate)
  const base = defaultAudioVolume * podVoiceGain
  preBattleVoices.forEach(({ file }, index) => {
    const start = starts[index]
    const gain = mix.createGain()
    gain.gain.setValueAtTime(base, start)
    for (const point of podWordEnvelope(file)) gain.gain.linearRampToValueAtTime(base * point.gain, start + point.time)
    const source = mix.createBufferSource()
    source.buffer = buffers[index]
    source.connect(gain).connect(mix.destination)
    source.start(start)
  })
  const buffer = await mix.startRendering()
  signal.throwIfAborted()
  return { buffer, starts }
}
