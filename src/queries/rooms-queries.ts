import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase/client'
import { useAuth } from '@/lib/supabase/auth-context'
import type { ReadTogetherRoom, BookRef, Profile, ChatMessage } from '@/types/social'

export function useCreateRoom() {
  const { user } = useAuth()

  return useMutation({
    mutationFn: async ({
      name,
      bookRef,
      clubId,
      maxParticipants,
    }: {
      name: string
      bookRef: BookRef
      clubId?: string
      maxParticipants?: number
    }) => {
      if (!user) throw new Error('Not authenticated')

      const { data, error } = await supabase
        .from('read_together_rooms')
        .insert({
          name,
          host_id: user.id,
          club_id: clubId ?? null,
          book_ref: bookRef as unknown as Record<string, unknown>,
          max_participants: maxParticipants ?? 10,
        })
        .select()
        .single()
      if (error) throw error

      const room = data as unknown as ReadTogetherRoom

      await supabase.from('room_participants').insert({
        room_id: room.id,
        user_id: user.id,
      })

      return room
    },
  })
}

export function useRoomDetail(roomId: string) {
  const { user } = useAuth()

  return useQuery({
    queryKey: ['room-detail', roomId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('read_together_rooms')
        .select('*')
        .eq('id', roomId)
        .single()
      if (error) throw error

      const room = data as unknown as ReadTogetherRoom

      const { data: hostProfile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', room.host_id)
        .single()

      return { ...room, host: hostProfile as unknown as Profile }
    },
    enabled: !!user && !!roomId,
  })
}

export function useRoomParticipants(roomId: string) {
  const { user } = useAuth()

  return useQuery({
    queryKey: ['room-participants', roomId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('room_participants')
        .select('*')
        .eq('room_id', roomId)
        .is('left_at', null)
      if (error) throw error

      const participants = data as unknown as { room_id: string; user_id: string; joined_at: string; left_at: string | null }[]
      const userIds = participants.map((p) => p.user_id)
      if (userIds.length === 0) return []

      const { data: profiles } = await supabase.from('profiles').select('*').in('id', userIds)
      const profileMap = new Map((profiles as unknown as Profile[])?.map((p) => [p.id, p]) ?? [])

      return participants.map((p) => ({ ...p, profile: profileMap.get(p.user_id) }))
    },
    enabled: !!user && !!roomId,
    refetchInterval: 10000,
  })
}

export function useJoinRoom() {
  const { user } = useAuth()

  return useMutation({
    mutationFn: async (roomId: string) => {
      if (!user) throw new Error('Not authenticated')
      const { error } = await supabase.from('room_participants').insert({
        room_id: roomId,
        user_id: user.id,
      })
      if (error && error.code !== '23505') throw error
    },
  })
}

export function useLeaveRoom() {
  const { user } = useAuth()

  return useMutation({
    mutationFn: async (roomId: string) => {
      if (!user) throw new Error('Not authenticated')
      const { error } = await supabase
        .from('room_participants')
        .update({ left_at: new Date().toISOString() })
        .eq('room_id', roomId)
        .eq('user_id', user.id)
      if (error) throw error
    },
  })
}

export function useEndRoom() {
  return useMutation({
    mutationFn: async (roomId: string) => {
      const { error } = await supabase
        .from('read_together_rooms')
        .update({ status: 'ended', ended_at: new Date().toISOString() })
        .eq('id', roomId)
      if (error) throw error
    },
  })
}

export function useRoomChat(roomId: string) {
  const { user } = useAuth()

  return useQuery({
    queryKey: ['room-chat', roomId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('room_chat_messages')
        .select('*')
        .eq('room_id', roomId)
        .order('created_at', { ascending: true })
        .limit(200)
      if (error) throw error

      const messages = data as unknown as ChatMessage[]
      const userIds = [...new Set(messages.map((m) => m.user_id))]
      if (userIds.length === 0) return []

      const { data: profiles } = await supabase.from('profiles').select('*').in('id', userIds)
      const profileMap = new Map((profiles as unknown as Profile[])?.map((p) => [p.id, p]) ?? [])

      return messages.map((m) => ({ ...m, profile: profileMap.get(m.user_id) }))
    },
    enabled: !!user && !!roomId,
  })
}

export function useSendChatMessage() {
  const queryClient = useQueryClient()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async ({ roomId, message }: { roomId: string; message: string }) => {
      if (!user) throw new Error('Not authenticated')
      const { error } = await supabase.from('room_chat_messages').insert({
        room_id: roomId,
        user_id: user.id,
        message,
      })
      if (error) throw error
    },
    onSuccess: (_, { roomId }) => {
      queryClient.invalidateQueries({ queryKey: ['room-chat', roomId] })
    },
  })
}
