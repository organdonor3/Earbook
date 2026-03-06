import { Check, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { UserAvatar } from '@/components/auth/UserAvatar'
import { useRespondToFriendRequest } from '@/queries/friends-queries'
import type { Friendship, Profile } from '@/types/social'

interface FriendRequestListProps {
  incoming: (Friendship & { profile?: Profile })[]
  outgoing: Friendship[]
}

export function FriendRequestList({ incoming, outgoing }: FriendRequestListProps) {
  const respond = useRespondToFriendRequest()

  return (
    <div className="space-y-4">
      {incoming.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium">Incoming Requests</h3>
          <div className="space-y-1">
            {incoming.map((req) => (
              <div key={req.id} className="flex items-center gap-3 rounded-md p-2 border">
                <UserAvatar
                  displayName={req.profile?.display_name ?? ''}
                  avatarUrl={req.profile?.avatar_url}
                  size="sm"
                />
                <span className="flex-1 text-sm font-medium truncate">
                  {req.profile?.display_name || 'Anonymous'}
                </span>
                <div className="flex gap-1">
                  <Button
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => respond.mutate({ friendshipId: req.id, accept: true })}
                    disabled={respond.isPending}
                  >
                    <Check className="h-3 w-3" />
                  </Button>
                  <Button
                    size="icon"
                    variant="outline"
                    className="h-7 w-7"
                    onClick={() => respond.mutate({ friendshipId: req.id, accept: false })}
                    disabled={respond.isPending}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {outgoing.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-muted-foreground">
            Pending Outgoing ({outgoing.length})
          </h3>
          <p className="text-xs text-muted-foreground">
            Waiting for {outgoing.length} {outgoing.length === 1 ? 'person' : 'people'} to accept
          </p>
        </div>
      )}

      {incoming.length === 0 && outgoing.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-3">
          No pending requests
        </p>
      )}
    </div>
  )
}
