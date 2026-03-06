import type { ReactNode } from 'react'
import type { ReadTogetherRoom } from '@/types/social'
import { Badge } from '@/components/ui/badge'
import { Book, Users } from 'lucide-react'

interface RoomLayoutProps {
  room: ReadTogetherRoom
  playerControls: ReactNode
  chat: ReactNode
  participantList: ReactNode
  syncIndicator: ReactNode
}

export function RoomLayout({
  room,
  playerControls,
  chat,
  participantList,
  syncIndicator,
}: RoomLayoutProps) {
  const statusLabel = {
    waiting: 'Waiting',
    active: 'Active',
    ended: 'Ended',
  }[room.status]

  const statusVariant = {
    waiting: 'secondary' as const,
    active: 'default' as const,
    ended: 'outline' as const,
  }[room.status]

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100vh-5rem)] gap-4 p-4">
      {/* Left side: Book info + player controls */}
      <div className="flex flex-col gap-4 lg:w-1/2 xl:w-3/5 min-w-0">
        {/* Room header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold truncate">{room.name}</h1>
            <p className="text-sm text-muted-foreground">
              Hosted by {room.host?.display_name ?? 'Unknown'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {syncIndicator}
            <Badge variant={statusVariant}>{statusLabel}</Badge>
          </div>
        </div>

        {/* Book info card */}
        <div className="flex items-center gap-4 p-4 rounded-lg border bg-card">
          {room.book_ref.coverUrl ? (
            <img
              src={room.book_ref.coverUrl}
              alt={room.book_ref.title}
              className="h-20 w-14 rounded object-cover shrink-0"
            />
          ) : (
            <div className="h-20 w-14 rounded bg-muted flex items-center justify-center shrink-0">
              <Book className="h-6 w-6 text-muted-foreground" />
            </div>
          )}
          <div className="min-w-0">
            <p className="font-medium truncate">{room.book_ref.title}</p>
            <p className="text-sm text-muted-foreground truncate">
              {room.book_ref.authors.map((a) => `${a.firstName} ${a.lastName}`).join(', ')}
            </p>
          </div>
        </div>

        {/* Player controls */}
        <div className="flex-1 flex flex-col gap-4">
          {playerControls}
        </div>

        {/* Participants (shown below player on desktop, inline on mobile) */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
          <Users className="h-4 w-4" />
          <span>Participants</span>
        </div>
        {participantList}
      </div>

      {/* Right side: Chat panel */}
      <div className="flex flex-col lg:w-1/2 xl:w-2/5 min-w-0 border rounded-lg bg-card overflow-hidden">
        {chat}
      </div>
    </div>
  )
}
