import { Play, Pause, SkipBack, SkipForward, Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SeekBar } from '@/components/player/SeekBar'
import { usePlayerStore } from '@/stores/player-store'
import { useRoomStore } from '@/stores/room-store'
import type { PlaybackSyncPayload } from '@/types/social'

interface RoomPlayerControlsProps {
  isHost: boolean
  sendSync: (payload: PlaybackSyncPayload) => void
}

function formatTime(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) return '0:00'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

export function RoomPlayerControls({ isHost, sendSync }: RoomPlayerControlsProps) {
  const currentTime = usePlayerStore((s) => s.currentTime)
  const duration = usePlayerStore((s) => s.duration)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const bufferedFraction = usePlayerStore((s) => s.bufferedFraction)
  const currentChapterIndex = usePlayerStore((s) => s.currentChapterIndex)
  const chapters = usePlayerStore((s) => s.chapters)
  const currentChapter = usePlayerStore((s) => s.currentChapter)
  const togglePlay = usePlayerStore((s) => s.togglePlay)
  const nextChapter = usePlayerStore((s) => s.nextChapter)
  const prevChapter = usePlayerStore((s) => s.prevChapter)

  const syncedCurrentTime = useRoomStore((s) => s.syncedCurrentTime)
  const syncedIsPlaying = useRoomStore((s) => s.syncedIsPlaying)
  const syncedChapterIndex = useRoomStore((s) => s.syncedChapterIndex)

  const broadcastSync = (
    action: PlaybackSyncPayload['action'],
    overrides?: Partial<Pick<PlaybackSyncPayload, 'chapterIndex' | 'currentTime' | 'isPlaying'>>,
  ) => {
    sendSync({
      action,
      chapterIndex: overrides?.chapterIndex ?? currentChapterIndex,
      currentTime: overrides?.currentTime ?? currentTime,
      isPlaying: overrides?.isPlaying ?? isPlaying,
      timestamp: Date.now(),
    })
  }

  const handleTogglePlay = () => {
    togglePlay()
    broadcastSync(isPlaying ? 'pause' : 'play', { isPlaying: !isPlaying })
  }

  const handleNextChapter = () => {
    if (currentChapterIndex < chapters.length - 1) {
      nextChapter()
      broadcastSync('chapter_change', {
        chapterIndex: currentChapterIndex + 1,
        currentTime: 0,
        isPlaying: true,
      })
    }
  }

  const handlePrevChapter = () => {
    prevChapter()
    const willRestart = currentTime > 3
    broadcastSync(willRestart ? 'seek' : 'chapter_change', {
      chapterIndex: willRestart ? currentChapterIndex : Math.max(0, currentChapterIndex - 1),
      currentTime: 0,
    })
  }

  // Host: full controls
  if (isHost) {
    return (
      <div className="flex flex-col gap-3 p-4 rounded-lg border bg-card">
        <p className="text-xs text-muted-foreground text-center">
          Chapter {currentChapterIndex + 1} of {chapters.length}
          {currentChapter ? ` — ${currentChapter.title}` : ''}
        </p>

        <SeekBar
          currentTime={currentTime}
          duration={duration}
          bufferedProgress={bufferedFraction}
        />

        <div className="flex items-center justify-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            className="h-10 w-10"
            onClick={handlePrevChapter}
          >
            <SkipBack className="h-5 w-5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-14 w-14"
            onClick={handleTogglePlay}
          >
            {isPlaying ? (
              <Pause className="h-7 w-7" />
            ) : (
              <Play className="h-7 w-7 ml-0.5" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-10 w-10"
            onClick={handleNextChapter}
            disabled={currentChapterIndex >= chapters.length - 1}
          >
            <SkipForward className="h-5 w-5" />
          </Button>
        </div>
      </div>
    )
  }

  // Participant: display-only synced state
  return (
    <div className="flex flex-col gap-3 p-4 rounded-lg border bg-card">
      <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
        <Lock className="h-3.5 w-3.5" />
        <span>Host is controlling playback</span>
      </div>

      <p className="text-xs text-muted-foreground text-center">
        Chapter {syncedChapterIndex + 1}
      </p>

      {/* Time display for participants */}
      <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
        <span>{formatTime(syncedCurrentTime)}</span>
        <span>{syncedIsPlaying ? 'Playing' : 'Paused'}</span>
      </div>

      {/* Static progress indicator */}
      <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
        <div
          className="h-full bg-primary rounded-full transition-all duration-500"
          style={{
            width: duration > 0 ? `${(syncedCurrentTime / duration) * 100}%` : '0%',
          }}
        />
      </div>

      <div className="flex items-center justify-center">
        <div className="h-14 w-14 flex items-center justify-center rounded-full bg-muted">
          {syncedIsPlaying ? (
            <Pause className="h-7 w-7 text-muted-foreground" />
          ) : (
            <Play className="h-7 w-7 ml-0.5 text-muted-foreground" />
          )}
        </div>
      </div>
    </div>
  )
}
