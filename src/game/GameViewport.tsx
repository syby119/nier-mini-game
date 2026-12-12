'use client'

import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import styles from './GameViewport.module.css'

const Game = lazy(() => import('./Game'))

async function preferNativeLandscape() {
  const orientation = screen.orientation as (ScreenOrientation & { lock?: (mode: 'landscape') => Promise<void> }) | undefined
  try { await orientation?.lock?.('landscape') }
  catch { /* Ordinary browser tabs can require fullscreen for a native lock. */ }
}

function MobileViewport() {
  const viewport = useRef<HTMLElement>(null)

  useEffect(() => {
    const visual = window.visualViewport
    const element = viewport.current
    if (!visual || !element) return
    // Keep the name field and its confirmation button above the on-screen keyboard.
    const fit = () => {
      if (visual.scale === 1) element.style.setProperty('--visible-height', visual.height + 'px')
    }
    fit()
    visual.addEventListener('resize', fit)
    return () => visual.removeEventListener('resize', fit)
  }, [])

  return <main ref={viewport} className={styles.viewport}>
    <iframe title="NieR:Automata [E]" className={styles.game} src="?view=game"
      onLoad={event => event.currentTarget.contentDocument?.addEventListener('click', preferNativeLandscape, { once: true, capture: true })} />
  </main>
}

export default function GameViewport() {
  const [touchScreen, setTouchScreen] = useState<boolean | null>(null)
  // Keep the chosen game document mounted through rotations and input-device changes.
  useEffect(() => { setTouchScreen(window.matchMedia('(pointer: coarse)').matches) }, [])
  if (touchScreen === null) return null
  if (touchScreen) return <MobileViewport />
  return <Suspense fallback={null}><Game /></Suspense>
}
