import { listDonors, ownSaveIds } from '@/server/rescueSaves'
import type { NextApiRequest, NextApiResponse } from 'next'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).end()
  res.setHeader('Cache-Control', 'no-store')
  const data = await listDonors(ownSaveIds(req.cookies))
  return res.status(200).json({ data })
}
