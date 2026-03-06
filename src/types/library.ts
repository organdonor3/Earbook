import type { Book, Chapter } from './book'

export interface LibraryItem {
  id: string
  book: Book
  chapters: Chapter[]
  addedAt: number
  lastPlayedAt: number | null
  isFinished: boolean
  isSaved?: boolean
}

export interface PlaybackProgress {
  bookId: string
  chapterIndex: number
  currentTime: number
  updatedAt: number
}

export interface Bookmark {
  id?: number
  bookId: string
  chapterIndex: number
  time: number
  label?: string
  createdAt: number
}

export interface SearchHistoryEntry {
  id?: number
  query: string
  filters?: Record<string, string>
  searchedAt: number
  resultCount: number
}
