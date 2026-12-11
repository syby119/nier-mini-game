import { listRankings, saveCookieName } from '@/server/playerSaves'
import type { NextApiRequest, NextApiResponse } from 'next'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).end()
  const cookie = saveCookieName(req.query.profileId)
  if (!cookie) return res.status(400).end()
  const data = await listRankings(req.cookies[cookie])
  return res.status(200).json({ data })
}
