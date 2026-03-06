import { useState, useCallback } from 'react'
import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import { addToLibrary, updateLibraryBook } from '@/lib/db/library'
import { storeAudioBlob } from '@/lib/db/index'
import { sourceRegistry } from '@/lib/sources/init'
import type { Book, Chapter, Author } from '@/types/book'

interface ID3Tags {
  title?: string
  artist?: string
  album?: string
  albumArtist?: string
  year?: string
  genre?: string
  track?: string
  comment?: { text?: string }
  picture?: {
    format: string
    type: string
    description: string
    data: number[]
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function extractTags(raw: any): ID3Tags {
  return {
    title: raw.title,
    artist: raw.artist,
    album: raw.album,
    albumArtist: raw.TPE2?.data ?? raw.albumArtist,
    year: raw.year,
    genre: raw.genre,
    track: raw.track,
    comment: raw.comment,
    picture: raw.picture,
  }
}

interface ImportedFileInfo {
  file: File
  tags: ID3Tags
}

interface ImportProgress {
  phase: 'reading' | 'grouping' | 'saving' | 'done' | 'idle'
  current: number
  total: number
}

const AUDIO_EXTENSIONS = /\.(mp3|m4a|wav|ogg|flac|aac)$/i

function readTags(file: File): Promise<ID3Tags> {
  return new Promise((resolve, reject) => {
    import('jsmediatags/build2/jsmediatags.js').then((module) => {
      const jsmediatags = module.default || module
      jsmediatags.read(file, {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onSuccess: (result: { tags: any }) => resolve(extractTags(result.tags)),
        onError: (error: { type: string; info: string }) =>
          reject(new Error(`${error.type}: ${error.info}`)),
      })
    }).catch(reject)
  })
}

/** Convert embedded picture to a persistent data: URL (not a blob: URL) */
function pictureToDataUrl(picture: ID3Tags['picture']): string | undefined {
  if (!picture || !picture.data || picture.data.length === 0) return undefined
  const bytes = new Uint8Array(picture.data)
  const mime = picture.format || 'image/jpeg'
  // Convert to base64 data URL so it persists across sessions
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return `data:${mime};base64,${btoa(binary)}`
}

function generateId(): string {
  return Math.random().toString(36).slice(2, 10)
}

/** Pick the most common non-empty string from a list */
function mostCommon(values: string[]): string | undefined {
  const filtered = values.filter(Boolean)
  if (filtered.length === 0) return undefined
  const counts = new Map<string, number>()
  for (const v of filtered) {
    counts.set(v, (counts.get(v) ?? 0) + 1)
  }
  let best = ''
  let bestCount = 0
  for (const [v, c] of counts) {
    if (c > bestCount) { best = v; bestCount = c }
  }
  return best || undefined
}

/** Collect all unique non-empty strings */
function collectUnique(values: (string | undefined)[]): string[] {
  const set = new Set<string>()
  for (const v of values) {
    const trimmed = v?.trim()
    if (trimmed) set.add(trimmed)
  }
  return [...set]
}

function parseAuthor(name: string): Author {
  const parts = name.trim().split(/\s+/)
  return {
    id: `local-author:${name.trim()}`,
    firstName: parts.length > 1 ? parts.slice(0, -1).join(' ') : '',
    lastName: parts[parts.length - 1],
  }
}

/** Recursively collect audio files from a directory handle */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function collectAudioFilesFromDir(dirHandle: any): Promise<File[]> {
  const files: File[] = []
  for await (const entry of dirHandle.values()) {
    if (entry.kind === 'file') {
      const file = await entry.getFile()
      if (AUDIO_EXTENSIONS.test(file.name)) {
        files.push(file)
      }
    } else if (entry.kind === 'directory') {
      const subFiles = await collectAudioFilesFromDir(entry)
      files.push(...subFiles)
    }
  }
  return files
}

function groupFilesIntoBooks(files: ImportedFileInfo[]): Map<string, ImportedFileInfo[]> {
  const groups = new Map<string, ImportedFileInfo[]>()

  for (const file of files) {
    const album = file.tags.album?.trim()
    const key = album || 'Imported Files'

    const group = groups.get(key) ?? []
    group.push(file)
    groups.set(key, group)
  }

  return groups
}

/** Extract audio duration (in seconds) from a File using a temporary HTMLAudioElement. */
function getAudioDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const audio = new Audio()
    audio.preload = 'metadata'

    const cleanup = () => {
      audio.removeAttribute('src')
      audio.load()
      URL.revokeObjectURL(url)
    }

    audio.addEventListener('loadedmetadata', () => {
      const duration = audio.duration
      cleanup()
      resolve(duration && isFinite(duration) ? duration : 0)
    })

    audio.addEventListener('error', () => {
      cleanup()
      resolve(0)
    })

    audio.src = url
  })
}

