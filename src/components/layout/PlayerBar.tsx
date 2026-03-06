import { useState } from 'react'
import { usePlayerStore } from '@/stores/player-store'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Maximize2, SlidersHorizontal, Timer, Loader2 } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { cn } from '@/lib/utils'
import { EqualizerPanel } from '@/components/player/EqualizerPanel'
import { SeekBar } from '@/components/player/SeekBar'
import { useSleepTimerStore, formatRemaining } from '@/hooks/use-sleep-timer'

export function PlayerBar() {
  const [eqOpen, setEqOpen] = useState(false)
  const [sleepOpen, setSleepOpen] = useState(false)
  const currentBook = usePlayerStore((s) => s.currentBook)
  const currentChapter = usePlayerStore((s) => s.currentChapter)
  const currentChapterIndex = usePlayerStore((s) => s.currentChapterIndex)
  const chapters = usePlayerStore((s) => s.chapters)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const isBuffering = usePlayerStore((s) => s.isBuffering)
  const currentTime = usePlayerStore((s) => s.currentTime)
  const duration = usePlayerStore((s) => s.duration)
  const bufferedFraction = usePlayerStore((s) => s.bufferedFraction)
  const volume = usePlayerStore((s) => s.volume)
  const togglePlay = usePlayerStore((s) => s.togglePlay)
  const nextChapter = usePlayerStore((s) => s.nextChapter)
  const prevChapter = usePlayerStore((s) => s.prevChapter)
  const setVolume = usePlayerStore((s) => s.setVolume)
  const sleepRemaining = useSleepTimerStore((s) => s.remainingSeconds)
  const sleepIsActive = useSleepTimerStore((s) => s.isActive)
  const startSleepTimer = useSleepTimerStore((s) => s.startTimer)
  const stopSleepTimer = useSleepTimerStore((s) => s.stopTimer)

  if (!currentBook) return null

  const prevChapterLabel = currentChapterIndex > 0 ? chapters[currentChapterIndex - 1]?.title : null
  const nextChapterLabel = currentChapterIndex < chapters.length - 1 ? chapters[currentChapterIndex + 1]?.title : null

  const handleVolumeChange = (value: number[]) => {
    setVolume(value[0] / 100)
  }

  const toggleMute = () => {
    setVolume(volume > 0 ? 0 : 1)
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40">
      {/* Sleep Timer Panel */}
      {sleepOpen && (
        <div className="border-t border-x rounded-t-lg bg-background/95 backdrop-blur mx-4 max-w-[200px] ml-auto mr-[220px] p-3">
          <p className="text-xs font-medium mb-2">Sleep Timer</p>
          {sleepIsActive ? (
            <div className="space-y-2">
              <p className="text-sm text-center font-mono">{formatRemaining(sleepRemaining)}</p>
              <Button variant="outline" size="sm" className="w-full" onClick={() => { stopSleepTimer(); setSleepOpen(false) }}>
                Cancel Timer
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-1.5">
              {[15, 30, 45, 60].map((mins) => (
                <Button
                  key={mins}
                  variant="outline"
                  size="sm"
                  onClick={() => { startSleepTimer(mins); setSleepOpen(false) }}
                >
                  {mins}m
                </Button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* EQ Panel */}
      {eqOpen && (
        <div className="border-t border-x rounded-t-lg bg-background/95 backdrop-blur mx-4 max-w-sm ml-auto">
          <EqualizerPanel />
        </div>
      )}

      <div className="border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex items-center h-20 px-4 gap-4">
        {/* Book info */}
        <div className="flex items-center gap-3 min-w-0 w-1/4">
          {currentBook.coverUrl ? (
            <img
              src={currentBook.coverUrl}
              alt={currentBook.title}
              className="h-12 w-12 rounded object-cover shrink-0"
            />
          ) : (
            <div className="h-12 w-12 rounded bg-muted flex items-center justify-center shrink-0">
              <span className="text-xs text-muted-foreground">No cover</span>
            </div>
          )}
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{currentBook.title}</p>
            <p className="text-xs text-muted-foreground truncate">
              {currentChapter?.title ?? 'Unknown chapter'}
            </p>
          </div>
        </div>

        {/* Playback controls + seek */}
        <div className="flex-1 flex flex-col items-center gap-1 max-w-xl">
          <div className="flex items-center gap-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={prevChapter}>
                  <SkipBack className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {prevChapterLabel ? `Prev: ${prevChapterLabel}` : 'Restart chapter'}
              </TooltipContent>
            </Tooltip>
            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10"
              onClick={togglePlay}
            >
              {isBuffering ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : isPlaying ? (
                <Pause className="h-5 w-5" />
              ) : (
                <Play className="h-5 w-5 ml-0.5" />
              )}
            </Button>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={nextChapter} disabled={currentChapterIndex >= chapters.length - 1}>
                  <SkipForward className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {nextChapterLabel ? `Next: ${nextChapterLabel}` : 'Last chapter'}
              </TooltipContent>
            </Tooltip>
          </div>

          <SeekBar currentTime={currentTime} duration={duration} bufferedProgress={bufferedFraction} />
        </div>

        {/* Volume + EQ + Visualizer */}
        <div className="hidden sm:flex items-center gap-2 w-1/4 justify-end">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={eqOpen ? 'secondary' : 'ghost'}
                size="icon"
                className="h-8 w-8"
                onClick={() => setEqOpen(!eqOpen)}
              >
                <SlidersHorizontal className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Equalizer</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={sleepOpen ? 'secondary' : sleepIsActive ? 'outline' : 'ghost'}
                size="icon"
                className="h-8 w-8 relative"
                onClick={() => setSleepOpen(!sleepOpen)}
              >
                <Timer className="h-4 w-4" />
                {sleepIsActive && (
                  <span className="absolute -top-1 -right-1 text-[10px] font-mono bg-primary text-primary-foreground rounded-full px-1 leading-tight">
                    {formatRemaining(sleepRemaining)}
                  </span>
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>Sleep timer</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Link to="/player/$bookId" params={{ bookId: currentBook.id }}>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <Maximize2 className="h-4 w-4" />
                </Button>
              </Link>
            </TooltipTrigger>
            <TooltipContent>Open visualizer</TooltipContent>
          </Tooltip>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={toggleMute}>
            {volume === 0 ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </Button>
          <Slider
            value={[volume * 100]}
            max={100}
            step={1}
            onValueChange={handleVolumeChange}
            className={cn("w-24")}
          />
        </div>
      </div>
      </div>
    </div>
  )
}
