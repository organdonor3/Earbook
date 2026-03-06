import { X, BookOpen } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { buildCoverUrl, type OLBookDoc } from '@/lib/sources/open-library-api'

interface SelectedBookBannerProps {
  doc: OLBookDoc
  onClear: () => void
}

export function SelectedBookBanner({ doc, onClear }: SelectedBookBannerProps) {
  const coverUrl = doc.cover_i ? buildCoverUrl(doc.cover_i, 'S') : null

  return (
    <div className="flex items-center gap-3 rounded-lg border bg-muted/50 p-3">
      {coverUrl ? (
        <img
          src={coverUrl}
          alt={doc.title}
          className="h-12 w-9 rounded object-cover shrink-0"
        />
      ) : (
        <div className="h-12 w-9 rounded bg-muted flex items-center justify-center shrink-0">
          <BookOpen className="h-4 w-4 text-muted-foreground" />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{doc.title}</p>
        <p className="text-xs text-muted-foreground truncate">
          {doc.author_name?.join(', ') ?? 'Unknown Author'}
          {doc.first_publish_year && ` (${doc.first_publish_year})`}
        </p>
      </div>
      <Badge variant="secondary" className="text-xs shrink-0">
        Finding audiobooks...
      </Badge>
      <Button variant="ghost" size="icon" className="shrink-0 h-8 w-8" onClick={onClear}>
        <X className="h-4 w-4" />
      </Button>
    </div>
  )
}
