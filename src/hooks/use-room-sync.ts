import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase/client'
import { useAuth } from '@/lib/supabase/auth-context'
import { useRoomStore } from '@/stores/room-store'
import { usePlayerStore } from '@/stores/player-store'
import type { PlaybackSyncPayload, RoomPresence } from '@/types/social'
import type { RealtimeChannel } from '@supabase/supabase-js'

export function useRoomSync(roomId: string) {
  const { user, profile } = useAuth()
  const queryClient = useQueryClient()
  const channelRef = useRef<RealtimeChannel | null>(null)
  const { isHost, updateSync } = useRoomStore()
  const syncIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (!user || !roomId) return

    const channel = supabase.channel(`room:${roomId}`)

    // Broadcast: playback sync
    channel.on('broadcast', { event: 'playback_sync' }, ({ payload }) => {
      if (isHost) return
      const sync = payload as PlaybackSyncPayload
      updateSync(sync.chapterIndex, sync.currentTime, sync.isPlaying, sync.timestamp)
    })

    // Postgres Changes: chat messages
    channel.on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'room_chat_messages',
        filter: `room_id=eq.${roomId}`,
      },
      () => {
        queryClient.invalidateQueries({ queryKey: ['room-chat', roomId] })
      },
    )

    // Presence
    channel.on('presence', { event: 'sync' }, () => {
      queryClient.invalidateQueries({ queryKey: ['room-participants', roomId] })
    })

    channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED' && profile) {
        await channel.track({
          userId: user.id,
          displayName: profile.display_name,
          avatarUrl: profile.avatar_url,
          joinedAt: new Date().toISOString(),
        } satisfies RoomPresence)
      }
    })

    channelRef.current = channel

    // Host broadcasts sync every 5 seconds while playing
    if (isHost) {
      syncIntervalRef.current = setInterval(() => {
        const playerState = usePlayerStore.getState()
        if (!playerState.isPlaying) return

        channel.send({
          type: 'broadcast',
          event: 'playback_sync',
          payload: {
            action: 'play',
            chapterIndex: playerState.currentChapterIndex,
            currentTime: playerState.currentTime,
            isPlaying: playerState.isPlaying,
            timestamp: Date.now(),
          } satisfies PlaybackSyncPayload,
        })
      }, 5000)
    }

    return () => {
      if (syncIntervalRef.current) clearInterval(syncIntervalRef.current)
      supabase.removeChannel(channel)
      channelRef.current = null
    }
  }, [user, roomId, isHost, profile, queryClient, updateSync])

  const broadcastSync = (payload: PlaybackSyncPayload) => {
    channelRef.current?.send({
      type: 'broadcast',
      event: 'playback_sync',
      payload,
    })
  }

  return { broadcastSync }
}
