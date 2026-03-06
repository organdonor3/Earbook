import { create } from 'zustand'

export interface SaveProgress {
  downloaded: number
  total: number
  currentChapter: number
}

interface SaveStore {
  activeSaves: Map<string, SaveProgress>
  abortControllers: Map<string, AbortController>

  startSave(bookId: string, total: number): void
  updateProgress(bookId: string, downloaded: number, currentChapter: number): void
  completeSave(bookId: string): void
  cancelSave(bookId: string): void
  getProgress(bookId: string): SaveProgress | undefined
  isSaving(bookId: string): boolean
}

export const useSaveStore = create<SaveStore>()((set, get) => ({
  activeSaves: new Map(),
  abortControllers: new Map(),

  startSave: (bookId, total) => {
    const controller = new AbortController()
    set((s) => {
      const saves = new Map(s.activeSaves)
      const controllers = new Map(s.abortControllers)
      saves.set(bookId, { downloaded: 0, total, currentChapter: 0 })
      controllers.set(bookId, controller)
      return { activeSaves: saves, abortControllers: controllers }
    })
  },

  updateProgress: (bookId, downloaded, currentChapter) => {
    set((s) => {
      const saves = new Map(s.activeSaves)
      const existing = saves.get(bookId)
      if (existing) {
        saves.set(bookId, { ...existing, downloaded, currentChapter })
      }
      return { activeSaves: saves }
    })
  },

  completeSave: (bookId) => {
    set((s) => {
      const saves = new Map(s.activeSaves)
      const controllers = new Map(s.abortControllers)
      saves.delete(bookId)
      controllers.delete(bookId)
      return { activeSaves: saves, abortControllers: controllers }
    })
  },

  cancelSave: (bookId) => {
    const controller = get().abortControllers.get(bookId)
    if (controller) controller.abort()
    set((s) => {
      const saves = new Map(s.activeSaves)
      const controllers = new Map(s.abortControllers)
      saves.delete(bookId)
      controllers.delete(bookId)
      return { activeSaves: saves, abortControllers: controllers }
    })
  },

  getProgress: (bookId) => get().activeSaves.get(bookId),
  isSaving: (bookId) => get().activeSaves.has(bookId),
}))
