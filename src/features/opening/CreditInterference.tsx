import { Fragment, type ReactNode, type RefObject, useId, useLayoutEffect, useRef } from 'react'
import styles from './OpeningCredits.module.css'

export type CreditMotion = 'roll' | 'hold' | 'rewind'

// In name_list.mp4 the first credit enters at 6.67s and its first torn strokes appear at 42.08s.
const onsetFromFirstCredit = 35410
const columnWidth = 69 // units in the 640 × 360 layout
const columns = [0, 1, 2, 3, 4, 5]
const fieldWidth = columnWidth * columns.length

function tint(red: number, green: number, blue: number) {
  return `${red} 0 0 0 0  0 ${green} 0 0 0  0 0 ${blue} 0 0  0 0 0 .57 0`
}

const fringes = [
  [tint(1, .12, .06), tint(.08, .92, 1)],
  [tint(.12, .28, 1), tint(1, .91, .09)],
  [tint(.94, .12, .76), tint(.14, .93, .33)],
]

function noise(sample: number) {
  const value = Math.sin(sample * 127.1 + 311.7) * 43758.5453
  return value - Math.floor(value)
}

function ramp(seconds: number, duration: number) {
  return Math.min(1, Math.max(0, seconds / duration))
}

function createPainter(filter: SVGFilterElement) {
  const samples = filter.querySelectorAll<SVGFEOffsetElement>('feOffset[in="mutedInk"]')
  const tiles = filter.querySelectorAll('feTile')
  const trailAlpha = filter.querySelector('[result="mutedInk"] feFuncA')!
  const inkAlpha = filter.querySelector('[result="baseInk"] feFuncA')!
  const offsets = filter.querySelectorAll<SVGFEOffsetElement>('feOffset[in="SourceGraphic"]')
  const colors = filter.querySelectorAll('feColorMatrix')
  let previousPalette = -1

  return (frame: number, width: number, height: number) => {
    const seconds = frame / 30
    const packet = Math.floor(frame / 2)
    const growth = ramp(seconds, 4)
    const sustained = ramp(seconds - 10, 5)
    const burst = noise(packet) ** 1.7
    const reach = growth * Math.min(1, .07 + 1.25 * burst + .55 * sustained)
    trailAlpha.setAttribute('slope', String(growth * (.06 + .39 * burst + .12 * sustained)))
    inkAlpha.setAttribute('slope', String(1 - growth * (.12 + .16 * burst + .15 * sustained)))

    const unit = width / fieldWidth
    const spacing = columnWidth * (.62 + .38 * ramp(seconds - 2, 4)) * unit
    const phase = (-9 + 7 * (noise(packet + 17) - .5)) * unit
    const source = .13 + .74 * noise(packet + 37)
    // Repeat one vertical slice of the actual ink in each cell. All rows share its edges.
    for (const i of columns) {
      const edge = width / 2 + (i - columns.length / 2) * spacing + phase
      const sampleX = Math.round(edge + source * spacing)
      const left = Math.round(edge + source * spacing * (1 - reach))
      const right = Math.round(edge + (source + (1 - source) * reach) * spacing)
      samples[i].setAttribute('x', String(sampleX))
      tiles[i].setAttribute('x', String(left))
      tiles[i].setAttribute('width', String(right - left))
    }

    // Colour separates later, in short bands that can catch several neighbouring rows.
    const band = Math.floor(frame / 3)
    const split = ramp(seconds - 3.3, 3) * Math.max(0, noise(band + 71) - .25) * 3 * unit
    const bandHeight = (24 + 70 * noise(band + 91)) * unit
    const top = Math.round((height + bandHeight) * noise(band + 52) - bandHeight)
    const palette = Math.floor(noise(Math.floor(band / 3) + 21) * fringes.length)
    offsets.forEach((offset, i) => {
      offset.setAttribute('dx', String(i === 0 ? -split : split))
      offset.setAttribute('y', String(top))
      offset.setAttribute('height', String(split > 0 ? bandHeight : 0))
      if (palette !== previousPalette) colors[i].setAttribute('values', fringes[palette][i])
    })
    previousPalette = palette
  }
}

type Props = {
  children: ReactNode
  motion: CreditMotion
  travel: RefObject<Animation | null>
  rollDelay: number
}

export default function CreditInterference({ children, motion, travel, rollDelay }: Props) {
  const id = useId()
  const surface = useRef<HTMLDivElement>(null)
  const filter = useRef<SVGFilterElement>(null)
  const onset = useRef<number | null>(null)

  useLayoutEffect(() => {
    const field = surface.current!
    const paint = createPainter(filter.current!)
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const now = performance.now()
    onset.current ??= now + rollDelay + onsetFromFirstCredit
    // Advancing the Pod reports early can bring the data check forward.
    if (motion === 'hold') onset.current = Math.min(onset.current, now)
    const start = onset.current
    let timer = 0
    let animation = 0
    let previousFrame = -1

    function draw(time: number) {
      if (motion === 'rewind' && Number(travel.current?.currentTime) <= rollDelay) {
        field.style.removeProperty('filter')
        return
      }
      const frame = Math.floor((time - start) * 30 / 1000)
      if (frame >= 0 && frame !== previousFrame) {
        paint(frame, field.clientWidth, field.clientHeight)
        if (previousFrame < 0) field.style.filter = `url("#${id}")`
        previousFrame = frame
      }
      animation = requestAnimationFrame(draw)
    }

    function stop() {
      window.clearTimeout(timer)
      cancelAnimationFrame(animation)
      field.style.removeProperty('filter')
      previousFrame = -1
    }

    function updatePreference() {
      stop()
      if (!preference.matches) {
        timer = window.setTimeout(() => { animation = requestAnimationFrame(draw) }, Math.max(0, start - performance.now()))
      }
    }

    updatePreference()
    preference.addEventListener('change', updatePreference)
    return () => {
      preference.removeEventListener('change', updatePreference)
      stop()
    }
  }, [id, motion, rollDelay, travel])

  return <>
    <svg className={styles.filterDefs} width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <filter id={id} ref={filter} x="0" y="0" width="100%" height="100%"
          filterUnits="objectBoundingBox" primitiveUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feComponentTransfer in="SourceGraphic" result="mutedInk"><feFuncA type="linear" slope="0" /></feComponentTransfer>
          {columns.map(i => <Fragment key={i}>
            <feOffset in="mutedInk" width="1" result={`slice${i}`} />
            <feTile in={`slice${i}`} width="0" result={`trail${i}`} />
          </Fragment>)}
          {fringes[0].map((values, i) => <Fragment key={i}>
            <feOffset in="SourceGraphic" height="0" result={`offset${i}`} />
            <feColorMatrix in={`offset${i}`} values={values} result={`color${i}`} />
          </Fragment>)}
          <feComponentTransfer in="SourceGraphic" result="baseInk"><feFuncA type="linear" slope="1" /></feComponentTransfer>
          <feMerge>
            {columns.map(i => <feMergeNode key={i} in={`trail${i}`} />)}
            <feMergeNode in="color0" /><feMergeNode in="color1" /><feMergeNode in="baseInk" />
          </feMerge>
        </filter>
      </defs>
    </svg>
    <div className={styles.field} ref={surface} style={{ width: `calc(${fieldWidth} * var(--unit))` }}>{children}</div>
  </>
}
