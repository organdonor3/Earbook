import { createFileRoute } from '@tanstack/react-router'
import { useState, useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, Loader2, AudioLines } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  openLibrarySearchOptions,
  audioSourceSearchOptions,
  searchQueryOptions,
} from '@/queries/search-queries'
import { BookCard } from '@/components/search/BookCard'
import { OLBookResultCard } from '@/components/search/OLBookResultCard'
import { SelectedBookBanner } from '@/components/search/SelectedBookBanner'
import type { OLBookDoc } from '@/lib/sources/open-library-api'
import type { SourceType } from '@/types/book'
import '@/lib/sources/init'

const SOURCE_OPTIONS: { id: SourceType; label: string }[] = [
  { id: 'librivox', label: 'LibriVox' },
  { id: 'internet-archive', label: 'Internet Archive' },
  { id: 'gutendex', label: 'Project Gutenberg' },
]

function SearchPage() {
  const [inputValue, setInputValue] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedBook, setSelectedBook] = useState<OLBookDoc | null>(null)
  const [directMode, setDirectMode] = useState(false)
  const [activeSources, setActiveSources] = useState<SourceType[]>([])

  const directFilters = activeSources.length > 0 ? { sources: activeSources } : {}

  // Phase 1: Open Library search
  const olSearch = useQuery(openLibrarySearchOptions(
    !directMode && !selectedBook ? searchQuery : '',
  ))

  // Phase 2: Audio source search (when OL book selected)
  const olAuthorKeys = selectedBook?.author_name?.map((name, i) => ({
    name,
    key: selectedBook.author_key?.[i] ?? '',
  })).filter((a) => a.key) ?? []

  const audioSearch = useQuery(audioSourceSearchOptions(
    selectedBook?.title ?? '',
    selectedBook?.author_name?.[0] ?? '',
    olAuthorKeys.length > 0 ? olAuthorKeys : undefined,
  ))

  // Direct mode: old search behavior
  const directSearch = useQuery(searchQueryOptions(
    directMode ? searchQuery : '',
    directFilters,
  ))

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault()
      const trimmed = inputValue.trim()
      if (trimmed) {
        setSearchQuery(trimmed)
        setSelectedBook(null)
      }
    },
    [inputValue],
  )

  const handleSelectBook = (doc: OLBookDoc) => {
    setSelectedBook(doc)
  }

  const handleClearSelection = () => {
    setSelectedBook(null)
  }

  const toggleSource = (id: SourceType) => {
    setActiveSources((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id],
    )
  }

  const toggleDirectMode = () => {
    setDirectMode((prev) => !prev)
    setSelectedBook(null)
  }

  const isSearching = directMode
    ? directSearch.isLoading || directSearch.isFetching
    : selectedBook
      ? audioSearch.isLoading || audioSearch.isFetching
      : olSearch.isLoading || olSearch.isFetching

  return (
    <div className="flex-1 p-6 space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Search</h1>
        <p className="text-muted-foreground">
          {directMode
            ? 'Search audio sources directly for audiobooks and ebooks'
            : 'Find the right book, then discover available audiobook versions'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="relative max-w-xl">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder={directMode ? 'Search by title, author, or keyword...' : 'Search for a book or author...'}
          className="pl-10"
        />
      </form>

      {/* Mode toggle + source filters */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant={directMode ? 'default' : 'outline'}
          size="sm"
          onClick={toggleDirectMode}
        >
          <AudioLines className="h-4 w-4" />
          {directMode ? 'Direct mode' : 'Search audio sources directly'}
        </Button>

        {directMode && (
          <>
            {SOURCE_OPTIONS.map((source) => (
              <Badge
                key={source.id}
                variant={activeSources.includes(source.id) ? 'default' : 'outline'}
                className="cursor-pointer select-none"
                onClick={() => toggleSource(source.id)}
              >
                {source.label}
              </Badge>
            ))}
            {activeSources.length > 0 && (
              <Badge
                variant="secondary"
                className="cursor-pointer select-none"
                onClick={() => setActiveSources([])}
              >
                Clear filters
              </Badge>
            )}
          </>
        )}
      </div>

      {/* Loading indicator */}
      {isSearching && searchQuery && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      )}

      {/* Direct mode results */}
      {directMode && directSearch.data && !directSearch.isFetching && (
        <>
          {directSearch.data.books.length > 0 ? (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Found {directSearch.data.totalResults} result{directSearch.data.totalResults !== 1 ? 's' : ''}
                {Object.keys(directSearch.data.sourceBreakdown).length > 1 && (
                  <span>
                    {' '}({Object.entries(directSearch.data.sourceBreakdown)
                      .filter(([, v]) => v.count > 0)
                      .map(([key, v]) => `${key}: ${v.count}`)
                      .join(', ')})
                  </span>
                )}
              </p>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {directSearch.data.books.map((book) => (
                  <BookCard key={book.id} book={book} />
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Search className="mx-auto h-12 w-12 mb-4 opacity-20" />
              <p>No results found for "{searchQuery}"</p>
              <p className="text-sm mt-1">Try a different search term</p>
            </div>
          )}
        </>
      )}

      {/* Phase 1: Open Library results */}
      {!directMode && !selectedBook && olSearch.data && !olSearch.isFetching && (
        <>
          {olSearch.data.docs.length > 0 ? (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Found {olSearch.data.numFound} book{olSearch.data.numFound !== 1 ? 's' : ''} matching "{searchQuery}" — select one to find audiobook versions
              </p>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {olSearch.data.docs.map((doc) => (
                  <OLBookResultCard
                    key={doc.key}
                    doc={doc}
                    onSelect={handleSelectBook}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Search className="mx-auto h-12 w-12 mb-4 opacity-20" />
              <p>No books found for "{searchQuery}"</p>
              <p className="text-sm mt-1">Try a different search term or search audio sources directly</p>
            </div>
          )}
        </>
      )}

      {/* Phase 2: Selected book + audio results */}
      {!directMode && selectedBook && (
        <div className="space-y-4">
          <SelectedBookBanner doc={selectedBook} onClear={handleClearSelection} />

          {audioSearch.data && !audioSearch.isFetching && (
            <>
              {audioSearch.data.books.length > 0 ? (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Found {audioSearch.data.totalResults} audiobook version{audioSearch.data.totalResults !== 1 ? 's' : ''}
                    {Object.keys(audioSearch.data.sourceBreakdown).length > 0 && (
                      <span>
                        {' '}({Object.entries(audioSearch.data.sourceBreakdown)
                          .filter(([, v]) => v.count > 0)
                          .map(([key, v]) => `${key}: ${v.count}`)
                          .join(', ')})
                      </span>
                    )}
                  </p>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {audioSearch.data.books.map((book) => (
                      <BookCard key={book.id} book={book} />
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <p>No audiobook versions found for this book</p>
                  <p className="text-sm mt-1">Try searching audio sources directly for a broader search</p>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Empty state */}
      {!searchQuery && !isSearching && (
        <div className="text-center py-12 text-muted-foreground">
          <Search className="mx-auto h-12 w-12 mb-4 opacity-20" />
          <p>Search for a book to get started</p>
          <p className="text-sm mt-1">
            We'll help you identify the exact book first, then find audiobook versions
          </p>
        </div>
      )}
    </div>
  )
}

export const Route = createFileRoute('/search')({
  component: SearchPage,
})
