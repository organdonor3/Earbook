import { createFileRoute } from '@tanstack/react-router'
import { Loader2, UserPlus, UserCheck, UserX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ProfileCard } from '@/components/profile/ProfileCard'
import { useProfile } from '@/queries/profile-queries'
import { useFriends, useSendFriendRequest, useFriendRequests } from '@/queries/friends-queries'
import { useAuth } from '@/lib/supabase/auth-context'
import { requireAuth } from '@/lib/supabase/require-auth'

function UserProfilePage() {
  const { userId } = Route.useParams()
  const { user } = useAuth()
  const { data: profile, isLoading } = useProfile(userId)
  const { data: friends = [] } = useFriends()
  const { data: requests } = useFriendRequests()
  const sendRequest = useSendFriendRequest()

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="flex-1 p-6 text-center">
        <p className="text-muted-foreground">User not found.</p>
      </div>
    )
  }

  const isOwnProfile = user?.id === userId
  const isFriend = friends.some((f) => f.profile?.id === userId)
  const hasPendingRequest = requests?.outgoing.some((r) => r.addressee_id === userId)

  return (
    <div className="flex-1 p-6 space-y-6 max-w-2xl">
      <ProfileCard
        profile={profile}
        actions={
          !isOwnProfile && (
            <div>
              {isFriend ? (
                <Button variant="outline" size="sm" disabled>
                  <UserCheck className="h-4 w-4" />
                  Friends
                </Button>
              ) : hasPendingRequest ? (
                <Button variant="outline" size="sm" disabled>
                  <UserX className="h-4 w-4" />
                  Request Sent
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={() => sendRequest.mutate(userId)}
                  disabled={sendRequest.isPending}
                >
                  <UserPlus className="h-4 w-4" />
                  Add Friend
                </Button>
              )}
            </div>
          )
        }
      />
    </div>
  )
}

export const Route = createFileRoute('/profile/$userId')({
  beforeLoad: requireAuth,
  component: UserProfilePage,
})
