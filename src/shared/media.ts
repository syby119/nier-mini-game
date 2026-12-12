const sources = new Map<string, string>()

export const coverAssets = {
  flower: '/images/nier_flower_field_4K.png',
  lettering: '/images/nier-title-lettering.svg',
  gear: '/images/nier-title-gear.svg',
  glitch: '/images/nier-title-glitch.svg',
}

export const musicFiles = {
  cover: '/nier/sound/music/city-ruins-quiet.mp3',
  prologue: '/nier/sound/music/vague-hope-cold-rain.m4a',
  battle: '/nier/sound/music/ending-e-credits.mp3',
  choir: '/nier/sound/music/ending-e-choir-layer.ogg',
}

export const battleAssets = {
  ship: '/nier/player.glb',
  hitTexture: '/nier/texture/—Pngtree—thunder png free vector art_8133602.png',
  font: '/nier/fonts/Manrope-Light.ttf',
}

// Keep compressed files for the page's lifetime. Players can seek without another
// network request, and Web Audio only decodes the score currently needed.
export function mediaUrl(path: string) {
  return sources.get(path) ?? path
}

export async function cacheMediaFile(path: string) {
  const response = await fetch(path)
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`)
  const source = URL.createObjectURL(await response.blob())
  const previous = sources.get(path)
  if (previous) URL.revokeObjectURL(previous)
  sources.set(path, source)
  return source
}
