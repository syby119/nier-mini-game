import { ComponentPropsWithoutRef, useLayoutEffect, useRef } from 'react'
import styles from './GameDialogue.module.css'

export default function GameDialog({ children, className = '', autoFocus, ...props }: ComponentPropsWithoutRef<'dialog'>) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    if (autoFocus) dialog.focus({ preventScroll: true })
    return () => dialog.close()
  }, [autoFocus])
  return (
    <dialog {...props} ref={ref} className={styles.scene + ' ' + className}
      onCancel={event => event.preventDefault()}>{children}</dialog>
  )
}
