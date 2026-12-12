import type { SupportMessage } from '@/features/community/supportMessageText'

export function chooseDeathMessages(pool: readonly SupportMessage[], count: number) {
  const chosen: SupportMessage[] = []
  const seen = new Set<string>()
  const remaining = [...pool]
  while (remaining.length && chosen.length < count) {
    const index = Math.floor(Math.random() * remaining.length)
    const message = remaining[index]
    remaining[index] = remaining[remaining.length - 1]
    remaining.pop()

    if (!message.name?.trim()) continue
    const key = JSON.stringify([message.name, message.content, message.region || ''])
    if (seen.has(key)) continue
    seen.add(key)
    chosen.push(message)
  }
  return chosen
}
