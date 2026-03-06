import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase/client'
import { useAuth } from '@/lib/supabase/auth-context'
import type { Friendship, Profile } from '@/types/social'

export function useFriends() {
  const { user } = useAuth()

  return useQuery({
    queryKey: ['friends', user?.id],
    queryFn: async () => {
      if (!user) return []

      const { data, error } = await supabase
        .from('friendships')
        .select('*')
        .eq('status', 'accepted')
        .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`)

      if (error) throw error

      const friendships = data as unknown as Friendship[]
      const friendIds = friendships.map((f) =>
        f.requester_id === user.id ? f.addressee_id : f.requester_id,
      )

      if (friendIds.length === 0) return []

      const { data: profiles } = await supabase
        .from('profiles')
        .select('*')
        .in('id', friendIds)

      const profileMap = new Map(
        (profiles as unknown as Profile[])?.map((p) => [p.id, p]) ?? [],
      )

      return friendships.map((f) => ({
        ...f,
        profile: profileMap.get(
          f.requester_id === user.id ? f.addressee_id : f.requester_id,
        ),
      }))
    },
    enabled: !!user,
  })
}

export function useFriendRequests() {
  const { user } = useAuth()

  return useQuery({
    queryKey: ['friend-requests', user?.id],
    queryFn: async () => {
      if (!user) return { incoming: [], outgoing: [] }

      const { data: incoming = [] } = await supabase
        .from('friendships')
        .select('*')
        .eq('addressee_id', user.id)
        .eq('status', 'pending')

      const { data: outgoing = [] } = await supabase
        .from('friendships')
        .select('*')
        .eq('requester_id', user.id)
        .eq('status', 'pending')

      // Resolve profiles for incoming requests
      const incomingIds = (incoming as unknown as Friendship[]).map((f) => f.requester_id)
      let incomingProfiles: Profile[] = []
      if (incomingIds.length > 0) {
        const { data } = await supabase.from('profiles').select('*').in('id', incomingIds)
        incomingProfiles = (data as unknown as Profile[]) ?? []
      }
      const profileMap = new Map(incomingProfiles.map((p) => [p.id, p]))

      return {
        incoming: (incoming as unknown as Friendship[]).map((f) => ({
          ...f,
          profile: profileMap.get(f.requester_id),
        })),
        outgoing: outgoing as unknown as Friendship[],
      }
    },
    enabled: !!user,
  })
}

export function useSendFriendRequest() {
  const queryClient = useQueryClient()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async (addresseeId: string) => {
      if (!user) throw new Error('Not authenticated')
      const { error } = await supabase.from('friendships').insert({
        requester_id: user.id,
        addressee_id: addresseeId,
      })
      if (error) throw error

      // Create notification for addressee
      await supabase.from('notifications').insert({
        user_id: addresseeId,
        type: 'friend_request',
        title: 'New friend request',
        body: `Someone wants to be your friend`,
        data: { friendshipRequesterId: user.id },
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friend-requests'] })
    },
  })
}

export function useRespondToFriendRequest() {
  const queryClient = useQueryClient()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async ({
      friendshipId,
      accept,
    }: {
      friendshipId: string
      accept: boolean
    }) => {
      const { error } = await supabase
        .from('friendships')
        .update({
          status: accept ? 'accepted' : 'declined',
          updated_at: new Date().toISOString(),
        })
        .eq('id', friendshipId)
      if (error) throw error

      // Notify the requester if accepted
      if (accept && user) {
        const { data: friendship } = await supabase
          .from('friendships')
          .select('requester_id')
          .eq('id', friendshipId)
          .single()

        if (friendship) {
          await supabase.from('notifications').insert({
            user_id: (friendship as { requester_id: string }).requester_id,
            type: 'friend_accepted',
            title: 'Friend request accepted',
            body: 'Your friend request was accepted!',
            data: { userId: user.id },
          })
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friend-requests'] })
      queryClient.invalidateQueries({ queryKey: ['friends'] })
    },
  })
}

export function useRemoveFriend() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (friendshipId: string) => {
      const { error } = await supabase
        .from('friendships')
        .delete()
        .eq('id', friendshipId)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friends'] })
    },
  })
}

export function useSearchUsers(query: string) {
  const { user } = useAuth()

  return useQuery({
    queryKey: ['search-users', query],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .ilike('display_name', `%${query}%`)
        .neq('id', user!.id)
        .limit(20)
      if (error) throw error
      return data as unknown as Profile[]
    },
    enabled: !!user && query.length >= 2,
  })
}
