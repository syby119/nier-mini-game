import { beat, choirEntry, loadRecording, refrainLength, soloLoop, type Score, type ScorePart } from './creditsScore'
import { createMusicLoop, getGameAudioContext, getMusicBus, rampGain } from './gameAudio'

type Arrangement = 'solo' | 'refrain' | 'choir'

type Voice = { source: AudioBufferSourceNode, gain: GainNode, startedAt: number }
// Cue positions use decoded sample frames so the two layers share a musical clock.
type Cue = { at: number, offset: number }
type RefrainCue = { backing: Cue, voices: Cue, overlap: number }
type Playback = {
  output: GainNode
  dialogue: GainNode
  sources: Set<AudioBufferSourceNode>
  arrangement: Arrangement
  offset: number
  solo?: Voice
  refrain?: { voices?: Voice }
  joined?: boolean
}

let recording: Score | undefined
let loading: Promise<void> | undefined
let playback: Playback | undefined
let dialogueLevel = 1
const dialogueFaders = new Set<GainNode>()
let releasePreviousMusic: (() => void) | undefined

// The two takes share the held note before the pickup into the next refrain.
const fadeIn = Float32Array.from({ length: 65 }, (_, i) => {
  const mix = i / 64
  return (Math.sqrt(mix) + mix) / 2
})
const fadeOut = fadeIn.slice().reverse()

export function handOffToCredits(release: () => void) {
  releasePreviousMusic?.()
  if (playback?.sources.size) { release(); return }
  // A slow or failed music request must not leave the menu theme playing in battle.
  const finish = () => {
    window.clearTimeout(timeout)
    releasePreviousMusic = undefined
    release()
  }
  const timeout = window.setTimeout(finish, 2000)
  releasePreviousMusic = finish
}

export function setCreditsDialogueLevel(level: number, seconds: number) {
  dialogueLevel = level
  dialogueFaders.forEach(node => {
    // Once a run is fading to silence, a Pod line ending must not lift its tail.
    if (node === playback?.dialogue || level < node.gain.value) rampGain(node, level, seconds)
  })
}

function disconnectOutput(run: Playback) {
  run.output.disconnect()
  run.dialogue.disconnect()
  dialogueFaders.delete(run.dialogue)
}

function playLoop(run: Playback, part: ScorePart, offset: number, when: number, level: number): Voice {
  const audio = run.output.context
  const source = createMusicLoop(audio, part.buffer, part.loop)
  const gain = audio.createGain()
  gain.gain.value = level
  source.connect(gain).connect(run.output)
  run.sources.add(source)
  source.onended = () => {
    source.disconnect()
    gain.disconnect()
    run.sources.delete(source)
    if (run.solo?.source === source) run.solo = undefined
    if (run.sources.size === 0) disconnectOutput(run)
  }
  source.start(when, offset)
  releasePreviousMusic?.()
  return { source, gain, startedAt: when }
}

function refrainCue(run: Playback, now: number, rate: number): RefrainCue {
  const entry = Math.round(choirEntry * rate)
  const earliest = Math.ceil((now + .02) * rate)
  if (!run.solo) {
    const cue = { at: earliest, offset: entry }
    return { backing: cue, voices: cue, overlap: 0 }
  }

  const start = Math.round(soloLoop.start * rate)
  const end = Math.round(soloLoop.end * rate)
  const elapsed = Math.round(run.offset * rate) + earliest - Math.round(run.solo.startedAt * rate)
  const position = elapsed < end ? elapsed : start + (elapsed - end) % (end - start)
  const length = Math.round(refrainLength * rate)
  const overlap = Math.round(beat * rate)
  const pickup = 2 * overlap
  const handoff = start + length - pickup - overlap

  if (position > handoff) {
    // Once the two takes diverge, let the verse lead into the choir on the master.
    const cue = { at: earliest + end - position, offset: 0 }
    return { backing: cue, voices: cue, overlap: 0 }
  }

  // During the first refrain, add the ensemble over the continuing solo take.
  // Hand the backing over on the shared note so the incoming take plays its entire pickup.
  const phraseStart = earliest + start - position
  const voicesAt = Math.max(earliest, phraseStart)
  return {
    voices: { at: voicesAt, offset: entry - length + voicesAt - phraseStart },
    backing: { at: earliest + handoff - position, offset: entry - pickup - overlap },
    overlap,
  }
}

