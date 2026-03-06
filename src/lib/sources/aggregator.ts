import { sourceRegistry } from './source-registry'
import type { SearchParams } from './types'
import type { Book, SourceType } from '@/types/book'

export interface AggregatedSearchResult {
  books: Book[]
  totalResults: number
  sourceBreakdown: Record<string, { count: number; error?: string }>
}

export interface SearchFilters {
  sources?: SourceType[]
  language?: string
  genre?: string
  type?: 'title' | 'author' | 'all'
}

function normalizeForDedup(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function deduplicateBooks(books: Book[]): Book[] {
  const seen = new Map<string, Book>()

  for (const book of books) {
    const authorKey = book.authors.length > 0
      ? book.authors[0].lastName.toLowerCase()
      : ''
    const key = `${normalizeForDedup(book.title)}::${authorKey}`

    const existing = seen.get(key)
    if (!existing) {
      seen.set(key, book)
    } else {
      // Prefer audiobooks over ebooks, prefer more metadata
      if (existing.sourceType === 'gutendex' && book.sourceType !== 'gutendex') {
        seen.set(key, book)
      }
    }
  }

  return Array.from(seen.values())
}

export async function searchAll(
  query: string,
  filters: SearchFilters = {},
): Promise<AggregatedSearchResult> {
  const allSources = filters.sources
    ? sourceRegistry.getAllSources().filter((s) => filters.sources!.includes(s.id))
    : sourceRegistry.getAudioSources()

  const searchParams: SearchParams = {
    query,
    type: filters.type ?? 'all',
    language: filters.language,
    genre: filters.genre,
    limit: 20,
    offset: 0,
  }

  const sourceBreakdown: Record<string, { count: number; error?: string }> = {}

  const results = await Promise.allSettled(
    allSources.map((source) => source.search(searchParams))
  )

  const allBooks: Book[] = []

  results.forEach((result, i) => {
    const sourceId = allSources[i].id
    if (result.status === 'fulfilled') {
      allBooks.push(...result.value.books)
      sourceBreakdown[sourceId] = { count: result.value.books.length }
    } else {
      sourceBreakdown[sourceId] = { count: 0, error: String(result.reason) }
    }
  })

  const deduplicated = deduplicateBooks(allBooks)

  return {
    books: deduplicated,
    totalResults: deduplicated.length,
    sourceBreakdown,
  }
}

/**
 * Search audio sources using known-correct metadata from Open Library.
 * Constructs a targeted query and attaches OL author keys to results.
 */
export async function searchAudioSources(
  title: string,
  author: string,
  olAuthorKeys?: { name: string; key: string }[],
): Promise<AggregatedSearchResult> {
  const audioSources = sourceRegistry.getAudioSources()
  const query = `${title} ${author}`.trim()

  const searchParams: SearchParams = {
    query,
    type: 'title',
    limit: 20,
    offset: 0,
  }

  const sourceBreakdown: Record<string, { count: number; error?: string }> = {}

  const results = await Promise.allSettled(
    audioSources.map((source) => source.search(searchParams))
  )

  const allBooks: Book[] = []

  results.forEach((result, i) => {
    const sourceId = audioSources[i].id
    if (result.status === 'fulfilled') {
      allBooks.push(...result.value.books)
      sourceBreakdown[sourceId] = { count: result.value.books.length }
    } else {
      sourceBreakdown[sourceId] = { count: 0, error: String(result.reason) }
    }
  })

  const deduplicated = deduplicateBooks(allBooks)

  // Attach OL author keys to matching authors on results
  if (olAuthorKeys && olAuthorKeys.length > 0) {
    for (const book of deduplicated) {
      for (const bookAuthor of book.authors) {
        const match = olAuthorKeys.find((ok) =>
          ok.name.toLowerCase().includes(bookAuthor.lastName.toLowerCase()) ||
          bookAuthor.lastName.toLowerCase().includes(ok.name.split(' ').pop()?.toLowerCase() ?? '')
        )
        if (match) {
          bookAuthor.openLibraryKey = match.key
        }
      }
    }
  }

  return {
    books: deduplicated,
    totalResults: deduplicated.length,
    sourceBreakdown,
  }
}
