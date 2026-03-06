import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import {
  ArrowLeft,
  Play,
  Pause,
  BookOpen,
  Clock,
  Bookmark,
  Trash2,
  Loader2,
  CheckCircle2,
  Subtitles,
  Share2,
  Download,
  HardDrive,
  X,
  Send,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useLibraryItem, useRemoveFromLibrary } from '@/hooks/use-library'
import { usePlayerStore } from '@/stores/player-store'
import { loadSavedProgress } from '@/hooks/use-playback-persist'
import { addBookmark, getBookmarks, deleteBookmark } from '@/lib/db/bookmarks'
import { getProgress } from '@/lib/db/playback'
import { useTranscription, MODEL_OPTIONS } from '@/hooks/use-transcription'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { db } from '@/lib/db/index'
import { useAuth } from '@/lib/supabase/auth-context'
import { ShareBookDialog } from '@/components/social/ShareBookDialog'
import { SendBookDialog } from '@/components/transfer/SendBookDialog'
import { AuthorLinks } from '@/components/common/AuthorLink'
import { useBookSave } from '@/hooks/use-book-save'
import { Progress } from '@/components/ui/progress'
import type { Chapter } from '@/types/book'

function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  const secs = Math.floor(seconds % 60)
  if (hours > 0) return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  return `${mins}:${String(secs).padStart(2, '0')}`
}

function formatDurationShort(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  if (hours > 0) return `${hours}h ${mins}m`
  return `${mins}m`
}

