import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase/client'
import { useAuth } from '@/lib/supabase/auth-context'
import type { ClubDiscussion, Profile } from '@/types/social'

export function useClubDiscussions(clubId: string) {
  const { user } = useAuth()

  return useQuery({
    queryKey: ['club-discussions', clubId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('club_discussions')
        .select('*')
        .eq('club_id', clubId)
        .is('parent_id', null)
        .order('created_at', { ascending: false })
      if (error) throw error

      const threads = data as unknown as ClubDiscussion[]
      const authorIds = [...new Set(threads.map((t) => t.author_id))]
      if (authorIds.length === 0) return []

      const { data: profiles } = await supabase.from('profiles').select('*').in('id', authorIds)
      const profileMap = new Map((profiles as unknown as Profile[])?.map((p) => [p.id, p]) ?? [])

      const threadIds = threads.map((t) => t.id)
      const replyCounts = new Map<string, number>()
      if (threadIds.length > 0) {
        const { data: replies } = await supabase
          .from('club_discussions')
          .select('parent_id')
          .in('parent_id', threadIds)
        if (replies) {
          for (const r of replies as { parent_id: string }[]) {
            replyCounts.set(r.parent_id, (replyCounts.get(r.parent_id) ?? 0) + 1)
          }
        }
      }

      return threads.map((t) => ({
        ...t,
        author: profileMap.get(t.author_id),
        reply_count: replyCounts.get(t.id) ?? 0,
      }))
    },
    enabled: !!user && !!clubId,
  })
}

export function useDiscussionThread(threadId: string) {
  const { user } = useAuth()

  return useQuery({
    queryKey: ['discussion-thread', threadId],
    queryFn: async () => {
      const { data: thread, error: threadErr } = await supabase
        .from('club_discussions')
        .select('*')
        .eq('id', threadId)
        .single()
      if (threadErr) throw threadErr

      const { data: replies, error: repliesErr } = await supabase
        .from('club_discussions')
        .select('*')
        .eq('parent_id', threadId)
        .order('created_at', { ascending: true })
      if (repliesErr) throw repliesErr

      const allPosts = [thread, ...(replies ?? [])] as unknown as ClubDiscussion[]
      const authorIds = [...new Set(allPosts.map((p) => p.author_id))]

      const { data: profiles } = await supabase.from('profiles').select('*').in('id', authorIds)
      const profileMap = new Map((profiles as unknown as Profile[])?.map((p) => [p.id, p]) ?? [])

      return {
        thread: { ...(thread as unknown as ClubDiscussion), author: profileMap.get((thread as unknown as ClubDiscussion).author_id) },
        replies: (replies as unknown as ClubDiscussion[]).map((r) => ({ ...r, author: profileMap.get(r.author_id) })),
      }
    },
    enabled: !!user && !!threadId,
  })
}

export function useCreateThread() {
  const queryClient = useQueryClient()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async ({ clubId, title, body }: { clubId: string; title: string; body: string }) => {
      if (!user) throw new Error('Not authenticated')
      const { error } = await supabase.from('club_discussions').insert({
        club_id: clubId,
        author_id: user.id,
        title,
        body,
      })
      if (error) throw error
    },
    onSuccess: (_, { clubId }) => {
      queryClient.invalidateQueries({ queryKey: ['club-discussions', clubId] })
    },
  })
}

export function useCreateReply() {
  const queryClient = useQueryClient()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async ({ threadId, clubId, body }: { threadId: string; clubId: string; body: string }) => {
      if (!user) throw new Error('Not authenticated')
      const { error } = await supabase.from('club_discussions').insert({
        club_id: clubId,
        author_id: user.id,
        parent_id: threadId,
        body,
      })
      if (error) throw error
    },
    onSuccess: (_, { threadId }) => {
      queryClient.invalidateQueries({ queryKey: ['discussion-thread', threadId] })
    },
  })
}
