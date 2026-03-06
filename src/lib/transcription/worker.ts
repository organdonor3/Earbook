import {
  pipeline,
  type AutomaticSpeechRecognitionPipeline,
  type ProgressInfo,
} from '@huggingface/transformers'

let transcriber: AutomaticSpeechRecognitionPipeline | null = null

/**
 * Detect whether WebGPU is available in this worker context.
 */
async function detectDevice(): Promise<'webgpu' | 'wasm'> {
  try {
    const gpu = (navigator as Navigator & { gpu?: GPU }).gpu
    if (gpu) {
      const adapter = await gpu.requestAdapter()
      if (adapter) {
        return 'webgpu'
      }
    }
  } catch {
    // WebGPU not available
  }
  return 'wasm'
}

/**
 * Load a Whisper model via the HuggingFace transformers pipeline.
 */
async function handleLoad(modelId: string): Promise<void> {
  try {
    const device = await detectDevice()

    const progressCallback = (progress: ProgressInfo) => {
      if (progress.status === 'progress' && 'progress' in progress) {
        self.postMessage({
          type: 'load-progress',
          progress: progress.progress,
          status: `Downloading ${progress.file ?? 'model files'}`,
        })
      } else {
        self.postMessage({
          type: 'load-progress',
          progress: 0,
          status: progress.status,
        })
      }
    }

    transcriber = await pipeline(
      'automatic-speech-recognition',
      modelId,
      {
        dtype: 'q8',
        device,
        progress_callback: progressCallback,
      },
    ) as unknown as AutomaticSpeechRecognitionPipeline

    self.postMessage({ type: 'load-complete' })
  } catch (err) {
    self.postMessage({
      type: 'load-error',
      error: err instanceof Error ? err.message : String(err),
    })
  }
}

interface TranscribeOptions {
  language?: string
}

interface TimestampedChunk {
  text: string
  timestamp: [number, number | null]
}

/**
 * Transcribe an audio chunk using the loaded Whisper pipeline.
 */
async function handleTranscribe(
  audioData: Float32Array,
  options: TranscribeOptions,
): Promise<void> {
  if (!transcriber) {
    self.postMessage({
      type: 'transcribe-error',
      error: 'Model not loaded. Call load first.',
    })
    return
  }

  try {
    const result = await transcriber(audioData, {
      return_timestamps: true,
      chunk_length_s: 30,
      ...(options.language ? { language: options.language } : {}),
    })

    const output = Array.isArray(result) ? result[0] : result

    const rawChunks = (output.chunks ?? []) as TimestampedChunk[]

    const chunks = rawChunks.map((chunk) => ({
      startTime: chunk.timestamp[0],
      endTime: chunk.timestamp[1] ?? chunk.timestamp[0],
      text: chunk.text.trim(),
    }))

    self.postMessage({ type: 'transcribe-result', chunks })
  } catch (err) {
    self.postMessage({
      type: 'transcribe-error',
      error: err instanceof Error ? err.message : String(err),
    })
  }
}

/**
 * Dispose of the loaded pipeline and free resources.
 */
async function handleDispose(): Promise<void> {
  if (transcriber) {
    await transcriber.dispose()
    transcriber = null
  }
}

// ---- Message handler ----
self.addEventListener('message', async (event: MessageEvent) => {
  const { command, ...data } = event.data

  switch (command) {
    case 'load':
      await handleLoad(data.modelId as string)
      break
    case 'transcribe':
      await handleTranscribe(
        data.audioData as Float32Array,
        (data.options ?? {}) as TranscribeOptions,
      )
      break
    case 'dispose':
      await handleDispose()
      break
    default:
      console.warn(`[transcription-worker] Unknown command: ${command}`)
  }
})
