import { useEffect, useRef } from 'react'
import { usePlayerStore } from '@/stores/player-store'
import { useEqStore } from '@/stores/eq-store'
import { audioEngine } from '@/lib/audio/audio-engine'
import { audioAnalyzer } from '@/lib/audio/audio-analyzer'
import { resolveAudioUrl } from '@/lib/db/index'

const log = (...args: unknown[]) => console.log('[useAudioEngine]', ...args)

export function useAudioEngine() {
  const currentChapter = usePlayerStore((s) => s.currentChapter)
  const loadId = usePlayerStore((s) => s.loadId)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const playbackSpeed = usePlayerStore((s) => s.playbackSpeed)
  const volume = usePlayerStore((s) => s.volume)
  const eqBands = useEqStore((s) => s.bands)
  const eqEnabled = useEqStore((s) => s.enabled)
  const prevBlobUrl = useRef<string | null>(null)
  const loadingUrlRef = useRef<string | null>(null)

  // Load new source when chapter changes or loadId changes (same-URL resume)
  useEffect(() => {
    log('source effect triggered: audioUrl=', currentChapter?.audioUrl?.substring(0, 60), 'loadId=', loadId)
    if (!currentChapter?.audioUrl) {
      log('no audioUrl, skipping')
      return
    }

    // Revoke previous blob URL to free memory
    if (prevBlobUrl.current) {
      URL.revokeObjectURL(prevBlobUrl.current)
      prevBlobUrl.current = null
    }

    // Capture desired start time before loading (loadBook sets this)
    const desiredStartTime = usePlayerStore.getState().currentTime
    const shouldAutoPlay = usePlayerStore.getState().isPlaying
    const audioUrl = currentChapter.audioUrl
    loadingUrlRef.current = audioUrl

    log('resolving URL, desiredStartTime=', desiredStartTime, 'shouldAutoPlay=', shouldAutoPlay)

    // Resolve idb: URLs to fresh blob URLs, pass remote URLs through
    resolveAudioUrl(currentChapter.audioUrl).then((resolvedUrl) => {
      // Bail if a newer load was started while we were resolving
      if (loadingUrlRef.current !== audioUrl) {
        log('stale URL resolution, bailing (expected=', audioUrl?.substring(0, 40), 'current=', loadingUrlRef.current?.substring(0, 40), ')')
        return
      }

      log('URL resolved:', resolvedUrl?.substring(0, 80), '(was idb:', resolvedUrl !== currentChapter.audioUrl, ')')

      if (resolvedUrl !== currentChapter.audioUrl) {
        // It was an idb: URL that got resolved to a blob: URL — track it for cleanup
        prevBlobUrl.current = resolvedUrl
      }
      audioEngine.loadSource(
        resolvedUrl,
        desiredStartTime > 0 ? desiredStartTime : undefined,
        shouldAutoPlay
      )
    }).catch((err) => {
      console.error('[useAudioEngine] Failed to resolve audio URL:', err)
    })

    return () => {
      if (prevBlobUrl.current) {
        URL.revokeObjectURL(prevBlobUrl.current)
        prevBlobUrl.current = null
      }
    }
  }, [currentChapter?.audioUrl, loadId])

  // Play/pause (only when NOT loading a new source — loadSource handles auto-play)
  useEffect(() => {
    log('isPlaying effect:', isPlaying)
    if (isPlaying) {
      audioEngine.play().catch(console.error)
      // Attach analyzer when playing
      const analyserNode = audioEngine.getAnalyserNode()
      if (analyserNode) {
        audioAnalyzer.attach(analyserNode)
      }
    } else {
      audioEngine.pause()
    }
  }, [isPlaying])

  // Sync playback rate
  useEffect(() => {
    audioEngine.setPlaybackRate(playbackSpeed)
  }, [playbackSpeed])

  // Sync volume
  useEffect(() => {
    audioEngine.setVolume(volume)
  }, [volume])

  // Sync EQ
  useEffect(() => {
    eqBands.forEach((band, i) => {
      audioEngine.setEqBandGain(i, eqEnabled ? band.gain : 0)
    })
  }, [eqBands, eqEnabled])
}
