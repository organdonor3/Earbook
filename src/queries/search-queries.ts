import { queryOptions } from '@tanstack/react-query'
import { searchAll, searchAudioSources, type SearchFilters } from '@/lib/sources/aggregator'
import { sourceRegistry } from '@/lib/sources/source-registry'
import { searchBooks, getAuthorDetail, getAuthorWorks } from '@/lib/sources/open-library-api'
import type { Book } from '@/types/book'

export function searchQueryOptions(query: string, filters: SearchFilters = {}) {
  return queryOptions({
    queryKey: ['search', { query, ...filters }] as const,
    queryFn: () => searchAll(query, filters),
    enabled: query.trim().length > 0,
    staleTime: 5 * 60 * 1000,
  })
}

export function openLibrarySearchOptions(query: string) {
  return queryOptions({
    queryKey: ['ol-search', query] as const,
    queryFn: () => searchBooks(query, 20),
    enabled: query.trim().length >= 2,
    staleTime: 10 * 60 * 1000,
  })
}

export function audioSourceSearchOptions(
  title: string,
  author: string,
  olAuthorKeys?: { name: string; key: string }[],
) {
  return queryOptions({
    queryKey: ['audio-search', { title, author }] as const,
    queryFn: () => searchAudioSources(title, author, olAuthorKeys),
    enabled: title.trim().length > 0,
    staleTime: 5 * 60 * 1000,
  })
}

export function authorDetailOptions(authorKey: string) {
  return queryOptions({
    queryKey: ['author-detail', authorKey] as const,
    queryFn: () => getAuthorDetail(authorKey),
    enabled: !!authorKey,
    staleTime: 30 * 60 * 1000,
  })
}

export function authorWorksOptions(authorKey: string) {
  return queryOptions({
    queryKey: ['author-works', authorKey] as const,
    queryFn: () => getAuthorWorks(authorKey),
    enabled: !!authorKey,
    staleTime: 30 * 60 * 1000,
  })
}

export function bookDetailQueryOptions(sourceType: string, sourceId: string) {
  return queryOptions({
    queryKey: ['book', sourceType, sourceId] as const,
    queryFn: async (): Promise<Book | null> => {
      const source = sourceRegistry.getSource(sourceType)
      if (!source) return null
      return source.getBookDetail(sourceId)
    },
    enabled: !!sourceType && !!sourceId,
    staleTime: 30 * 60 * 1000,
  })
}

export function chaptersQueryOptions(book: Book | null) {
  return queryOptions({
    queryKey: ['chapters', book?.id] as const,
    queryFn: async () => {
      if (!book) return []
      const source = sourceRegistry.getSource(book.sourceType)
      if (!source) return []
      return source.getChapters(book)
    },
    enabled: !!book,
    staleTime: 60 * 60 * 1000,
  })
}
