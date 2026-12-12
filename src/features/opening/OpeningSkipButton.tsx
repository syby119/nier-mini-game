import type { Ref } from 'react'
import styles from './OpeningSkipButton.module.css'

export default function OpeningSkipButton({ label, onClick, position = 'bottom', ref }: {
  label: string
  onClick: () => void
  position?: 'top' | 'bottom'
  ref?: Ref<HTMLButtonElement>
}) {
  return <button type="button" ref={ref} className={styles.skip} data-position={position}
    aria-keyshortcuts="Escape" onClick={onClick} onKeyDown={event => {
      // Let the focused button activate without also advancing the dialogue.
      if (['Enter', 'NumpadEnter', 'Space'].includes(event.code)) {
        event.stopPropagation()
        if (event.repeat) event.preventDefault()
      }
    }}>
    {label}<kbd aria-hidden="true">Esc</kbd>
  </button>
}
