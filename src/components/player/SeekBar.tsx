import { useState, useRef, useCallback, useEffect } from 'react'
import { usePlayerStore } from '@/stores/player-store'
import { audioEngine } from '@/lib/audio/audio-engine'
import { cn } from '@/lib/utils'

const log = (...args: unknown[]) => console.log('[SeekBar]', ...args)

function formatTime(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) return '0:00'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

export function SeekBar({
  currentTime,
  duration,
  bufferedProgress = 0,
  className,
  timeClassName,
  trackClassName,
  thumbClassName,
  fillClassName,
}: {
  currentTime: number
  duration: number
  bufferedProgress?: number
  className?: string
  timeClassName?: string
  trackClassName?: string
  thumbClassName?: string
  fillClassName?: string
}) {
  const trackRef = useRef<HTMLDivElement>(null)
  const isDraggingRef = useRef(false)
  const dragProgressRef = useRef(0)
  const [, forceRender] = useState(0)

  const progress = duration > 0 ? currentTime / duration : 0
  const displayProgress = isDraggingRef.current ? dragProgressRef.current : progress
  const displayTime = isDraggingRef.current ? dragProgressRef.current * duration : currentTime

  // Safety: ensure suppressTimeUpdate is cleared if component unmounts mid-drag
  useEffect(() => {
    return () => {
      if (isDraggingRef.current) {
        log('unmount mid-drag, clearing suppressTimeUpdate')
        audioEngine.setSuppressTimeUpdate(false)
        isDraggingRef.current = false
      }
    }
  }, [])

  const getProgressFromPointer = useCallback((clientX: number) => {
    const track = trackRef.current
    if (!track) return 0
    const rect = track.getBoundingClientRect()
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
  }, [])

  const handlePointerDown = (e: React.PointerEvent) => {
    if (duration <= 0) {
      log('pointerDown ignored: duration=', duration)
      return
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    const p = getProgressFromPointer(e.clientX)
    isDraggingRef.current = true
    dragProgressRef.current = p
    log('pointerDown: progress=', p.toFixed(3), 'time=', (p * duration).toFixed(1), 'duration=', duration)
    audioEngine.setSuppressTimeUpdate(true)
    forceRender((n) => n + 1)
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current) return
    const p = getProgressFromPointer(e.clientX)
    dragProgressRef.current = p
    forceRender((n) => n + 1)
  }

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isDraggingRef.current) {
      log('pointerUp ignored: not dragging')
      return
    }
    const p = getProgressFromPointer(e.clientX)
    const time = p * duration
    log('pointerUp: progress=', p.toFixed(3), 'seekTo=', time.toFixed(1), 'duration=', duration)
    isDraggingRef.current = false
    audioEngine.seek(time)
    usePlayerStore.getState().updateTime(time)
    audioEngine.setSuppressTimeUpdate(false)
    forceRender((n) => n + 1)
  }

  return (
    <div className={cn('flex items-center gap-2 w-full', className)}>
      <span className={cn('text-xs text-muted-foreground w-10 text-right', timeClassName)}>
        {formatTime(displayTime)}
      </span>
      <div
        ref={trackRef}
        className="relative flex-1 h-5 flex items-center cursor-pointer touch-none select-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <div className={cn('w-full h-1.5 rounded-full bg-muted relative overflow-hidden', trackClassName)}>
          {bufferedProgress > 0 && (
            <div
              className="absolute inset-y-0 left-0 bg-muted-foreground/20 rounded-full"
              style={{ width: `${Math.min(bufferedProgress, 1) * 100}%` }}
            />
          )}
          <div
            className={cn('absolute inset-y-0 left-0 bg-primary rounded-full', fillClassName)}
            style={{ width: `${displayProgress * 100}%` }}
          />
        </div>
        <div
          className={cn(
            'absolute size-4 rounded-full border border-primary bg-white shadow-sm ring-ring/50 transition-shadow hover:ring-4',
            thumbClassName
          )}
          style={{ left: `calc(${displayProgress * 100}% - 8px)` }}
        />
      </div>
      <span className={cn('text-xs text-muted-foreground w-10', timeClassName)}>
        {formatTime(duration)}
      </span>
    </div>
  )
}
