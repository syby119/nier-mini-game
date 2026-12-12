import { create } from 'zustand'
import { subscribeWithSelector } from 'zustand/middleware'

interface GamePauseState {
  isPaused: boolean
  setPaused: (paused: boolean) => void
  togglePause: () => void
}

const useGamePauseStore = create<GamePauseState>()(
  subscribeWithSelector((set) => ({
    isPaused: false,
    setPaused: isPaused => set({ isPaused }),
    togglePause: () => set((state) => ({ isPaused: !state.isPaused })),
  }))
)

export default useGamePauseStore
