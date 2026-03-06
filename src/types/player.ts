export type PlayerStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error'

export interface PlaybackState {
  status: PlayerStatus
  currentBookId: string | null
  currentChapterIndex: number
  currentTime: number
  duration: number
  playbackSpeed: number
  volume: number
  error?: string
}
