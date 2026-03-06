import type { AudioAnalysisData } from '@/types/visualizer'

function defaultData(): AudioAnalysisData {
  return {
    frequencyData: new Uint8Array(0),
    waveformData: new Uint8Array(0),
    amplitude: 0,
    bassEnergy: 0,
    midEnergy: 0,
    trebleEnergy: 0,
    tension: 0,
  }
}

class AudioAnalyzer {
  private analyser: AnalyserNode | null = null
  private frequencyData = new Uint8Array(0)
  private waveformData = new Uint8Array(0)
  private smoothedTension = 0

  attach(analyser: AnalyserNode): void {
    this.analyser = analyser
    const bufferLength = analyser.frequencyBinCount
    this.frequencyData = new Uint8Array(bufferLength)
    this.waveformData = new Uint8Array(bufferLength)
  }

  analyze(): AudioAnalysisData {
    if (!this.analyser) return defaultData()

    this.analyser.getByteFrequencyData(this.frequencyData)
    this.analyser.getByteTimeDomainData(this.waveformData)

    const bins = this.frequencyData
    const len = bins.length
    const third = Math.floor(len / 3)

    let totalSum = 0
    let bassSum = 0
    let midSum = 0
    let trebleSum = 0

    for (let i = 0; i < len; i++) {
      totalSum += bins[i]
      if (i < third) bassSum += bins[i]
      else if (i < third * 2) midSum += bins[i]
      else trebleSum += bins[i]
    }

    const amplitude = Math.min(1, totalSum / len / 150)
    const bassEnergy = Math.min(1, bassSum / third / 180)
    const midEnergy = Math.min(1, midSum / third / 150)
    const trebleEnergy = Math.min(1, trebleSum / third / 120)

    const rawTension = amplitude + trebleEnergy * 0.3
    this.smoothedTension += (Math.min(1, rawTension) - this.smoothedTension) * 0.1

    return {
      frequencyData: this.frequencyData,
      waveformData: this.waveformData,
      amplitude,
      bassEnergy,
      midEnergy,
      trebleEnergy,
      tension: this.smoothedTension,
    }
  }

  detach(): void {
    this.analyser = null
    this.frequencyData = new Uint8Array(0)
    this.waveformData = new Uint8Array(0)
    this.smoothedTension = 0
  }
}

export const audioAnalyzer = new AudioAnalyzer()
