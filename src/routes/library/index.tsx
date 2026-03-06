import { useRef } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { Library, Search, Play, Pause, Trash2, BookOpen, Clock, Loader2, Upload, FolderOpen, HardDrive } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useLibraryItems, useRemoveFromLibrary } from '@/hooks/use-library'
import { usePlayerStore } from '@/stores/player-store'
import { loadSavedProgress } from '@/hooks/use-playback-persist'
import { useFileImport } from '@/hooks/use-file-import'
import { useQuery } from '@tanstack/react-query'
import { getProgress } from '@/lib/db/playback'
import { AuthorLinks } from '@/components/common/AuthorLink'
import type { LibraryItem } from '@/types/library'

function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  if (hours > 0) return `${hours}h ${mins}m`
  return `${mins}m`
}

function formatTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  const secs = Math.floor(seconds % 60)
  if (hours > 0) return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  return `${mins}:${String(secs).padStart(2, '0')}`
}

function LibraryBookCard({ item }: { item: LibraryItem }) {
  const loadBook = usePlayerStore((s) => s.loadBook)
  const play = usePlayerStore((s) => s.play)
  const removeMutation = useRemoveFromLibrary()

  // Live progress — only triggers re-renders for the actively playing book
  const liveChapterIndex = usePlayerStore((s) =>
    s.currentBook?.id === item.id ? s.currentChapterIndex : null
  )
  const liveTime = usePlayerStore((s) =>
    s.currentBook?.id === item.id ? s.currentTime : null
  )
  const liveIsPlaying = usePlayerStore((s) =>
    s.currentBook?.id === item.id ? s.isPlaying : false
  )
  const pause = usePlayerStore((s) => s.pause)
  const isLive = liveChapterIndex !== null

  // Load saved progress for this book (only when not actively playing)
  const { data: savedProgress } = useQuery({
    queryKey: ['progress', item.id],
    queryFn: () => getProgress(item.id),
    enabled: !!item.lastPlayedAt && !isLive,
    staleTime: 30_000,
  })

  const handlePlay = async () => {
    const progress = await loadSavedProgress(item.id)
    console.log('[Library] handlePlay:', item.book.title, 'progress:', progress ? `chapter=${progress.chapterIndex} time=${progress.currentTime}` : 'none')
    loadBook(
      item.book,
      item.chapters,
      progress?.chapterIndex ?? 0,
      progress?.currentTime ?? 0
    )
    play()
  }

  const authorName = item.book.authors.length > 0
    ? item.book.authors.map((a) => `${a.firstName} ${a.lastName}`.trim()).join(', ')
    : 'Unknown Author'

  // Build a progress summary string — prefer live values for the playing book
  const progressLabel = isLive
    ? `Ch. ${liveChapterIndex + 1}/${item.chapters.length} - ${formatTime(liveTime!)}`
    : savedProgress
    ? `Ch. ${savedProgress.chapterIndex + 1}/${item.chapters.length} - ${formatTime(savedProgress.currentTime)}`
    : null

  // Progress bar data
  const totalDuration = item.book.totalDurationSeconds || item.chapters.reduce((sum, ch) => sum + ch.duration, 0)
  const pChapter = isLive ? liveChapterIndex! : savedProgress ? savedProgress.chapterIndex : -1
  const pTime = isLive ? liveTime! : savedProgress ? savedProgress.currentTime : 0
  let elapsed = 0
  for (let i = 0; i < pChapter; i++) elapsed += item.chapters[i]?.duration ?? 0
  elapsed += pTime
  const overallProgress = totalDuration > 0 ? Math.min(elapsed / totalDuration, 1) : 0
  const chapterBoundaries: number[] = []
  let cum = 0
  for (let i = 0; i < item.chapters.length - 1; i++) {
    cum += item.chapters[i].duration
    chapterBoundaries.push(totalDuration > 0 ? cum / totalDuration : 0)
  }

  const handlePlayPause = () => {
    if (isLive) {
      liveIsPlaying ? pause() : play()
    } else {
      handlePlay()
    }
  }

  return (
    <Card className="flex flex-col hover:shadow-md transition-shadow">
      <Link to="/library/$bookId" params={{ bookId: item.id }} className="block">
        <CardHeader className="pb-3">
          <div className="flex gap-3">
            {item.book.coverUrl ? (
              <img
                src={item.book.coverUrl}
                alt={item.book.title}
                className="h-20 w-14 rounded object-cover shrink-0"
              />
            ) : (
              <div className="h-20 w-14 rounded bg-muted flex items-center justify-center shrink-0">
                <BookOpen className="h-6 w-6 text-muted-foreground" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <CardTitle className="text-sm leading-tight line-clamp-2">
                {item.book.title}
              </CardTitle>
              <AuthorLinks authors={item.book.authors} className="text-xs text-muted-foreground mt-1 truncate block" />
              <div className="flex flex-wrap gap-1 mt-2">
                {item.book.totalDurationSeconds && (
                  <Badge variant="outline" className="text-xs">
                    <Clock className="h-3 w-3 mr-1" />
                    {formatDuration(item.book.totalDurationSeconds)}
                  </Badge>
                )}
                {item.isFinished && (
                  <Badge variant="secondary" className="text-xs">Finished</Badge>
                )}
                {item.isSaved && (
                  <Badge variant="secondary" className="text-xs">
                    <HardDrive className="h-3 w-3 mr-1" />
                    Saved
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </CardHeader>
      </Link>

      <CardContent className="pt-0 mt-auto space-y-2">
        {progressLabel && (
          <p className="text-xs text-muted-foreground truncate">
            {isLive ? 'Playing' : 'Left off at'} {progressLabel}
          </p>
        )}
        {(isLive || savedProgress) && totalDuration > 0 && (
          <div className="relative h-1.5 rounded-full bg-muted overflow-hidden">
            <div
              className="absolute inset-y-0 left-0 bg-primary transition-[width] duration-500"
              style={{ width: `${overallProgress * 100}%` }}
            />
            {chapterBoundaries.map((pos, i) => (
              <div
                key={i}
                className="absolute inset-y-0 w-px bg-background/60"
                style={{ left: `${pos * 100}%` }}
              />
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <Button size="sm" className="flex-1" onClick={handlePlayPause}>
            {isLive && liveIsPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {isLive ? (liveIsPlaying ? 'Pause' : 'Resume') : item.lastPlayedAt ? 'Resume' : 'Play'}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => removeMutation.mutate(item.id)}
            disabled={removeMutation.isPending}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

function LibraryPage() {
  const { data: items, isLoading } = useLibraryItems()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { progress, importFromInput, importFolder, isImporting } = useFileImport()

  return (
    <div className="flex-1 p-6 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">Library</h1>
          <p className="text-muted-foreground">
            Your saved audiobooks and reading progress
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".mp3,.m4a,.wav,.ogg,.flac,.aac"
            className="hidden"
            onChange={importFromInput}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={isImporting}
          >
            <Upload className="h-4 w-4" />
            Import Files
          </Button>
          {'showDirectoryPicker' in window && (
            <Button
              variant="outline"
              size="sm"
              onClick={importFolder}
              disabled={isImporting}
            >
              <FolderOpen className="h-4 w-4" />
              Import Folder
            </Button>
          )}
        </div>
      </div>

      {isImporting && (
        <div className="flex items-center gap-3 rounded-lg border p-3 bg-muted/50">
          <Loader2 className="h-4 w-4 animate-spin shrink-0" />
          <div className="text-sm">
            {progress.phase === 'reading' && (
              <span>Reading metadata... ({progress.current}/{progress.total} files)</span>
            )}
            {progress.phase === 'grouping' && <span>Grouping files into books...</span>}
            {progress.phase === 'saving' && (
              <span>Saving to library... ({progress.current}/{progress.total} books)</span>
            )}
          </div>
        </div>
      )}

      {progress.phase === 'done' && (
        <div className="flex items-center gap-3 rounded-lg border border-green-200 p-3 bg-green-50 dark:border-green-800 dark:bg-green-950">
          <span className="text-sm text-green-700 dark:text-green-300">
            Successfully imported {progress.total} book{progress.total !== 1 ? 's' : ''}
          </span>
        </div>
      )}

      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      )}

      {items && items.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => (
            <LibraryBookCard key={item.id} item={item} />
          ))}
        </div>
      )}

      {items && items.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <Library className="mx-auto h-12 w-12 mb-4 opacity-20" />
          <p>Your library is empty</p>
          <p className="text-sm mt-1">Search for audiobooks or import your own files</p>
          <div className="flex justify-center gap-2 mt-4">
            <Link to="/search">
              <Button variant="outline">
                <Search className="mr-2 h-4 w-4" />
                Search Audiobooks
              </Button>
            </Link>
            <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
              <Upload className="mr-2 h-4 w-4" />
              Import Files
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

export const Route = createFileRoute('/library/')({
  component: LibraryPage,
})
