import { BookOpen } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { AuthorLinks } from '@/components/common/AuthorLink'
import type { RecommendationItem } from '@/types/social'

interface RecommendationCardProps {
  item: RecommendationItem
}

export function RecommendationCard({ item }: RecommendationCardProps) {
  const book = item.bookRef
  const authorName = book.authors.length > 0
    ? book.authors.map((a) => `${a.firstName} ${a.lastName}`.trim()).join(', ')
    : 'Unknown Author'

  return (
    <Card className="min-w-[180px] max-w-[200px] shrink-0 hover:shadow-md transition-shadow">
      <CardContent className="p-3 space-y-2">
        {book.coverUrl ? (
          <img
            src={book.coverUrl}
            alt={book.title}
            className="h-24 w-full rounded object-cover"
          />
        ) : (
          <div className="h-24 w-full rounded bg-muted flex items-center justify-center">
            <BookOpen className="h-8 w-8 text-muted-foreground" />
          </div>
        )}
        <div>
          <p className="text-sm font-medium leading-tight line-clamp-2">{book.title}</p>
          <AuthorLinks authors={book.authors} className="text-xs text-muted-foreground truncate mt-0.5 block" />
        </div>
        <p className="text-xs text-primary/80 line-clamp-1">{item.reason}</p>
      </CardContent>
    </Card>
  )
}
