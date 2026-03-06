import { BookOpen, Plus } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { UserAvatar } from '@/components/auth/UserAvatar'
import { AuthorLinks } from '@/components/common/AuthorLink'
import type { BookShare } from '@/types/social'

interface SharedBookCardProps {
  share: BookShare
  onAddToLibrary?: () => void
}

export function SharedBookCard({ share, onAddToLibrary }: SharedBookCardProps) {
  const book = share.book_ref

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex gap-3">
          {book.coverUrl ? (
            <img
              src={book.coverUrl}
              alt={book.title}
              className="h-16 w-11 rounded object-cover shrink-0"
            />
          ) : (
            <div className="h-16 w-11 rounded bg-muted flex items-center justify-center shrink-0">
              <BookOpen className="h-5 w-5 text-muted-foreground" />
            </div>
          )}
          <div className="flex-1 min-w-0 space-y-1">
            <p className="text-sm font-medium leading-tight line-clamp-1">{book.title}</p>
            <AuthorLinks authors={book.authors} className="text-xs text-muted-foreground truncate block" />
            {share.note && (
              <p className="text-xs text-muted-foreground italic">"{share.note}"</p>
            )}
            <div className="flex items-center gap-2 pt-1">
              {share.sender && (
                <div className="flex items-center gap-1">
                  <UserAvatar
                    displayName={share.sender.display_name}
                    avatarUrl={share.sender.avatar_url}
                    size="sm"
                    className="h-4 w-4"
                  />
                  <span className="text-xs text-muted-foreground">
                    {share.sender.display_name}
                  </span>
                </div>
              )}
              {!share.read_at && <Badge variant="default" className="text-[10px] h-4">New</Badge>}
            </div>
          </div>
          {onAddToLibrary && (
            <Button variant="outline" size="icon" className="shrink-0 h-8 w-8" onClick={onAddToLibrary}>
              <Plus className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
