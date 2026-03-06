import type { SourceType, Book } from './book'

export interface SearchFilters {
  sources?: SourceType[]
  language?: string
  genre?: string
  sortBy?: 'relevance' | 'title' | 'date' | 'popularity'
}

export interface SearchQuery {
  query: string
  filters: SearchFilters
}

export interface AggregatedSearchResult {
  books: Book[]
  totalResults: number
  sourceBreakdown: Partial<Record<SourceType, { count: number; error?: string }>>
}
