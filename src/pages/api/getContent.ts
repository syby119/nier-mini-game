import { listSupportMessages } from '@/server/playerSaves'
import type { NextApiRequest, NextApiResponse } from 'next'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).end()
  const data = await listSupportMessages()
  return res.status(200).json({ data })
}