function enterRefrain(run: Playback, score: Score, now: number) {
  const rate = score.solo.buffer.sampleRate
  const cue = refrainCue(run, now, rate)
  const when = cue.backing.at / rate
  const overlap = cue.overlap / rate
  const backing = playLoop(run, score.backing, cue.backing.offset / rate, when, overlap ? 0 : 1)
  if (run.solo) {
    if (overlap) {
      backing.gain.gain.setValueCurveAtTime(fadeIn, when, overlap)
      run.solo.gain.gain.setValueCurveAtTime(fadeOut, when, overlap)
    } else {
      run.solo.gain.gain.setValueAtTime(0, when)
    }
    run.solo.source.stop((cue.backing.at + cue.overlap) / rate)
  }
  const voices = score.voices && playLoop(run, score.voices, cue.voices.offset / rate, cue.voices.at / rate, 0)
  return { voices }
}

function syncPlayback() {
  const run = playback
  const audio = getGameAudioContext()
  if (audio.state !== 'running' || !recording) return
  removeUnlockListeners()
  if (!run) return
  const now = audio.currentTime
  if (!run.solo && !run.refrain && run.arrangement !== 'choir') {
    run.solo = playLoop(run, recording.solo, run.offset, now, 1)
  }
  if (run.arrangement === 'solo' || run.joined || (run.arrangement === 'refrain' && !recording.voices)) return
  run.refrain ??= enterRefrain(run, recording, now)
  if (run.arrangement === 'choir') {
    const voices = run.refrain.voices
    if (voices) {
      const start = Math.max(now, voices.startedAt)
      voices.gain.gain.setValueAtTime(0, start)
      voices.gain.gain.linearRampToValueAtTime(1, start + 1)
    }
    run.joined = true
  }
}

function removeUnlockListeners() {
  window.removeEventListener('pointerup', prepareCreditsMusic)
  window.removeEventListener('keydown', prepareCreditsMusic)
}

export function preloadCreditsMusic() {
  if (recording || typeof AudioContext === 'undefined') return
  return loading ??= loadRecording(getGameAudioContext()).then(score => {
    recording = score
    syncPlayback()
  }).finally(() => { loading = undefined })
}

export function prepareCreditsMusic() {
  if (typeof AudioContext === 'undefined') return
  const audio = getGameAudioContext()
  if (audio.state !== 'running' || !recording) {
    window.addEventListener('pointerup', prepareCreditsMusic)
    window.addEventListener('keydown', prepareCreditsMusic)
  }
  if (audio.state !== 'running') void audio.resume().then(syncPlayback, () => { })
  void preloadCreditsMusic()?.catch(error => console.warn('Could not load credits music', error))
  syncPlayback()
}

function requestMusic(arrangement: Arrangement, offset = 0) {
  if (typeof AudioContext === 'undefined') return
  const audio = getGameAudioContext()
  if (!playback) {
    const output = audio.createGain()
    const dialogue = audio.createGain()
    dialogue.gain.value = dialogueLevel
    output.connect(dialogue).connect(getMusicBus())
    dialogueFaders.add(dialogue)
    playback = { output, dialogue, sources: new Set(), arrangement, offset }
  } else if (arrangement === 'choir' || (arrangement === 'refrain' && playback.arrangement === 'solo')) {
    playback.arrangement = arrangement
  }
  prepareCreditsMusic()
}

export function startCreditsMusic(offset = 0) { requestMusic('solo', offset) }
export function prepareRescueRefrain() { if (playback) requestMusic('refrain') }
export function joinCreditsChoir() { requestMusic('choir') }

export function stopCreditsMusic(duration = .65) {
  const run = playback
  playback = undefined
  releasePreviousMusic?.()
  removeUnlockListeners()
  if (!run) return
  const now = run.output.context.currentTime
  if (run.dialogue.gain.value < dialogueLevel) {
    rampGain(run.dialogue, run.dialogue.gain.value, .005)
  }
  const end = now + duration
  const level = run.output.gain.value
  const release = Float32Array.from({ length: 33 }, (_, i) => level * (1 - i / 32) ** 2)
  run.output.gain.cancelScheduledValues(now)
  run.output.gain.setValueCurveAtTime(release, now, duration)
  run.sources.forEach(source => source.stop(end))
  if (!run.sources.size) disconnectOutput(run)
}
