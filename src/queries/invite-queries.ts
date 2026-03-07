import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase/client'
import { useAuth } from '@/lib/supabase/auth-context'
import type { Invite } from '@/types/social'

export function useMyInvites() {
  const { user } = useAuth()

  return useQuery({
    queryKey: ['invites', user?.id],
    queryFn: async () => {
      if (!user) return []

      const { data, error } = await supabase
        .from('invites')
        .select('*')
        .eq('inviter_id', user.id)
        .order('created_at', { ascending: false })

      if (error) throw error
      return data as unknown as Invite[]
    },
    enabled: !!user,
  })
}

export function useSendInvite() {
  const queryClient = useQueryClient()
  const { session } = useAuth()

  return useMutation({
    mutationFn: async (email: string) => {
      if (!session?.access_token) throw new Error('Not authenticated')

      const res = await supabase.functions.invoke('send-invite', {
        body: { email },
      })

      if (res.error) {
        const msg = typeof res.error === 'object' && 'message' in res.error
          ? res.error.message
          : String(res.error)
        throw new Error(msg)
      }

      // Try to parse error from response body (edge function returns JSON errors)
      const body = res.data
      if (body?.error) {
        throw new Error(body.error)
      }

      return body as { id: string }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invites'] })
      queryClient.invalidateQueries({ queryKey: ['profile'] })
    },
  })
}
