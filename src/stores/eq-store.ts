import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface EqBand {
  frequency: number
  gain: number
  label: string
}

export interface EqPreset {
  name: string
  gains: number[]
}

const DEFAULT_BANDS: EqBand[] = [
  { frequency: 60, gain: 0, label: 'Bass' },
  { frequency: 250, gain: 0, label: 'Low Mid' },
  { frequency: 1000, gain: 0, label: 'Mid' },
  { frequency: 4000, gain: 0, label: 'High Mid' },
  { frequency: 12000, gain: 0, label: 'Treble' },
]

export const EQ_PRESETS: EqPreset[] = [
  { name: 'Flat', gains: [0, 0, 0, 0, 0] },
  { name: 'Voice Boost', gains: [-2, 1, 4, 3, 1] },
  { name: 'Bass Boost', gains: [6, 4, 0, 0, 0] },
  { name: 'Treble Boost', gains: [0, 0, 0, 3, 6] },
]

interface EqStore {
  bands: EqBand[]
  activePreset: string | null
  enabled: boolean

  setBandGain: (index: number, gain: number) => void
  applyPreset: (preset: EqPreset) => void
  setEnabled: (enabled: boolean) => void
  reset: () => void
}

export const useEqStore = create<EqStore>()(
  persist(
    (set) => ({
      bands: DEFAULT_BANDS,
      activePreset: 'Flat',
      enabled: true,

      setBandGain: (index, gain) => set((s) => {
        const bands = [...s.bands]
        bands[index] = { ...bands[index], gain }
        return { bands, activePreset: null }
      }),

      applyPreset: (preset) => set((s) => ({
        bands: s.bands.map((band, i) => ({ ...band, gain: preset.gains[i] })),
        activePreset: preset.name,
      })),

      setEnabled: (enabled) => set({ enabled }),

      reset: () => set({
        bands: DEFAULT_BANDS,
        activePreset: 'Flat',
        enabled: true,
      }),
    }),
    { name: 'earbooks-eq' }
  )
)
