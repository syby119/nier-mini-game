import { musicFiles } from '@/shared/media'
import { loadMusicBuffer } from './gameAudio'

export const beat = 60 / 74
const bar = 4 * beat
export const refrainLength = 8 * bar

// The solo sings this eight-bar refrain once before the next verse. The choir
// recording opens on the same melody and repeats it three times.
const choirDownbeat = 188.73
export const soloLoop = { start: choirDownbeat - 33 * bar, end: choirDownbeat }
const choirEnd = choirDownbeat + 3 * refrainLength
export const choirEntry = 2 * refrainLength // Offset within the choir recording.

export type ScorePart = { buffer: AudioBuffer, loop: { start: number, end: number } }
export type Score = { solo: ScorePart, backing: ScorePart, voices?: ScorePart }

function loopPart(audio: AudioContext, master: AudioBuffer, first: number, start: number, end: number): ScorePart {
  const rate = master.sampleRate
  const overlap = Math.round(.08 * rate)
  const length = end - first
  const buffer = audio.createBuffer(master.numberOfChannels, length + overlap, rate)
  // Finish the outgoing phrase in full. Both takes play the same downbeat after
  // the boundary. Blend those attacks, then wrap past the attack already heard.
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const original = master.getChannelData(ch)
    const samples = buffer.getChannelData(ch)
    samples.set(original.subarray(first, end + overlap))
    for (let i = 0; i < overlap; i++) {
      const mix = (1 - Math.cos(Math.PI * i / (overlap - 1))) / 2
      samples[length + i] += mix * (original[start + i] - samples[length + i])
    }
  }
  return { buffer, loop: { start: (start - first + overlap) / rate, end: buffer.duration } }
}

export async function loadRecording(audio: AudioContext): Promise<Score> {
  const [master, layer] = await Promise.all([
    loadMusicBuffer(audio, musicFiles.battle),
    loadMusicBuffer(audio, musicFiles.choir).catch(error => {
      console.warn('Could not load the choir layer', error)
      return undefined
    }),
  ])
  const rate = master.sampleRate
  const first = Math.round(choirDownbeat * rate)
  const end = Math.round(choirEnd * rate)
  const solo = loopPart(audio, master, 0, Math.round(soloLoop.start * rate), first)
  const backing = loopPart(audio, master, first, first, end)
  if (!layer) return { solo, backing }

  const length = end - first
  // Separate decodes can differ by one frame. The backing and voices must repeat together.
  let voices = layer
  if (voices.length !== length) {
    voices = audio.createBuffer(layer.numberOfChannels, length, rate)
    for (let ch = 0; ch < layer.numberOfChannels; ch++) {
      voices.copyToChannel(layer.getChannelData(ch).subarray(0, length), ch)
    }
  }
  const edge = Math.round(.012 * rate)
  for (let ch = 0; ch < master.numberOfChannels; ch++) {
    const music = backing.buffer.getChannelData(ch)
    const ensemble = voices.getChannelData(ch)
    for (let i = 0; i < edge; i++) {
      const gain = (1 - Math.cos(Math.PI * i / (edge - 1))) / 2
      ensemble[i] *= gain
      ensemble[length - 1 - i] *= gain
    }
    // The extra attack at the end plays with the first frames of the vocal loop.
    for (let i = 0; i < music.length; i++) music[i] -= ensemble[i < length ? i : i - length]
  }
  return { solo, backing, voices: { buffer: voices, loop: { start: 0, end: length / rate } } }
}
