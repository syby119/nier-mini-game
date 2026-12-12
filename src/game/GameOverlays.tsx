import { useNetworkStore } from '@/features/community/NetworkStore'
import MainTitleOverlay from '@/features/cover/MainTitleOverlay'
import FinaleSaveOverlay from '@/features/ending/FinaleSaveOverlay'
import PlayerSummaryOverlay from '@/features/ending/PlayerSummaryOverlay'
import OpeningSequence from '@/features/opening/OpeningSequence'
import { pendingDonation } from '@/features/saves/endingSave'
import { Suspense, useEffect, useState } from 'react'
import CutsceneOverlay from './CutsceneOverlay'
import GamePauseOverlay from './GamePauseOverlay'
import NotificationOverlay from './NotificationOverlay'
import { coverImage, prepareScene, useSceneLoad } from './gameMedia'
import PreLoadAssetsOverlay, { SceneMediaGate } from './PreLoadAssetsOverlay'
import { useOverlayStore } from './state/OverlayStore'
import systemInfoStore from './state/SystemInfoStore'

function CoverScreen() {
  const media = useSceneLoad('cover')
  const [coverDrawn, setCoverDrawn] = useState(false)
  const [ready, setReady] = useState(false)
  return <>
    {media?.status === 'ready' && coverImage && <Suspense fallback={null}>
      <MainTitleOverlay active={ready} image={coverImage} onFirstFrame={() => setCoverDrawn(true)} />
    </Suspense>}
    {!ready && <PreLoadAssetsOverlay scene="cover" reveal={coverDrawn} onRevealed={() => setReady(true)} />}
  </>
}

export default function GameOverlays({ battleCanvasReady }: { battleCanvasReady: boolean }) {
  const [checkedDonation, setCheckedDonation] = useState(false)
  const gameStarted = systemInfoStore(state => state.gameStarted)
  const screens = useOverlayStore(state => state.isShowOverlay)
  useEffect(() => {
    if (gameStarted) void useNetworkStore.getState().fetchOnlineData()
  }, [gameStarted])
  useEffect(() => {
    const overlay = useOverlayStore.getState()
    if (pendingDonation()) {
      overlay.setShowOverlay('mainTitleOverlay', false)
      overlay.setShowOverlay('requestPlayerInfoPhase3Overlay', true)
    } else if (overlay.isShowOverlay.mainTitleOverlay) prepareScene('cover')
    setCheckedDonation(true)
  }, [])
  return (
    <div className="w-full h-full absolute top-0 left-0 flex items-center justify-center select-none flex-col pointer-events-none">
      <SceneMediaGate scene="interface">
        {checkedDonation && screens.mainTitleOverlay && <CoverScreen />}
        <NotificationOverlay />
        <GamePauseOverlay />
        {screens.titleScreenOverlay && (screens.resumeBattle
          ? <OpeningSequence fromSave battleCanvasReady={battleCanvasReady} />
          : <SceneMediaGate scene="prologue"><OpeningSequence battleCanvasReady={battleCanvasReady} /></SceneMediaGate>)}
        {screens.scoreTransition && <CutsceneOverlay />}
        {screens.playerSummaryOverlay && <PlayerSummaryOverlay />}
        {screens.requestPlayerInfoOverlay && <FinaleSaveOverlay message />}
        {screens.requestPlayerInfoPhase3Overlay && <FinaleSaveOverlay />}
      </SceneMediaGate>
    </div>
  )
}
