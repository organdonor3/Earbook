import { useEffect, useRef } from 'react'
import { usePlayerStore } from '@/stores/player-store'
import { saveProgress, getProgress } from '@/lib/db/playback'
import { updateLastPlayed } from '@/lib/db/library'

const log = (...args: unknown[]) => console.log('[PlaybackPersist]', ...args)

function saveCurrentProgress() {
  const state = usePlayerStore.getState()
  if (!state.currentBook) return
  log('saveCurrentProgress: book=', state.currentBook.id, 'chapter=', state.currentChapterIndex, 'time=', state.currentTime)
  saveProgress({
    bookId: state.currentBook.id,
    chapterIndex: state.currentChapterIndex,
    currentTime: state.currentTime,
    updatedAt: Date.now(),
  }).catch(console.error)
  updateLastPlayed(state.currentBook.id).catch(console.error)
}

export function usePlaybackPersist() {
  const currentBook = usePlayerStore((s) => s.currentBook)
  const currentChapterIndex = usePlayerStore((s) => s.currentChapterIndex)
  const currentTime = usePlayerStore((s) => s.currentTime)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const lastSaveRef = useRef(0)
  const wasPlayingRef = useRef(false)
  const hasMountedRef = useRef(false)

  // On mount: reconcile localStorage (Zustand rehydration) with IndexedDB.
  // IndexedDB is the source of truth since we save there at meaningful moments
  // (pause, unload, periodic). localStorage may have a stale or corrupted time.
  useEffect(() => {
    const state = usePlayerStore.getState()
    if (!state.currentBook) return
    getProgress(state.currentBook.id).then((dbProgress) => {
      if (!dbProgress) return
      const storeState = usePlayerStore.getState()
      // Only reconcile if the store still has the same book (no user action happened)
      if (storeState.currentBook?.id !== dbProgress.bookId) return
      if (
        dbProgress.chapterIndex !== storeState.currentChapterIndex ||
        Math.abs(dbProgress.currentTime - storeState.currentTime) > 1
      ) {
        log('reconciling with IndexedDB: store has chapter=', storeState.currentChapterIndex, 'time=', storeState.currentTime,
            '-> DB has chapter=', dbProgress.chapterIndex, 'time=', dbProgress.currentTime)
        // Update store with the IndexedDB values (more reliable source of truth)
        if (dbProgress.chapterIndex !== storeState.currentChapterIndex) {
          const chapter = storeState.chapters[dbProgress.chapterIndex]
          if (chapter) {
            usePlayerStore.setState({
              currentChapterIndex: dbProgress.chapterIndex,
              currentChapter: chapter,
              currentTime: dbProgress.currentTime,
            })
          }
        } else {
          usePlayerStore.setState({ currentTime: dbProgress.currentTime })
        }
      }
    }).catch(console.error)
  }, [])

  // Save progress periodically while playing
  useEffect(() => {
    if (!currentBook || !isPlaying) return

    const interval = setInterval(() => {
      const now = Date.now()
      if (now - lastSaveRef.current < 5000) return
      lastSaveRef.current = now
      log('periodic save (5s interval)')
      saveCurrentProgress()
    }, 5000)

    return () => clearInterval(interval)
  }, [currentBook?.id, isPlaying])

  // Save on pause (isPlaying transitions from true to false)
  useEffect(() => {
    if (wasPlayingRef.current && !isPlaying && currentBook) {
      log('save on pause')
      saveCurrentProgress()
    }
    wasPlayingRef.current = isPlaying
  }, [isPlaying, currentBook?.id])

  // Save on chapter change (skip initial mount to avoid overwriting IndexedDB with stale localStorage data)
  useEffect(() => {
    if (!currentBook) return
    if (!hasMountedRef.current) {
      hasMountedRef.current = true
      log('skipping chapter-change save on mount')
      return
    }
    log('save on chapter change: chapter=', currentChapterIndex, 'time=', currentTime)
    saveProgress({
      bookId: currentBook.id,
      chapterIndex: currentChapterIndex,
      currentTime,
      updatedAt: Date.now(),
    }).catch(console.error)
  }, [currentBook?.id, currentChapterIndex])

  // Save before page unload / tab close
  useEffect(() => {
    const handleBeforeUnload = () => {
      log('save on beforeunload')
      saveCurrentProgress()
    }
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        log('save on visibilitychange (hidden)')
        saveCurrentProgress()
      }
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [])
}

export async function loadSavedProgress(bookId: string) {
  const progress = await getProgress(bookId)
  log('loadSavedProgress:', bookId, '->', progress ? `chapter=${progress.chapterIndex} time=${progress.currentTime}` : 'none')
  return progress
}
