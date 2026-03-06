import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BookOpen, Loader2, Search, X } from 'lucide-react'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { usePlayerStore } from '@/stores/player-store'
import {
  findMatchingGutenbergBook,
  fetchGutenbergText,
  parseTextIntoParagraphs,
  searchGutenbergBooks,
  type GutenbergSearchResult,
} from '@/lib/reader/ebook-fetcher'
import type { Book } from '@/types/book'

function useEbookText(book: Book | null, manualGutenbergId: number | null) {
  return useQuery({
    queryKey: ['ebook-text', book?.id, manualGutenbergId],
    queryFn: async () => {
      const gutenbergId = manualGutenbergId ?? (book ? await findMatchingGutenbergBook(book) : null)
      if (!gutenbergId) return null
      const text = await fetchGutenbergText(gutenbergId)
      if (!text) return null
      const paragraphs = parseTextIntoParagraphs(text)
      if (paragraphs.length === 0) return null
      return { paragraphs, gutenbergId }
    },
    enabled: !!book || !!manualGutenbergId,
    staleTime: Infinity,
  })
}

export function ReadAlongPanel() {
  const currentBook = usePlayerStore((s) => s.currentBook)
  const currentTime = usePlayerStore((s) => s.currentTime)
  const duration = usePlayerStore((s) => s.duration)
  const currentChapterIndex = usePlayerStore((s) => s.currentChapterIndex)
  const chapters = usePlayerStore((s) => s.chapters)

  const [isOpen, setIsOpen] = useState(false)
  const [showSearch, setShowSearch] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<GutenbergSearchResult[]>([])
  const [searching, setSearching] = useState(false)
  const [manualGutenbergId, setManualGutenbergId] = useState<number | null>(null)

  const { data: ebookData, isLoading } = useEbookText(currentBook, manualGutenbergId)
  const activeRef = useRef<HTMLParagraphElement>(null)

  // Reset manual selection when book changes
  useEffect(() => {
    setManualGutenbergId(null)
    setShowSearch(false)
    setSearchResults([])
  }, [currentBook?.id])

  const handleSearch = useCallback(async () => {
    if (!searchQuery.trim()) return
    setSearching(true)
    try {
      const results = await searchGutenbergBooks(searchQuery)
      setSearchResults(results)
    } finally {
      setSearching(false)
    }
  }, [searchQuery])

  const handleSelectBook = (id: number) => {
    setManualGutenbergId(id)
    setShowSearch(false)
    setSearchResults([])
    setSearchQuery('')
  }

  // Estimate which paragraph we're at based on % progress through the book
  const estimatedParagraphIndex = useMemo(() => {
    if (!ebookData || !chapters.length) return 0

    let totalDuration = 0
    let elapsedDuration = 0
    for (let i = 0; i < chapters.length; i++) {
      const chDur = chapters[i].duration || 0
      if (i < currentChapterIndex) {
        elapsedDuration += chDur
      } else if (i === currentChapterIndex) {
        elapsedDuration += Math.min(currentTime, chDur || duration)
      }
      totalDuration += chDur
    }

    if (totalDuration === 0) {
      const chapterProgress = currentChapterIndex / Math.max(chapters.length, 1)
      const withinChapter = duration > 0 ? currentTime / duration : 0
      const overallProgress = chapterProgress + withinChapter / Math.max(chapters.length, 1)
      return Math.floor(overallProgress * ebookData.paragraphs.length)
    }

    const overallProgress = elapsedDuration / totalDuration
    return Math.floor(overallProgress * ebookData.paragraphs.length)
  }, [ebookData, currentTime, duration, currentChapterIndex, chapters])

  // Auto-scroll to active paragraph
  useEffect(() => {
    if (activeRef.current && isOpen) {
      activeRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [estimatedParagraphIndex, isOpen])

  if (!currentBook) return null

  if (!isOpen) {
    return (
      <Button
        variant="outline"
        size="sm"
        className="fixed right-4 bottom-24 z-30"
        onClick={() => setIsOpen(true)}
        disabled={isLoading}
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <BookOpen className="h-4 w-4" />
        )}
        Read Along
      </Button>
    )
  }

  return (
    <div className="fixed right-0 top-0 bottom-20 w-96 z-30 border-l bg-background shadow-lg flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <h3 className="text-sm font-medium">Read Along</h3>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => setShowSearch(!showSearch)}
          >
            <Search className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setIsOpen(false)}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Search ebooks */}
      {showSearch && (
        <div className="border-b px-4 py-3 space-y-2">
          <p className="text-xs text-muted-foreground">Search Project Gutenberg for an ebook to read along with:</p>
          <form
            className="flex gap-2"
            onSubmit={(e) => { e.preventDefault(); handleSearch() }}
          >
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title or author..."
              className="h-8 text-sm"
            />
            <Button type="submit" size="sm" className="h-8 shrink-0" disabled={searching}>
              {searching ? <Loader2 className="h-3 w-3 animate-spin" /> : <Search className="h-3 w-3" />}
            </Button>
          </form>
          {searchResults.length > 0 && (
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {searchResults.map((r) => (
                <button
                  key={r.id}
                  onClick={() => handleSelectBook(r.id)}
                  className="w-full text-left rounded px-2 py-1.5 text-xs hover:bg-accent transition-colors"
                >
                  <p className="font-medium truncate">{r.title}</p>
                  {r.authors.length > 0 && (
                    <p className="text-muted-foreground truncate">{r.authors.join(', ')}</p>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {isLoading && (
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      )}

      {!isLoading && !ebookData && (
        <div className="flex-1 flex items-center justify-center p-6 text-center">
          <div className="text-muted-foreground space-y-3">
            <BookOpen className="mx-auto h-8 w-8 opacity-20" />
            <p className="text-sm">No matching ebook found automatically.</p>
            <Button variant="outline" size="sm" onClick={() => setShowSearch(true)}>
              <Search className="h-4 w-4" />
              Search for an ebook
            </Button>
          </div>
        </div>
      )}

      {ebookData && (
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-3">
            {ebookData.paragraphs.map((paragraph, i) => (
              <p
                key={i}
                ref={i === estimatedParagraphIndex ? activeRef : undefined}
                className={`text-sm leading-relaxed transition-colors ${
                  i === estimatedParagraphIndex
                    ? 'bg-primary/10 text-foreground rounded px-2 py-1 -mx-2'
                    : 'text-muted-foreground'
                }`}
              >
                {paragraph}
              </p>
            ))}
          </div>
        </ScrollArea>
      )}
    </div>
  )
}
