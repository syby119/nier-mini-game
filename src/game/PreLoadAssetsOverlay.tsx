import { useTranslations } from 'next-intl'
import Image from 'next/image'
import { useEffect, type ReactNode } from 'react'
import { prepareScene, useSceneLoad, type MediaScene } from './gameMedia'
import styles from './PreLoadAssetsOverlay.module.css'

type Props = { scene: MediaScene, reveal?: boolean, onRevealed?: () => void }

export default function PreLoadAssetsOverlay({ scene, reveal = false, onRevealed }: Props) {
  const t = useTranslations('loading')
  const load = useSceneLoad(scene)
  const percent = load?.percent ?? 0

  useEffect(() => { prepareScene(scene) }, [scene])

  return (
    <div className={styles.screen} data-loading-scene={scene} data-ready={reveal} aria-label={t('label')}
      onAnimationEnd={event => {
        if (reveal && event.target === event.currentTarget) onRevealed?.()
      }}>
      <div className={styles.orbit} aria-hidden="true">
        <Image className={styles.emblem} src="/images/load.png" alt="" width={192} height={192} priority />
        <Image className={styles.ship} src="/images/player.png" alt="" width={64} height={64} priority />
      </div>
      <div className={styles.status}>
        {load?.status === 'failed' ? <>
          <p role="alert">{t('failed')}</p>
          <button type="button" onClick={() => prepareScene(scene, true)}>{t('retry')}</button>
        </> : <span role="progressbar" aria-label={t('label')} aria-valuenow={percent}>{percent}%</span>}
      </div>
    </div>
  )
}

export function SceneMediaGate({ scene, canEnter = true, children }: {
  scene: MediaScene, canEnter?: boolean, children: ReactNode
}) {
  const load = useSceneLoad(scene)
  if (load?.status === 'ready' && canEnter) return children
  return <PreLoadAssetsOverlay scene={scene} />
}
