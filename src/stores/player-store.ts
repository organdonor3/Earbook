import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Book, Chapter } from '@/types/book'

const log = (...args: unknown[]) => console.log('[PlayerStore]', ...args)

interface PlayerStore {
  currentBook: Book | null
  currentChapter: Chapter | null
  currentChapterIndex: number
  chapters: Chapter[]
  isPlaying: boolean
  isBuffering: boolean
  currentTime: number
  duration: number
  bufferedFraction: number
  playbackSpeed: number
  volume: number
  loadId: number

  loadBook: (book: Book, chapters: Chapter[], startChapter?: number, startTime?: number) => void
  play: () => void
  pause: () => void
  togglePlay: () => void
  seek: (time: number) => void
  nextChapter: () => void
  prevChapter: () => void
  setPlaybackSpeed: (speed: number) => void
  setVolume: (volume: number) => void
  setBuffering: (buffering: boolean) => void
  updateTime: (time: number) => void
  updateDuration: (duration: number) => void
  updateBuffered: (fraction: number) => void
  reset: () => void
}

export const usePlayerStore = create<PlayerStore>()(
  persist(
    (set, get) => ({
      currentBook: null,
      currentChapter: null,
      currentChapterIndex: 0,
      chapters: [],
      isPlaying: false,
      isBuffering: false,
      currentTime: 0,
      duration: 0,
      bufferedFraction: 0,
      playbackSpeed: 1,
      volume: 1,
      loadId: 0,

      loadBook: (book, chapters, startChapter = 0, startTime = 0) => {
        log('loadBook:', book.title, 'chapter=', startChapter, 'time=', startTime, 'audioUrl=', chapters[startChapter]?.audioUrl?.substring(0, 60))
        set((s) => ({
          currentBook: book,
          chapters,
          currentChapterIndex: startChapter,
          currentChapter: chapters[startChapter] ?? null,
          currentTime: startTime,
          duration: 0,
          bufferedFraction: 0,
          isPlaying: false,
          loadId: s.loadId + 1,
        }))
        log('loadBook done: loadId=', get().loadId, 'currentTime=', get().currentTime)
      },

      play: () => {
        log('play()')
        set({ isPlaying: true })
      },
      pause: () => {
        log('pause()')
        set({ isPlaying: false })
      },
      togglePlay: () => {
        const next = !get().isPlaying
        log('togglePlay:', next)
        set({ isPlaying: next })
      },

      seek: (time) => set({ currentTime: time }),

      nextChapter: () => {
        const { chapters, currentChapterIndex } = get()
        log('nextChapter: current=', currentChapterIndex, 'total=', chapters.length)
        if (currentChapterIndex < chapters.length - 1) {
          const next = currentChapterIndex + 1
          set((s) => ({
            currentChapterIndex: next,
            currentChapter: chapters[next],
            currentTime: 0,
            duration: 0,
            loadId: s.loadId + 1,
          }))
        } else {
          log('nextChapter: at end, stopping')
          set({ isPlaying: false })
        }
      },

      prevChapter: () => {
        const { chapters, currentChapterIndex, currentTime } = get()
        log('prevChapter: current=', currentChapterIndex, 'currentTime=', currentTime)
        if (currentTime > 3) {
          // Restart current chapter — increment loadId to trigger audio engine seek
          set((s) => ({ currentTime: 0, loadId: s.loadId + 1 }))
        } else if (currentChapterIndex > 0) {
          const prev = currentChapterIndex - 1
          set((s) => ({
            currentChapterIndex: prev,
            currentChapter: chapters[prev],
            currentTime: 0,
            duration: 0,
            loadId: s.loadId + 1,
          }))
        }
      },

      setPlaybackSpeed: (speed) => set({ playbackSpeed: speed }),
      setVolume: (volume) => set({ volume }),
      setBuffering: (buffering) => set({ isBuffering: buffering }),
      updateTime: (time) => set({ currentTime: time }),
      updateDuration: (duration) => set({ duration }),
      updateBuffered: (fraction) => set({ bufferedFraction: fraction }),

      reset: () => set({
        currentBook: null,
        currentChapter: null,
        currentChapterIndex: 0,
        chapters: [],
        isPlaying: false,
        currentTime: 0,
        duration: 0,
        bufferedFraction: 0,
      }),
    }),
    {
      name: 'earbooks-player',
      partialize: (state) => ({
        currentBook: state.currentBook,
        currentChapter: state.currentChapter,
        currentChapterIndex: state.currentChapterIndex,
        chapters: state.chapters,
        currentTime: state.currentTime,
        playbackSpeed: state.playbackSpeed,
        volume: state.volume,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          log('rehydrated from localStorage: book=', state.currentBook?.title, 'chapter=', state.currentChapterIndex, 'time=', state.currentTime, 'loadId=', state.loadId)
        }
      },
    }
  )
)
