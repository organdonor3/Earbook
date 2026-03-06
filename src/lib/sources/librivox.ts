import type { AudioSource, SearchParams, SearchResponse } from './types'
import type { Book, Chapter } from '@/types/book'
import fetchJsonp from 'fetch-jsonp'

const API_BASE = 'https://librivox.org/api/feed/audiobooks/'
const ARCHIVE_META = 'https://archive.org/metadata/'

interface LibriVoxRawBook {
  id: string
  title: string
  description: string
  url_text_source: string
  language: string
  copyright_year: string
  num_sections: string
  url_rss: string
  url_zip_file: string
  url_project: string
  url_librivox: string
  url_iarchive: string
  url_other: string
  totaltime: string
  totaltimesecs: number
  authors: Array<{
    id: string
    first_name: string
    last_name: string
    dob: string
    dod: string
  }>
  sections?: Array<{
    id: string
    section_number: string
    title: string
    listen_url: string
    language: string
    playtime: string
  }>
  genres?: Array<{
    id: string
    name: string
  }>
}

function mapToBook(raw: LibriVoxRawBook): Book {
  // Extract archive.org identifier from URL
  let archiveIdentifier: string | undefined
  if (raw.url_iarchive) {
    const match = raw.url_iarchive.match(/archive\.org\/details\/([^/?]+)/)
    if (match) archiveIdentifier = match[1]
  }

  return {
    id: `librivox:${raw.id}`,
    sourceType: 'librivox',
    sourceId: raw.id,
    title: raw.title,
    authors: (raw.authors ?? []).map((a) => ({
      id: `librivox-author:${a.id}`,
      firstName: a.first_name,
      lastName: a.last_name,
      birthYear: a.dob ? parseInt(a.dob) : undefined,
      deathYear: a.dod ? parseInt(a.dod) : undefined,
    })),
    description: raw.description,
    language: raw.language,
    genres: (raw.genres ?? []).map((g) => g.name),
    totalDurationSeconds: raw.totaltimesecs || undefined,
    numChapters: raw.num_sections ? parseInt(raw.num_sections) : undefined,
    archiveIdentifier,
    archiveUrl: raw.url_iarchive || undefined,
    copyrightStatus: 'public_domain',
  }
}

export class LibriVoxSource implements AudioSource {
  readonly id = 'librivox' as const
  readonly name = 'LibriVox'
  readonly description = 'Free public domain audiobooks read by volunteers'
  readonly hasAudio = true

  async search(params: SearchParams): Promise<SearchResponse> {
    const searchType = params.type === 'author' ? 'author' : 'title'
    const query = params.query.trim()
    if (!query) return { books: [], totalResults: 0, hasMore: false }

    const searchValue = searchType === 'title' ? `^${query}` : query
    const limit = params.limit ?? 20
    const offset = params.offset ?? 0

    const url = `${API_BASE}?${searchType}=${encodeURIComponent(searchValue)}&format=jsonp&extended=1&limit=${limit}&offset=${offset}`

    try {
      const response = await fetchJsonp(url, {
        jsonpCallback: 'callback',
        timeout: 10000,
      })
      const data = await response.json() as { books?: LibriVoxRawBook[] }

      if (!data?.books || !Array.isArray(data.books)) {
        return { books: [], totalResults: 0, hasMore: false }
      }

      const books: Book[] = data.books.map(mapToBook)
      return {
        books,
        totalResults: books.length,
        hasMore: books.length === limit,
      }
    } catch (error) {
      console.error('LibriVox search error:', error)
      return { books: [], totalResults: 0, hasMore: false }
    }
  }

  async getBookDetail(bookId: string): Promise<Book | null> {
    const url = `${API_BASE}?id=${bookId}&format=jsonp&extended=1`

    try {
      const response = await fetchJsonp(url, {
        jsonpCallback: 'callback',
        timeout: 10000,
      })
      const data = await response.json() as { books?: LibriVoxRawBook[] }

      if (!data?.books?.[0]) return null
      return mapToBook(data.books[0])
    } catch (error) {
      console.error('LibriVox getBookDetail error:', error)
      return null
    }
  }

  async getChapters(book: Book): Promise<Chapter[]> {
    const identifier = book.archiveIdentifier
    if (!identifier) return []

    try {
      const response = await fetch(`${ARCHIVE_META}${identifier}`)
      if (!response.ok) return []

      const data = await response.json() as {
        files: Array<{
          name: string
          title?: string
          format?: string
          length?: string
          track?: string
        }>
      }

      return data.files
        .filter((f) => f.name.endsWith('.mp3') && f.format === '128Kbps MP3')
        .sort((a, b) => {
          const trackA = a.track ? parseInt(a.track) : 0
          const trackB = b.track ? parseInt(b.track) : 0
          if (trackA !== trackB) return trackA - trackB
          return a.name.localeCompare(b.name)
        })
        .map((f, index) => ({
          id: `${book.id}-ch-${index}`,
          bookId: book.id,
          title: f.title || f.name.replace(/\.mp3$/i, '').replace(/_/g, ' '),
          index,
          audioUrl: `https://archive.org/cors/${identifier}/${f.name}`,
          duration: f.length ? parseFloat(f.length) : 0,
          trackNumber: f.track,
        }))
    } catch (error) {
      console.error('LibriVox getChapters error:', error)
      return []
    }
  }
}
