import { BufferGeometry, Camera, CanvasTexture, Color, Float32BufferAttribute, LinearFilter, LinearSRGBColorSpace, Mesh, NoColorSpace, Scene, ShaderMaterial, Vector4, WebGLRenderer } from 'three'
import { bandCount, createBlurMatte, creditFragmentShader, creditVertexShader, fieldWidth, updateSignal } from './creditDistortion'

type Label = { text: string, x: number, baseline: number, font: string, spacing: string, lineHeight: number }

function measureLabels(strip: HTMLElement, ctx: CanvasRenderingContext2D, geometry: BufferGeometry, unit: number) {
  const stripBounds = strip.getBoundingClientRect()
  const range = document.createRange()
  const marker = document.createElement('i')
  marker.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline'
  marker.setAttribute('aria-hidden', 'true')
  const baselines = new Map<string, number>()
  const labels: Label[] = []
  const rows = new Map<HTMLElement, { left: number, right: number, top: number, bottom: number }>()
  for (const label of Array.from(strip.querySelectorAll<HTMLElement>('h2, section > div:not(:has(small)), small, small + span'))) {
    const text = label.textContent
    if (!text) continue
    const css = getComputedStyle(label)
    const font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`
    range.selectNodeContents(label)
    const bounds = range.getBoundingClientRect()
    let offset = baselines.get(font)
    if (offset === undefined) {
      label.append(marker)
      offset = marker.getBoundingClientRect().top - bounds.top
      marker.remove()
      baselines.set(font, offset)
    }
    const x = bounds.left - stripBounds.left, baseline = bounds.top - stripBounds.top + offset
    labels.push({ text, font, spacing: css.letterSpacing, lineHeight: parseFloat(css.lineHeight), x, baseline })
    ctx.font = font
    const metrics = ctx.measureText(text)
    const parent = label.parentElement!
    const row = parent.tagName === 'SECTION' ? label : parent
    const box = rows.get(row) ?? { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity }
    // Allow for half of the widest smear, a band jump, and its soft edge.
    box.left = Math.min(box.left, x / unit - 66)
    box.right = Math.max(box.right, (x + bounds.width) / unit + 66)
    box.top = Math.min(box.top, (baseline - metrics.actualBoundingBoxAscent) / unit - 2)
    box.bottom = Math.max(box.bottom, (baseline + metrics.actualBoundingBoxDescent) / unit + 2)
    rows.set(row, box)
  }
  const positions: number[] = []
  rows.forEach(({ left, right, top, bottom }) => {
    positions.push(left, top, 0, left, bottom, 0, right, top, 0, left, bottom, 0, right, bottom, 0, right, top, 0)
  })
  geometry.dispose()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  return labels
}

function cssColor(value: string) {
  const [r, g, b] = value.match(/[\d.]+/g)!.map(Number)
  return new Color().setRGB(r / 255, g / 255, b / 255)
}

export function createCreditRenderer(canvas: HTMLCanvasElement, strip: HTMLElement) {
  const field = canvas.parentElement!
  const source = document.createElement('canvas')
  const ctx = source.getContext('2d')!
  const renderer = new WebGLRenderer({ canvas, alpha: false, antialias: false, depth: false, stencil: false })
  renderer.outputColorSpace = LinearSRGBColorSpace
  const letters = new CanvasTexture(source)
  letters.colorSpace = NoColorSpace
  letters.minFilter = letters.magFilter = LinearFilter
  letters.generateMipmaps = false
  const matte = createBlurMatte()
  const uniforms = {
    letters: { value: letters }, matte: { value: matte }, view: { value: new Vector4() }, scroll: { value: 0 }, rollTop: { value: 0 },
    signal: { value: new Float32Array(4) }, drift: { value: new Float32Array(2) }, bands: { value: new Float32Array(4 * bandCount) },
    paper: { value: cssColor(getComputedStyle(field.parentElement!).backgroundColor) },
    inkColor: { value: cssColor(getComputedStyle(strip).color) },
  }
  const material = new ShaderMaterial({ uniforms, vertexShader: creditVertexShader, fragmentShader: creditFragmentShader, depthTest: false, depthWrite: false })
  renderer.setClearColor(uniforms.paper.value, 1)
  const geometry = new BufferGeometry()
  const scene = new Scene()
  const plane = new Mesh(geometry, material)
  plane.frustumCulled = false
  scene.add(plane)
  const camera = new Camera()
  let labels: Label[] = []
  let width = 0, height = 0, fieldTop = 0, unit = 1, padding = 0, scale = 1
  let displayRatio = 1, renderScale = 1, sampleStart = -1, updates = 0
  let sourceTop = NaN
  let dirty = true
  const invalidate = () => { dirty = true }
  const resize = new ResizeObserver(invalidate)
  resize.observe(field)
  document.fonts.addEventListener('loadingdone', invalidate)
  canvas.addEventListener('webglcontextrestored', invalidate)

  function layout() {
    const bounds = field.getBoundingClientRect()
    width = bounds.width
    height = bounds.height
    if (!width || !height) return false
    fieldTop = bounds.top
    unit = width / fieldWidth
    padding = Math.max(1, Math.ceil(height / 4))
    displayRatio = window.devicePixelRatio || 1
    scale = Math.min(displayRatio, renderer.capabilities.maxTextureSize / Math.max(width, height + 2 * padding))
    renderScale = 1
    sampleStart = -1
    updates = 0
    renderer.setSize(Math.round(width * scale), Math.round(height * scale), false)
    source.width = Math.round(width * scale)
    source.height = Math.round((height + 2 * padding) * scale)
    uniforms.view.value.set(fieldWidth, height / unit, bounds.left / unit, source.height / scale / unit)
    labels = measureLabels(strip, ctx, geometry, unit)
    sourceTop = NaN
    dirty = false
    return true
  }

  // Typeset only the visible part and a margin. A held roll reuses the same live text
  // while the shader changes it, and a scrolling roll uploads fresh text as it enters.
  function typeset(top: number) {
    sourceTop = Math.round((top - padding) * scale) / scale
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    ctx.clearRect(0, 0, source.width / scale, source.height / scale)
    ctx.fillStyle = 'white'
    for (const label of labels) {
      const baseline = label.baseline - sourceTop
      if (baseline < -label.lineHeight || baseline > source.height / scale + label.lineHeight) continue
      ctx.font = label.font
      ctx.letterSpacing = label.spacing
      ctx.fillText(label.text, label.x, baseline)
    }
    letters.needsUpdate = true
  }

  // Keep the glyph cache at display resolution. If the GPU misses the 30 fps cadence
  // for a full second, reduce just the moving effect's framebuffer.
  function fitFrameBudget(frame: number) {
    if (sampleStart < 0 || frame - sampleStart > 50) {
      sampleStart = frame
      updates = 0
    }
    updates++
    const elapsed = frame - sampleStart
    if (elapsed < 30) return
    if (updates < elapsed * .76) {
      const floor = Math.min(1, 900 / (height * scale))
      const next = Math.max(floor, renderScale * Math.sqrt(updates / elapsed))
      if (next < renderScale - .06) {
        renderScale = next
        renderer.setSize(Math.round(width * scale * next), Math.round(height * scale * next), false)
      }
    }
    sampleStart = frame
    updates = 0
  }

  return {
    draw(frame: number) {
      if (displayRatio !== (window.devicePixelRatio || 1)) dirty = true
      if (renderer.getContext().isContextLost() || (dirty && !layout())) return false
      const top = fieldTop - strip.getBoundingClientRect().top
      if (!Number.isFinite(sourceTop) || top < sourceTop || top + height > sourceTop + source.height / scale) typeset(top)
      uniforms.rollTop.value = top / unit
      uniforms.scroll.value = (top - sourceTop) / unit
      fitFrameBudget(frame)
      updateSignal(frame, height / unit, uniforms.signal.value, uniforms.drift.value, uniforms.bands.value)
      renderer.render(scene, camera)
      return true
    },
    dispose() {
      resize.disconnect()
      document.fonts.removeEventListener('loadingdone', invalidate)
      canvas.removeEventListener('webglcontextrestored', invalidate)
      geometry.dispose()
      material.dispose()
      matte.dispose()
      letters.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
