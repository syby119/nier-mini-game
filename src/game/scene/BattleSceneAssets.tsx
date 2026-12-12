import { battleAssets, mediaUrl } from '@/shared/media'
import { Text, useGLTF, useTexture } from '@react-three/drei'
import React from 'react'
export const BattleSceneAssets = React.memo(({ onReady }: { onReady: () => void }) => {
  useGLTF(mediaUrl(battleAssets.ship))
  useTexture(mediaUrl(battleAssets.hitTexture))
  return <Text
    font={mediaUrl(battleAssets.font)}
    color="#E7E2DF"
    fontSize={0}
    sdfGlyphSize={128}
    visible={false}
    onSync={onReady}
  >
    DIRECTOR
  </Text>
})
