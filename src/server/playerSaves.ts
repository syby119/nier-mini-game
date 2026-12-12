import { isSupportMessageText } from '@/features/community/supportMessageText'
import { getCloudflareContext } from '@opennextjs/cloudflare'
import { createHash } from 'node:crypto'

export interface RunStats {
  playerTime: number
  deathCount: number
  retryCount: number
  enemiesDefeated?: number
  shootCount: number
  shootHitCount: number
  onHitCount: number
  supportSavesLost?: number
}

interface MessageRow {
  name: string
  content: string
  region: string
}

async function database() {
  const { env } = await getCloudflareContext({ async: true })
  return env.DB
}

// The original cookie identifies legacy saves. Each newer browser profile has its own credential.
export function saveCookieName(profileId: unknown): string | null {
  if (profileId === undefined || profileId === 'legacy') return 'id'
  if (typeof profileId !== 'string' || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(profileId)) return null
  return 'nier-slot-' + profileId
}

export async function listRankings(ownId?: string) {
  const db = await database()
  const { results } = await db.prepare(`
    SELECT name, score, content, region FROM player_saves
    WHERE enabled = 1 AND id IS NOT ? ORDER BY score DESC, id
  `).bind(ownId ?? null).all<MessageRow & { score: number }>()
  return results
}

export async function listSupportMessages() {
  const db = await database()
  const { results } = await db.prepare(`
    SELECT name, content, region, NULL AS language, NULL AS translation
    FROM player_saves WHERE content <> '' AND trim(name) <> ''
    UNION ALL
    SELECT name, content, region, language, translation FROM support_message_catalog
    WHERE source_kind = 'gameplay'
    UNION ALL
    SELECT name, content, region, language, translation FROM (
      SELECT name, content, region, language, translation FROM support_message_catalog
      WHERE source_kind = 'composed' ORDER BY random() LIMIT 13
    )
  `).all<MessageRow>()
  return results.filter(row => isSupportMessageText(row.content))
}

export async function listDonors(ownIds: string[]) {
  const db = await database()
  const { results } = await db.prepare(`
    SELECT name FROM player_saves
    WHERE enabled = 0 AND id NOT IN (SELECT value FROM json_each(?))
  `).bind(JSON.stringify(ownIds)).all<{ name: string }>()
  return results
}

export async function saveScore(id: string, name: string, score: number): Promise<string> {
  const db = await database()
  const upsert = db.prepare(`
    INSERT INTO player_saves (id, name, score, created_at, updated_at) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET name = excluded.name, score = excluded.score, updated_at = excluded.updated_at
    WHERE player_saves.enabled = 1
    RETURNING id
  `)
  const now = new Date().toISOString()
  let credential = id
  while (true) {
    const row = await upsert.bind(credential, name, score, now, now).first<{ id: string }>()
    if (row) return row.id
    // The old save was donated. Concurrent retries with the same cookie must share the new save.
    credential = createHash('sha256').update('nier:after-donation:' + credential).digest('hex')
  }
}

export async function saveMessage(id: string, content: string, region: string) {
  const db = await database()
  const { meta } = await db.prepare(`
    UPDATE player_saves SET content = ?, region = ?, updated_at = ? WHERE id = ? AND enabled = 1
  `).bind(content, region, new Date().toISOString(), id).run()
  return meta.changes > 0
}

export async function donateSave(id: string, stats?: RunStats) {
  const db = await database()
  const [, saved] = await db.batch<{ name: string }>([
    db.prepare(`
      UPDATE player_saves SET enabled = 0, stats_json = COALESCE(?, stats_json), updated_at = ?
      WHERE id = ? AND enabled = 1
    `).bind(stats ? JSON.stringify(stats) : null, new Date().toISOString(), id),
    db.prepare('SELECT name FROM player_saves WHERE id = ? AND enabled = 0').bind(id),
  ])
  const row = saved.results[0]
  return row ? row.name || 'PLAYER' : null
}
