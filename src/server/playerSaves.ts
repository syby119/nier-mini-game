import { isSupportMessageText, type SupportMessage } from '@/features/community/supportMessageText'
import { getCloudflareContext } from '@opennextjs/cloudflare'
import { originalMessageLanguage } from './messageLanguage.mjs'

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

export async function database() {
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
    WHERE score > 0 AND (enabled = 0 OR id IS NOT ?) ORDER BY score DESC, id
  `).bind(ownId ?? null).all<MessageRow & { score: number }>()
  return results
}

export async function listSupportMessages() {
  const db = await database()
  const { results } = await db.prepare(`
    SELECT name, content, region, content_language AS language,
           CASE WHEN lower(content_language) = 'zh' OR lower(content_language) LIKE 'zh-%' OR content_language = 'zxx'
                THEN NULL ELSE content_zh END AS translation
    FROM player_saves WHERE content <> '' AND trim(name) <> '' AND (
      lower(content_language) = 'zh' OR lower(content_language) LIKE 'zh-%' OR content_language = 'zxx'
      OR trim(coalesce(content_zh, '')) <> ''
    )
    UNION ALL
    SELECT name, content, region, language, translation FROM support_message_catalog
    WHERE source_kind = 'gameplay'
    UNION ALL
    SELECT name, content, region, language, translation FROM (
      SELECT name, content, region, language, translation FROM support_message_catalog
      WHERE source_kind = 'composed' ORDER BY random() LIMIT 13
    )
  `).all<SupportMessage>()
  return results.filter(row => isSupportMessageText(row.content))
}

export async function saveScore(id: string, name: string, score: number) {
  const db = await database()
  const now = new Date().toISOString()
  const row = await db.prepare(`
    INSERT INTO player_saves (id, name, score, created_at, updated_at) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET name = excluded.name, score = excluded.score, updated_at = excluded.updated_at
    WHERE player_saves.enabled = 1
    RETURNING id
  `).bind(id, name, score, now, now).first<{ id: string }>()
  return row?.id ?? null
}

export async function saveMessage(id: string, content: string, region: string) {
  const db = await database()
  const { meta } = await db.prepare(`
    UPDATE player_saves SET content = ?1, region = ?2, updated_at = ?4,
      content_language = CASE WHEN content = ?1 THEN coalesce(content_language, ?3) ELSE ?3 END,
      content_zh = CASE WHEN content = ?1 THEN content_zh END
    WHERE id = ?5 AND enabled = 1
  `).bind(content, region, originalMessageLanguage(content), new Date().toISOString(), id).run()
  return meta.changes > 0
}

export async function donateSave(id: string, stats?: RunStats) {
  const db = await database()
  const [, saved] = await db.batch<{ name: string }>([
    db.prepare(`
      UPDATE player_saves SET enabled = 0, stats_json = COALESCE(?, stats_json), updated_at = ?
      WHERE id = ? AND enabled = 1
    `).bind(stats ? JSON.stringify(stats) : null, new Date().toISOString(), id),
    db.prepare(`
      SELECT COALESCE(p.name, 'PLAYER') AS name FROM save_donations d
      LEFT JOIN player_saves p ON p.id = d.source_id WHERE d.source_id = ?
    `).bind(id),
  ])
  const row = saved.results[0]
  return row ? row.name || 'PLAYER' : null
}
