import { enemyProjectileEvents } from '@/features/combat/projectiles/projectileEvents'
import PubSub from 'pubsub-js'
import { create } from 'zustand'
import { subscribeWithSelector } from 'zustand/middleware'

interface ISystemInfo {
  currentPhase: string
}

// 初始值
const initSystemInfoValue: ISystemInfo = {
  currentPhase: '',
}

interface SystemInfoContextType {
  systemInfo: ISystemInfo
  initRes: boolean
  doneInitRes: () => void
  gameStarted: boolean
  resetSystemInfo: () => void
  setCurrentPhase: (newPhase: string) => void
  setGameStarted: (started: boolean) => void
  postEffects: boolean
  setPostEffects: (value: boolean) => void
}

const systemInfoStore = create<SystemInfoContextType>()(
  subscribeWithSelector(set => ({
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
    setCurrentPhase: currentPhase => set({ systemInfo: { currentPhase } }),
    setGameStarted: (started) => set({ gameStarted: started }),
    postEffects: true,
    setPostEffects: postEffects => set({ postEffects }),
  }))
)

export default systemInfoStore
