import { mediaUrl } from '@/shared/media'
import { Howl } from 'howler'
import { create } from 'zustand'
import { setCreditsDialogueLevel } from './CreditsMusic'
import { defaultAudioVolume, setMusicVolume } from './gameAudio'

function soundPool(file: string, size = 1) {
  const path = '/nier/sound/sfx/' + file
  const voices: Howl[] = []
  function load(volume: number) {
    while (voices.length < size) voices.push(new Howl({
      src: [mediaUrl(path)], format: ['ogg'], volume,
    }))
    return voices
  }
  return { path, load, voices, next: 0 }
}

const effects = {
  buttonClick: soundPool('buttonClick.ogg'),
  creditsRewind: soundPool('creditsRewind.ogg'),
  playerShot: soundPool('playerShot1.ogg', 3),
  enemyHit: soundPool('enemyHit.ogg', 3),
  coreExplode1: soundPool('coreExplode1.ogg'),
  playerExplode: soundPool('playerExplode.ogg'),
  playerHit: soundPool('playerHit.ogg'),
}
type EffectName = keyof typeof effects
const lastVoice = new WeakMap<Howl, number>()

export function effectFiles(...names: EffectName[]) {
  return names.map(name => effects[name].path)
}

export function prepareSoundEffects() {
  for (const pool of Object.values(effects)) {
    if (mediaUrl(pool.path) !== pool.path) pool.load(useAudioStore.getState().initVolume)
  }
}

export const openingMusicLevel = .2
const duckingLevels = { opening: openingMusicLevel, pod: .1 }
type DuckingReason = keyof typeof duckingLevels
const duckingReasons = new Set<DuckingReason>()
let musicDuckingLevel = 1

export function setMusicDucking(reason: DuckingReason, active: boolean, fadeMs = active ? 80 : 750) {
  if (active) duckingReasons.add(reason)
  else duckingReasons.delete(reason)
  const level = Math.min(1, ...Array.from(duckingReasons, reason => duckingLevels[reason]))
  if (level === musicDuckingLevel) return
  musicDuckingLevel = level
  setCreditsDialogueLevel(level, fadeMs / 1000)
}

type AudioStore = {
  initVolume: number
  play: (name: EffectName) => void
  stop: (name: EffectName) => void
  setAllVolume: (volume: number) => void
}

const useAudioStore = create<AudioStore>((set, get) => ({
  initVolume: defaultAudioVolume,
  play(name) {
    const pool = effects[name]
    const sound = pool.load(get().initVolume)[pool.next]
    const previous = lastVoice.get(sound)
    if (previous !== undefined && sound.playing(previous)) {
      // Fade only the displaced voice while the next hit starts immediately.
      sound.once('fade', () => sound.stop(previous), previous)
      sound.fade(Number(sound.volume(previous)), 0, 18, previous)
    }
    lastVoice.set(sound, sound.play())
    pool.next = (pool.next + 1) % pool.voices.length
  },
  stop(name) {
    for (const sound of effects[name].voices) sound.stop()
  },
  setAllVolume(volume) {
    set({ initVolume: volume })
    setMusicVolume(volume)
    for (const { voices } of Object.values(effects)) {
      for (const sound of voices) sound.volume(volume)
    }
  },
}))

export default useAudioStore
