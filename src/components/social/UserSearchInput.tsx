import { useState } from 'react'
import { Search, Loader2, UserPlus } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { UserAvatar } from '@/components/auth/UserAvatar'
import { useSearchUsers, useSendFriendRequest } from '@/queries/friends-queries'

export function UserSearchInput() {
  const [query, setQuery] = useState('')
  const { data: results = [], isLoading } = useSearchUsers(query)
  const sendRequest = useSendFriendRequest()

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search users by name..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-9"
        />
      </div>

      {isLoading && (
        <div className="flex justify-center py-2">
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        </div>
      )}

      {results.length > 0 && (
        <div className="space-y-1 border rounded-md divide-y">
          {results.map((user) => (
            <div key={user.id} className="flex items-center gap-3 p-3">
              <UserAvatar
                displayName={user.display_name}
                avatarUrl={user.avatar_url}
                size="sm"
              />
              <span className="flex-1 text-sm font-medium truncate">
                {user.display_name || 'Anonymous'}
              </span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => sendRequest.mutate(user.id)}
                disabled={sendRequest.isPending}
              >
                <UserPlus className="h-3 w-3" />
                Add
              </Button>
            </div>
          ))}
        </div>
      )}

      {query.length >= 2 && !isLoading && results.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-2">No users found</p>
      )}
    </div>
  )
}
