import { selectPodLanguage } from '@/features/audio/podLanguage'
import Game from '@/game/Game'
import { getCloudflareContext } from '@opennextjs/cloudflare'
import { headers } from 'next/headers'

export default async function Home({ searchParams }: { searchParams: Promise<{ voice?: string | string[] }> }) {
  const [request, query, { cf }] = await Promise.all([headers(), searchParams, getCloudflareContext({ async: true })])
  const country = request.get('cf-ipcountry') ?? cf?.country ?? null
  const voiceLanguage = selectPodLanguage(query.voice, country, request.get('accept-language'))
  return <Game voiceLanguage={voiceLanguage} />
}
