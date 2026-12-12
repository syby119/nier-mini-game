import { enemyProjectileEvents } from '@/features/combat/projectiles/projectileEvents'
import PubSub from 'pubsub-js'
import { create } from 'zustand'
import { subscribeWithSelector } from 'zustand/middleware'

interface ISystemInfo {
  mainOverlayShowed: boolean
  titleScreenShowed: boolean
  currentPhase: string
}

// 初始值
const initSystemInfoValue: ISystemInfo = {
  mainOverlayShowed: false,
  titleScreenShowed: false,
  currentPhase: '',
}

interface SystemInfoContextType {
  systemInfo: ISystemInfo
  initRes: boolean
  doneInitRes: () => void
  gameStarted: boolean
  resetSystemInfo: () => void
  setCurrentPhase: (newPhase: string) => void
  setTitleScreenShowed: (showed: boolean) => void
  setGameStarted: (started: boolean) => void
  updateSystemInfo: (updates: Partial<ISystemInfo>) => void
  postEffects: boolean
  setPostEffects: (value: boolean) => void
}

const systemInfoStore = create<SystemInfoContextType>()(
  subscribeWithSelector((set, get) => ({
    initRes: false,
    doneInitRes: () => set({ initRes: true }),
    gameStarted: false,
    systemInfo: initSystemInfoValue,
    resetSystemInfo: () => {
      set({ systemInfo: { ...initSystemInfoValue } })
      PubSub.publish('resetPlayerPosition')
      PubSub.publish('resetEnemiesData')
      PubSub.publish('resetPlayerProjectiles')
      PubSub.publish(enemyProjectileEvents.normal.reset)
      PubSub.publish(enemyProjectileEvents.unbroken.reset)
      PubSub.publish('updateSceneEffectCount', 0)
    },
    setCurrentPhase: (newPhase) =>
      set((state) => ({
        systemInfo: { ...state.systemInfo, currentPhase: newPhase },
      })),
    setTitleScreenShowed: (showed) =>
      set((state) => ({
        systemInfo: { ...state.systemInfo, titleScreenShowed: showed },
      })),
    setGameStarted: (started) => set({ gameStarted: started }),
    updateSystemInfo: (updates) =>
      set((state) => ({
        systemInfo: { ...state.systemInfo, ...updates },
      })),
    postEffects: true,
    setPostEffects: (value) =>
      set((state) => ({
        postEffects: value,
      })),
  }))
)

export default systemInfoStore
