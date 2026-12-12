import { staffRoll } from '@/features/credits/openingStaffRoll'
import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import CreditInterference, { type CreditMotion } from './CreditInterference'
import styles from './OpeningCredits.module.css'

// Distances use the recording's 640 × 360 layout. At 1280 × 720 the roll moves 96 px/s.
const rollDelay = 18650
const rollSpeed = 48.055
const lineHeight = 18.79
const headingAdvance = 25
const lastSection = staffRoll[staffRoll.length - 1]
const lastRowOffset = lastSection.offset + (lastSection.rows.length ? headingAdvance + (lastSection.rows.length - 1) * lineHeight : 0)
const stripHeight = lastRowOffset + lineHeight
// The clip cuts with Yosuke Matsuda about 78% of the way down the frame.
const travelDistance = lastRowOffset + lineHeight / 2 + 280
const stripStyle = {
  height: `calc(${stripHeight} * var(--unit))`,
  '--credit-line': `calc(${lineHeight} * var(--unit))`,
  '--heading-gap': `calc(${headingAdvance - lineHeight} * var(--unit))`,
} as CSSProperties

function StaffList() {
  return staffRoll.map(({ heading, offset, rows, namePairs }) => (
    <section key={offset} className={styles.department} style={{ bottom: `calc(${offset} * var(--unit))` }}>
      <h2 data-credit-label>{heading}</h2>
      {rows.map((row, index) => {
        if (typeof row === 'string') return <div key={index} className={styles.center} data-credit-label>{row}</div>
        const [left, right] = row
        return <div className={styles.row} key={index}>
          {namePairs ? <span data-credit-label>{left}</span> : <small data-credit-label>{left}</small>}
          <span data-credit-label>{right}</span>
        </div>
      })}
    </section>
  ))
}

export default function OpeningCredits({ motion }: { motion: CreditMotion }) {
  const strip = useRef<HTMLDivElement>(null)
  const travel = useRef<Animation | null>(null)

  useLayoutEffect(() => {
    const animation = strip.current!.animate([
      { transform: 'translateY(0)' },
      { transform: `translateY(calc(${travelDistance} * var(--unit)))` },
    ], { delay: rollDelay, duration: travelDistance / rollSpeed * 1000, fill: 'both' })
    travel.current = animation
    return () => animation.cancel()
  }, [])

  useLayoutEffect(() => {
    const animation = travel.current!
    if (motion === 'hold') animation.pause()
    const elapsed = Number(animation.currentTime) - rollDelay
    if (motion === 'rewind' && elapsed > 0 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // A late answer still rewinds the same roll within the recorded sound cue.
      animation.playbackRate = -Math.max(40, elapsed / 1600)
      animation.play()
    }
  }, [motion])

  return <CreditInterference motion={motion} strip={strip} travel={travel} rollDelay={rollDelay}>
    <div lang="en" className={styles.roll} style={stripStyle} ref={strip}><StaffList /></div>
  </CreditInterference>
}
