import { type CSSProperties, type ReactNode, type RefObject, useLayoutEffect, useRef } from 'react'
import { fieldWidth } from './creditDistortion'
import { createCreditRenderer } from './creditRenderer'
import styles from './OpeningCredits.module.css'

export type CreditMotion = 'roll' | 'hold' | 'rewind'

// The recording's first credit enters at 6.67s and the first torn strokes appear at 42.08s.
const onsetFromFirstCredit = 35410

type Props = {
  children: ReactNode
  motion: CreditMotion
  strip: RefObject<HTMLDivElement | null>
  travel: RefObject<Animation | null>
  rollDelay: number
}

export default function CreditInterference({ children, motion, strip, travel, rollDelay }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const renderer = useRef<ReturnType<typeof createCreditRenderer> | null>(null)
  const onset = useRef<number | null>(null)

  useLayoutEffect(() => () => {
    renderer.current?.dispose()
    renderer.current = null
  }, [])

  useLayoutEffect(() => {
    const layer = canvas.current!
    const field = layer.parentElement!
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const now = performance.now()
    onset.current ??= now + rollDelay + onsetFromFirstCredit
    // Players can reach the data check earlier by advancing the Pod reports.
    if (motion === 'hold') onset.current = Math.min(onset.current, now)
    const start = onset.current
    let timer = 0
    let animation = 0
    let last = -1
    function draw(time: number) {
      if (motion === 'rewind' && Number(travel.current?.currentTime) <= rollDelay) {
        field.removeAttribute('data-disturbed')
        return
      }
      const frame = Math.floor((time - start) * 30 / 1000)
      if (frame >= 0 && frame !== last) {
        if (!renderer.current) {
          try { renderer.current = createCreditRenderer(layer, strip.current!) }
          catch { return } // Keep the semantic staff roll visible if the context is unavailable.
        }
        field.toggleAttribute('data-disturbed', renderer.current.draw(frame))
        last = frame
      }
      animation = requestAnimationFrame(draw)
    }
    function cancel() {
      window.clearTimeout(timer)
      cancelAnimationFrame(animation)
      last = -1
    }
    function schedule() {
      cancel()
      if (preference.matches) {
        field.removeAttribute('data-disturbed')
        return
      }
      const remaining = start - performance.now()
      if (remaining > 0) timer = window.setTimeout(() => { animation = requestAnimationFrame(draw) }, remaining)
      else draw(performance.now())
    }
    schedule()
    preference.addEventListener('change', schedule)
    return () => {
      preference.removeEventListener('change', schedule)
      cancel()
    }
  }, [motion, rollDelay, strip, travel])

  return <div className={styles.field} style={{ '--credit-width': fieldWidth } as CSSProperties}>
    {children}
    <canvas ref={canvas} className={styles.interference} aria-hidden="true" />
  </div>
}
