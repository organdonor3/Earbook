import { useEffect } from 'react'
import { create } from 'zustand'
import { usePlayerStore } from '@/stores/player-store'

interface SleepTimerStore {
  remainingSeconds: number | null
  isActive: boolean
  startTimer: (minutes: number) => void
  stopTimer: () => void
  tick: () => void
}

export const useSleepTimerStore = create<SleepTimerStore>((set, get) => ({
  remainingSeconds: null,
  isActive: false,

  startTimer: (minutes) => set({
    remainingSeconds: minutes * 60,
    isActive: true,
  }),

  stopTimer: () => set({
    remainingSeconds: null,
    isActive: false,
  }),

  tick: () => {
    const { remainingSeconds, isActive } = get()
    if (!isActive || remainingSeconds === null) return

    const next = remainingSeconds - 1
    if (next <= 0) {
      // Time's up — pause playback
      usePlayerStore.getState().pause()
      set({ remainingSeconds: null, isActive: false })
    } else {
      set({ remainingSeconds: next })
    }
  },
}))

export function useSleepTimer() {
  const isActive = useSleepTimerStore((s) => s.isActive)
  const tick = useSleepTimerStore((s) => s.tick)

  useEffect(() => {
    if (!isActive) return
    const interval = setInterval(tick, 1000)
    return () => clearInterval(interval)
  }, [isActive, tick])
}

export function formatRemaining(seconds: number | null): string {
  if (seconds === null) return ''
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}:${String(secs).padStart(2, '0')}`
}
