import type { SubtitleCue } from '@/types/transcription'

type LoadingState = 'idle' | 'loading' | 'ready' | 'error'

interface ProgressCallback {
  (progress: number, status: string): void
}

const TARGET_SAMPLE_RATE = 16_000

/**
 * Resample an AudioBuffer to a mono Float32Array at the target sample rate.
 * Whisper expects 16 kHz mono audio.
 */
async function resampleTo16kHzMono(audioBuffer: AudioBuffer): Promise<Float32Array> {
  const numFrames = Math.ceil(audioBuffer.duration * TARGET_SAMPLE_RATE)
  const offlineCtx = new OfflineAudioContext(1, numFrames, TARGET_SAMPLE_RATE)

  const source = offlineCtx.createBufferSource()
  source.buffer = audioBuffer
  source.connect(offlineCtx.destination)
  source.start(0)

  const renderedBuffer = await offlineCtx.startRendering()
  return renderedBuffer.getChannelData(0)
}

export class TranscriptionManager {
  private worker: Worker | null = null
  private loadingState: LoadingState = 'idle'
  private currentModelId: string | null = null

  /**
   * Return the current loading state of the worker / model.
   */
  getLoadingState(): LoadingState {
    return this.loadingState
  }

  /**
   * Return the model ID that is currently loaded (or null).
   */
  getModelId(): string | null {
    return this.currentModelId
  }

  /**
   * Ensure the worker is spawned.
   */
  private ensureWorker(): Worker {
    if (!this.worker) {
      this.worker = new Worker(new URL('./worker', import.meta.url), {
        type: 'module',
      })
    }
    return this.worker
  }

  /**
   * Load a Whisper model inside the web worker.
   * Resolves once the model is fully loaded.
   */
  async loadModel(modelId: string, onProgress?: ProgressCallback): Promise<void> {
    // If the requested model is already loaded, skip.
    if (this.loadingState === 'ready' && this.currentModelId === modelId) {
      return
    }

    const worker = this.ensureWorker()
    this.loadingState = 'loading'
    this.currentModelId = modelId

    return new Promise<void>((resolve, reject) => {
      const handler = (event: MessageEvent) => {
        const msg = event.data as {
          type: string
          progress?: number
          status?: string
          error?: string
        }

        switch (msg.type) {
          case 'load-progress':
            onProgress?.(msg.progress ?? 0, msg.status ?? '')
            break
          case 'load-complete':
            this.loadingState = 'ready'
            worker.removeEventListener('message', handler)
            resolve()
            break
          case 'load-error':
            this.loadingState = 'error'
            worker.removeEventListener('message', handler)
            reject(new Error(msg.error ?? 'Failed to load model'))
            break
        }
      }

      worker.addEventListener('message', handler)
      worker.postMessage({ command: 'load', modelId })
    })
  }

  /**
   * Transcribe audio from a URL.
   *
   * 1. Fetches the audio file.
   * 2. Decodes to an AudioBuffer.
   * 3. Resamples to 16 kHz mono.
   * 4. Sends to the worker for transcription.
   * 5. Returns an array of SubtitleCue objects.
   */
  async transcribeAudioUrl(
    audioUrl: string,
    onProgress?: ProgressCallback,
  ): Promise<SubtitleCue[]> {
    if (this.loadingState !== 'ready') {
      throw new Error('Model is not loaded. Call loadModel() first.')
    }

    const worker = this.ensureWorker()

    // 1. Fetch the audio file
    onProgress?.(0, 'Fetching audio file')
    const response = await fetch(audioUrl)
    if (!response.ok) {
      throw new Error(`Failed to fetch audio: ${response.status} ${response.statusText}`)
    }
    const arrayBuffer = await response.arrayBuffer()

    // 2. Decode to AudioBuffer
    onProgress?.(20, 'Decoding audio')
    const audioContext = new AudioContext()
    let audioBuffer: AudioBuffer
    try {
      audioBuffer = await audioContext.decodeAudioData(arrayBuffer)
    } finally {
      await audioContext.close()
    }

    // 3. Resample to 16 kHz mono
    onProgress?.(40, 'Resampling audio to 16 kHz')
    const audioData = await resampleTo16kHzMono(audioBuffer)

    // 4. Send to worker and wait for result
    onProgress?.(50, 'Transcribing audio')

    return new Promise<SubtitleCue[]>((resolve, reject) => {
      const handler = (event: MessageEvent) => {
        const msg = event.data as {
          type: string
          chunks?: Array<{ startTime: number; endTime: number; text: string }>
          error?: string
        }

        switch (msg.type) {
          case 'transcribe-result':
            worker.removeEventListener('message', handler)
            onProgress?.(100, 'Transcription complete')
            resolve(
              (msg.chunks ?? []).map((chunk) => ({
                startTime: chunk.startTime,
                endTime: chunk.endTime,
                text: chunk.text,
              })),
            )
            break
          case 'transcribe-error':
            worker.removeEventListener('message', handler)
            reject(new Error(msg.error ?? 'Transcription failed'))
            break
        }
      }

      worker.addEventListener('message', handler)
      worker.postMessage({ command: 'transcribe', audioData, options: {} })
    })
  }

  /**
   * Dispose the worker and free all resources.
   */
  async dispose(): Promise<void> {
    if (this.worker) {
      // Ask the worker to clean up its pipeline first
      this.worker.postMessage({ command: 'dispose' })

      // Give the worker a moment to clean up, then terminate
      await new Promise<void>((resolve) => {
        setTimeout(() => {
          this.worker?.terminate()
          this.worker = null
          this.loadingState = 'idle'
          this.currentModelId = null
          resolve()
        }, 100)
      })
    }
  }
}

export const transcriptionManager = new TranscriptionManager()
