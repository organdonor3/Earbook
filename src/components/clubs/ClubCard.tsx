import { BookOpen, Users } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { Card, CardContent } from '@/components/ui/card'
import type { BookClub } from '@/types/social'

interface ClubCardProps {
  club: BookClub
}

export function ClubCard({ club }: ClubCardProps) {
  return (
    <Link to="/clubs/$clubId" params={{ clubId: club.id }}>
      <Card className="hover:bg-accent transition-colors cursor-pointer">
        <CardContent className="p-4">
          <div className="flex gap-3">
            <div className="h-12 w-12 rounded bg-muted flex items-center justify-center shrink-0">
              <Users className="h-6 w-6 text-muted-foreground" />
            </div>
            <div className="flex-1 min-w-0 space-y-1">
              <p className="text-sm font-medium leading-tight">{club.name}</p>
              {club.description && (
                <p className="text-xs text-muted-foreground line-clamp-1">{club.description}</p>
              )}
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                {club.current_book_ref && (
                  <span className="flex items-center gap-1">
                    <BookOpen className="h-3 w-3" />
                    <span className="truncate max-w-[120px]">{club.current_book_ref.title}</span>
                  </span>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
