import useAudioStore from '@/features/audio/AudioStore'
import { stopCreditsMusic } from '@/features/audio/CreditsMusic'
import { setCustomMusicActive } from '@/features/audio/gameAudio'
import usePlayerStore from '@/features/combat/player/PlayerStore'
import { useNotificationStore } from '@/game/state/NotificationStore'
import { button, useControls } from 'leva'
import { filePicker } from 'leva-file-picker'
import { Schema } from 'leva/dist/declarations/src/types/public'
import PubSub from 'pubsub-js'
import { useCallback, useEffect, useRef } from 'react'

export default function CustomLevaPanel() {
  const updatePlayerInfo = usePlayerStore(state => state.updatePlayerInfo)
  const respawnPlayer = usePlayerStore(state => state.respawnPlayer)
  const resetPlayerInfo = usePlayerStore(state => state.resetPlayerInfo)
  const needOtherPlayerHelp = usePlayerStore(state => state.playerInfo.needOtherPlayerHelp)
  const { initVolume, play: playAudio, setAllVolume, stop: stopAudio, addSound, removeSound, removeSoundByType, sounds } = useAudioStore()
  const addNotification = useNotificationStore(state => state.addNotification)
  const firstLoad = useRef(true)

  function onFileChange(file: File) {
    setCustomMusicActive(Boolean(file))
    if (!file) {
      // 如果 file 为 null 或 undefined，进入移除逻辑
      removeSoundByType('music')
      return
    }
    stopCreditsMusic()
    if (sounds[file.name]) {
      stopAudio(file.name)
      removeSoundByType('music')
    }
    addSound(file.name, URL.createObjectURL(file), {
      type: 'music',
      loop: true,
    })
    playAudio(file.name)
  }


  const accept = {
    'audio/*': ['.mp3', '.wav', '.ogg', '.flac', '.aac', '.m4a']
  }

  const systemOptions = useCallback(() => {
    const value: Schema = {
      'Music': filePicker({ onChange: onFileChange, accept }),
      // 'Music Volume': filePicker({ onChange, accept }),
      effectVolume: {
        label: 'Effect Volume',
        value: initVolume,
        min: 0,
        max: 1,
        onChange: (v) => {
          setAllVolume(v)
        }
      }
    }
    return value
  }, [setAllVolume, stopAudio, removeSound, addSound, playAudio, initVolume, firstLoad])

  const debugOptions = useCallback(() => {
    const value: Schema = {
      'Clear Enemy': button(() => {
        PubSub.publish('resetEnemiesData')
        addNotification(`Clear all enemies`)
      }),
      help: {
        label: 'Help',
        value: needOtherPlayerHelp,
        onChange: (v) => {
          if (firstLoad.current) return
          console.log(v)
          updatePlayerInfo({ needOtherPlayerHelp: v })
          addNotification(`Set other player to help: ${v}`)
        }
      },
      'Reset Player': button(() => {
        resetPlayerInfo()
        addNotification(`Reset player`)
      }),
      'Respawn Player': button(() => {
        respawnPlayer()
        addNotification(`Respawn player`)
      }),
    }
    return value
  }, [])

  useControls('System', systemOptions)
  useControls('Debug', debugOptions)

  useEffect(() => {
    firstLoad.current = false
  }, [])

  return (
    <></>
  )
}
