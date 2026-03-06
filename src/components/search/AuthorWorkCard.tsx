import { Link, useNavigate } from '@tanstack/react-router'
import { BookOpen } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { buildCoverUrl, type OLAuthorWork, extractText } from '@/lib/sources/open-library-api'

interface AuthorWorkCardProps {
  work: OLAuthorWork
  authorName: string
}

export function AuthorWorkCard({ work, authorName }: AuthorWorkCardProps) {
  const navigate = useNavigate()
  const coverUrl = work.covers?.[0] ? buildCoverUrl(work.covers[0], 'M') : null
  const description = extractText(work.description)

  const handleClick = () => {
    navigate({ to: '/search', search: {} })
    // Small delay to let the route mount, then we can't easily pre-fill search state
    // Instead we use a simple approach: the search page can read from URL search params
    // For now, navigate to search -- user can type the title
    // TODO: could pass title as URL search param if search page supports it
  }

  return (
    <Card
      className="cursor-pointer hover:shadow-md transition-shadow"
      onClick={handleClick}
    >
      <CardContent className="p-3">
        <div className="flex gap-3">
          {coverUrl ? (
            <img
              src={coverUrl}
              alt={work.title}
              className="h-20 w-14 rounded object-cover shrink-0"
            />
          ) : (
            <div className="h-20 w-14 rounded bg-muted flex items-center justify-center shrink-0">
              <BookOpen className="h-6 w-6 text-muted-foreground" />
            </div>
          )}
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-sm font-medium leading-tight line-clamp-2">{work.title}</p>
            <p className="text-xs text-muted-foreground truncate">{authorName}</p>
            {work.first_publish_date && (
              <Badge variant="outline" className="text-xs">
                {work.first_publish_date}
              </Badge>
            )}
            {description && (
              <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                {description}
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
