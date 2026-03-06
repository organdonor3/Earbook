import { create } from 'zustand'
import type { TransferProgress } from '@/types/transfer'

interface ActiveTransfer {
  transferId: string
  role: 'sender' | 'receiver'
  bookTitle: string
  progress: TransferProgress
}

interface TransferStore {
  activeTransfer: ActiveTransfer | null
  setTransfer(transfer: ActiveTransfer): void
  updateProgress(update: Partial<TransferProgress>): void
  clearTransfer(): void
}

export const useTransferStore = create<TransferStore>()((set) => ({
  activeTransfer: null,

  setTransfer: (transfer) => set({ activeTransfer: transfer }),

  updateProgress: (update) =>
    set((s) => {
      if (!s.activeTransfer) return s
      return {
        activeTransfer: {
          ...s.activeTransfer,
          progress: { ...s.activeTransfer.progress, ...update },
        },
      }
    }),

  clearTransfer: () => set({ activeTransfer: null }),
}))
