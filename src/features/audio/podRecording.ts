import { mediaUrl } from '@/shared/media'

export const podVoiceGain = 2.25

export function podRecordingPath(file: string) {
  return '/nier/sound/dialogue/ja/' + file
}

export function podRecordingUrl(file: string) {
  return mediaUrl(podRecordingPath(file))
}
