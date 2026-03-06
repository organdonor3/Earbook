import type { AudioAnalysisData } from '@/types/visualizer'

export interface VisualizerPlugin {
  readonly id: string
  readonly name: string
  readonly description: string

  init(container: HTMLElement): void
  update(data: AudioAnalysisData, deltaTime: number): void
  resize(width: number, height: number): void
  dispose(): void
}
