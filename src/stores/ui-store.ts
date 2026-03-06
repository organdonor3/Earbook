import { create } from 'zustand'
import { persist } from 'zustand/middleware'

type Theme = 'light' | 'dark' | 'system'

interface UIStore {
  sidebarOpen: boolean
  theme: Theme
  activeVisualizer: string
  subtitlesEnabled: boolean

  setSidebarOpen: (open: boolean) => void
  toggleSidebar: () => void
  setTheme: (theme: Theme) => void
  setActiveVisualizer: (id: string) => void
  setSubtitlesEnabled: (enabled: boolean) => void
}

export const useUIStore = create<UIStore>()(
  persist(
    (set) => ({
      sidebarOpen: true,
      theme: 'system',
      activeVisualizer: 'zen-garden',
      subtitlesEnabled: false,

      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
      setTheme: (theme) => set({ theme }),
      setActiveVisualizer: (id) => set({ activeVisualizer: id }),
      setSubtitlesEnabled: (enabled) => set({ subtitlesEnabled: enabled }),
    }),
    { name: 'earbooks-ui' }
  )
)
