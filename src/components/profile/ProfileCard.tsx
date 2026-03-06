import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { UserAvatar } from '@/components/auth/UserAvatar'
import type { Profile } from '@/types/social'

interface ProfileCardProps {
  profile: Profile
  actions?: React.ReactNode
}

export function ProfileCard({ profile, actions }: ProfileCardProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-4">
          <UserAvatar
            displayName={profile.display_name}
            avatarUrl={profile.avatar_url}
            size="lg"
          />
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg">{profile.display_name || 'Anonymous'}</CardTitle>
            {profile.bio && (
              <p className="text-sm text-muted-foreground mt-1">{profile.bio}</p>
            )}
          </div>
          {actions}
        </div>
      </CardHeader>
      {profile.created_at && (
        <CardContent>
          <p className="text-xs text-muted-foreground">
            Member since {new Date(profile.created_at).toLocaleDateString()}
          </p>
        </CardContent>
      )}
    </Card>
  )
}
