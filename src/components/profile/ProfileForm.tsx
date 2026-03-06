import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Loader2 } from 'lucide-react'
import { AvatarUpload } from './AvatarUpload'
import { useUpdateProfile } from '@/queries/profile-queries'
import type { Profile } from '@/types/social'

interface ProfileFormProps {
  profile: Profile
}

export function ProfileForm({ profile }: ProfileFormProps) {
  const [displayName, setDisplayName] = useState(profile.display_name)
  const [bio, setBio] = useState(profile.bio)
  const updateProfile = useUpdateProfile()

  const handleSave = async () => {
    await updateProfile.mutateAsync({ display_name: displayName, bio })
  }

  const hasChanges = displayName !== profile.display_name || bio !== profile.bio

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Profile</CardTitle>
        <CardDescription>Update your display name, avatar, and bio</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <AvatarUpload displayName={displayName} currentAvatarUrl={profile.avatar_url} />

        <div className="space-y-2">
          <label className="text-sm font-medium">Display Name</label>
          <Input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Your name"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Bio</label>
          <Textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell others about yourself..."
            rows={3}
          />
        </div>

        <Button onClick={handleSave} disabled={!hasChanges || updateProfile.isPending}>
          {updateProfile.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          Save Changes
        </Button>
      </CardContent>
    </Card>
  )
}
