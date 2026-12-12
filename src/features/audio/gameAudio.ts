import { mediaUrl } from '@/shared/media'

let context: AudioContext | undefined
let musicBus: GainNode | undefined
export const defaultAudioVolume = .3
let volume = defaultAudioVolume

export function getGameAudioContext() {
  return context ??= new AudioContext()
}

export function getMusicBus() {
  if (!musicBus) {
    const audio = getGameAudioContext()
    musicBus = audio.createGain()
    musicBus.gain.value = volume
    musicBus.connect(audio.destination)
  }
  return musicBus
}

export function rampGain(node: GainNode, level: number, seconds: number) {
  const now = node.context.currentTime
  const gain = node.gain
  const current = gain.value
  gain.cancelScheduledValues(now)
  gain.setValueAtTime(current, now)
  gain.linearRampToValueAtTime(level, now + seconds)
}

export function setMusicVolume(next: number) {
  volume = next
  if (musicBus) rampGain(musicBus, volume, .025)
}

export async function loadMusicBuffer(audio: AudioContext, path: string, signal?: AbortSignal) {
  const response = await fetch(mediaUrl(path), { signal })
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`)
  return audio.decodeAudioData(await response.arrayBuffer())
}

export function createMusicLoop(audio: BaseAudioContext, buffer: AudioBuffer, loop: { start: number, end: number }) {
  const source = audio.createBufferSource()
  source.buffer = buffer
  source.loop = true
  source.loopStart = Math.round(loop.start * buffer.sampleRate) / buffer.sampleRate
  source.loopEnd = Math.round(loop.end * buffer.sampleRate) / buffer.sampleRate
  return source
}
