import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Loader2, BookOpen, ExternalLink } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { authorDetailOptions, authorWorksOptions } from '@/queries/search-queries'
import { buildAuthorPhotoUrl, extractText } from '@/lib/sources/open-library-api'
import { AuthorWorkCard } from '@/components/search/AuthorWorkCard'

function AuthorPage() {
  const { authorKey } = Route.useParams()

  const { data: author, isLoading: loadingAuthor } = useQuery(authorDetailOptions(authorKey))
  const { data: works, isLoading: loadingWorks } = useQuery(authorWorksOptions(authorKey))

  const photoUrl = buildAuthorPhotoUrl(authorKey, 'L')
  const bio = author ? extractText(author.bio) : undefined

  if (loadingAuthor) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!author) {
    return (
      <div className="flex-1 p-6 text-center">
        <p className="text-muted-foreground">Author not found.</p>
        <Link to="/search">
          <Button variant="outline" className="mt-4">
            <ArrowLeft className="h-4 w-4" />
            Back to Search
          </Button>
        </Link>
      </div>
    )
  }

  const authorName = author.name

  return (
    <div className="flex-1 p-6 space-y-6">
      {/* Back nav */}
      <Link
        to="/search"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Search
      </Link>

      {/* Author header */}
      <div className="flex gap-6">
        <img
          src={photoUrl}
          alt={authorName}
          className="h-32 w-32 rounded-lg object-cover shrink-0 shadow-md bg-muted"
          onError={(e) => {
            // Hide broken image and show fallback
            const target = e.currentTarget
            target.style.display = 'none'
            target.nextElementSibling?.classList.remove('hidden')
          }}
        />
        <div className="h-32 w-32 rounded-lg bg-muted flex items-center justify-center shrink-0 hidden">
          <BookOpen className="h-10 w-10 text-muted-foreground" />
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">{authorName}</h1>
          <div className="flex flex-wrap gap-2">
            {author.birth_date && (
              <Badge variant="outline">
                b. {author.birth_date}
              </Badge>
            )}
            {author.death_date && (
              <Badge variant="outline">
                d. {author.death_date}
              </Badge>
            )}
            {works && (
              <Badge variant="secondary">
                {works.size} work{works.size !== 1 ? 's' : ''}
              </Badge>
            )}
          </div>
          {author.wikipedia && (
            <a
              href={author.wikipedia}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
            >
              <ExternalLink className="h-3 w-3" />
              Wikipedia
            </a>
          )}
        </div>
      </div>

      {/* Bio */}
      {bio && (
        <div className="prose prose-sm dark:prose-invert max-w-none">
          <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
            {bio.length > 1000 ? bio.slice(0, 1000) + '...' : bio}
          </p>
        </div>
      )}

      {/* Works */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">
          Works {works ? `(${works.size})` : ''}
        </h2>

        {loadingWorks && (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        )}

        {works && works.entries.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {works.entries.map((work) => (
              <AuthorWorkCard
                key={work.key}
                work={work}
                authorName={authorName}
              />
            ))}
          </div>
        )}

        {works && works.entries.length === 0 && (
          <p className="text-sm text-muted-foreground">No works found for this author.</p>
        )}
      </div>
    </div>
  )
}

export const Route = createFileRoute('/author/$authorKey')({
  component: AuthorPage,
})
