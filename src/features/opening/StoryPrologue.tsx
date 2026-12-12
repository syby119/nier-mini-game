import { useMenuGamepad } from '@/shared/input/useMenuGamepad'
import GameDialog from '@/shared/ui/GameDialog'
import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import useMedia from 'react-use/lib/useMedia'
import OpeningSkipButton from './OpeningSkipButton'
import styles from './StoryPrologue.module.css'

const pages = [
  { id: 'war', lines: ['invasion', 'counterattack', 'deployment'] },
  { id: 'truth', lines: ['lie', 'extinction', 'council', 'disposal'] },
  { id: 'tower', lines: ['loss', 'duel', 'sacrifice'] },
] as const

export default function StoryPrologue({ onFinish }: { onFinish: () => void }) {
  const t = useTranslations('prologue')
  const [page, setPage] = useState(0)
  const { id, lines } = pages[page]
  const [line, setLine] = useState(0)
  const [visible, setVisible] = useState(0)
  const leaving = useRef(false)
  const sheet = useRef<HTMLDivElement>(null)
  const copy = useRef<HTMLDivElement>(null)
  const tail = useRef<HTMLSpanElement>(null)
  const skip = useRef<HTMLButtonElement>(null)
  const reducedMotion = useMedia('(prefers-reduced-motion: reduce)', false)
  const text = t(lines[line])
  const complete = reducedMotion || visible >= text.length

  useEffect(() => {
    if (complete) return
    const start = performance.now()
    const timer = window.setInterval(() => {
      setVisible(Math.min(text.length, Math.floor((performance.now() - start) * 12 / 1000)))
    }, 1000 / 12)
    return () => window.clearInterval(timer)
  }, [complete, text])

  useEffect(() => {
    // On small screens, follow newly wrapped lines above the skip control.
    const observer = new ResizeObserver(() => {
      const viewport = sheet.current
      if (viewport && viewport.scrollHeight > viewport.clientHeight) tail.current?.scrollIntoView({ block: 'nearest' })
    })
    observer.observe(copy.current!)
    return () => observer.disconnect()
  }, [])

  function finish() {
    if (leaving.current) return
    leaving.current = true
    onFinish()
  }
  function advance() {
    if (!complete) { setVisible(text.length); return }
    if (line + 1 < lines.length) setLine(line + 1)
    else if (page + 1 < pages.length) {
      setPage(page + 1)
      setLine(0)
      sheet.current?.scrollTo(0, 0)
    } else { finish(); return }
    setVisible(0)
  }
  function confirm() {
    if (document.activeElement === skip.current) finish()
    else advance()
  }
  function keyDown(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return
    if (!['Enter', 'NumpadEnter', 'Space', 'Escape'].includes(event.code)) return
    event.preventDefault()
    event.stopPropagation()
    if (event.repeat) return
    if (event.code === 'Escape') finish()
    else confirm()
  }
  useMenuGamepad(true, command => {
    if (command === 'back') finish()
    else if (command === 'confirm') confirm()
  })

  return <GameDialog className={styles.prologue} data-opening="prologue" aria-label={t('title')} onKeyDown={keyDown}>
    <div ref={sheet} className={styles.sheet} data-page={id}>
      <div className={styles.page}>
        <button type="button" className={styles.advance} aria-label={t('advance')}
          aria-describedby="prologue-line" aria-keyshortcuts="Enter Space" onClick={advance} />
        <div ref={copy} className={styles.text} aria-hidden="true">
          {lines.slice(0, line + 1).map((key, index) =>
            <p key={key}>{index < line ? t(key) : complete ? text : text.slice(0, visible)}
              {index === line && <span ref={tail} className={complete ? styles.marker : styles.cursor} />}
            </p>)}
        </div>
        <div id="prologue-line" className="sr-only" role="status" aria-atomic="true">{text}</div>
      </div>
      <OpeningSkipButton ref={skip} label={t('skip')} onClick={finish} />
    </div>
  </GameDialog>
}
