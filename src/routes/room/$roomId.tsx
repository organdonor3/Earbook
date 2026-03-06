import { useEffect } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { BookOpen, DoorOpen, Users, MessageSquare } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { RoomChat } from '@/components/room/RoomChat'
import { RoomParticipantList } from '@/components/room/RoomParticipantList'
import { useRoomDetail, useJoinRoom, useLeaveRoom, useEndRoom } from '@/queries/rooms-queries'
import { useRoomSync } from '@/hooks/use-room-sync'
import { useRoomStore } from '@/stores/room-store'
import { useAuth } from '@/lib/supabase/auth-context'
import { requireAuth } from '@/lib/supabase/require-auth'

function RoomPage() {
  const { roomId } = Route.useParams()
  const { user } = useAuth()
  const { data: room, isLoading } = useRoomDetail(roomId)
  const joinRoom = useJoinRoom()
  const leaveRoom = useLeaveRoom()
  const endRoom = useEndRoom()
  const { setRoom, clearRoom } = useRoomStore()
  useRoomSync(roomId)

  const amHost = room?.host_id === user?.id

  useEffect(() => {
    if (room && user) {
      setRoom(roomId, amHost)
      joinRoom.mutate(roomId)
    }

    return () => {
      clearRoom()
      if (user) leaveRoom.mutate(roomId)
    }
  }, [room?.id, user?.id])

  const handleEnd = () => {
    endRoom.mutate(roomId, { onSuccess: () => window.history.back() })
  }

  if (isLoading) return <p className="p-6 text-muted-foreground">Loading room...</p>
  if (!room) return <p className="p-6 text-muted-foreground">Room not found</p>
  if (room.status === 'ended') return <p className="p-6 text-muted-foreground">This room has ended.</p>

  return (
    <div className="flex-1 p-6">
      <div className="flex items-start justify-between mb-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">{room.name}</h1>
            <Badge variant={room.status === 'active' ? 'default' : 'secondary'}>
              {room.status}
            </Badge>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <BookOpen className="h-4 w-4" />
            <span>{room.book_ref.title}</span>
            <span>- Hosted by {room.host?.display_name ?? 'Unknown'}</span>
          </div>
        </div>
        {amHost && (
          <Button variant="destructive" size="sm" onClick={handleEnd}>
            <DoorOpen className="h-4 w-4 mr-2" />
            End Room
          </Button>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-[1fr_300px] h-[calc(100vh-220px)]">
        <Card className="flex flex-col">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Now Playing</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 flex items-center justify-center">
            <div className="text-center space-y-3">
              {room.book_ref.coverUrl ? (
                <img src={room.book_ref.coverUrl} alt="" className="h-40 mx-auto rounded" />
              ) : (
                <div className="h-40 w-28 mx-auto rounded bg-muted flex items-center justify-center">
                  <BookOpen className="h-10 w-10 text-muted-foreground" />
                </div>
              )}
              <div>
                <p className="font-medium">{room.book_ref.title}</p>
                <p className="text-sm text-muted-foreground">
                  {room.book_ref.authors.map((a) => `${a.firstName} ${a.lastName}`.trim()).join(', ')}
                </p>
              </div>
              {!amHost && (
                <p className="text-xs text-muted-foreground">
                  Playback is controlled by the host
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4 min-h-0">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Users className="h-4 w-4" />
                Participants
              </CardTitle>
            </CardHeader>
            <CardContent className="max-h-40 overflow-y-auto">
              <RoomParticipantList roomId={roomId} hostId={room.host_id} />
            </CardContent>
          </Card>

          <Card className="flex-1 flex flex-col min-h-0">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                Chat
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 p-0 min-h-0">
              <RoomChat roomId={roomId} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

export const Route = createFileRoute('/room/$roomId')({
  beforeLoad: requireAuth,
  component: RoomPage,
})
