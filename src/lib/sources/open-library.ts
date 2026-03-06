import type { MetadataEnricher } from './types'
import type { Book } from '@/types/book'

const SEARCH_URL = 'https://openlibrary.org/search.json'
const COVER_URL = 'https://covers.openlibrary.org/b/olid'
const WORKS_URL = 'https://openlibrary.org'

/** Titles too generic to produce meaningful search results */
const GENERIC_TITLES = new Set([
  'imported files', 'unknown', 'untitled', 'audio', 'audiobook',
  'music', 'tracks', 'album', 'recordings', 'files', 'new folder',
])

interface OLSearchDoc {
  key: string
  title: string
  author_name?: string[]
  author_key?: string[]
  first_publish_year?: number
  subject?: string[]
  cover_edition_key?: string
  cover_i?: number
  number_of_pages_median?: number
  edition_key?: string[]
  language?: string[]
}

export class OpenLibraryEnricher implements MetadataEnricher {
  readonly id = 'open-library'

  async enrichBook(book: Book): Promise<Partial<Book>> {
    const title = book.title.trim()
    if (!title || GENERIC_TITLES.has(title.toLowerCase())) return {}

    const authorStr = book.authors.map((a) => `${a.firstName} ${a.lastName}`.trim()).filter(Boolean).join(' ')

    // Use field-specific search for better precision
    const params = new URLSearchParams({
      title,
      limit: '3',
      fields: 'key,title,author_name,author_key,first_publish_year,subject,cover_edition_key,cover_i,language',
    })
    if (authorStr) {
      params.set('author', authorStr)
    }

    try {
      const response = await fetch(`${SEARCH_URL}?${params}`)
      if (!response.ok) return {}

      const data = await response.json() as { docs: OLSearchDoc[] }

      // Find the best matching doc by title similarity
      const doc = this.findBestMatch(title, data.docs)
      if (!doc) return {}

      const enriched: Partial<Book> = {
        openLibraryKey: doc.key,
      }

      if (doc.first_publish_year) {
        enriched.publishYear = doc.first_publish_year
      }

      if (doc.subject && doc.subject.length > 0 && book.genres.length === 0) {
        enriched.genres = doc.subject.slice(0, 5)
      }

      // Add cover URL if book doesn't have one
      if (!book.coverUrl) {
        if (doc.cover_edition_key) {
          enriched.coverUrl = `${COVER_URL}/${doc.cover_edition_key}-M.jpg`
        } else if (doc.cover_i) {
          enriched.coverUrl = `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`
        }
      }

      // Fetch description from the /works/ endpoint if the book doesn't have one
      if (!book.description && doc.key) {
        const description = await this.fetchDescription(doc.key)
        if (description) {
          enriched.description = description
        }
      }

      // Propagate author keys to book authors
      if (doc.author_key && doc.author_key.length > 0 && doc.author_name) {
        const enrichedAuthors = [...book.authors]
        for (let i = 0; i < doc.author_key.length; i++) {
          const olName = doc.author_name[i]?.toLowerCase() ?? ''
          const olKey = doc.author_key[i]
          if (!olKey) continue
          const match = enrichedAuthors.find(
            (a) =>
              !a.openLibraryKey &&
              (olName.includes(a.lastName.toLowerCase()) ||
                a.lastName.toLowerCase().includes(olName.split(' ').pop() ?? ''))
          )
          if (match) {
            match.openLibraryKey = olKey
          }
        }
        enriched.authors = enrichedAuthors
      }

      return enriched
    } catch (error) {
      console.error('Open Library enrichment error:', error)
      return {}
    }
  }

  /**
   * Find the best-matching doc from search results.
   * Returns null if no result has a similar enough title.
   */
  private findBestMatch(inputTitle: string, docs: OLSearchDoc[]): OLSearchDoc | null {
    if (docs.length === 0) return null

    const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim()
    const inputNorm = normalize(inputTitle)

    let bestDoc: OLSearchDoc | null = null
    let bestScore = 0

    for (const doc of docs) {
      const score = this.titleSimilarity(inputNorm, normalize(doc.title))
      if (score > bestScore) {
        bestScore = score
        bestDoc = doc
      }
    }

    // Require at least 40% word overlap to consider it a match
    return bestScore >= 0.4 ? bestDoc : null
  }

  /** Word-overlap similarity between two normalized strings (0..1) */
  private titleSimilarity(a: string, b: string): number {
    const wordsA = new Set(a.split(/\s+/).filter(Boolean))
    const wordsB = new Set(b.split(/\s+/).filter(Boolean))
    if (wordsA.size === 0 || wordsB.size === 0) return 0
    let overlap = 0
    for (const w of wordsA) {
      if (wordsB.has(w)) overlap++
    }
    return overlap / Math.max(wordsA.size, wordsB.size)
  }

  private async fetchDescription(worksKey: string): Promise<string | undefined> {
    try {
      const response = await fetch(`${WORKS_URL}${worksKey}.json`)
      if (!response.ok) return undefined

      const data = await response.json() as {
        description?: string | { value: string }
      }

      if (!data.description) return undefined

      if (typeof data.description === 'string') {
        return data.description
      }
      if (typeof data.description === 'object' && data.description.value) {
        return data.description.value
      }
      return undefined
    } catch {
      return undefined
    }
  }
}
