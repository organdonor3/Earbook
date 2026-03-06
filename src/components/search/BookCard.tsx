import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Play, Loader2, BookOpen, Clock, Plus, Check, Share2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { chaptersQueryOptions } from '@/queries/search-queries'
import { usePlayerStore } from '@/stores/player-store'
import { useAddToLibrary } from '@/hooks/use-library'
import { useAuth } from '@/lib/supabase/auth-context'
import { ShareBookDialog } from '@/components/social/ShareBookDialog'
import { AuthorLinks } from '@/components/common/AuthorLink'
import type { Book } from '@/types/book'
import type { BookRef } from '@/types/social'

interface BookCardProps {
  book: Book
}

function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  if (hours > 0) return `${hours}h ${mins}m`
  return `${mins}m`
}

const EBOOK_ONLY_SOURCES = new Set(['gutendex'])

export function BookCard({ book }: BookCardProps) {
  const [loadingPlay, setLoadingPlay] = useState(false)
  const [added, setAdded] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const loadBook = usePlayerStore((s) => s.loadBook)
  const addToLibrary = useAddToLibrary()
  const isEbookOnly = EBOOK_ONLY_SOURCES.has(book.sourceType)
  const { user } = useAuth()

  const { refetch } = useQuery({
    ...chaptersQueryOptions(book),
    enabled: false,
  })

  const handlePlay = async () => {
    if (isEbookOnly) return
    setLoadingPlay(true)
    try {
      const { data: chapters } = await refetch()
      if (chapters && chapters.length > 0) {
        loadBook(book, chapters)
        usePlayerStore.getState().play()
      }
    } finally {
      setLoadingPlay(false)
    }
  }

  const handleAddToLibrary = async () => {
    const { data: chapters } = await refetch()
    addToLibrary.mutate({ book, chapters: chapters ?? [] }, {
      onSuccess: () => setAdded(true),
    })
  }

  const authorName = book.authors.length > 0
    ? book.authors.map((a) => `${a.firstName} ${a.lastName}`.trim()).join(', ')
    : 'Unknown Author'

  return (
    <Card className="flex flex-col hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex gap-3">
          {book.coverUrl ? (
            <img
              src={book.coverUrl}
              alt={book.title}
              className="h-20 w-14 rounded object-cover shrink-0"
            />
          ) : (
            <div className="h-20 w-14 rounded bg-muted flex items-center justify-center shrink-0">
              <BookOpen className="h-6 w-6 text-muted-foreground" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <CardTitle className="text-sm leading-tight line-clamp-2">
              {book.title}
            </CardTitle>
            <AuthorLinks authors={book.authors} className="text-xs text-muted-foreground mt-1 truncate block" />
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col justify-end gap-3 pt-0">
        <div className="flex flex-wrap gap-1">
          <Badge variant="secondary" className="text-xs">
            {book.sourceType}
          </Badge>
          {isEbookOnly && (
            <Badge variant="outline" className="text-xs">
              Ebook only
            </Badge>
          )}
          {book.language && (
            <Badge variant="outline" className="text-xs">
              {book.language}
            </Badge>
          )}
          {book.totalDurationSeconds && (
            <Badge variant="outline" className="text-xs">
              <Clock className="h-3 w-3 mr-1" />
              {formatDuration(book.totalDurationSeconds)}
            </Badge>
          )}
        </div>

        {book.description && (
          <p className="text-xs text-muted-foreground line-clamp-2">
            {book.description.replace(/<[^>]*>/g, '')}
          </p>
        )}

        <div className="flex gap-2">
          {isEbookOnly ? (
            <Badge variant="outline" className="flex-1 justify-center py-1.5 text-xs">
              <BookOpen className="h-3.5 w-3.5 mr-1" />
              Add to library to read along
            </Badge>
          ) : (
            <Button
              size="sm"
              className="flex-1"
              onClick={handlePlay}
              disabled={loadingPlay}
            >
              {loadingPlay ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              Play
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={handleAddToLibrary}
            disabled={added || addToLibrary.isPending}
          >
            {added ? (
              <Check className="h-4 w-4" />
            ) : addToLibrary.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
          </Button>
          {user && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShareOpen(true)}
            >
              <Share2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardContent>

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
    </Card>
  )
}
