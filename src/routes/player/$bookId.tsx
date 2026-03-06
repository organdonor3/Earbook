import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { ArrowLeft, Play, Pause, SkipBack, SkipForward } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SeekBar } from '@/components/player/SeekBar'
import { VisualizerCanvas } from '@/components/visualizer/VisualizerCanvas'
import { usePlayerStore } from '@/stores/player-store'

function PlayerPage() {
  const navigate = useNavigate()
  const [showControls, setShowControls] = useState(true)
  const currentBook = usePlayerStore((s) => s.currentBook)
  const currentChapter = usePlayerStore((s) => s.currentChapter)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const currentTime = usePlayerStore((s) => s.currentTime)
  const duration = usePlayerStore((s) => s.duration)
  const bufferedFraction = usePlayerStore((s) => s.bufferedFraction)
  const togglePlay = usePlayerStore((s) => s.togglePlay)
  const nextChapter = usePlayerStore((s) => s.nextChapter)
  const prevChapter = usePlayerStore((s) => s.prevChapter)

  return (
    <div
      className="fixed inset-0 bg-black cursor-pointer"
      onClick={() => setShowControls((s) => !s)}
    >
      {/* Visualizer fills the screen */}
      <VisualizerCanvas />

      {/* Overlay controls */}
      {showControls && (
        <div
          className="absolute inset-0 flex flex-col justify-between pointer-events-none"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top bar */}
          <div className="flex items-center gap-3 p-4 bg-gradient-to-b from-black/60 to-transparent pointer-events-auto">
            <Button
              variant="ghost"
              size="icon"
              className="text-white hover:bg-white/20"
              onClick={() => navigate({ to: '/' })}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="min-w-0">
              <p className="text-white font-medium text-sm truncate">
                {currentBook?.title ?? 'No book loaded'}
              </p>
              <p className="text-white/60 text-xs truncate">
                {currentChapter?.title ?? ''}
              </p>
            </div>
          </div>

          {/* Bottom controls */}
          <div className="p-4 bg-gradient-to-t from-black/60 to-transparent pointer-events-auto">
            {/* Seek bar */}
            <div className="mb-3">
              <SeekBar
                currentTime={currentTime}
                duration={duration}
                bufferedProgress={bufferedFraction}
                timeClassName="text-white/80"
                trackClassName="bg-white/20"
                fillClassName="bg-white"
                thumbClassName="border-white"
              />
            </div>

            {/* Playback controls */}
            <div className="flex items-center justify-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                className="text-white hover:bg-white/20 h-10 w-10"
                onClick={prevChapter}
              >
                <SkipBack className="h-5 w-5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="text-white hover:bg-white/20 h-14 w-14"
                onClick={togglePlay}
              >
                {isPlaying ? (
                  <Pause className="h-8 w-8" />
                ) : (
                  <Play className="h-8 w-8 ml-1" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="text-white hover:bg-white/20 h-10 w-10"
                onClick={nextChapter}
              >
                <SkipForward className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export const Route = createFileRoute('/player/$bookId')({
  component: PlayerPage,
})
