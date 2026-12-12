import { createContext, useContext, useMemo, type CSSProperties, type ReactNode } from 'react'
import useMedia from 'react-use/lib/useMedia'
import useWindowSize from 'react-use/lib/useWindowSize'

const Display = createContext({ touchScreen: false, scale: 1 })
export const useGameDisplay = () => useContext(Display)

export default function GameDisplay({ children }: { children: ReactNode }) {
  const touchScreen = useMedia('(pointer: coarse)', false)
  const { width, height } = useWindowSize()
  // Use the layout viewport in CSS pixels. Device pixel ratio only controls render resolution.
  const scale = touchScreen ? Math.min(1.6, Math.max(1, 640 / Math.min(width, height))) : 1
  const display = useMemo(() => ({ touchScreen, scale }), [touchScreen, scale])
  return <Display.Provider value={display}>
    <main style={{ '--game-display-scale': scale } as CSSProperties}>{children}</main>
  </Display.Provider>
}
