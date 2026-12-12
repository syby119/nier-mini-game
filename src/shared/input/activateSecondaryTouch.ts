import type { PointerEvent } from 'react'

// A second finger tapping a button while another is steering may produce no click.
export function activateSecondaryTouch(event: PointerEvent<HTMLButtonElement>) {
  if (event.pointerType === 'touch' && !event.isPrimary) event.currentTarget.click()
}
