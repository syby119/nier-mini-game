'use client'

import { Canvas, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import CoverParticleField from './CoverParticleField'

type Props = { image: HTMLImageElement, onFirstFrame: () => void }

function BackgroundPlane({ image, onFirstFrame }: Props) {
  const drawn = useRef(false)
  const texture = useMemo(() => {
    const map = new THREE.Texture(image)
    map.needsUpdate = true
    return map
  }, [image])
  useEffect(() => () => texture.dispose(), [texture])
  const { viewport, size } = useThree()
  const imageAspect = texture.image.width / texture.image.height
  const viewportAspect = size.width / size.height
  const coverScale =
    imageAspect > viewportAspect
      ? [imageAspect / viewportAspect, 1]
      : [1, viewportAspect / imageAspect]

  return (
    <mesh
      onAfterRender={() => {
        if (drawn.current) return
        drawn.current = true
        onFirstFrame()
      }}
      scale={[viewport.width * coverScale[0], viewport.height * coverScale[1], 1]}
      position={[0, 0, -4]}
    >
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  )
}

export default function NierCoverScene(props: Props) {
  return (
    <div className="absolute inset-0 pointer-events-none">
      <Canvas
        orthographic
        camera={{ position: [0, 0, 10], zoom: 100, near: 0.1, far: 100 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <BackgroundPlane {...props} />
        <CoverParticleField />
      </Canvas>
    </div>
  )
}
