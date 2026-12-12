import Game from '@/game/Game'
import GameViewport from '@/game/GameViewport'

export default async function Home({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  if ((await searchParams).view === 'game') return <Game />
  return <GameViewport />
}
