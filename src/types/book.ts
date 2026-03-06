export type SourceType = 'librivox' | 'internet-archive' | 'gutendex' | 'open-library' | 'local'

export interface Author {
  id: string
  firstName: string
  lastName: string
  birthYear?: number
  deathYear?: number
  openLibraryKey?: string
}

export interface Book {
  id: string
  sourceType: SourceType
  sourceId: string
  title: string
  authors: Author[]
  description?: string
  language: string
  genres: string[]
  coverUrl?: string
  totalDurationSeconds?: number
  numChapters?: number
  archiveIdentifier?: string
  archiveUrl?: string
  gutenbergId?: number
  openLibraryKey?: string
  publishYear?: number
  copyrightStatus: 'public_domain' | 'unknown'
}

export interface Chapter {
  id: string
  bookId: string
  title: string
  index: number
  audioUrl: string
  duration: number
  trackNumber?: string
}
