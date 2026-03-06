import { useCallback, useRef } from 'react'
import { supabase } from '@/lib/supabase/client'
import { useAuth } from '@/lib/supabase/auth-context'
import { db } from '@/lib/db/index'
import { useTransferStore } from '@/stores/transfer-store'
import { createSenderConnection, cleanupConnection } from '@/lib/transfer/peer-connection'
import {
  serializeMetadata,
  createChunkMessage,
  createChunkEndMessage,
  createCompleteMessage,
  chunkBlob,
  CHUNK_SIZE,
} from '@/lib/transfer/transfer-protocol'
import type { Book, Chapter } from '@/types/book'
import type { RealtimeChannel } from '@supabase/supabase-js'

const log = (...args: unknown[]) => console.log('[TransferSend]', ...args)

export function useBookTransferSend() {
  const { user, profile } = useAuth()
  const channelRef = useRef<RealtimeChannel | null>(null)
  const pcRef = useRef<RTCPeerConnection | null>(null)

  const initTransfer = useCallback(
    async (book: Book, chapters: Chapter[], recipientId: string) => {
      if (!user || !profile) throw new Error('Not authenticated')

      const transferId = crypto.randomUUID()
      log('initiating transfer:', transferId, 'to:', recipientId)

      // Calculate total bytes from stored audio
      let totalBytes = 0
      for (const ch of chapters) {
        const key = ch.audioUrl.startsWith('idb:') ? ch.audioUrl.slice(4) : `cache:${ch.audioUrl}`
        const entry = await db.audioBlobs.get(key)
        if (entry) totalBytes += entry.data.size
      }

      // Set transfer state
      useTransferStore.getState().setTransfer({
        transferId,
        role: 'sender',
        bookTitle: book.title,
        progress: {
          status: 'waiting',
          bytesTransferred: 0,
          totalBytes,
          currentChapter: 0,
          totalChapters: chapters.length,
        },
      })

      // Send notification to recipient
      await supabase.from('notifications').insert({
        user_id: recipientId,
        type: 'book_transfer',
        title: `${profile.display_name} wants to send you "${book.title}"`,
        body: `${chapters.length} chapters, ${(totalBytes / (1024 * 1024)).toFixed(1)} MB`,
        data: {
          transferId,
          bookTitle: book.title,
          bookCoverUrl: book.coverUrl,
          totalBytes,
          chapterCount: chapters.length,
          senderName: profile.display_name,
          senderId: user.id,
        },
      })

      // Join realtime channel and wait for acceptance
      const channel = supabase.channel(`transfer:${transferId}`, {
        config: { broadcast: { self: false } },
      })

      channelRef.current = channel

      channel.on('broadcast', { event: 'accepted' }, async () => {
        log('transfer accepted, starting WebRTC signaling')
        useTransferStore.getState().updateProgress({ status: 'connecting' })

        try {
          const { pc, dataChannel } = await createSenderConnection(channel)
          pcRef.current = pc

          useTransferStore.getState().updateProgress({ status: 'transferring' })

          // Send metadata
          dataChannel.send(serializeMetadata(book, chapters, totalBytes))

          // Send each chapter's audio data
          let bytesSent = 0
          for (let i = 0; i < chapters.length; i++) {
            const ch = chapters[i]
            const blobKey = ch.audioUrl.startsWith('idb:') ? ch.audioUrl.slice(4) : `cache:${ch.audioUrl}`
            const entry = await db.audioBlobs.get(blobKey)
            if (!entry) {
              log('missing audio blob for chapter:', i, 'key:', blobKey)
              continue
            }

            useTransferStore.getState().updateProgress({ currentChapter: i })

            for await (const { offset, data } of chunkBlob(entry.data, CHUNK_SIZE)) {
              // Wait for bufferedAmount to drain if needed
              while (dataChannel.bufferedAmount > 16 * CHUNK_SIZE) {
                await new Promise((r) => setTimeout(r, 50))
              }
              dataChannel.send(createChunkMessage(i, offset, data))
              bytesSent += data.byteLength
              useTransferStore.getState().updateProgress({ bytesTransferred: bytesSent })
            }

            dataChannel.send(createChunkEndMessage(i, entry.data.size))
          }

          // Send complete
          dataChannel.send(createCompleteMessage())
          log('transfer complete, bytes sent:', bytesSent)

          useTransferStore.getState().updateProgress({
            status: 'complete',
            bytesTransferred: totalBytes,
          })

          // Clean up after a delay
          setTimeout(() => {
            cleanupConnection(pc, dataChannel)
            if (channelRef.current) {
              supabase.removeChannel(channelRef.current)
              channelRef.current = null
            }
          }, 2000)
        } catch (err) {
          log('transfer error:', err)
          useTransferStore.getState().updateProgress({
            status: 'error',
            error: (err as Error).message,
          })
        }
      })

      channel.on('broadcast', { event: 'rejected' }, () => {
        log('transfer rejected')
        useTransferStore.getState().updateProgress({
          status: 'cancelled',
          error: 'Recipient declined the transfer',
        })
        supabase.removeChannel(channel)
        channelRef.current = null
      })

      await channel.subscribe()
      log('waiting for recipient on channel:', `transfer:${transferId}`)
    },
    [user, profile],
  )

  const cancelTransfer = useCallback(() => {
    log('cancelling transfer')
    if (pcRef.current) {
      cleanupConnection(pcRef.current)
      pcRef.current = null
    }
    if (channelRef.current) {
      channelRef.current.send({
        type: 'broadcast',
        event: 'cancelled',
        payload: {},
      })
      supabase.removeChannel(channelRef.current)
      channelRef.current = null
    }
    useTransferStore.getState().clearTransfer()
  }, [])

  return { initTransfer, cancelTransfer }
}
