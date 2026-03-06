const SEARCH_URL = 'https://openlibrary.org/search.json'
const AUTHOR_SEARCH_URL = 'https://openlibrary.org/search/authors.json'
const BASE_URL = 'https://openlibrary.org'
const COVER_URL = 'https://covers.openlibrary.org'

// --- Types ---

export interface OLBookDoc {
  key: string
  title: string
  author_name?: string[]
  author_key?: string[]
  first_publish_year?: number
  isbn?: string[]
  cover_i?: number
  cover_edition_key?: string
  edition_count?: number
  language?: string[]
  subject?: string[]
}

export interface OLAuthorSearchResult {
  key: string
  name: string
  birth_date?: string
  death_date?: string
  top_work?: string
  work_count?: number
  top_subjects?: string[]
}

export interface OLAuthorDetail {
  key: string
  name: string
  bio?: string | { value: string }
  birth_date?: string
  death_date?: string
  photos?: number[]
  links?: { url: string; title: string }[]
  wikipedia?: string
}

export interface OLAuthorWork {
  key: string
  title: string
  covers?: number[]
  first_publish_date?: string
  subject?: string[]
  description?: string | { value: string }
}

// --- URL builders ---

export function buildCoverUrl(coverId: number, size: 'S' | 'M' | 'L' = 'M'): string {
  return `${COVER_URL}/b/id/${coverId}-${size}.jpg`
}

export function buildAuthorPhotoUrl(authorKey: string, size: 'S' | 'M' | 'L' = 'M'): string {
  return `${COVER_URL}/a/olid/${authorKey}-${size}.jpg`
}

// --- API functions ---

export async function searchBooks(
  query: string,
  limit = 20,
  offset = 0,
): Promise<{ docs: OLBookDoc[]; numFound: number }> {
  const params = new URLSearchParams({
    q: query,
    limit: String(limit),
    offset: String(offset),
    fields: 'key,title,author_name,author_key,first_publish_year,isbn,cover_i,cover_edition_key,edition_count,language,subject',
  })

  const res = await fetch(`${SEARCH_URL}?${params}`)
  if (!res.ok) return { docs: [], numFound: 0 }

  const data = await res.json() as { docs: OLBookDoc[]; numFound: number }
  return { docs: data.docs ?? [], numFound: data.numFound ?? 0 }
}

export async function searchAuthors(
  query: string,
  limit = 10,
): Promise<OLAuthorSearchResult[]> {
  const params = new URLSearchParams({
    q: query,
    limit: String(limit),
  })

  const res = await fetch(`${AUTHOR_SEARCH_URL}?${params}`)
  if (!res.ok) return []

  const data = await res.json() as { docs: OLAuthorSearchResult[] }
  return data.docs ?? []
}

export async function getAuthorDetail(authorKey: string): Promise<OLAuthorDetail | null> {
  try {
    const res = await fetch(`${BASE_URL}/authors/${authorKey}.json`)
    if (!res.ok) return null
    return await res.json() as OLAuthorDetail
  } catch {
    return null
  }
}

export async function getAuthorWorks(
  authorKey: string,
  limit = 50,
  offset = 0,
): Promise<{ entries: OLAuthorWork[]; size: number }> {
  try {
    const res = await fetch(
      `${BASE_URL}/authors/${authorKey}/works.json?limit=${limit}&offset=${offset}`,
    )
    if (!res.ok) return { entries: [], size: 0 }

    const data = await res.json() as { entries: OLAuthorWork[]; size: number }
    return { entries: data.entries ?? [], size: data.size ?? 0 }
  } catch {
    return { entries: [], size: 0 }
  }
}

/** Extract a plain string from OL's bio/description field which can be string or {value: string} */
export function extractText(field: string | { value: string } | undefined): string | undefined {
  if (!field) return undefined
  if (typeof field === 'string') return field
  if (typeof field === 'object' && field.value) return field.value
  return undefined
}
