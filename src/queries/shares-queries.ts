import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase/client'
import { useAuth } from '@/lib/supabase/auth-context'
import type { BookShare, BookRef, Profile } from '@/types/social'

export function useReceivedShares() {
  const { user } = useAuth()

  return useQuery({
    queryKey: ['shares-received', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('book_shares')
        .select('*')
        .eq('recipient_id', user!.id)
        .order('created_at', { ascending: false })
      if (error) throw error

      const shares = data as unknown as BookShare[]
      const senderIds = [...new Set(shares.map((s) => s.sender_id))]
      if (senderIds.length === 0) return shares

      const { data: profiles } = await supabase.from('profiles').select('*').in('id', senderIds)
      const profileMap = new Map((profiles as unknown as Profile[])?.map((p) => [p.id, p]) ?? [])

      return shares.map((s) => ({ ...s, sender: profileMap.get(s.sender_id) }))
    },
    enabled: !!user,
  })
}

export function useSentShares() {
  const { user } = useAuth()

  return useQuery({
    queryKey: ['shares-sent', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('book_shares')
        .select('*')
        .eq('sender_id', user!.id)
        .order('created_at', { ascending: false })
      if (error) throw error
      return data as unknown as BookShare[]
    },
    enabled: !!user,
  })
}

export function useShareBook() {
  const queryClient = useQueryClient()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async ({
      recipientId,
      bookRef,
      note,
    }: {
      recipientId: string
      bookRef: BookRef
      note?: string
    }) => {
      if (!user) throw new Error('Not authenticated')

      const { error } = await supabase.from('book_shares').insert({
        sender_id: user.id,
        recipient_id: recipientId,
        book_ref: bookRef as unknown as Record<string, unknown>,
        note: note ?? '',
      })
      if (error) throw error

      await supabase.from('notifications').insert({
        user_id: recipientId,
        type: 'book_shared',
        title: 'Book shared with you',
        body: `Someone shared "${bookRef.title}" with you`,
        data: { bookRef } as unknown as Record<string, unknown>,
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shares-sent'] })
    },
  })
}

export function useMarkShareRead() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (shareId: string) => {
      const { error } = await supabase
        .from('book_shares')
        .update({ read_at: new Date().toISOString() })
        .eq('id', shareId)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shares-received'] })
    },
  })
}