async function createBookFromFiles(
  bookTitle: string,
  files: ImportedFileInfo[],
): Promise<{ book: Book; chapters: Chapter[] }> {
  const bookId = `local:${generateId()}`

  // Aggregate metadata across ALL files
  const allArtists = collectUnique(
    files.flatMap((f) => [f.tags.albumArtist, f.tags.artist])
  )
  const allGenres = collectUnique(files.map((f) => f.tags.genre))
  const allYears = files.map((f) => f.tags.year?.trim()).filter(Boolean) as string[]
  const allAlbums = collectUnique(files.map((f) => f.tags.album))

  // Use album artist if consistent, otherwise most common artist
  const primaryArtist = mostCommon(
    files.map((f) => f.tags.albumArtist?.trim() || '').filter(Boolean)
  ) ?? mostCommon(
    files.map((f) => f.tags.artist?.trim() || '').filter(Boolean)
  )

  const authors: Author[] = allArtists.length > 0
    ? allArtists.map(parseAuthor)
    : primaryArtist
      ? [parseAuthor(primaryArtist)]
      : []

  // Use album art from first file that has embedded art (as data URL)
  let coverUrl: string | undefined
  for (const f of files) {
    coverUrl = pictureToDataUrl(f.tags.picture)
    if (coverUrl) break
  }

  // Use album name as title if all files share the same album and no explicit title override
  const consistentAlbum = allAlbums.length === 1 ? allAlbums[0] : undefined
  const title = consistentAlbum || bookTitle

  // Collect description from comment tags
  const comments = collectUnique(
    files.map((f) => f.tags.comment?.text)
  )
  const description = comments.length > 0 ? comments.join(' ') : undefined

  // Most common year
  const publishYear = mostCommon(allYears)

  const book: Book = {
    id: bookId,
    sourceType: 'local',
    sourceId: generateId(),
    title,
    authors,
    description,
    language: 'en',
    genres: allGenres,
    coverUrl,
    numChapters: files.length,
    copyrightStatus: 'unknown',
    publishYear: publishYear ? parseInt(publishYear) : undefined,
  }

  // Sort files by track number, then by filename
  const sorted = [...files].sort((a, b) => {
    const trackA = a.tags.track ? parseInt(a.tags.track) : Infinity
    const trackB = b.tags.track ? parseInt(b.tags.track) : Infinity
    if (trackA !== trackB) return trackA - trackB
    return a.file.name.localeCompare(b.file.name, undefined, { numeric: true })
  })

  // Store each file's audio data in IndexedDB, extract durations, and build chapters
  const chapters: Chapter[] = []
  let totalDurationSeconds = 0
  for (let i = 0; i < sorted.length; i++) {
    const f = sorted[i]
    const blobKey = `${bookId}-ch-${i}`
    const [audioUrl, duration] = await Promise.all([
      storeAudioBlob(blobKey, f.file),
      getAudioDuration(f.file),
    ])
    totalDurationSeconds += duration
    chapters.push({
      id: `${bookId}-ch-${i}`,
      bookId,
      title: f.tags.title || f.file.name.replace(/\.[^/.]+$/, ''),
      index: i,
      audioUrl,
      duration,
      trackNumber: f.tags.track,
    })
  }

  if (totalDurationSeconds > 0) {
    book.totalDurationSeconds = totalDurationSeconds
  }

  return { book, chapters }
}

async function readAllTags(
  files: File[],
  onProgress: (current: number, total: number) => void,
): Promise<ImportedFileInfo[]> {
  const imported: ImportedFileInfo[] = []
  for (let i = 0; i < files.length; i++) {
    onProgress(i + 1, files.length)
    let tags: ID3Tags = {}
    try {
      tags = await readTags(files[i])
    } catch {
      // If tag reading fails, continue with empty tags
    }
    imported.push({ file: files[i], tags })
  }
  return imported
}

