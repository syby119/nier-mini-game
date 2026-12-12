import { useGameDisplay } from '@/game/GameDisplay'
import { battleAssets, mediaUrl } from '@/shared/media'
import { useGLTF } from '@react-three/drei'
import { useEffect, useLayoutEffect, useMemo } from 'react'
import { SkinnedMesh } from 'three'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'

export function usePlayerShip() {
  const { scale } = useGameDisplay()
  const { scene } = useGLTF(mediaUrl(battleAssets.ship))
  const ship = useMemo(() => clone(scene), [scene])
  useLayoutEffect(() => {
    ship.scale.set(2 * scale, 3 * scale, 2 * scale)
  }, [ship, scale])
  useEffect(() => () => {
    ship.traverse(part => {
      if (part instanceof SkinnedMesh) part.skeleton.dispose()
    })
  }, [ship])
  return ship
}

export function PlayerShip() {
  const ship = usePlayerShip()
  return <primitive object={ship} />
}
