import { useEffect } from 'react'
import { usePlayerStore } from '@/stores/player-store'

export function useMediaSession() {
  const currentBook = usePlayerStore((s) => s.currentBook)
  const currentChapter = usePlayerStore((s) => s.currentChapter)
  const isPlaying = usePlayerStore((s) => s.isPlaying)

  useEffect(() => {
    if (!('mediaSession' in navigator) || !currentBook) return

    const authorName = currentBook.authors.length > 0
      ? currentBook.authors.map((a) => `${a.firstName} ${a.lastName}`.trim()).join(', ')
      : 'Unknown Author'

    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentChapter?.title ?? currentBook.title,
      artist: authorName,
      album: currentBook.title,
      artwork: currentBook.coverUrl
        ? [{ src: currentBook.coverUrl, sizes: '256x256', type: 'image/jpeg' }]
        : [],
    })
  }, [currentBook, currentChapter])

  useEffect(() => {
    if (!('mediaSession' in navigator)) return

    navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused'
  }, [isPlaying])

  useEffect(() => {
    if (!('mediaSession' in navigator)) return

    const store = usePlayerStore.getState

    navigator.mediaSession.setActionHandler('play', () => store().play())
    navigator.mediaSession.setActionHandler('pause', () => store().pause())
    navigator.mediaSession.setActionHandler('previoustrack', () => store().prevChapter())
    navigator.mediaSession.setActionHandler('nexttrack', () => store().nextChapter())
    navigator.mediaSession.setActionHandler('seekforward', () => {
      const s = store()
      usePlayerStore.getState().seek(Math.min(s.currentTime + 10, s.duration))
    })
    navigator.mediaSession.setActionHandler('seekbackward', () => {
      const s = store()
      usePlayerStore.getState().seek(Math.max(s.currentTime - 10, 0))
    })

    return () => {
      navigator.mediaSession.setActionHandler('play', null)
      navigator.mediaSession.setActionHandler('pause', null)
      navigator.mediaSession.setActionHandler('previoustrack', null)
      navigator.mediaSession.setActionHandler('nexttrack', null)
      navigator.mediaSession.setActionHandler('seekforward', null)
      navigator.mediaSession.setActionHandler('seekbackward', null)
    }
  }, [])
}
