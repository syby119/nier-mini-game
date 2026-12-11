import { listDonors } from '@/server/playerSaves'
import type { NextApiRequest, NextApiResponse } from 'next'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).end()
  const ownIds = Object.entries(req.cookies).flatMap(([key, id]) =>
    id && (key === 'id' || key.startsWith('nier-slot-')) ? [id] : [])
  const data = await listDonors(ownIds)
  return res.status(200).json({ data })
}
