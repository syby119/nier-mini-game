export interface EndingSave {
  profileId?: string
  enemiesDefeated: number
  name: string
  content: string
  region: string
  points: number
  playerTime: number
  deathCount: number
  shootCount: number
  shootHitCount: number
  onHitCount: number
  // Older saves only have onHitCount, which may already include support losses.
  supportSavesLost?: number
  retryCount: number
}
