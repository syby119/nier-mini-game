'use client'

import { getGameAudioContext } from '@/features/audio/gameAudio'
import { Link } from '@/i18n/routing'
import { useTranslations } from 'next-intl'
import { useCallback, useEffect, useRef, useState } from 'react'
import { preBattleVoices, renderOpeningTrack, type OpeningTrack } from './openingTrack'
import styles from './OpeningAudition.module.css'

type Position = { seconds: number } | { line: number }

function clock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
}

function Player() {
  const t = useTranslations('opening')
  const [track, setTrack] = useState<OpeningTrack>()
  const [phase, setPhase] = useState<'idle' | 'loading' | 'playing' | 'error'>('idle')
  const [position, setPosition] = useState(0)
  const [requestedLine, setRequestedLine] = useState(0)
  const resource = useRef<{ controller: AbortController, promise: Promise<OpeningTrack> } | null>(null)
  const source = useRef<AudioBufferSourceNode | null>(null)
  const started = useRef(0)
  const revision = useRef(0)
  const list = useRef<HTMLOListElement>(null)
  const duration = track?.buffer.duration ?? 0
  const active = track && phase !== 'loading'
    ? Math.max(0, track.starts.findLastIndex(start => start <= position))
    : requestedLine
  const current = preBattleVoices[active]

  const prepare = useCallback(() => {
    if (!resource.current) {
      const controller = new AbortController()
      const promise = renderOpeningTrack(controller.signal).then(result => {
        if (!controller.signal.aborted) setTrack(result)
        return result
      }).catch(error => {
        if (!controller.signal.aborted) {
          resource.current = null
          setPhase('error')
          controller.abort()
        }
        throw error
      })
      resource.current = { controller, promise }
    }
    return resource.current.promise
  }, [])

  const stopSource = useCallback(() => {
    const node = source.current
    if (!node) return
    source.current = null
    node.onended = null
    node.stop()
    node.disconnect()
  }, [])

  useEffect(() => {
    void prepare().catch(() => { })
    return () => {
      revision.current++
      resource.current?.controller.abort()
      resource.current = null
      stopSource()
    }
  }, [prepare, stopSource])

  useEffect(() => {
    if (phase !== 'playing') return
    const timer = window.setInterval(() => {
      if (source.current) setPosition(Math.min(duration, source.current.context.currentTime - started.current))
    }, 100)
    return () => window.clearInterval(timer)
  }, [phase, duration])

  useEffect(() => {
    const panel = list.current
    const row = panel?.children[active] as HTMLLIElement | undefined
    if (phase !== 'playing' || !panel || !row) return
    if (row.offsetTop < panel.scrollTop || row.offsetTop + row.offsetHeight > panel.scrollTop + panel.clientHeight) {
      panel.scrollTop = row.offsetTop - panel.clientHeight / 3
    }
  }, [active, phase])

  async function play(from: Position) {
    const request = ++revision.current
    stopSource()
    if ('line' in from) setRequestedLine(from.line)
    setPhase('loading')
    try {
      const audio = getGameAudioContext()
      // Unlock on the click even when the selected recording is still being prepared.
      const [ready] = await Promise.all([prepare(), audio.resume()])
      if (request !== revision.current) return
      const offset = 'line' in from ? ready.starts[from.line] : from.seconds
      setPosition(offset)
      if (offset >= ready.buffer.duration) { setPhase('idle'); return }
      const node = audio.createBufferSource()
      node.buffer = ready.buffer
      node.connect(audio.destination)
      node.onended = () => {
        if (node !== source.current) return
        node.disconnect()
        source.current = null
        setPosition(ready.buffer.duration)
        setPhase('idle')
      }
      source.current = node
      const now = audio.currentTime
      started.current = now - offset
      node.start(now, offset)
      setPhase('playing')
    } catch {
      if (request === revision.current) setPhase('error')
    }
  }

  function toggle() {
    if (phase === 'playing' || phase === 'loading') {
      revision.current++
      if (source.current) setPosition(Math.min(duration, source.current.context.currentTime - started.current))
      stopSource()
      setPhase('idle')
    } else void play({ seconds: position >= duration ? 0 : position })
  }

  const finished = duration > 0 && position >= duration
  const action = phase === 'playing' ? '暫停' : phase === 'loading' ? '取消播放' : phase === 'error' ? '重試'
    : finished ? '重新播放' : position > 0 ? '繼續播放' : '播放'

  return <div className={styles.columns}>
    <section className={styles.player} aria-label="播放器">
      <div className={styles.speaker}>
        <span>{current.speaker}</span>
        <span>日語 · 對白 {String(current.cue).padStart(2, '0')}</span>
      </div>
      <p className={styles.subtitle} aria-live="polite">{t(String(current.cue))}</p>
      <div className={styles.transport}>
        <div className={styles.controls}>
          <button type="button" className={styles.play} onClick={toggle}>
            <span aria-hidden="true">{phase === 'playing' ? 'Ⅱ' : '▶'}</span>{action}
          </button>
          <span className={styles.clock}>{clock(position)} / {track ? clock(duration) : '–:––'}</span>
        </div>
        <input type="range" aria-label="播放進度" min={0} max={duration || 1} step="any"
          value={position} disabled={!track} aria-valuetext={clock(position)} onChange={event => {
            const seconds = Number(event.target.value)
            if (phase === 'playing' || phase === 'loading') void play({ seconds })
            else setPosition(seconds)
          }} />
        {phase === 'loading' && <p role="status">正在準備播放…</p>}
        {phase === 'error' && <p role="alert">音軌未能播放，請重試。</p>}
      </div>
    </section>
    <section className={styles.transcript} aria-labelledby="transcript-title">
      <h2 id="transcript-title">對白列表 · {preBattleVoices.length} 句</h2>
      <ol ref={list}>
        {preBattleVoices.map((line, index) => <li key={line.file}>
          <button type="button" aria-current={index === active ? 'true' : undefined} onClick={() => void play({ line: index })}>
            <span className={styles.number}>{String(line.cue).padStart(2, '0')}</span>
            <span><small>{line.speaker}</small>{t(String(line.cue))}</span>
          </button>
        </li>)}
      </ol>
    </section>
  </div>
}

export default function OpeningAudition() {
  return <main className={styles.page}>
    <div className={styles.sheet}>
      <Link className={styles.back} href="/">← 返回遊戲</Link>
      <h1>開場對白</h1>
      <Player />
    </div>
  </main>
}
