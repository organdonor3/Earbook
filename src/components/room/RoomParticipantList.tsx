import { UserAvatar } from '@/components/auth/UserAvatar'
import { Badge } from '@/components/ui/badge'
import { useRoomParticipants } from '@/queries/rooms-queries'

interface RoomParticipantListProps {
  roomId: string
  hostId: string
}

export function RoomParticipantList({ roomId, hostId }: RoomParticipantListProps) {
  const { data: participants = [] } = useRoomParticipants(roomId)

  return (
    <div className="space-y-2">
      {participants.map((p) => (
        <div key={p.user_id} className="flex items-center gap-2">
          <UserAvatar
            displayName={p.profile?.display_name ?? ''}
            avatarUrl={p.profile?.avatar_url ?? null}
            size="sm"
          />
          <span className="text-sm flex-1">{p.profile?.display_name ?? 'Unknown'}</span>
          {p.user_id === hostId && (
            <Badge variant="secondary" className="text-[10px]">Host</Badge>
          )}
        </div>
      ))}
    </div>
  )
}
