import type { AudioSource, MetadataEnricher } from './types'

class SourceRegistry {
  private sources = new Map<string, AudioSource>()
  private enrichers: MetadataEnricher[] = []

  register(source: AudioSource): void {
    this.sources.set(source.id, source)
  }

  registerEnricher(enricher: MetadataEnricher): void {
    this.enrichers.push(enricher)
  }

  getSource(id: string): AudioSource | undefined {
    return this.sources.get(id)
  }

  getAllSources(): AudioSource[] {
    return Array.from(this.sources.values())
  }

  getAudioSources(): AudioSource[] {
    return this.getAllSources().filter((s) => s.hasAudio)
  }

  getEnrichers(): MetadataEnricher[] {
    return this.enrichers
  }
}

export const sourceRegistry = new SourceRegistry()
