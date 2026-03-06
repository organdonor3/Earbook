import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase/client'
import { useAuth } from '@/lib/supabase/auth-context'
import type { BookClub, ClubMember, BookRef, Profile } from '@/types/social'

export function useMyClubs() {
  const { user } = useAuth()

  return useQuery({
    queryKey: ['my-clubs', user?.id],
    queryFn: async () => {
      const { data: memberships, error } = await supabase
        .from('club_members')
        .select('club_id')
        .eq('user_id', user!.id)
      if (error) throw error

      const clubIds = (memberships ?? []).map((m: { club_id: string }) => m.club_id)
      if (clubIds.length === 0) return []

      const { data: clubs, error: clubsErr } = await supabase
        .from('book_clubs')
        .select('*')
        .in('id', clubIds)
        .order('updated_at', { ascending: false })
      if (clubsErr) throw clubsErr

      return clubs as unknown as BookClub[]
    },
    enabled: !!user,
  })
}

export function useClubDetail(clubId: string) {
  const { user } = useAuth()

  return useQuery({
    queryKey: ['club-detail', clubId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('book_clubs')
        .select('*')
        .eq('id', clubId)
        .single()
      if (error) throw error
      return data as unknown as BookClub
    },
    enabled: !!user && !!clubId,
  })
}

export function useClubMembers(clubId: string) {
  const { user } = useAuth()

  return useQuery({
    queryKey: ['club-members', clubId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('club_members')
        .select('*')
        .eq('club_id', clubId)
        .order('joined_at', { ascending: true })
      if (error) throw error

      const members = data as unknown as ClubMember[]
      const userIds = members.map((m) => m.user_id)
      if (userIds.length === 0) return []

      const { data: profiles } = await supabase.from('profiles').select('*').in('id', userIds)
      const profileMap = new Map((profiles as unknown as Profile[])?.map((p) => [p.id, p]) ?? [])

      return members.map((m) => ({ ...m, profile: profileMap.get(m.user_id) }))
    },
    enabled: !!user && !!clubId,
  })
}

export function useCreateClub() {
  const queryClient = useQueryClient()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async ({ name, description, isPublic }: { name: string; description: string; isPublic: boolean }) => {
      if (!user) throw new Error('Not authenticated')

      const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase()

      const { data, error } = await supabase
        .from('book_clubs')
        .insert({
          name,
          description,
          owner_id: user.id,
          is_public: isPublic,
          invite_code: inviteCode,
        })
        .select()
        .single()
      if (error) throw error

      const club = data as unknown as BookClub

      await supabase.from('club_members').insert({
        club_id: club.id,
        user_id: user.id,
        role: 'owner',
      })

      return club
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-clubs'] })
    },
  })
}

export function useJoinClubByCode() {
  const queryClient = useQueryClient()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async (inviteCode: string) => {
      if (!user) throw new Error('Not authenticated')

      const { data: club, error: findErr } = await supabase
        .from('book_clubs')
        .select('id')
        .eq('invite_code', inviteCode.toUpperCase())
        .single()
      if (findErr) throw new Error('Invalid invite code')

      const clubId = (club as { id: string }).id

      const { error } = await supabase.from('club_members').insert({
        club_id: clubId,
        user_id: user.id,
        role: 'member',
      })
      if (error) {
        if (error.code === '23505') throw new Error('Already a member')
        throw error
      }

      return clubId
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-clubs'] })
    },
  })
}

export function useLeaveClub() {
  const queryClient = useQueryClient()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async (clubId: string) => {
      if (!user) throw new Error('Not authenticated')
      const { error } = await supabase
        .from('club_members')
        .delete()
        .eq('club_id', clubId)
        .eq('user_id', user.id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-clubs'] })
    },
  })
}

export function useSetClubBook() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ clubId, bookRef }: { clubId: string; bookRef: BookRef }) => {
      const { error } = await supabase
        .from('book_clubs')
        .update({
          current_book_ref: bookRef as unknown as Record<string, unknown>,
          updated_at: new Date().toISOString(),
        })
        .eq('id', clubId)
      if (error) throw error
    },
    onSuccess: (_, { clubId }) => {
      queryClient.invalidateQueries({ queryKey: ['club-detail', clubId] })
    },
  })
}
