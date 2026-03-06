import { useEffect } from 'react'
import { usePlayerStore } from '@/stores/player-store'
import { audioEngine } from '@/lib/audio/audio-engine'

export function useKeyboardShortcuts() {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't handle shortcuts when typing in inputs
      const target = e.target as HTMLElement
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return
      }

      const state = usePlayerStore.getState()
      if (!state.currentBook) return

      switch (e.code) {
        case 'Space':
          e.preventDefault()
          state.togglePlay()
          break
        case 'ArrowRight':
          e.preventDefault()
          if (e.shiftKey) {
            // Skip 30s forward
            audioEngine.seek(Math.min(state.currentTime + 30, state.duration))
          } else {
            // Skip 10s forward
            audioEngine.seek(Math.min(state.currentTime + 10, state.duration))
          }
          break
        case 'ArrowLeft':
          e.preventDefault()
          if (e.shiftKey) {
            // Skip 30s back
            audioEngine.seek(Math.max(state.currentTime - 30, 0))
          } else {
            // Skip 10s back
            audioEngine.seek(Math.max(state.currentTime - 10, 0))
          }
          break
        case 'ArrowUp':
          e.preventDefault()
          state.setVolume(Math.min(state.volume + 0.1, 1))
          break
        case 'ArrowDown':
          e.preventDefault()
          state.setVolume(Math.max(state.volume - 0.1, 0))
          break
        case 'KeyN':
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault()
            state.nextChapter()
          }
          break
        case 'KeyP':
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault()
            state.prevChapter()
          }
          break
        case 'KeyM':
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault()
            state.setVolume(state.volume > 0 ? 0 : 1)
          }
          break
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])
}
