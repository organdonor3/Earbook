import { useQuery, useMutation } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase/client'
import { useAuth } from '@/lib/supabase/auth-context'
import type { ActivityType, BookRef } from '@/types/social'

export function useLogActivity() {
  const { user } = useAuth()

  return useMutation({
    mutationFn: async ({
      activity,
      bookRef,
      metadata,
    }: {
      activity: ActivityType
      bookRef?: BookRef | null
      metadata?: Record<string, unknown>
    }) => {
      if (!user) return
      await supabase.from('user_activity').insert({
        user_id: user.id,
        activity,
        book_ref: bookRef as unknown as Record<string, unknown> ?? null,
        metadata: metadata ?? {},
      })
    },
  })
}
