export interface AudioAnalysisData {
  frequencyData: Uint8Array<ArrayBuffer>
  waveformData: Uint8Array<ArrayBuffer>
  amplitude: number
  bassEnergy: number
  midEnergy: number
  trebleEnergy: number
  tension: number
}

export interface VisualizerMeta {
  id: string
  name: string
  description: string
  thumbnail: string
}
