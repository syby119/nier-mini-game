import useGamePauseStore from '@/game/state/GamePauseStore'
import { activateSecondaryTouch } from '@/shared/input/activateSecondaryTouch'
import { useTranslations } from 'next-intl'
import { useLayoutEffect, useRef, type RefObject } from 'react'
import type { TouchFlightInput } from './useFlightControls'
import styles from './BattleTouchControls.module.css'

type Contact = {
  stick: keyof TouchFlightInput
  ring: HTMLDivElement
  originX: number
  originY: number
  radius: number
}

export default function BattleTouchControls({ canvas, input }: {
  canvas: RefObject<HTMLCanvasElement | null>, input: TouchFlightInput
}) {
  const t = useTranslations('touchControls')
  const hud = useRef<HTMLDivElement>(null)
  const move = useRef<HTMLDivElement>(null)
  const aim = useRef<HTMLDivElement>(null)
  const setPaused = useGamePauseStore(state => state.setPaused)

  useLayoutEffect(() => {
    if (!canvas.current || !hud.current || !move.current || !aim.current) return
    const field = canvas.current
    const controls = hud.current
    const rings = { move: move.current, aim: aim.current }
    const contacts = new Map<number, Contact>()
    const listeners = new AbortController()
    const { signal } = listeners

    function begin(event: PointerEvent) {
      if (event.pointerType !== 'touch') {
        if (contacts.size === 0) delete controls.dataset.touched
        return
      }
      event.preventDefault()
      const bounds = field.getBoundingClientRect()
      const x = event.clientX - bounds.left
      const stick = x < bounds.width / 2 ? 'move' : 'aim'
      if (input[stick]) return
      const ring = rings[stick]
      controls.dataset.touched = 'true'
      ring.style.left = x + 'px'
      ring.style.top = (event.clientY - bounds.top) + 'px'
      ring.dataset.held = 'true'
      input[stick] = { x: 0, y: 0 }
      contacts.set(event.pointerId, {
        stick, ring, originX: event.clientX, originY: event.clientY, radius: ring.offsetWidth * .36,
      })
      field.setPointerCapture(event.pointerId)
    }

    function drag(event: PointerEvent) {
      const contact = contacts.get(event.pointerId)
      if (!contact) return
      const { stick, ring, originX, originY, radius } = contact
      const dx = event.clientX - originX
      const dy = event.clientY - originY
      const distance = Math.hypot(dx, dy)
      const scale = Math.max(radius, distance)
      const axes = input[stick]!
      axes.x = distance > 4 ? dx / scale : 0
      axes.y = distance > 4 ? dy / scale : 0
      ring.style.setProperty('--dx', (axes.x * radius) + 'px')
      ring.style.setProperty('--dy', (axes.y * radius) + 'px')
    }

    function release(id: number) {
      const contact = contacts.get(id)
      if (!contact) return
      contacts.delete(id)
      input[contact.stick] = null
      contact.ring.removeAttribute('style')
      delete contact.ring.dataset.held
      if (field.hasPointerCapture(id)) field.releasePointerCapture(id)
    }

    function end(event: PointerEvent) { release(event.pointerId) }
    function clear() { contacts.forEach((_, id) => release(id)) }
    field.addEventListener('pointerdown', begin, { signal })
    field.addEventListener('pointermove', drag, { signal })
    field.addEventListener('pointerup', end, { signal })
    field.addEventListener('pointercancel', end, { signal })
    field.addEventListener('lostpointercapture', end, { signal })
    window.addEventListener('blur', clear, { signal })
    window.addEventListener('pagehide', clear, { signal })
    window.addEventListener('resize', clear, { signal })
    // A phone rotation can leave the inner landscape viewport exactly the same size.
    if (window.frameElement) window.parent.addEventListener('resize', clear, { signal })
    document.addEventListener('visibilitychange', clear, { signal })
    return () => { listeners.abort(); clear() }
  }, [canvas, input])

  return <div className={styles.controls} ref={hud}>
    <div className={styles.stick} ref={move} data-stick="move" aria-hidden="true"><span>{t('move')}</span></div>
    <div className={styles.stick} ref={aim} data-stick="aim" aria-hidden="true"><span>{t('fire')}</span></div>
    <button type="button" className={styles.pause} aria-label={t('pause')}
      onPointerUp={activateSecondaryTouch} onClick={() => setPaused(true)} />
  </div>
}
