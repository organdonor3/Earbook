import { db } from './index'
import type { SearchHistoryEntry } from '@/types/library'

export async function addSearchEntry(entry: Omit<SearchHistoryEntry, 'id'>): Promise<void> {
  await db.searchHistory.add(entry as SearchHistoryEntry)
  // Keep only last 50 entries
  const count = await db.searchHistory.count()
  if (count > 50) {
    const oldest = await db.searchHistory.orderBy('searchedAt').limit(count - 50).toArray()
    await db.searchHistory.bulkDelete(oldest.map(e => e.id!))
  }
}

export async function getSearchHistory(): Promise<SearchHistoryEntry[]> {
  return db.searchHistory.orderBy('searchedAt').reverse().limit(20).toArray()
}

export async function clearSearchHistory(): Promise<void> {
  await db.searchHistory.clear()
}
