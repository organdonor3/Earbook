export interface SubtitleCue {
  startTime: number
  endTime: number
  text: string
}

export interface TranscriptionJob {
  id: string
  bookId: string
  chapterIndex: number
  status: 'queued' | 'processing' | 'complete' | 'error'
  progress: number
  modelId: string
  error?: string
}

export interface TranscriptionResult {
  bookId: string
  chapterIndex: number
  cues: SubtitleCue[]
  modelId: string
  createdAt: number
}

export type WhisperModelId = 'whisper-tiny' | 'whisper-base'

export interface WhisperModelInfo {
  id: WhisperModelId
  name: string
  description: string
  sizeBytes: number
  downloaded: boolean
}
