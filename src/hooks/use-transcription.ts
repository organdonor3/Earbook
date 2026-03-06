import { useState, useCallback } from 'react'
import { useQueryClient, useQuery } from '@tanstack/react-query'
import { transcriptionManager } from '@/lib/transcription/transcription-manager'
import { db } from '@/lib/db/index'
import type { TranscriptionResult, SubtitleCue } from '@/types/transcription'

const MODEL_OPTIONS = [
  {
    id: 'onnx-community/whisper-tiny',
    name: 'Whisper Tiny',
    description: 'Fastest, lower accuracy (~78MB)',
    sizeBytes: 78_000_000,
  },
  {
    id: 'onnx-community/whisper-base',
    name: 'Whisper Base',
    description: 'Better accuracy, slower (~74MB q4)',
    sizeBytes: 74_000_000,
  },
] as const

export { MODEL_OPTIONS }

interface TranscriptionProgress {
  status: 'idle' | 'loading-model' | 'transcribing' | 'done' | 'error'
  progress: number
  message: string
}

export function useTranscription() {
  const isReady = transcriptionManager.getLoadingState() === 'ready'
  const [modelProgress, setModelProgress] = useState<TranscriptionProgress>({
    status: 'idle',
    progress: isReady ? 100 : 0,
    message: isReady ? 'Model ready' : '',
  })
  const queryClient = useQueryClient()

  const loadModel = useCallback(async (modelId: string) => {
    setModelProgress({ status: 'loading-model', progress: 0, message: 'Starting model download...' })
    try {
      await transcriptionManager.loadModel(modelId, (progress, status) => {
        setModelProgress({ status: 'loading-model', progress, message: status })
      })
      setModelProgress({ status: 'idle', progress: 100, message: 'Model ready' })
    } catch (error) {
      setModelProgress({
        status: 'error',
        progress: 0,
        message: error instanceof Error ? error.message : 'Failed to load model',
      })
    }
  }, [])

  const transcribeChapter = useCallback(async (
    bookId: string,
    chapterIndex: number,
    audioUrl: string,
    modelId: string,
  ) => {
    // Ensure model is loaded
    if (transcriptionManager.getLoadingState() !== 'ready') {
      await loadModel(modelId)
    }

    setModelProgress({ status: 'transcribing', progress: 0, message: 'Fetching audio...' })

    try {
      const cues = await transcriptionManager.transcribeAudioUrl(audioUrl, (progress, status) => {
        setModelProgress({ status: 'transcribing', progress, message: status })
      })

      // Save to database
      const result: TranscriptionResult = {
        bookId,
        chapterIndex,
        cues,
        modelId,
        createdAt: Date.now(),
      }
      await db.transcriptions.put(result)

      queryClient.invalidateQueries({ queryKey: ['transcription', bookId, chapterIndex] })
      setModelProgress({ status: 'done', progress: 100, message: 'Transcription complete' })

      return cues
    } catch (error) {
      setModelProgress({
        status: 'error',
        progress: 0,
        message: error instanceof Error ? error.message : 'Transcription failed',
      })
      throw error
    }
  }, [loadModel, queryClient])

  const dispose = useCallback(async () => {
    await transcriptionManager.dispose()
    setModelProgress({ status: 'idle', progress: 0, message: '' })
  }, [])

  return {
    modelProgress,
    loadModel,
    transcribeChapter,
    dispose,
    isModelReady: transcriptionManager.getLoadingState() === 'ready',
  }
}

export function useChapterTranscription(bookId: string | undefined, chapterIndex: number | undefined) {
  return useQuery({
    queryKey: ['transcription', bookId, chapterIndex],
    queryFn: async (): Promise<SubtitleCue[] | null> => {
      if (!bookId || chapterIndex === undefined) return null
      const result = await db.transcriptions.get([bookId, chapterIndex])
      return result?.cues ?? null
    },
    enabled: !!bookId && chapterIndex !== undefined,
    staleTime: Infinity,
  })
}
