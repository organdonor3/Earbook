import { Link } from '@tanstack/react-router'
import { BookOpen, Calendar, Layers } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { buildCoverUrl, type OLBookDoc } from '@/lib/sources/open-library-api'

interface OLBookResultCardProps {
  doc: OLBookDoc
  onSelect: (doc: OLBookDoc) => void
}

export function OLBookResultCard({ doc, onSelect }: OLBookResultCardProps) {
  const coverUrl = doc.cover_i ? buildCoverUrl(doc.cover_i, 'M') : null

  return (
    <Card
      className="cursor-pointer hover:shadow-md transition-shadow"
      onClick={() => onSelect(doc)}
    >
      <CardContent className="p-3">
        <div className="flex gap-3">
          {coverUrl ? (
            <img
              src={coverUrl}
              alt={doc.title}
              className="h-20 w-14 rounded object-cover shrink-0"
            />
          ) : (
            <div className="h-20 w-14 rounded bg-muted flex items-center justify-center shrink-0">
              <BookOpen className="h-6 w-6 text-muted-foreground" />
            </div>
          )}
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-sm font-medium leading-tight line-clamp-2">{doc.title}</p>
            <p className="text-xs text-muted-foreground truncate">
              {(doc.author_name ?? []).map((name, i) => {
                const authorKey = doc.author_key?.[i]
                if (authorKey) {
                  return (
                    <span key={authorKey}>
                      {i > 0 && ', '}
                      <Link
                        to="/author/$authorKey"
                        params={{ authorKey }}
                        className="text-primary hover:underline"
                        onClick={(e: React.MouseEvent) => e.stopPropagation()}
                      >
                        {name}
                      </Link>
                    </span>
                  )
                }
                return (
                  <span key={i}>
                    {i > 0 && ', '}
                    {name}
                  </span>
                )
              })}
              {(!doc.author_name || doc.author_name.length === 0) && 'Unknown Author'}
            </p>
            <div className="flex flex-wrap gap-1 mt-1">
              {doc.first_publish_year && (
                <Badge variant="outline" className="text-xs">
                  <Calendar className="h-3 w-3 mr-1" />
                  {doc.first_publish_year}
                </Badge>
              )}
              {doc.edition_count && doc.edition_count > 1 && (
                <Badge variant="outline" className="text-xs">
                  <Layers className="h-3 w-3 mr-1" />
                  {doc.edition_count} editions
                </Badge>
              )}
              {doc.language && doc.language.length > 0 && (
                <Badge variant="outline" className="text-xs">
                  {doc.language.slice(0, 3).join(', ')}
                </Badge>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
