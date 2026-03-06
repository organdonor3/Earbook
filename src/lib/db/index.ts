import Dexie from 'dexie'
import type { LibraryItem, PlaybackProgress, Bookmark, SearchHistoryEntry } from '@/types/library'
import type { TranscriptionResult } from '@/types/transcription'

const log = (...args: unknown[]) => console.log('[DB]', ...args)

interface AudioBlobEntry {
  id: string
  data: Blob
}

export class EarbooksDB extends Dexie {
  libraryItems!: Dexie.Table<LibraryItem, string>
  playbackProgress!: Dexie.Table<PlaybackProgress, string>
  bookmarks!: Dexie.Table<Bookmark, number>
  searchHistory!: Dexie.Table<SearchHistoryEntry, number>
  transcriptions!: Dexie.Table<TranscriptionResult, string>
  audioBlobs!: Dexie.Table<AudioBlobEntry, string>

  constructor() {
    super('EarbooksDB')
    this.version(1).stores({
      libraryItems: 'id, book.title, addedAt, lastPlayedAt',
      playbackProgress: 'bookId, updatedAt',
      bookmarks: '++id, bookId, createdAt',
      searchHistory: '++id, query, searchedAt',
      transcriptions: '[bookId+chapterIndex], bookId, createdAt',
    })
    this.version(2).stores({
      libraryItems: 'id, book.title, addedAt, lastPlayedAt',
      playbackProgress: 'bookId, updatedAt',
      bookmarks: '++id, bookId, createdAt',
      searchHistory: '++id, query, searchedAt',
      transcriptions: '[bookId+chapterIndex], bookId, createdAt',
      audioBlobs: 'id',
    })
  }
}

export const db = new EarbooksDB()

/** Store an audio file blob in IndexedDB, returns the idb: reference URL */
export async function storeAudioBlob(key: string, blob: Blob): Promise<string> {
  await db.audioBlobs.put({ id: key, data: blob })
  return `idb:${key}`
}

/**
 * Resolve an audio URL for playback.
 * - idb: URLs → look up blob in IndexedDB → return object URL
 * - Remote URLs → check cache, fetch + cache if not cached → return object URL
 * - blob:/data: URLs → pass through unchanged
 *
 * Caching remote audio to IndexedDB gives the browser the full file,
 * which is required for accurate seeking in VBR MP3s.
 */
export async function resolveAudioUrl(url: string): Promise<string> {
  // Already an idb: reference (local imports)
  if (url.startsWith('idb:')) {
    const key = url.slice(4)
    const entry = await db.audioBlobs.get(key)
    if (!entry) throw new Error(`Audio blob not found: ${key}`)
    return URL.createObjectURL(entry.data)
  }

  // blob: or data: URLs (e.g. local file handles) — pass through
  if (url.startsWith('blob:') || url.startsWith('data:')) {
    return url
  }

  // Remote URL — check if we have a cached copy
  const cacheKey = `cache:${url}`
  const cached = await db.audioBlobs.get(cacheKey)
  if (cached) {
    log('audio cache hit:', url.substring(0, 60))
    return URL.createObjectURL(cached.data)
  }

  // Not cached — fetch, store, and return blob URL.
  // Start playback from remote URL immediately while caching in background.
  log('audio cache miss, fetching:', url.substring(0, 60))
  fetchAndCacheAudio(url, cacheKey).catch((err) => {
    console.error('[DB] Failed to cache audio:', err)
  })

  // Return the remote URL for now — next time it will be cached
  return url
}

/** Fetch a remote audio file and store it in IndexedDB for future plays */
async function fetchAndCacheAudio(url: string, cacheKey: string): Promise<void> {
  const response = await fetch(url)
  if (!response.ok) {
    log('audio fetch failed:', response.status, response.statusText)
    return
  }
  const blob = await response.blob()
  log('audio cached:', cacheKey.substring(0, 60), 'size=', (blob.size / 1024 / 1024).toFixed(1), 'MB')
  await db.audioBlobs.put({ id: cacheKey, data: blob })
}

/** Delete all audio blobs whose IDs start with the given prefix */
export async function deleteAudioBlobs(prefix: string): Promise<void> {
  const allKeys = await db.audioBlobs.toCollection().primaryKeys()
  const toDelete = allKeys.filter((k) => k.startsWith(prefix))
  if (toDelete.length > 0) {
    await db.audioBlobs.bulkDelete(toDelete)
  }
}
