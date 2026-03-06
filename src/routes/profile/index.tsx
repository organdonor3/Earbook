import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { ProfileForm } from '@/components/profile/ProfileForm'
import { useAuth } from '@/lib/supabase/auth-context'
import { requireAuth } from '@/lib/supabase/require-auth'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useUserPreferences } from '@/queries/preferences-queries'

function ProfilePage() {
  const { profile, isLoading } = useAuth()
  const { data: preferences } = useUserPreferences()

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!profile) return null

  return (
    <div className="flex-1 p-6 space-y-6 max-w-2xl">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Your Profile</h1>
        <p className="text-muted-foreground">Manage your account and preferences</p>
      </div>

      <ProfileForm profile={profile} />

      {/* Preferences summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Reading Preferences</CardTitle>
          <CardDescription>Used for personalized recommendations</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {preferences ? (
            <>
              {preferences.favorite_genres.length > 0 && (
                <div>
                  <p className="text-sm font-medium">Favorite Genres</p>
                  <p className="text-sm text-muted-foreground">
                    {preferences.favorite_genres.join(', ')}
                  </p>
                </div>
              )}
              {preferences.reading_frequency && (
                <div>
                  <p className="text-sm font-medium">Listening Frequency</p>
                  <p className="text-sm text-muted-foreground capitalize">
                    {preferences.reading_frequency}
                  </p>
                </div>
              )}
              <Link to="/onboarding">
                <Button variant="outline" size="sm" className="mt-2">
                  Update Preferences
                </Button>
              </Link>
            </>
          ) : (
            <div>
              <p className="text-sm text-muted-foreground">
                No preferences set yet. Complete the setup to get personalized recommendations.
              </p>
              <Link to="/onboarding">
                <Button size="sm" className="mt-2">Set Up Preferences</Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export const Route = createFileRoute('/profile/')({
  beforeLoad: requireAuth,
  component: ProfilePage,
})
