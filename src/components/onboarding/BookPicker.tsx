import { useState, useEffect, useRef } from 'react'
import { X, Search, Loader2 } from 'lucide-react'
import { Input } from '@/components/ui/input'

interface OpenLibraryResult {
  key: string
  title: string
  author_name?: string[]
  isbn?: string[]
  first_publish_year?: number
  cover_i?: number
}

export interface BookEntry {
  title: string
  author: string
  isbn: string | null
  coverUrl: string | null
  openLibraryKey: string | null
}

interface BookPickerProps {
  books: BookEntry[]
  onChange: (books: BookEntry[]) => void
}

export function BookPicker({ books, onChange }: BookPickerProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<OpenLibraryResult[]>([])
  const [searching, setSearching] = useState(false)
  const [showResults, setShowResults] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout>>()

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)

    if (query.trim().length < 2) {
      setResults([])
      setSearching(false)
      return
    }

    setSearching(true)
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://openlibrary.org/search.json?q=${encodeURIComponent(query.trim())}&limit=8&fields=key,title,author_name,isbn,first_publish_year,cover_i`
        )
        const data = await res.json()
        setResults(data.docs ?? [])
      } catch {
        setResults([])
      } finally {
        setSearching(false)
      }
    }, 400)

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [query])

  // Close results on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowResults(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const handleSelect = (result: OpenLibraryResult) => {
    const isbn = result.isbn?.[0] ?? null
    const entry: BookEntry = {
      title: result.title,
      author: result.author_name?.[0] ?? '',
      isbn,
      coverUrl: result.cover_i
        ? `https://covers.openlibrary.org/b/id/${result.cover_i}-M.jpg`
        : null,
      openLibraryKey: result.key ?? null,
    }
    onChange([...books, entry])
    setQuery('')
    setResults([])
    setShowResults(false)
  }

  const handleRemove = (index: number) => {
    onChange(books.filter((_, i) => i !== index))
  }

  const isAlreadySelected = (result: OpenLibraryResult) => {
    return books.some(
      (b) =>
        (b.openLibraryKey && b.openLibraryKey === result.key) ||
        (b.isbn && result.isbn?.includes(b.isbn))
    )
  }

  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-sm font-medium">Name a few books you love</h3>
        <p className="text-xs text-muted-foreground mt-1">
          Search and select up to 5 books to help personalize your recommendations
        </p>
      </div>

      {/* Selected books */}
      {books.length > 0 && (
        <div className="space-y-2">
          {books.map((book, i) => (
            <div
              key={i}
              className="flex items-center gap-3 rounded-md border p-2"
            >
              {book.coverUrl ? (
                <img
                  src={book.coverUrl}
                  alt={book.title}
                  className="h-12 w-9 rounded-sm object-cover flex-shrink-0"
                />
              ) : (
                <div className="h-12 w-9 rounded-sm bg-muted flex items-center justify-center flex-shrink-0">
                  <span className="text-[10px] text-muted-foreground">?</span>
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{book.title}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {book.author}
                  {book.isbn && (
                    <span className="ml-2 text-muted-foreground/60">
                      ISBN {book.isbn}
                    </span>
                  )}
                </p>
              </div>
              <button
                onClick={() => handleRemove(i)}
                className="flex-shrink-0 rounded-full hover:bg-muted p-1"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Search input */}
      {books.length < 5 && (
        <div ref={containerRef} className="relative">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search for a book..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setShowResults(true)
              }}
              onFocus={() => setShowResults(true)}
              className="pl-9"
            />
            {searching && (
              <Loader2 className="absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
            )}
          </div>

          {/* Results dropdown */}
          {showResults && (results.length > 0 || (searching && query.length >= 2)) && (
            <div className="absolute z-50 mt-1 w-full rounded-md border bg-popover shadow-md max-h-[280px] overflow-y-auto">
              {results.length === 0 && searching ? (
                <div className="flex items-center justify-center py-6">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                </div>
              ) : results.length === 0 && query.length >= 2 && !searching ? (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  No results found
                </p>
              ) : (
                results.map((result) => {
                  const selected = isAlreadySelected(result)
                  return (
                    <button
                      key={result.key}
                      disabled={selected}
                      onClick={() => handleSelect(result)}
                      className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {result.cover_i ? (
                        <img
                          src={`https://covers.openlibrary.org/b/id/${result.cover_i}-S.jpg`}
                          alt=""
                          className="h-10 w-7 rounded-sm object-cover flex-shrink-0"
                        />
                      ) : (
                        <div className="h-10 w-7 rounded-sm bg-muted flex-shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                          {result.title}
                          {result.first_publish_year && (
                            <span className="ml-1 text-xs text-muted-foreground font-normal">
                              ({result.first_publish_year})
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {result.author_name?.join(', ') ?? 'Unknown author'}
                          {result.isbn?.[0] && (
                            <span className="ml-2 text-muted-foreground/60">
                              ISBN {result.isbn[0]}
                            </span>
                          )}
                        </p>
                      </div>
                    </button>
                  )
                })
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
