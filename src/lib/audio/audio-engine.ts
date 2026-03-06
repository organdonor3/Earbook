import { usePlayerStore } from '@/stores/player-store'

const log = (...args: unknown[]) => console.log('[AudioEngine]', ...args)

/** Tolerance in seconds for VBR seek accuracy */
const SEEK_TOLERANCE = 2

class AudioEngine {
  private audio: HTMLAudioElement
  private audioContext: AudioContext | null = null
  private sourceNode: MediaElementAudioSourceNode | null = null
  private analyserNode: AnalyserNode | null = null
  private eqFilters: BiquadFilterNode[] = []
  private _initialized = false
  private _pendingSeek: number | null = null
  private _suppressTimeUpdate = false
  private _autoPlayOnReady = false
  private _seekTarget: number | null = null
  private _seekRetries = 0
  private _maxSeekRetries = 3

  constructor() {
    this.audio = new Audio()
    this.audio.preload = 'auto'

    this.audio.addEventListener('timeupdate', () => {
      if (!this._suppressTimeUpdate) {
        usePlayerStore.getState().updateTime(this.audio.currentTime)
      }
    })

    // Update duration whenever the browser refines it (important for VBR MP3s)
    this.audio.addEventListener('durationchange', () => {
      log('durationchange:', this.audio.duration)
      if (this.audio.duration && isFinite(this.audio.duration)) {
        usePlayerStore.getState().updateDuration(this.audio.duration)
      }
    })

    this.audio.addEventListener('loadedmetadata', () => {
      log('loadedmetadata: duration=', this.audio.duration, 'pendingSeek=', this._pendingSeek, 'suppressTimeUpdate=', this._suppressTimeUpdate)
      if (this.audio.duration && isFinite(this.audio.duration)) {
        usePlayerStore.getState().updateDuration(this.audio.duration)
      }
      // Apply pending seek (for resume) once the audio metadata is loaded
      if (this._pendingSeek !== null) {
        log('applying pendingSeek:', this._pendingSeek)
        this._seekTarget = this._pendingSeek
        this._seekRetries = 0
        this.audio.currentTime = this._pendingSeek
        this._pendingSeek = null
      }
      // Resume time updates now that source is loaded and seeked
      this._suppressTimeUpdate = false
      log('loadedmetadata done: currentTime=', this.audio.currentTime)
    })

    this.audio.addEventListener('ended', () => {
      log('ended')
      usePlayerStore.getState().nextChapter()
    })

    this.audio.addEventListener('error', () => {
      log('ERROR:', this.audio.error?.code, this.audio.error?.message)
      // Clear flags so UI doesn't get stuck
      this._suppressTimeUpdate = false
      this._autoPlayOnReady = false
      this._pendingSeek = null
      this._seekTarget = null
      this._seekRetries = 0
      usePlayerStore.getState().setBuffering(false)
    })

    this.audio.addEventListener('waiting', () => {
      log('waiting (buffering)')
      usePlayerStore.getState().setBuffering(true)
    })

    this.audio.addEventListener('playing', () => {
      log('playing: currentTime=', this.audio.currentTime)
      usePlayerStore.getState().setBuffering(false)
    })

    this.audio.addEventListener('canplay', () => {
      log('canplay: currentTime=', this.audio.currentTime, 'autoPlayOnReady=', this._autoPlayOnReady)
      usePlayerStore.getState().setBuffering(false)
      // Auto-play after source load if store says we should be playing
      if (this._autoPlayOnReady) {
        this._autoPlayOnReady = false
        log('auto-playing after canplay')
        this.play().catch(console.error)
      }
    })

    this.audio.addEventListener('seeked', () => {
      const actual = this.audio.currentTime
      log('seeked: currentTime=', actual, 'seekTarget=', this._seekTarget, 'retries=', this._seekRetries)

      // VBR MP3 seek correction: if the browser landed far from where we asked,
      // retry the seek. Each retry may get closer as the browser refines its
      // internal byte-to-time mapping with more data.
      if (this._seekTarget !== null) {
        const diff = Math.abs(actual - this._seekTarget)
        if (diff > SEEK_TOLERANCE && this._seekRetries < this._maxSeekRetries) {
          this._seekRetries++
          log(`VBR seek correction: wanted ${this._seekTarget.toFixed(1)}, got ${actual.toFixed(1)} (diff=${diff.toFixed(1)}s), retry ${this._seekRetries}/${this._maxSeekRetries}`)
          this.audio.currentTime = this._seekTarget
          return
        }
        if (diff > SEEK_TOLERANCE) {
          log(`VBR seek gave up after ${this._maxSeekRetries} retries: wanted ${this._seekTarget.toFixed(1)}, settled at ${actual.toFixed(1)}`)
        }
        // Update store with where we actually landed
        usePlayerStore.getState().updateTime(actual)
        this._seekTarget = null
        this._seekRetries = 0
      }
    })

    this.audio.addEventListener('loadstart', () => {
      log('loadstart: src=', this.audio.src?.substring(0, 80))
    })

    this.audio.addEventListener('progress', () => {
      const { buffered, duration } = this.audio
      if (!duration || !isFinite(duration) || buffered.length === 0) return
      // Find the buffered range containing (or nearest after) currentTime
      let end = 0
      for (let i = 0; i < buffered.length; i++) {
        if (buffered.start(i) <= this.audio.currentTime && this.audio.currentTime <= buffered.end(i)) {
          end = buffered.end(i)
          break
        }
      }
      // Fallback: use end of the last range
      if (end === 0) end = buffered.end(buffered.length - 1)
      usePlayerStore.getState().updateBuffered(end / duration)
    })
  }

