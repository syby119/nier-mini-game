import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { Vector2 } from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass'
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass'
import { SSAOPass } from 'three/examples/jsm/postprocessing/SSAOPass'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass'

export function ScenePostprocessing() {
  const { camera, gl, scene, size, viewport } = useThree()
  const composer = useRef<EffectComposer>(null)

  useEffect(() => {
    // The high-quality passes render to half-float color attachments.
    if (!gl.extensions.has('EXT_color_buffer_float') && !gl.extensions.has('EXT_color_buffer_half_float')) return
    const dimensions = gl.getSize(new Vector2())
    const pipeline = new EffectComposer(gl)
    pipeline.addPass(new RenderPass(scene, camera))
    pipeline.addPass(new UnrealBloomPass(dimensions, 0.5, 0.4, 0.85))
    pipeline.addPass(new SSAOPass(scene, camera, dimensions.x, dimensions.y))
    pipeline.addPass(new SMAAPass(dimensions.x, dimensions.y))
    pipeline.addPass(new OutputPass())
    composer.current = pipeline
    return () => {
      composer.current = null
      pipeline.passes.forEach(pass => pass.dispose())
      pipeline.dispose()
    }
  }, [gl, scene, camera])

  useEffect(() => {
    composer.current?.setPixelRatio(viewport.dpr)
    composer.current?.setSize(size.width, size.height)
  }, [viewport.dpr, size.width, size.height])

  useFrame(() => {
    if (composer.current) composer.current.render()
    else gl.render(scene, camera)
  }, 1)
  return null
}
