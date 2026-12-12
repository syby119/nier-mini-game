import { effectFiles, prepareSoundEffects } from '@/features/audio/AudioStore'
import { preloadCreditsMusic } from '@/features/audio/CreditsMusic'
import { podRecordingPath } from '@/features/audio/podRecording'
import { finaleClips } from '@/features/ending/FinaleDialogue'
import { battleRadioLines, openingVoices } from '@/features/opening/OpeningDialogue'
import { battleAssets, cacheMediaFile, coverAssets, musicFiles } from '@/shared/media'
import { useGLTF, useTexture } from '@react-three/drei'
import { create } from 'zustand'

const coverImages = Object.values(coverAssets)
const uiFontPath = '/nier/fonts/Manrope-VariableFont_wght.ttf'
// Use the same cue lists as playback, including the repeated pause in the farewell.
const sceneFiles = {
  interface: [uiFontPath, '/images/load.png', '/images/player.png', ...effectFiles('buttonClick')],
  cover: [...coverImages, musicFiles.cover],
  prologue: [musicFiles.prologue],
  credits: [...openingVoices.map(voice => podRecordingPath(voice.file)), ...effectFiles('creditsRewind')],
  battle: [
    ...Object.values(battleAssets), musicFiles.battle, musicFiles.choir,
    ...effectFiles('playerShot', 'enemyHit', 'coreExplode1', 'playerExplode', 'playerHit'),
    ...battleRadioLines.map(line => podRecordingPath('minigame/' + line.file)),
  ],
  message: finaleClips.slice(0, 5).map(podRecordingPath), // 41–45
  donation: finaleClips.slice(5, 29).map(podRecordingPath), // 46–69
  farewell: Array.from(new Set(finaleClips.slice(29).map(podRecordingPath))), // 70–79
}
export type MediaScene = keyof typeof sceneFiles
type SceneLoad = { status: 'loading' | 'ready' | 'failed', percent: number }
const downloads = new Map<string, Promise<void>>()
export let coverImage: HTMLImageElement | undefined
const sceneLoads = create<Partial<Record<MediaScene, SceneLoad>>>(() => ({}))

export function useSceneLoad(scene: MediaScene) {
  return sceneLoads(state => state[scene])
}

export function isSceneReady(scene: MediaScene) {
  return sceneLoads.getState()[scene]?.status === 'ready'
}

async function loadFile(path: string) {
  if (path.startsWith('/images/')) {
    const image = new Image()
    image.src = coverImages.includes(path) ? await cacheMediaFile(path) : path
    await image.decode()
    if (path === coverAssets.flower) coverImage = image
    return
  }
  if (path === uiFontPath) {
    await document.fonts.load('16px Manrope')
    return
  }
  const source = await cacheMediaFile(path)
  if (path.endsWith('.glb')) useGLTF.preload(source)
  if (path.startsWith('/nier/texture/')) useTexture.preload(source)
}

function download(path: string) {
  let file = downloads.get(path)
  if (!file) {
    file = loadFile(path).catch(error => { downloads.delete(path); throw error })
    downloads.set(path, file)
  }
  return file
}

export function prepareScene(scene: MediaScene, retry = false) {
  const current = sceneLoads.getState()[scene]
  if (current && !(retry && current.status === 'failed')) return
  function update(status: SceneLoad['status'], percent: number) {
    sceneLoads.setState({ [scene]: { status, percent } })
  }
  async function prepare() {
    const files = sceneFiles[scene]
    update('loading', 0)
    // Share in-flight and completed files between a prefetch, scene entry and retries.
    for (let i = 0; i < files.length; i += 6) {
      const batch = files.slice(i, i + 6)
      await Promise.all(batch.map(download))
      update('loading', Math.floor(100 * (i + batch.length) / files.length))
    }
    prepareSoundEffects()
    if (scene === 'battle') await preloadCreditsMusic()
    update('ready', 100)
  }
  void prepare().catch(error => {
    console.warn(`Could not prepare ${scene} media`, error)
    update('failed', 0)
  })
}
