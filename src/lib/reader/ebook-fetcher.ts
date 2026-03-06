import type { Book } from '@/types/book'

// Use dev proxy to avoid CORS issues with gutenberg.org
const GUTENBERG_BASE = '/api/gutenberg'

/**
 * Try to fetch plain text content of a Gutenberg book.
 * Returns null if not available.
 */
export async function fetchGutenbergText(gutenbergId: number): Promise<string | null> {
  // Try plain text first (UTF-8)
  const urls = [
    `${GUTENBERG_BASE}/cache/epub/${gutenbergId}/pg${gutenbergId}.txt`,
    `${GUTENBERG_BASE}/files/${gutenbergId}/${gutenbergId}-0.txt`,
    `${GUTENBERG_BASE}/files/${gutenbergId}/${gutenbergId}.txt`,
  ]

  for (const url of urls) {
    try {
      const response = await fetch(url)
      if (response.ok) {
        return await response.text()
      }
    } catch {
      continue
    }
  }

  return null
}

/**
 * Parse plain text into paragraphs, filtering out Gutenberg headers/footers.
 */
export function parseTextIntoParagraphs(text: string): string[] {
  // Find the start of actual content (after Gutenberg header)
  const startMarkers = [
    '*** START OF THE PROJECT GUTENBERG',
    '*** START OF THIS PROJECT GUTENBERG',
    '*END*THE SMALL PRINT',
  ]
  const endMarkers = [
    '*** END OF THE PROJECT GUTENBERG',
    '*** END OF THIS PROJECT GUTENBERG',
    'End of the Project Gutenberg',
    'End of Project Gutenberg',
  ]

  let startIndex = 0
  let endIndex = text.length

  for (const marker of startMarkers) {
    const idx = text.indexOf(marker)
    if (idx !== -1) {
      // Skip past the marker line
      const nextLine = text.indexOf('\n', idx)
      if (nextLine !== -1) startIndex = nextLine + 1
      break
    }
  }

  for (const marker of endMarkers) {
    const idx = text.indexOf(marker)
    if (idx !== -1) {
      endIndex = idx
      break
    }
  }

  const content = text.slice(startIndex, endIndex).trim()

  // Split by double newlines to get paragraphs
  return content
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter((p) => p.length > 20) // Filter out very short fragments
}

/**
 * Given a LibriVox book, try to find matching Gutenberg book.
 * Returns the Gutenberg ID if found.
 */
export async function findMatchingGutenbergBook(book: Book): Promise<number | null> {
  if (book.gutenbergId) return book.gutenbergId

  // Search Gutendex by title + author
  const authorName = book.authors.length > 0
    ? `${book.authors[0].firstName} ${book.authors[0].lastName}`.trim()
    : ''
  const query = `${book.title} ${authorName}`.trim()

  try {
    const response = await fetch(
      `https://gutendex.com/books/?search=${encodeURIComponent(query)}`
    )
    if (!response.ok) return null

    const data = await response.json() as {
      results: Array<{ id: number; title: string }>
    }

    if (data.results.length > 0) {
      return data.results[0].id
    }
  } catch {
    // Search failed
  }

  return null
}

export interface ReadAlongData {
  paragraphs: string[]
  gutenbergId: number
}

export interface GutenbergSearchResult {
  id: number
  title: string
  authors: string[]
}

/**
 * Search Gutendex for ebooks by query string.
 */
export async function searchGutenbergBooks(query: string): Promise<GutenbergSearchResult[]> {
  if (!query.trim()) return []
  try {
    const response = await fetch(
      `https://gutendex.com/books/?search=${encodeURIComponent(query.trim())}`
    )
    if (!response.ok) return []
    const data = await response.json() as {
      results: Array<{
        id: number
        title: string
        authors: Array<{ name: string }>
      }>
    }
    return data.results.slice(0, 10).map((r) => ({
      id: r.id,
      title: r.title,
      authors: r.authors.map((a) => a.name),
    }))
  } catch {
    return []
  }
}
