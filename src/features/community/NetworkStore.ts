import { create } from 'zustand'
import { subscribeWithSelector } from 'zustand/middleware'
import type { SupportMessage } from './supportMessageText'

interface NetworkStore {
  isConnectedToNetwork: boolean
  supportMessages: SupportMessage[]
  fetchOnlineData: () => Promise<void>
}

export const useNetworkStore = create<NetworkStore>()(
  subscribeWithSelector((set) => {
    let loading = false
    return {
      isConnectedToNetwork: false,
      supportMessages: [],
      fetchOnlineData: async () => {
        if (loading) return
        loading = true
        try {
          const response = await fetch('/api/getContent')
          if (!response.ok) throw new Error('Could not load support messages')
          const { data } = await response.json()
          if (!Array.isArray(data)) throw new Error('Expected a list of support messages')
          set({ supportMessages: data, isConnectedToNetwork: true })
        } catch {
          set({ isConnectedToNetwork: false })
        } finally {
          loading = false
        }
      },
    }
  })
)
