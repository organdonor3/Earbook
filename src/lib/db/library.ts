import { db, deleteAudioBlobs } from './index'
import type { LibraryItem } from '@/types/library'
import type { Book, Chapter } from '@/types/book'

export async function addToLibrary(book: Book, chapters: Chapter[]): Promise<void> {
  const item: LibraryItem = {
    id: book.id,
    book,
    chapters,
    addedAt: Date.now(),
    lastPlayedAt: null,
    isFinished: false,
  }
  await db.libraryItems.put(item)
}

export async function removeFromLibrary(bookId: string): Promise<void> {
  const item = await db.libraryItems.get(bookId)
  await db.libraryItems.delete(bookId)
  await db.playbackProgress.delete(bookId)
  await db.bookmarks.where('bookId').equals(bookId).delete()
  // Clean up stored audio blobs for local books
  if (bookId.startsWith('local:')) {
    await deleteAudioBlobs(bookId)
  }
  // Clean up cached audio for saved remote books
  if (item?.isSaved && item.chapters) {
    const cacheKeys = item.chapters
      .filter((ch) => !ch.audioUrl.startsWith('idb:'))
      .map((ch) => `cache:${ch.audioUrl}`)
    if (cacheKeys.length > 0) {
      await db.audioBlobs.bulkDelete(cacheKeys)
    }
  }
}

export async function getLibraryItem(bookId: string): Promise<LibraryItem | undefined> {
  return db.libraryItems.get(bookId)
}

export async function getAllLibraryItems(): Promise<LibraryItem[]> {
  const items = await db.libraryItems.toArray()
  // Sort: most recently played first, never-played items at top by addedAt
  return items.sort((a, b) => {
    // Items with lastPlayedAt come first, sorted descending
    if (a.lastPlayedAt && b.lastPlayedAt) return b.lastPlayedAt - a.lastPlayedAt
    if (a.lastPlayedAt && !b.lastPlayedAt) return -1
    if (!a.lastPlayedAt && b.lastPlayedAt) return 1
    // Both never played: sort by addedAt descending
    return b.addedAt - a.addedAt
  })
}

export async function isInLibrary(bookId: string): Promise<boolean> {
  return (await db.libraryItems.get(bookId)) !== undefined
}

export async function updateLastPlayed(bookId: string): Promise<void> {
  await db.libraryItems.update(bookId, { lastPlayedAt: Date.now() })
}

export async function markFinished(bookId: string, finished: boolean): Promise<void> {
  await db.libraryItems.update(bookId, { isFinished: finished })
}

export async function markSaved(bookId: string, saved: boolean): Promise<void> {
  await db.libraryItems.update(bookId, { isSaved: saved })
}

export async function updateLibraryBook(
  bookId: string,
  bookUpdates: Partial<Book>,
): Promise<void> {
  const item = await db.libraryItems.get(bookId)
  if (!item) return
  await db.libraryItems.update(bookId, { book: { ...item.book, ...bookUpdates } })
}