async function enrichBookInBackground(
  book: Book,
  queryClient: QueryClient,
): Promise<void> {
  try {
    const enrichers = sourceRegistry.getEnrichers()
    let merged: Partial<Book> = {}

    for (const enricher of enrichers) {
      const result = await enricher.enrichBook(book)
      merged = { ...merged, ...result }
    }

    if (Object.keys(merged).length > 0) {
      await updateLibraryBook(book.id, merged)
      queryClient.invalidateQueries({ queryKey: ['library'] })
    }
  } catch (error) {
    console.error('[FileImport] Background enrichment failed:', error)
  }
}

export function useFileImport() {
  const [progress, setProgress] = useState<ImportProgress>({ phase: 'idle', current: 0, total: 0 })
  const queryClient = useQueryClient()

  /** Import individual files — groups them into books by album tag */
  const importFiles = useCallback(async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter(
      (f) => AUDIO_EXTENSIONS.test(f.name)
    )
    if (files.length === 0) return

    setProgress({ phase: 'reading', current: 0, total: files.length })

    const imported = await readAllTags(files, (current, total) => {
      setProgress({ phase: 'reading', current, total })
    })

    // Group files into books by album tag
    setProgress({ phase: 'grouping', current: 0, total: 1 })
    const groups = groupFilesIntoBooks(imported)

    // Save each book group to the library
    setProgress({ phase: 'saving', current: 0, total: groups.size })
    let saved = 0
    const enrichmentPromises: Promise<void>[] = []
    for (const [groupName, groupFiles] of groups) {
      const { book, chapters } = await createBookFromFiles(groupName, groupFiles)
      await addToLibrary(book, chapters)
      saved++
      setProgress({ phase: 'saving', current: saved, total: groups.size })
      enrichmentPromises.push(enrichBookInBackground(book, queryClient))
    }

    queryClient.invalidateQueries({ queryKey: ['library'] })
    setProgress({ phase: 'done', current: groups.size, total: groups.size })

    // Background enrichment — invalidate again when all complete
    Promise.allSettled(enrichmentPromises).then(() => {
      queryClient.invalidateQueries({ queryKey: ['library'] })
    })

    setTimeout(() => {
      setProgress({ phase: 'idle', current: 0, total: 0 })
    }, 2000)

    return { booksImported: groups.size, filesProcessed: files.length }
  }, [queryClient])

  const importFromInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      importFiles(files)
    }
    e.target.value = ''
  }, [importFiles])

  /** Import a folder as a single book — folder name becomes the book title */
  const importFolder = useCallback(async () => {
    if (!('showDirectoryPicker' in window)) return

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const dirHandle = await (window as any).showDirectoryPicker()
      const folderName: string = dirHandle.name

      setProgress({ phase: 'reading', current: 0, total: 0 })

      // Recursively collect all audio files
      const files = await collectAudioFilesFromDir(dirHandle)
      if (files.length === 0) return

      const imported = await readAllTags(files, (current, total) => {
        setProgress({ phase: 'reading', current, total })
      })

      // Treat entire folder as one book
      setProgress({ phase: 'saving', current: 0, total: 1 })
      const { book, chapters } = await createBookFromFiles(folderName, imported)
      await addToLibrary(book, chapters)
      setProgress({ phase: 'saving', current: 1, total: 1 })

      queryClient.invalidateQueries({ queryKey: ['library'] })
      setProgress({ phase: 'done', current: 1, total: 1 })

      // Background enrichment
      enrichBookInBackground(book, queryClient)

      setTimeout(() => {
        setProgress({ phase: 'idle', current: 0, total: 0 })
      }, 2000)
    } catch (error) {
      if ((error as Error).name !== 'AbortError') {
        console.error('Folder import error:', error)
      }
      setProgress({ phase: 'idle', current: 0, total: 0 })
    }
  }, [queryClient])

  return {
    progress,
    importFiles,
    importFromInput,
    importFolder,
    isImporting: progress.phase !== 'idle' && progress.phase !== 'done',
  }
}
