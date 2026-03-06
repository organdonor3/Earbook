import { createFileRoute } from '@tanstack/react-router'
import { Loader2 } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { UserSearchInput } from '@/components/social/UserSearchInput'
import { FriendList } from '@/components/social/FriendList'
import { FriendRequestList } from '@/components/social/FriendRequestList'
import { useFriends, useFriendRequests } from '@/queries/friends-queries'
import { requireAuth } from '@/lib/supabase/require-auth'

function FriendsPage() {
  const { data: friends = [], isLoading: friendsLoading } = useFriends()
  const { data: requests, isLoading: requestsLoading } = useFriendRequests()

  const isLoading = friendsLoading || requestsLoading

  return (
    <div className="flex-1 p-6 space-y-6 max-w-2xl">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Friends</h1>
        <p className="text-muted-foreground">Connect with other readers</p>
      </div>

      {/* Search */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Find Friends</CardTitle>
          <CardDescription>Search for users to add as friends</CardDescription>
        </CardHeader>
        <CardContent>
          <UserSearchInput />
        </CardContent>
      </Card>

      {/* Requests */}
      {requests && (requests.incoming.length > 0 || requests.outgoing.length > 0) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Friend Requests</CardTitle>
          </CardHeader>
          <CardContent>
            <FriendRequestList
              incoming={requests.incoming}
              outgoing={requests.outgoing}
            />
          </CardContent>
        </Card>
      )}

      {/* Friends List */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Your Friends {!isLoading && `(${friends.length})`}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-6">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <FriendList friends={friends} />
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export const Route = createFileRoute('/social/friends')({
  beforeLoad: requireAuth,
  component: FriendsPage,
})
