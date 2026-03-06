import { db } from './index'
import type { Bookmark } from '@/types/library'

export async function addBookmark(bookmark: Omit<Bookmark, 'id'>): Promise<number> {
  return db.bookmarks.add(bookmark as Bookmark)
}

export async function getBookmarks(bookId: string): Promise<Bookmark[]> {
  return db.bookmarks.where('bookId').equals(bookId).sortBy('createdAt')
}

export async function deleteBookmark(id: number): Promise<void> {
  await db.bookmarks.delete(id)
}
