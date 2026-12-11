import { gameplaySupportMessages } from '@/features/community/gameplaySupportMessages'
import { useNetworkStore } from '@/features/community/NetworkStore'
import styles from '@/shared/ui/GameDialogue.module.css'
import { CSSProperties, useState } from 'react'
import { chooseDeathMessages } from './chooseDeathMessages'

// Each new group joins the older, fainter messages at a different depth.
// Coordinates are percentages of the full frame, sizes are pixels at 640 × 360.
const placements = [
  { x: 43, y: 42, size: 5.8, opacity: .27 },
  { x: 36, y: 62, size: 8.2, opacity: .81 },
  { x: 96, y: 37, size: 6.5, opacity: .44 },
  { x: 93, y: 21, size: 7.2, opacity: .52 },
  { x: 39, y: 60, size: 9.1, opacity: .86 },
  { x: 97, y: 48, size: 6.1, opacity: .48 },
  { x: 26, y: 71, size: 7.5, opacity: .75 },
  { x: 29, y: 80, size: 7.4, opacity: .6 },
  { x: 70, y: 32, size: 8, opacity: .79 },
  { x: 27, y: 20, size: 7, opacity: .73 },
  { x: 18, y: 67, size: 6.1, opacity: .57 },
  { x: 61, y: 12, size: 8, opacity: .66 },
  { x: 96, y: 58, size: 7.8, opacity: .7 },
]
const distantMessage = { x: 31, y: 24, size: 5.8, opacity: .27 }

export default function DeathMessages({ deathCount, visible }: { deathCount: number, visible: boolean }) {
  const count = Math.min(1 + (deathCount - 2) * 3, placements.length)
  const [messages] = useState(() => chooseDeathMessages(useNetworkStore.getState().supportMessages, gameplaySupportMessages, count))
  return (
    <div className={styles.messages} data-visible={visible} aria-hidden="true">
      {messages.map((message, index) => {
        // The new bilingual line occupies the foreground on the fourth death.
        const { x, y, size, opacity } = index === 1 && deathCount >= 4 ? distantMessage : placements[index]
        const text = [message.name, '“' + message.content + '”', message.region].filter(Boolean).join('  ')
        const translation = 'translation' in message ? message.translation : undefined
        const style = {
          left: x + '%', top: y + '%', fontSize: 'calc(' + size + ' * var(--unit))', opacity,
          filter: size < 7 ? 'blur(calc(.28 * var(--unit)))' : undefined,
          '--delay': (.8 + (index % 5) * .46) + 's',
          '--reveal': Math.min(5.5, Array.from(text).length * .045) + 's',
          '--letters': Math.max(1, Array.from(text).length),
        } as CSSProperties
        return (
          <p key={index + text} className={styles.message} style={style}>
            <span>{text}{typeof translation === 'string' && <small>{translation}</small>}</span>
          </p>
        )
      })}
    </div>
  )
}