function ChapterRow({
  chapter,
  isActive,
  onPlay,
}: {
  chapter: Chapter
  isActive: boolean
  onPlay: () => void
}) {
  return (
    <button
      onClick={onPlay}
      className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-left transition-colors hover:bg-accent ${
        isActive ? 'bg-accent' : ''
      }`}
    >
      <span className="text-xs text-muted-foreground w-6 text-right shrink-0">
        {chapter.index + 1}
      </span>
      <span className={`flex-1 text-sm truncate ${isActive ? 'font-medium' : ''}`}>
        {chapter.title}
      </span>
      {chapter.duration > 0 && (
        <span className="text-xs text-muted-foreground shrink-0">
          {formatDuration(chapter.duration)}
        </span>
      )}
      {isActive && <Play className="h-3 w-3 text-primary shrink-0" />}
    </button>
  )
}

function TranscriptionCard({ bookId, chapters }: { bookId: string; chapters: Chapter[] }) {
  const { modelProgress, loadModel, transcribeChapter, isModelReady } = useTranscription()
  const [selectedModel] = useState<string>(MODEL_OPTIONS[0].id)
  const [transcribingIndex, setTranscribingIndex] = useState<number | null>(null)

  const { data: transcribedChapters = [] } = useQuery({
    queryKey: ['transcription-status', bookId],
    queryFn: async () => {
      const results = await db.transcriptions
        .where('[bookId+chapterIndex]')
        .between([bookId, 0], [bookId, chapters.length])
        .toArray()
      return results.map((r) => r.chapterIndex)
    },
    staleTime: 0,
  })

  const queryClient = useQueryClient()

  const handleTranscribe = async (chapterIndex: number) => {
    const chapter = chapters[chapterIndex]
    if (!chapter?.audioUrl) return
    setTranscribingIndex(chapterIndex)
    try {
      await transcribeChapter(bookId, chapterIndex, chapter.audioUrl, selectedModel)
      queryClient.invalidateQueries({ queryKey: ['transcription-status', bookId] })
    } finally {
      setTranscribingIndex(null)
    }
  }

  const isBusy = modelProgress.status === 'loading-model' || modelProgress.status === 'transcribing'

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Subtitles className="h-4 w-4" />
          Subtitles
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {!isModelReady ? (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              Download an AI model to generate subtitles from audio. The model runs locally in your browser.
            </p>
            <Button
              size="sm"
              onClick={() => loadModel(selectedModel)}
              disabled={isBusy}
            >
              {modelProgress.status === 'loading-model' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Subtitles className="h-4 w-4" />
              )}
              {modelProgress.status === 'loading-model'
                ? `Downloading... ${Math.round(modelProgress.progress)}%`
                : 'Download Whisper Model'}
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">
              {transcribedChapters.length}/{chapters.length} chapters transcribed.
              Enable subtitles in Settings to see them during playback.
            </p>
            {chapters.map((ch, i) => {
              const done = transcribedChapters.includes(i)
              const busy = transcribingIndex === i
              return (
                <div key={ch.id} className="flex items-center gap-2 text-sm">
                  <span className="flex-1 truncate text-xs">{ch.title}</span>
                  {done ? (
                    <Badge variant="secondary" className="text-[10px] shrink-0">Done</Badge>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-6 text-xs shrink-0"
                      disabled={isBusy}
                      onClick={() => handleTranscribe(i)}
                    >
                      {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Transcribe'}
                    </Button>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {isBusy && modelProgress.message && (
          <p className="text-xs text-muted-foreground">{modelProgress.message}</p>
        )}
      </CardContent>
    </Card>
  )
}

function BookDetailPage() {
  const { bookId } = Route.useParams()
  const { data: item, isLoading } = useLibraryItem(bookId)
  const removeMutation = useRemoveFromLibrary()
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const [shareOpen, setShareOpen] = useState(false)
  const [sendOpen, setSendOpen] = useState(false)
  const { saveBook, unsaveBook, cancelSave, isSaving, isSaved, isLocal, progress: saveProgress } = useBookSave(bookId)

  const currentBook = usePlayerStore((s) => s.currentBook)
  const currentChapterIndex = usePlayerStore((s) => s.currentChapterIndex)
  const currentTime = usePlayerStore((s) => s.currentTime)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const loadBook = usePlayerStore((s) => s.loadBook)
  const play = usePlayerStore((s) => s.play)
  const pause = usePlayerStore((s) => s.pause)

  const isThisBookPlaying = currentBook?.id === bookId

  const { data: bookmarks = [] } = useQuery({
    queryKey: ['bookmarks', bookId],
    queryFn: () => getBookmarks(bookId),
    staleTime: 0,
  })

  const { data: savedProgress } = useQuery({
    queryKey: ['progress', bookId],
    queryFn: () => getProgress(bookId),
    enabled: !!item?.lastPlayedAt,
    staleTime: 0,
  })

  const handlePlayFromStart = () => {
    if (!item) return
    console.log('[BookDetail] handlePlayFromStart')
    loadBook(item.book, item.chapters, 0, 0)
    play()
  }

  const handleResume = async () => {
    if (!item) return
    console.log('[BookDetail] handleResume: isThisBookPlaying=', isThisBookPlaying, 'isPlaying=', isPlaying)
    if (isThisBookPlaying) {
      if (isPlaying) {
        pause()
      } else {
        play()
      }
      return
    }
    const progress = await loadSavedProgress(item.id)
    console.log('[BookDetail] resuming with progress:', progress ? `chapter=${progress.chapterIndex} time=${progress.currentTime}` : 'none')
    loadBook(
      item.book,
      item.chapters,
      progress?.chapterIndex ?? 0,
      progress?.currentTime ?? 0
    )
    play()
  }

  const handlePlayChapter = (index: number) => {
    if (!item) return
    console.log('[BookDetail] handlePlayChapter:', index)
    loadBook(item.book, item.chapters, index, 0)
    play()
  }

  const handleAddBookmark = async () => {
    if (!item || !isThisBookPlaying) return
    const state = usePlayerStore.getState()
    await addBookmark({
      bookId: item.id,
      chapterIndex: state.currentChapterIndex,
      time: state.currentTime,
      createdAt: Date.now(),
    })
    queryClient.invalidateQueries({ queryKey: ['bookmarks', bookId] })
  }

  const handleDeleteBookmark = async (id: number) => {
    await deleteBookmark(id)
    queryClient.invalidateQueries({ queryKey: ['bookmarks', bookId] })
  }

  const handleJumpToBookmark = (chapterIndex: number, time: number) => {
    if (!item) return
    loadBook(item.book, item.chapters, chapterIndex, time)
    play()
  }

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!item) {
    return (
      <div className="flex-1 p-6 text-center">
        <p className="text-muted-foreground">Book not found in your library.</p>
        <Link to="/library">
          <Button variant="outline" className="mt-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Library
          </Button>
        </Link>
      </div>
    )
  }

  const { book, chapters } = item
  const authorName = book.authors.length > 0
    ? book.authors.map((a) => `${a.firstName} ${a.lastName}`.trim()).join(', ')
    : 'Unknown Author'

  return (
    <div className="flex-1 p-6 space-y-6">
      {/* Back nav */}
      <Link to="/library" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ArrowLeft className="h-4 w-4" />
        Library
      </Link>

      {/* Book header */}
      <div className="flex gap-6">
        {book.coverUrl ? (
          <img
            src={book.coverUrl}
            alt={book.title}
            className="h-40 w-28 rounded-lg object-cover shrink-0 shadow-md"
          />
        ) : (
          <div className="h-40 w-28 rounded-lg bg-muted flex items-center justify-center shrink-0">
            <BookOpen className="h-10 w-10 text-muted-foreground" />
          </div>
        )}
        <div className="min-w-0 flex-1 space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">{book.title}</h1>
          <AuthorLinks authors={book.authors} className="text-muted-foreground" />
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">{book.sourceType}</Badge>
            {book.language && <Badge variant="outline">{book.language}</Badge>}
            {book.totalDurationSeconds && (
              <Badge variant="outline">
                <Clock className="h-3 w-3 mr-1" />
                {formatDurationShort(book.totalDurationSeconds)}
              </Badge>
            )}
            {item.isFinished && (
              <Badge variant="default">
                <CheckCircle2 className="h-3 w-3 mr-1" />
                Finished
              </Badge>
            )}
            {isSaved && (
              <Badge variant="secondary">
                <HardDrive className="h-3 w-3 mr-1" />
                Saved Offline
              </Badge>
            )}
          </div>
          <div className="flex gap-2 pt-2">
            <Button onClick={handleResume}>
              {isThisBookPlaying && isPlaying ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              {isThisBookPlaying ? (isPlaying ? 'Pause' : 'Resume') : item.lastPlayedAt ? 'Resume' : 'Play'}
            </Button>
            {item.lastPlayedAt && (
              <Button variant="outline" onClick={handlePlayFromStart}>
                Play from Start
              </Button>
            )}
            {isThisBookPlaying && (
              <Button variant="outline" size="icon" onClick={handleAddBookmark}>
                <Bookmark className="h-4 w-4" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => removeMutation.mutate(item.id)}
              disabled={removeMutation.isPending}
            >
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
            {user && (
              <Button
                variant="outline"
                size="icon"
                onClick={() => setShareOpen(true)}
              >
                <Share2 className="h-4 w-4" />
              </Button>
            )}
            {user && (isLocal || isSaved) && (
              <Button
                variant="outline"
                onClick={() => setSendOpen(true)}
              >
                <Send className="h-4 w-4" />
                Send Book
              </Button>
            )}
            {!isLocal && !isSaved && !isSaving && (
              <Button variant="outline" onClick={saveBook}>
                <Download className="h-4 w-4" />
                Save Offline
              </Button>
            )}
            {isSaving && saveProgress && (
              <div className="flex items-center gap-2">
                <div className="w-32">
                  <Progress value={(saveProgress.downloaded / saveProgress.total) * 100} className="h-2" />
                </div>
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  {saveProgress.downloaded}/{saveProgress.total}
                </span>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={cancelSave}>
                  <X className="h-3 w-3" />
                </Button>
              </div>
            )}
            {!isLocal && isSaved && !isSaving && (
              <Button variant="outline" size="sm" onClick={unsaveBook}>
                <Trash2 className="h-3 w-3" />
                Remove Download
              </Button>
            )}
          </div>
          {isThisBookPlaying ? (
            <p className="text-xs text-muted-foreground pt-1">
              Playing Chapter {currentChapterIndex + 1} of {chapters.length} - {formatDuration(currentTime)}
            </p>
          ) : savedProgress ? (
            <p className="text-xs text-muted-foreground pt-1">
              Left off at Chapter {savedProgress.chapterIndex + 1} of {chapters.length} - {formatDuration(savedProgress.currentTime)}
            </p>
          ) : null}
        </div>
      </div>

      {/* Description */}
      {book.description && (
        <p className="text-sm text-muted-foreground leading-relaxed">
          {book.description.replace(/<[^>]*>/g, '')}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Chapters */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">
              Chapters ({chapters.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="h-[400px]">
              <div className="px-4 pb-4 space-y-0.5">
                {chapters.map((chapter, i) => (
                  <ChapterRow
                    key={chapter.id}
                    chapter={chapter}
                    isActive={isThisBookPlaying && currentChapterIndex === i}
                    onPlay={() => handlePlayChapter(i)}
                  />
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        <div className="space-y-6">
          {/* Bookmarks */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Bookmarks ({bookmarks.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {bookmarks.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No bookmarks yet. Play this book and tap the bookmark button to save your place.
                </p>
              ) : (
                <div className="space-y-2">
                  {bookmarks.map((bm) => (
                    <div key={bm.id} className="flex items-center gap-2">
                      <button
                        onClick={() => handleJumpToBookmark(bm.chapterIndex, bm.time)}
                        className="flex-1 text-left text-sm hover:text-primary transition-colors truncate"
                      >
                        <span className="font-medium">Ch. {bm.chapterIndex + 1}</span>
                        <span className="text-muted-foreground ml-1">
                          at {formatDuration(bm.time)}
                        </span>
                        {bm.label && (
                          <span className="text-muted-foreground ml-1">- {bm.label}</span>
                        )}
                      </button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => bm.id && handleDeleteBookmark(bm.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Transcription */}
          {chapters.length > 0 && (
            <TranscriptionCard bookId={bookId} chapters={chapters} />
          )}
        </div>
      </div>

      {user && (
        <ShareBookDialog
          open={shareOpen}
          onOpenChange={setShareOpen}
          bookRef={{
            id: book.id,
            sourceType: book.sourceType,
            sourceId: book.sourceId,
            title: book.title,
            authors: book.authors.map((a) => ({ firstName: a.firstName, lastName: a.lastName })),
            coverUrl: book.coverUrl,
          }}
        />
      )}
      {user && (isLocal || isSaved) && (
        <SendBookDialog
          open={sendOpen}
          onOpenChange={setSendOpen}
          book={book}
          chapters={chapters}
        />
      )}
    </div>
  )
}

export const Route = createFileRoute('/library/$bookId')({
  component: BookDetailPage,
})
