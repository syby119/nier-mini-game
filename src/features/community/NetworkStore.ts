import { create } from 'zustand'
import { subscribeWithSelector } from 'zustand/middleware'
import { isSupportMessageText } from './supportMessageText'

export interface SupportMessage {
  name: string
  content: string
  region?: string
}

interface OnlineResult { name: string; score: number }

interface NetworkStore {
  onlineData: OnlineResult[]
  isConnectedToNetwork: boolean
  supportMessages: SupportMessage[]
  fetchOnlineData: () => Promise<void>
}

async function readList<T>(url: string, options?: RequestInit): Promise<T[]> {
  const response = await fetch(url, options)
  if (!response.ok) throw new Error('Failed to load ' + url)
  const { data } = await response.json()
  if (!Array.isArray(data)) throw new Error('Expected a list from ' + url)
  return data
}

export const useNetworkStore = create<NetworkStore>()(
  subscribeWithSelector((set) => {
    let loading = false
    return {
      onlineData: [],
      isConnectedToNetwork: false,
      supportMessages: [],
      fetchOnlineData: async () => {
        if (loading) return
        loading = true
        try {
          const [scores, messages] = await Promise.allSettled([
            readList<OnlineResult>('/api/getOnlineResult'),
            readList<SupportMessage>('/api/getContent'),
          ])
          if (scores.status === 'fulfilled') set({ onlineData: scores.value })
          if (messages.status === 'fulfilled') {
            set({ supportMessages: messages.value.filter(row => isSupportMessageText(row?.content)) })
          }
          set({ isConnectedToNetwork: scores.status === 'fulfilled' && messages.status === 'fulfilled' })
        } finally {
          loading = false
        }
      },
    }
  })
)
