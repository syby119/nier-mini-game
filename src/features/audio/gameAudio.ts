let context: AudioContext | undefined
let musicBus: GainNode | undefined
export const defaultAudioVolume = .3
let volume = defaultAudioVolume
let customMusicActive = false

function musicLevel() { return customMusicActive ? 0 : volume }

export function getGameAudioContext() {
  return context ??= new AudioContext()
}

export function getMusicBus() {
  if (!musicBus) {
    const audio = getGameAudioContext()
    musicBus = audio.createGain()
    musicBus.gain.value = musicLevel()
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
  if (musicBus) rampGain(musicBus, musicLevel(), .025)
}

export function setCustomMusicActive(active: boolean) {
  if (customMusicActive === active) return
  customMusicActive = active
  if (musicBus) rampGain(musicBus, musicLevel(), .025)
}

export async function loadMusicBuffer(audio: AudioContext, file: string, signal?: AbortSignal) {
  const response = await fetch('/nier/sound/music/' + file, { signal })
  if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`)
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
