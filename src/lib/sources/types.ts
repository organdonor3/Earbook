import type { Book, Chapter, SourceType } from '@/types/book'

export interface SearchParams {
  query: string
  type?: 'title' | 'author' | 'all'
  language?: string
  genre?: string
  limit?: number
  offset?: number
}

export interface SearchResponse {
  books: Book[]
  totalResults: number
  hasMore: boolean
}

export interface AudioSource {
  readonly id: SourceType
  readonly name: string
  readonly description: string
  readonly hasAudio: boolean

  search(params: SearchParams): Promise<SearchResponse>
  getBookDetail(bookId: string): Promise<Book | null>
  getChapters(book: Book): Promise<Chapter[]>
}

export interface MetadataEnricher {
  readonly id: string
  enrichBook(book: Book): Promise<Partial<Book>>
}
