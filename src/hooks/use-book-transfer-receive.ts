import { useCallback, useRef } from 'react'
import { supabase } from '@/lib/supabase/client'
import { storeAudioBlob } from '@/lib/db/index'
import { addToLibrary } from '@/lib/db/library'
import { useTransferStore } from '@/stores/transfer-store'
import { createReceiverConnection, cleanupConnection } from '@/lib/transfer/peer-connection'
import { parseMessage, MSG_METADATA, MSG_CHUNK, MSG_CHUNK_END, MSG_COMPLETE, MSG_ERROR } from '@/lib/transfer/transfer-protocol'
import type { Book, Chapter } from '@/types/book'
import type { RealtimeChannel } from '@supabase/supabase-js'
import { useQueryClient } from '@tanstack/react-query'

const log = (...args: unknown[]) => console.log('[TransferReceive]', ...args)

function generateId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36)
}

export function useBookTransferReceive() {
  const queryClient = useQueryClient()
  const channelRef = useRef<RealtimeChannel | null>(null)
  const pcRef = useRef<RTCPeerConnection | null>(null)

  const acceptTransfer = useCallback(
    async (transferId: string, notificationData: Record<string, unknown>) => {
      log('accepting transfer:', transferId)

      const bookTitle = (notificationData.bookTitle as string) || 'Unknown Book'
      const totalBytes = (notificationData.totalBytes as number) || 0
      const chapterCount = (notificationData.chapterCount as number) || 0

      useTransferStore.getState().setTransfer({
        transferId,
        role: 'receiver',
        bookTitle,
        progress: {
          status: 'connecting',
          bytesTransferred: 0,
          totalBytes,
          currentChapter: 0,
          totalChapters: chapterCount,
        },
      })

      const channel = supabase.channel(`transfer:${transferId}`, {
        config: { broadcast: { self: false } },
      })
      channelRef.current = channel

      await channel.subscribe()

      // Notify sender we accepted
      channel.send({ type: 'broadcast', event: 'accepted', payload: {} })
      log('sent accepted, waiting for WebRTC offer')

      try {
        const { pc, dataChannel } = await createReceiverConnection(channel)
        pcRef.current = pc

        useTransferStore.getState().updateProgress({ status: 'transferring' })

        // State for receiving data
        let receivedBook: Book | null = null
        let receivedChapters: Chapter[] = []
        const chunkBuffers = new Map<number, ArrayBuffer[]>()
        let bytesReceived = 0
        const newBookId = `local:${generateId()}`

        await new Promise<void>((resolve, reject) => {
          dataChannel.onmessage = async (event) => {
            try {
              const msg = parseMessage(event.data as ArrayBuffer)

              switch (msg.type) {
                case MSG_METADATA: {
                  receivedBook = msg.book
                  receivedChapters = msg.chapters
                  log('received metadata:', receivedBook.title, 'chapters:', receivedChapters.length)
                  break
                }
                case MSG_CHUNK: {
                  if (!chunkBuffers.has(msg.chapterIndex)) {
                    chunkBuffers.set(msg.chapterIndex, [])
                  }
                  chunkBuffers.get(msg.chapterIndex)!.push(msg.data)
                  bytesReceived += msg.data.byteLength
                  useTransferStore.getState().updateProgress({
                    bytesTransferred: bytesReceived,
                    currentChapter: msg.chapterIndex,
                  })
                  break
                }
                case MSG_CHUNK_END: {
                  const chunks = chunkBuffers.get(msg.chapterIndex) || []
                  const blob = new Blob(chunks)
                  const blobKey = `${newBookId}-ch-${msg.chapterIndex}`
                  await storeAudioBlob(blobKey, blob)
                  chunkBuffers.delete(msg.chapterIndex)
                  log('stored chapter:', msg.chapterIndex, 'size:', blob.size)
                  break
                }
                case MSG_COMPLETE: {
                  log('transfer complete')
                  if (receivedBook && receivedChapters.length > 0) {
                    // Remap book and chapters to local storage
                    const localBook: Book = {
                      ...receivedBook,
                      id: newBookId,
                      sourceType: 'local',
                      sourceId: generateId(),
                    }
                    const localChapters: Chapter[] = receivedChapters.map((ch, i) => ({
                      ...ch,
                      id: `${newBookId}-ch-${i}`,
                      bookId: newBookId,
                      audioUrl: `idb:${newBookId}-ch-${i}`,
                    }))

                    await addToLibrary(localBook, localChapters)
                    queryClient.invalidateQueries({ queryKey: ['library-items'] })
                    log('book added to library:', localBook.title)
                  }

                  useTransferStore.getState().updateProgress({
                    status: 'complete',
                    bytesTransferred: totalBytes,
                  })
                  resolve()
                  break
                }
                case MSG_ERROR: {
                  log('received error:', msg.message)
                  reject(new Error(msg.message))
                  break
                }
              }
            } catch (err) {
              log('message handler error:', err)
              reject(err)
            }
          }

          dataChannel.onerror = () => reject(new Error('DataChannel error'))
          dataChannel.onclose = () => {
            // If not yet complete, treat as error
            const current = useTransferStore.getState().activeTransfer
            if (current && current.progress.status === 'transferring') {
              reject(new Error('Connection closed unexpectedly'))
            }
          }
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
    },
    [queryClient],
  )

  const rejectTransfer = useCallback((transferId: string) => {
    log('rejecting transfer:', transferId)
    const channel = supabase.channel(`transfer:${transferId}`, {
      config: { broadcast: { self: false } },
    })
    channel.subscribe().then(() => {
      channel.send({ type: 'broadcast', event: 'rejected', payload: {} })
      setTimeout(() => supabase.removeChannel(channel), 1000)
    })
  }, [])

  const cancelTransfer = useCallback(() => {
    if (pcRef.current) {
      cleanupConnection(pcRef.current)
      pcRef.current = null
    }
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current)
      channelRef.current = null
    }
    useTransferStore.getState().clearTransfer()
  }, [])

  return { acceptTransfer, rejectTransfer, cancelTransfer }
}
