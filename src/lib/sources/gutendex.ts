import type { AudioSource, SearchParams, SearchResponse } from './types'
import type { Book, Chapter } from '@/types/book'

const API_BASE = 'https://gutendex.com/books/'

interface GutendexBook {
  id: number
  title: string
  authors: Array<{
    name: string
    birth_year: number | null
    death_year: number | null
  }>
  subjects: string[]
  bookshelves: string[]
  languages: string[]
  copyright: boolean
  media_type: string
  formats: Record<string, string>
  download_count: number
}

function parseAuthorName(name: string): { firstName: string; lastName: string } {
  // Gutendex returns "Last, First" format
  const parts = name.split(',').map((s) => s.trim())
  if (parts.length >= 2) {
    return { firstName: parts[1], lastName: parts[0] }
  }
  const words = name.trim().split(/\s+/)
  if (words.length === 1) return { firstName: '', lastName: words[0] }
  return {
    firstName: words.slice(0, -1).join(' '),
    lastName: words[words.length - 1],
  }
}

function mapToBook(raw: GutendexBook): Book {
  const coverUrl = raw.formats['image/jpeg'] ?? undefined

  return {
    id: `gutendex:${raw.id}`,
    sourceType: 'gutendex',
    sourceId: String(raw.id),
    title: raw.title,
    authors: raw.authors.map((a) => {
      const { firstName, lastName } = parseAuthorName(a.name)
      return {
        id: `gutendex-author:${a.name}`,
        firstName,
        lastName,
        birthYear: a.birth_year ?? undefined,
        deathYear: a.death_year ?? undefined,
      }
    }),
    language: raw.languages[0] ?? 'en',
    genres: [...raw.subjects.slice(0, 3), ...raw.bookshelves.slice(0, 2)],
    coverUrl,
    gutenbergId: raw.id,
    copyrightStatus: raw.copyright ? 'unknown' : 'public_domain',
  }
}

export class GutendexSource implements AudioSource {
  readonly id = 'gutendex' as const
  readonly name = 'Project Gutenberg'
  readonly description = 'Free ebooks from Project Gutenberg'
  readonly hasAudio = false

  async search(params: SearchParams): Promise<SearchResponse> {
    const query = params.query.trim()
    if (!query) return { books: [], totalResults: 0, hasMore: false }

    const limit = params.limit ?? 20
    const offset = params.offset ?? 0
    const page = Math.floor(offset / limit) + 1

    const url = `${API_BASE}?search=${encodeURIComponent(query)}&page=${page}`

    try {
      const response = await fetch(url)
      if (!response.ok) return { books: [], totalResults: 0, hasMore: false }

      const data = await response.json() as {
        count: number
        next: string | null
        results: GutendexBook[]
      }

      return {
        books: data.results.map(mapToBook),
        totalResults: data.count,
        hasMore: !!data.next,
      }
    } catch (error) {
      console.error('Gutendex search error:', error)
      return { books: [], totalResults: 0, hasMore: false }
    }
  }

  async getBookDetail(bookId: string): Promise<Book | null> {
    try {
      const response = await fetch(`${API_BASE}${bookId}/`)
      if (!response.ok) return null

      const data = await response.json() as GutendexBook
      return mapToBook(data)
    } catch (error) {
      console.error('Gutendex getBookDetail error:', error)
      return null
    }
  }

  async getChapters(_book: Book): Promise<Chapter[]> {
    // Gutendex provides ebooks, not audio. Return empty chapters.
    // Ebook content is fetched separately for read-along mode.
    return []
  }
}
