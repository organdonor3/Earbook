import { useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { db } from '@/lib/db/index'
import { markSaved } from '@/lib/db/library'
import { useLibraryItem } from './use-library'
import { useSaveStore, type SaveProgress } from '@/stores/save-store'

export function useBookSave(bookId: string) {
  const queryClient = useQueryClient()
  const { data: item } = useLibraryItem(bookId)
  const progress = useSaveStore((s) => s.activeSaves.get(bookId))
  const isSavingState = useSaveStore((s) => s.activeSaves.has(bookId))

  const isSaved = item?.isSaved ?? false
  const isLocal = item?.book.sourceType === 'local'

  const saveBook = useCallback(async () => {
    if (!item || isLocal || isSavingState) return

    const chapters = item.chapters.filter((ch) => !ch.audioUrl.startsWith('idb:'))
    const total = chapters.length
    if (total === 0) return

    useSaveStore.getState().startSave(bookId, total)
    const controller = useSaveStore.getState().abortControllers.get(bookId)

    try {
      for (let i = 0; i < chapters.length; i++) {
        if (controller?.signal.aborted) return

        const ch = chapters[i]
        const cacheKey = `cache:${ch.audioUrl}`

        // Skip if already cached
        const existing = await db.audioBlobs.get(cacheKey)
        if (!existing) {
          const response = await fetch(ch.audioUrl, { signal: controller?.signal })
          if (!response.ok) throw new Error(`Failed to fetch chapter ${i + 1}: ${response.status}`)
          const blob = await response.blob()
          await db.audioBlobs.put({ id: cacheKey, data: blob })
        }

        useSaveStore.getState().updateProgress(bookId, i + 1, i)
      }

      await markSaved(bookId, true)
      useSaveStore.getState().completeSave(bookId)
      queryClient.invalidateQueries({ queryKey: ['library-item', bookId] })
      queryClient.invalidateQueries({ queryKey: ['library-items'] })
    } catch (err) {
      if ((err as Error).name === 'AbortError') return
      useSaveStore.getState().completeSave(bookId)
      throw err
    }
  }, [bookId, item, isLocal, isSavingState, queryClient])

  const unsaveBook = useCallback(async () => {
    if (!item || isLocal) return

    const chapters = item.chapters.filter((ch) => !ch.audioUrl.startsWith('idb:'))
    const cacheKeys = chapters.map((ch) => `cache:${ch.audioUrl}`)
    if (cacheKeys.length > 0) {
      await db.audioBlobs.bulkDelete(cacheKeys)
    }

    await markSaved(bookId, false)
    queryClient.invalidateQueries({ queryKey: ['library-item', bookId] })
    queryClient.invalidateQueries({ queryKey: ['library-items'] })
  }, [bookId, item, isLocal, queryClient])

  const cancelSave = useCallback(() => {
    useSaveStore.getState().cancelSave(bookId)
  }, [bookId])

  return {
    saveBook,
    unsaveBook,
    cancelSave,
    isSaving: isSavingState,
    isSaved,
    isLocal,
    progress: progress as SaveProgress | undefined,
  }
}
