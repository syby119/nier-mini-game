type SignedMessage = { name: string, content: string, region?: string }

export function chooseDeathMessages<T extends SignedMessage>(online: readonly T[], recorded: readonly T[], count: number) {
  const chosen: T[] = []
  const seen = new Set<string>()
  for (const pool of [online, recorded]) {
    if (chosen.length >= count) break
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
  }
  return chosen
}
