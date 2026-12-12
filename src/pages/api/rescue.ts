import { loseRescuePilot, ownSaveIds, releaseRescuePilots, reserveRescuePilots } from '@/server/rescueSaves'
import type { NextApiRequest, NextApiResponse } from 'next'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end()
  const { action, flightId, supportId } = req.body ?? {}
  if (typeof flightId !== 'string' || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(flightId)) return res.status(400).end()
  res.setHeader('Cache-Control', 'no-store')
  if (action === 'reserve') return res.json(await reserveRescuePilots(flightId, ownSaveIds(req.cookies)))
  if (action === 'release') {
    await releaseRescuePilots(flightId)
    return res.status(204).end()
  }
  if (action !== 'loss' || typeof supportId !== 'string' || !/^[a-f0-9]{32}$/.test(supportId)) return res.status(400).end()
  const name = await loseRescuePilot(flightId, supportId)
  return name ? res.json({ name }) : res.status(404).end()
}
