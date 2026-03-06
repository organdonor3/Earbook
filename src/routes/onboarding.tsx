import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Headphones } from 'lucide-react'
import { OnboardingWizard } from '@/components/onboarding/OnboardingWizard'
import { useSavePreferences } from '@/queries/preferences-queries'
import { requireAuth } from '@/lib/supabase/require-auth'

function OnboardingPage() {
  const navigate = useNavigate()
  const savePreferences = useSavePreferences()

  const handleComplete = async (data: {
    favorite_genres: string[]
    example_books: { title: string; author: string }[]
    reading_frequency: string | null
    preferred_length: string | null
    preferred_languages: string[]
  }) => {
    await savePreferences.mutateAsync(data)
    navigate({ to: '/' })
  }

  return (
    <div className="flex-1 flex items-center justify-center p-6">
      <Card className="w-full max-w-lg">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-2">
            <Headphones className="h-10 w-10 text-primary" />
          </div>
          <CardTitle className="text-2xl">Set Up Your Profile</CardTitle>
          <CardDescription>
            Tell us about your reading preferences so we can recommend books you'll love.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <OnboardingWizard onComplete={handleComplete} />
        </CardContent>
      </Card>
    </div>
  )
}

export const Route = createFileRoute('/onboarding')({
  beforeLoad: requireAuth,
  component: OnboardingPage,
})
