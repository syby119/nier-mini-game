import { CombatObjects } from '@/features/combat/CombatObjects'
import { EnemySystem } from '@/features/combat/enemies/EnemySystem'
import { Player } from '@/features/combat/player/Player'
import ContinueOverlay from '@/features/rescue/ContinueOverlay'
import { KeyboardControls, PerformanceMonitor } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Physics } from '@react-three/rapier'
import { useState } from 'react'
import { NoToneMapping } from 'three'
import GamePauseSystem from './GamePauseSystem'
import PlayTimerCounter from './PlayTimerCounter'
import AirWall from './scene/AirWall'
import CameraEffectsSystem from './scene/CameraEffectsSystem'
import { BattleSceneAssets } from './scene/BattleSceneAssets'
import { SceneEffects } from './scene/SceneEffects'
import { ScenePostprocessing } from './scene/ScenePostprocessing'
import { useOverlayStore } from './state/OverlayStore'
import systemInfoStore from './state/SystemInfoStore'

const keyboardMap = [
  { name: 'forward', keys: ['KeyW'] },
  { name: 'backward', keys: ['KeyS'] },
  { name: 'left', keys: ['KeyA'] },
  { name: 'right', keys: ['KeyD'] },
  { name: 'escape', keys: ['Escape'] },
]

export default function GameCanvas({ onReady }: { onReady: () => void }) {
  const gameStarted = systemInfoStore((state) => state.gameStarted)
  const choosingToContinue = useOverlayStore(state => state.isShowOverlay.continueOverlay)
  const postEffects = systemInfoStore((state) => state.postEffects)
  const [dpr, setDpr] = useState(1)

  return (
    <KeyboardControls map={keyboardMap}>
      <Canvas
        dpr={dpr}
        frameloop={gameStarted ? 'always' : 'demand'}
        camera={{ position: [0, 2.2, 0], fov: 50, rotation: [-Math.PI / 2, 0, Math.PI], near: 0.1, far: 1000 }}
        gl={{
          toneMapping: NoToneMapping,
          powerPreference: 'high-performance',
        }}
      >
        <PerformanceMonitor onIncline={() => setDpr(1)} onDecline={() => setDpr(0.75)} />
        <ambientLight intensity={4.1} color={'#E1DECE'} />
        <spotLight position={[10, 10, 10]} angle={0.15} penumbra={1} decay={0} intensity={1} />
        <color attach="background" args={['#22201C']} />
        <Physics timeStep="vary">
          <BattleSceneAssets onReady={onReady} />
          {/* timeStep = vary 是为了避免当前帧率低于设置的值，可能会导致物理更新滞后，影响流畅性 */}
          <AirWall />
          {gameStarted && <Player />}
          {gameStarted && <EnemySystem />}
          {gameStarted && <CombatObjects />}
        </Physics>
        <CameraEffectsSystem />
        <PlayTimerCounter />
        <SceneEffects />
        {postEffects && <ScenePostprocessing />}
      </Canvas>
      <GamePauseSystem />
      {choosingToContinue && <ContinueOverlay />}
    </KeyboardControls>
  )
}
