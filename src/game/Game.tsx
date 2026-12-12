'use client'
import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { useSceneLoad } from './gameMedia'
import GameOverlays from './GameOverlays'
import GameDisplay from './GameDisplay'

const GameCanvas = lazy(() => import('./GameCanvas'))

export default function Game() {
  const battle = useSceneLoad('battle')
  const [battleCanvasReady, setBattleCanvasReady] = useState(false)
  const onBattleReady = useCallback(() => setBattleCanvasReady(true), [])
  useEffect(() => {
    // The ping initializes the anonymous player cookie. Offline play can still start.
    void fetch('/api/ping').catch(() => { })
  }, [])

  return (
    <GameDisplay>
      <div className="fixed top-0 left-0 w-full h-full">
        {battle?.status === 'ready' && <Suspense fallback={null}>
          <GameCanvas onReady={onBattleReady} />
        </Suspense>}
        <GameOverlays battleCanvasReady={battleCanvasReady} />
      </div>
    </GameDisplay>
  )
}
