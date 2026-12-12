import { database } from './playerSaves'

export function ownSaveIds(cookies: Partial<Record<string, string>>) {
  return Object.entries(cookies).flatMap(([key, id]) =>
    id && (key === 'id' || key.startsWith('nier-slot-')) ? [id] : [])
}

// Both the public list and the actual draw exclude spent saves and active reservations.
const availableDonors = `
  FROM save_donations d JOIN player_saves p ON p.id = d.source_id
  WHERE d.support_id IS NOT NULL AND d.lost_at IS NULL AND trim(p.name) <> ''
    AND (d.reserved_until IS NULL OR d.reserved_until <= unixepoch())
    AND d.source_id NOT IN (SELECT value FROM json_each(?))
`

export async function listDonors(ownIds: string[]) {
  const db = await database()
  const { results } = await db.prepare(`
    WITH donors AS (SELECT DISTINCT trim(p.name) AS name ${availableDonors})
    SELECT name FROM (
      SELECT name FROM donors UNION ALL
      SELECT name FROM recorded_rescue_pilots WHERE NOT EXISTS (SELECT 1 FROM donors)
    ) ORDER BY random() LIMIT 64
  `).bind(JSON.stringify(ownIds)).all<{ name: string }>()
  return results
}

const reservationSeconds = 180
const formationSize = 6

export async function reserveRescuePilots(flightId: string, ownIds: string[]) {
  const db = await database()
  const [, , pilots, recorded] = await db.batch<{ id: string, name: string }>([
    db.prepare(`
      UPDATE save_donations SET reserved_until = unixepoch() + ?
      WHERE flight_id = ? AND lost_at IS NULL
    `).bind(reservationSeconds, flightId),
    db.prepare(`
      UPDATE save_donations SET flight_id = ?, reserved_until = unixepoch() + ?
      WHERE support_id IN (
        SELECT d.support_id ${availableDonors} ORDER BY random()
        LIMIT max(0, ? - (SELECT count(*) FROM save_donations WHERE flight_id = ? AND lost_at IS NULL))
      )
    `).bind(flightId, reservationSeconds, JSON.stringify(ownIds), formationSize, flightId),
    db.prepare(`
      SELECT d.support_id AS id, trim(p.name) AS name FROM save_donations d
      JOIN player_saves p ON p.id = d.source_id
      WHERE d.flight_id = ? AND d.lost_at IS NULL ORDER BY random()
    `).bind(flightId),
    db.prepare('SELECT name FROM recorded_rescue_pilots ORDER BY random()'),
  ])
  return { pilots: pilots.results, recorded: recorded.results.map(row => row.name) }
}

export async function loseRescuePilot(flightId: string, supportId: string) {
  const db = await database()
  const [, receipt] = await db.batch<{ name: string }>([
    db.prepare(`
      UPDATE save_donations SET lost_at = unixepoch(), reserved_until = NULL
      WHERE support_id = ? AND flight_id = ? AND lost_at IS NULL
    `).bind(supportId, flightId),
    db.prepare(`
      SELECT p.name FROM save_donations d JOIN player_saves p ON p.id = d.source_id
      WHERE d.support_id = ? AND d.flight_id = ? AND d.lost_at IS NOT NULL
    `).bind(supportId, flightId),
  ])
  return receipt.results[0]?.name ?? null
}

export async function releaseRescuePilots(flightId: string) {
  const db = await database()
  await db.prepare(`
    UPDATE save_donations SET flight_id = NULL, reserved_until = NULL WHERE flight_id = ? AND lost_at IS NULL
  `).bind(flightId).run()
}
