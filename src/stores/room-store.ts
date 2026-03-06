import { create } from 'zustand'

interface RoomState {
  roomId: string | null
  isHost: boolean
  syncedChapterIndex: number
  syncedCurrentTime: number
  syncedIsPlaying: boolean
  lastSyncTimestamp: number

  setRoom: (roomId: string, isHost: boolean) => void
  clearRoom: () => void
  updateSync: (chapterIndex: number, currentTime: number, isPlaying: boolean, timestamp: number) => void
}

export const useRoomStore = create<RoomState>((set) => ({
  roomId: null,
  isHost: false,
  syncedChapterIndex: 0,
  syncedCurrentTime: 0,
  syncedIsPlaying: false,
  lastSyncTimestamp: 0,

  setRoom: (roomId, isHost) => set({ roomId, isHost }),
  clearRoom: () =>
    set({
      roomId: null,
      isHost: false,
      syncedChapterIndex: 0,
      syncedCurrentTime: 0,
      syncedIsPlaying: false,
      lastSyncTimestamp: 0,
    }),
  updateSync: (chapterIndex, currentTime, isPlaying, timestamp) =>
    set({
      syncedChapterIndex: chapterIndex,
      syncedCurrentTime: currentTime,
      syncedIsPlaying: isPlaying,
      lastSyncTimestamp: timestamp,
    }),
}))
