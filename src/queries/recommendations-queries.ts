import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase/client'
import { useAuth } from '@/lib/supabase/auth-context'
import type { RecommendationItem } from '@/types/social'

export function useRecommendations() {
  const { user } = useAuth()

  return useQuery({
    queryKey: ['recommendations', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('recommendations_cache')
        .select('*')
        .eq('user_id', user!.id)
        .single()

      if (error && error.code === 'PGRST116') {
        // No cache yet, try to trigger computation
        await supabase.functions.invoke('compute-recommendations')
        return { content_based: [] as RecommendationItem[], collaborative: [] as RecommendationItem[] }
      }
      if (error) throw error

      return {
        content_based: (data.content_based ?? []) as unknown as RecommendationItem[],
        collaborative: (data.collaborative ?? []) as unknown as RecommendationItem[],
      }
    },
    enabled: !!user,
    staleTime: 30 * 60 * 1000, // 30 minutes
  })
}

export function useRefreshRecommendations() {
  const queryClient = useQueryClient()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async () => {
      await supabase.functions.invoke('compute-recommendations')
    },
    onSuccess: () => {
      if (user) {
        queryClient.invalidateQueries({ queryKey: ['recommendations', user.id] })
      }
    },
  })
}