  initAudioContext(): void {
    if (this._initialized) return
    this._initialized = true

    this.audioContext = new AudioContext()
    this.sourceNode = this.audioContext.createMediaElementSource(this.audio)
    this.analyserNode = this.audioContext.createAnalyser()
    this.analyserNode.fftSize = 256
    this.analyserNode.smoothingTimeConstant = 0.8

    // Create 5-band EQ
    const frequencies = [60, 250, 1000, 4000, 12000]
    this.eqFilters = frequencies.map((freq, i) => {
      const filter = this.audioContext!.createBiquadFilter()
      filter.type = i === 0 ? 'lowshelf' : i === frequencies.length - 1 ? 'highshelf' : 'peaking'
      filter.frequency.value = freq
      filter.gain.value = 0
      if (filter.type === 'peaking') {
        filter.Q.value = 1.4
      }
      return filter
    })

    // Chain: source -> eq[0] -> eq[1] -> ... -> eq[n] -> analyser -> destination
    let lastNode: AudioNode = this.sourceNode
    for (const filter of this.eqFilters) {
      lastNode.connect(filter)
      lastNode = filter
    }
    lastNode.connect(this.analyserNode)
    this.analyserNode.connect(this.audioContext.destination)
  }

  loadSource(url: string, seekTo?: number, autoPlay?: boolean): void {
    log('loadSource: url=', url?.substring(0, 80), 'seekTo=', seekTo, 'autoPlay=', autoPlay)
    this._suppressTimeUpdate = true
    this._autoPlayOnReady = autoPlay ?? false
    this._seekTarget = null
    this._seekRetries = 0
    usePlayerStore.getState().setBuffering(true)
    this._pendingSeek = seekTo ?? null
    // Only set crossOrigin for remote URLs — blob: and data: URLs fail with CORS attribute
    this.audio.crossOrigin = url.startsWith('blob:') || url.startsWith('data:') ? null : 'anonymous'
    this.audio.src = url
    this.audio.load()
  }

  /** Queue a seek that fires once metadata is loaded (for resuming saved position) */
  seekOnceLoaded(time: number): void {
    log('seekOnceLoaded:', time)
    this._pendingSeek = time
  }

  async play(): Promise<void> {
    log('play() called, audioContext state=', this.audioContext?.state, 'src=', this.audio.src?.substring(0, 60))
    this.initAudioContext()
    if (this.audioContext?.state === 'suspended') {
      await this.audioContext.resume()
    }
    await this.audio.play()
  }

  pause(): void {
    log('pause() called, currentTime=', this.audio.currentTime)
    this.audio.pause()
  }

  seek(time: number): void {
    log('seek:', time)
    this._seekTarget = time
    this._seekRetries = 0
    this.audio.currentTime = time
  }

  setSuppressTimeUpdate(suppress: boolean): void {
    log('setSuppressTimeUpdate:', suppress)
    this._suppressTimeUpdate = suppress
  }

  setPlaybackRate(rate: number): void {
    this.audio.playbackRate = rate
  }

  setVolume(vol: number): void {
    this.audio.volume = vol
  }

  setEqBandGain(index: number, gain: number): void {
    if (this.eqFilters[index]) {
      this.eqFilters[index].gain.value = gain
    }
  }

  getAnalyserNode(): AnalyserNode | null {
    return this.analyserNode
  }

  getAudioContext(): AudioContext | null {
    return this.audioContext
  }

  getCurrentTime(): number {
    return this.audio.currentTime
  }

  getDuration(): number {
    return this.audio.duration
  }
}

export const audioEngine = new AudioEngine()
