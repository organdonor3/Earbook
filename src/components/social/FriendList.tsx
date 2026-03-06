import { Link } from '@tanstack/react-router'
import { UserMinus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { UserAvatar } from '@/components/auth/UserAvatar'
import { useRemoveFriend } from '@/queries/friends-queries'
import type { Friendship } from '@/types/social'

interface FriendListProps {
  friends: (Friendship & { profile?: { id: string; display_name: string; avatar_url: string | null } })[]
}

export function FriendList({ friends }: FriendListProps) {
  const removeFriend = useRemoveFriend()

  if (friends.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-6">
        No friends yet. Search for users above to add friends.
      </p>
    )
  }

  return (
    <div className="space-y-1">
      {friends.map((f) => (
        <div key={f.id} className="flex items-center gap-3 rounded-md p-2 hover:bg-accent transition-colors">
          <Link to="/profile/$userId" params={{ userId: f.profile!.id }} className="flex items-center gap-3 flex-1 min-w-0">
            <UserAvatar
              displayName={f.profile?.display_name ?? ''}
              avatarUrl={f.profile?.avatar_url}
              size="sm"
            />
            <span className="text-sm font-medium truncate">
              {f.profile?.display_name || 'Anonymous'}
            </span>
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0"
            onClick={() => removeFriend.mutate(f.id)}
            disabled={removeFriend.isPending}
          >
            <UserMinus className="h-4 w-4 text-muted-foreground" />
          </Button>
        </div>
      ))}
    </div>
  )
}
