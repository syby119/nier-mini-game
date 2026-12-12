import { RescueFlight } from '@/features/rescue/RescueFlight'
import { scoreAfterHits } from '@/features/saves/profileSaves'
import type { EndingSave } from '@/features/saves/saveTypes'
import systemInfoStore from '@/game/state/SystemInfoStore'
import PubSub from 'pubsub-js'
import { create } from 'zustand'
import { subscribeWithSelector } from 'zustand/middleware' // 如果需要订阅特定状态变化

interface PlayerInfo {
  playerHealth: number
  needOtherPlayerHelp: boolean
  rescueFlight?: RescueFlight
}

type ActiveRun = EndingSave & { score: number, supportSavesLost: number }

interface PlayerStore {
  playerInfo: PlayerInfo
  playerShareInfo: ActiveRun
  setPlayerHealth: (newHealth: number) => void
  resetPlayerInfo: () => void
  resetPlayerShareInfo: () => void
  updatePlayerInfo: (updates: Partial<PlayerInfo>) => void
  setPlayerToDeath: () => void
  addCombatStats: (delta: Partial<Record<CombatCounter, number>>) => void
  respawnPlayer: () => void
  setPlayerShareInfo: (newShareInfo: Partial<Omit<ActiveRun, CombatCounter | 'score'>>) => void
}

type CombatCounter = 'points' | 'enemiesDefeated' | 'shootCount' | 'shootHitCount' | 'onHitCount' | 'supportSavesLost'

export const playerMaxHealth = 3

const initValue: PlayerInfo = {
  playerHealth: playerMaxHealth,
  needOtherPlayerHelp: false,
}

const initShareValue: ActiveRun = {
  name: 'player',
  content: '',
  region: '',
  points: 0,
  score: 0,
  enemiesDefeated: 0,
  playerTime: 0,
  deathCount: 0,
  shootCount: 0,
  shootHitCount: 0,
  onHitCount: 0,
  supportSavesLost: 0,
  retryCount: 0,
}

const usePlayerStore = create<PlayerStore>()(
  subscribeWithSelector((set, get) => ({
    playerInfo: initValue,
    playerShareInfo: initShareValue,

    setPlayerHealth: (newHealth: number) => {
      set((state) => ({
        playerInfo: { ...state.playerInfo, playerHealth: newHealth },
      }))
    },

    resetPlayerInfo: () => {
      void get().playerInfo.rescueFlight?.close()
      set(() => ({ playerInfo: initValue }))
      PubSub.publish('resetPlayerModel')
      PubSub.publish('resetPlayerPosition')
      PubSub.publish('setDisablePlayerMove', false)
    },

    resetPlayerShareInfo: () => {
      set(() => ({ playerShareInfo: initShareValue }))
    },

    updatePlayerInfo: (updates: Partial<PlayerInfo>) => {
      const current = get().playerInfo
      const next = { ...current, ...updates }
      if (!next.needOtherPlayerHelp) next.rescueFlight = undefined
      else if (!next.rescueFlight) {
        next.rescueFlight = new RescueFlight()
        void next.rescueFlight.refresh()
      }
      if (current.rescueFlight !== next.rescueFlight) void current.rescueFlight?.close()
      set({ playerInfo: next })
    },

    setPlayerToDeath: () => {
      const currentDeathCount = get().playerShareInfo.deathCount
      set((state) => ({
        playerInfo: {
          ...state.playerInfo,
          playerHealth: 0,
        },
        playerShareInfo: {
          ...state.playerShareInfo,
          deathCount: currentDeathCount + 1,
        },
      }))
    },

    respawnPlayer: () => {
      PubSub.publish('resetPlayerModel')
      PubSub.publish('resetPlayerPosition')
      PubSub.publish('setDisablePlayerMove', false)
      PubSub.publish('setPlayerVisibleModel', true)
      set((state) => ({
        playerInfo: { ...state.playerInfo, playerHealth: playerMaxHealth },
      }))
    },

    addCombatStats: (delta) => {
      const system = systemInfoStore.getState()
      if (!system.gameStarted || system.systemInfo.currentPhase === 'end') return
      set(state => {
        const stats = { ...state.playerShareInfo }
        for (const key of Object.keys(delta) as CombatCounter[]) stats[key] += delta[key]!
        stats.score = scoreAfterHits(stats.score + (delta.points ?? 0), delta.onHitCount, delta.supportSavesLost)
        return { playerShareInfo: stats }
      })
    },

    setPlayerShareInfo: (newShareInfo) => {
      set((state) => ({
        playerShareInfo: { ...state.playerShareInfo, ...newShareInfo },
      }))
    }
  }))
)

export default usePlayerStore
