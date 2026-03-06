import { Sparkles } from 'lucide-react'
import { RecommendationCarousel } from './RecommendationCarousel'
import { useRecommendations } from '@/queries/recommendations-queries'
import { useAuth } from '@/lib/supabase/auth-context'

export function RecommendationSection() {
  const { user, profile } = useAuth()
  const { data } = useRecommendations()

  if (!user || !profile?.onboarding_completed) return null

  const allItems = [
    ...(data?.content_based ?? []),
    ...(data?.collaborative ?? []),
  ]

  if (allItems.length === 0) return null

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Sparkles className="h-5 w-5 text-primary" />
        <h2 className="text-xl font-semibold">Recommended for You</h2>
      </div>
      <RecommendationCarousel items={allItems} />
    </div>
  )
}
