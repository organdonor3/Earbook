import type { AudioSource, SearchParams, SearchResponse } from './types'
import type { Book, Chapter } from '@/types/book'

const SEARCH_URL = 'https://archive.org/advancedsearch.php'
const META_URL = 'https://archive.org/metadata/'

interface IASearchDoc {
  identifier: string
  title: string
  creator?: string
  description?: string | string[]
  date?: string
  language?: string | string[]
  subject?: string | string[]
  num_reviews?: number
  downloads?: number
}

interface IAFile {
  name: string
  format?: string
  title?: string
  length?: string
  track?: string
  size?: string
}

function parseCreator(creator?: string): { firstName: string; lastName: string } {
  if (!creator) return { firstName: '', lastName: 'Unknown' }
  const parts = creator.trim().split(/\s+/)
  if (parts.length === 1) return { firstName: '', lastName: parts[0] }
  return {
    firstName: parts.slice(0, -1).join(' '),
    lastName: parts[parts.length - 1],
  }
}

function mapToBook(doc: IASearchDoc): Book {
  const author = parseCreator(doc.creator)
  const desc = Array.isArray(doc.description) ? doc.description[0] : doc.description
  const lang = Array.isArray(doc.language) ? doc.language[0] : doc.language
  const subjects = Array.isArray(doc.subject)
    ? doc.subject
    : doc.subject
      ? [doc.subject]
      : []

  return {
    id: `internet-archive:${doc.identifier}`,
    sourceType: 'internet-archive',
    sourceId: doc.identifier,
    title: doc.title,
    authors: [{
      id: `ia-author:${doc.creator ?? 'unknown'}`,
      firstName: author.firstName,
      lastName: author.lastName,
    }],
    description: desc,
    language: lang ?? 'English',
    genres: subjects.slice(0, 5),
    coverUrl: `https://archive.org/services/img/${doc.identifier}`,
    archiveIdentifier: doc.identifier,
    archiveUrl: `https://archive.org/details/${doc.identifier}`,
    publishYear: doc.date ? parseInt(doc.date) : undefined,
    copyrightStatus: 'public_domain',
  }
}

export class InternetArchiveSource implements AudioSource {
  readonly id = 'internet-archive' as const
  readonly name = 'Internet Archive'
  readonly description = 'Audio books and recordings from the Internet Archive'
  readonly hasAudio = true

  async search(params: SearchParams): Promise<SearchResponse> {
    const query = params.query.trim()
    if (!query) return { books: [], totalResults: 0, hasMore: false }

    const limit = params.limit ?? 20
    const offset = params.offset ?? 0

    // Search for audio items in the "librivoxaudio" or "audio_bookspoetry" collections
    const searchQuery = `(${query}) AND mediatype:audio AND (collection:librivoxaudio OR collection:audio_bookspoetry OR collection:opensource_audio)`
    const fields = 'identifier,title,creator,description,date,language,subject,downloads'

    const url = `${SEARCH_URL}?q=${encodeURIComponent(searchQuery)}&fl[]=${fields.split(',').join('&fl[]=')}&rows=${limit}&page=${Math.floor(offset / limit) + 1}&output=json`

    try {
      const response = await fetch(url)
      if (!response.ok) return { books: [], totalResults: 0, hasMore: false }

      const data = await response.json() as {
        response: { numFound: number; docs: IASearchDoc[] }
      }

      const books = data.response.docs.map(mapToBook)
      return {
        books,
        totalResults: data.response.numFound,
        hasMore: offset + limit < data.response.numFound,
      }
    } catch (error) {
      console.error('Internet Archive search error:', error)
      return { books: [], totalResults: 0, hasMore: false }
    }
  }

  async getBookDetail(bookId: string): Promise<Book | null> {
    try {
      const response = await fetch(`${META_URL}${bookId}`)
      if (!response.ok) return null

      const data = await response.json() as {
        metadata: IASearchDoc & { identifier: string }
      }

      return mapToBook({ ...data.metadata, identifier: data.metadata.identifier ?? bookId })
    } catch (error) {
      console.error('Internet Archive getBookDetail error:', error)
      return null
    }
  }

  async getChapters(book: Book): Promise<Chapter[]> {
    const identifier = book.archiveIdentifier ?? book.sourceId
    if (!identifier) return []

    try {
      const response = await fetch(`${META_URL}${identifier}`)
      if (!response.ok) return []

      const data = await response.json() as { files: IAFile[] }

      // Filter for playable audio formats, prefer 128Kbps MP3, fall back to any MP3, then other audio
      let audioFiles = data.files.filter(
        (f) => f.name.endsWith('.mp3') && f.format === '128Kbps MP3'
      )
      if (audioFiles.length === 0) {
        audioFiles = data.files.filter(
          (f) => f.name.toLowerCase().endsWith('.mp3')
        )
      }
      if (audioFiles.length === 0) {
        audioFiles = data.files.filter(
          (f) =>
            f.format === 'VBR MP3' ||
            f.name.endsWith('.ogg') ||
            f.name.endsWith('.m4a')
        )
      }

      return audioFiles
        .sort((a, b) => {
          const trackA = a.track ? parseInt(a.track) : 0
          const trackB = b.track ? parseInt(b.track) : 0
          if (trackA !== trackB) return trackA - trackB
          return a.name.localeCompare(b.name)
        })
        .map((f, index) => ({
          id: `${book.id}-ch-${index}`,
          bookId: book.id,
          title: f.title || f.name.replace(/\.(mp3|ogg|m4a)$/i, '').replace(/_/g, ' '),
          index,
          audioUrl: `https://archive.org/cors/${identifier}/${encodeURIComponent(f.name)}`,
          duration: f.length ? parseFloat(f.length) : 0,
          trackNumber: f.track,
        }))
    } catch (error) {
      console.error('Internet Archive getChapters error:', error)
      return []
    }
  }
}
