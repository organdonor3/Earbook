import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase/client'
import { useAuth } from '@/lib/supabase/auth-context'
import type { UserPreferences } from '@/types/social'

export function useUserPreferences() {
  const { user } = useAuth()

  return useQuery({
    queryKey: ['user-preferences', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_preferences')
        .select('*')
        .eq('user_id', user!.id)
        .single()
      if (error && error.code !== 'PGRST116') throw error
      return (data as unknown as UserPreferences) ?? null
    },
    enabled: !!user,
  })
}

export function useSavePreferences() {
  const queryClient = useQueryClient()
  const { user, refreshProfile } = useAuth()

  return useMutation({
    mutationFn: async (prefs: {
      favorite_genres: string[]
      example_books: { title: string; author: string; isbn: string | null; coverUrl: string | null; openLibraryKey: string | null }[]
      reading_frequency: string | null
      preferred_length: string | null
      preferred_languages: string[]
    }) => {
      if (!user) throw new Error('Not authenticated')

      const { error } = await supabase
        .from('user_preferences')
        .upsert({
          user_id: user.id,
          ...prefs,
          updated_at: new Date().toISOString(),
        })
      if (error) throw error

      // Mark onboarding as completed
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ onboarding_completed: true, updated_at: new Date().toISOString() })
        .eq('id', user.id)
      if (profileError) throw profileError
    },
    onSuccess: () => {
      if (user) {
        queryClient.invalidateQueries({ queryKey: ['user-preferences', user.id] })
        refreshProfile()
      }
    },
  })
}
