import type { VisualizerPlugin } from './types'

type VisualizerFactory = () => Promise<VisualizerPlugin>

class VisualizerRegistry {
  private factories = new Map<string, VisualizerFactory>()
  private meta = new Map<string, { name: string; description: string }>()

  register(id: string, meta: { name: string; description: string }, factory: VisualizerFactory): void {
    this.factories.set(id, factory)
    this.meta.set(id, meta)
  }

  async create(id: string): Promise<VisualizerPlugin | null> {
    const factory = this.factories.get(id)
    if (!factory) return null
    return factory()
  }

  getAll(): Array<{ id: string; name: string; description: string }> {
    return Array.from(this.meta.entries()).map(([id, m]) => ({
      id,
      ...m,
    }))
  }
}

export const visualizerRegistry = new VisualizerRegistry()

// Register visualizers lazily
visualizerRegistry.register(
  'zen-garden',
  {
    name: 'Zen Garden',
    description: 'Meditative sand, stones, and water responding to audio',
  },
  async () => {
    const { ZenGardenVisualizer } = await import('./zen-garden/index')
    return new ZenGardenVisualizer()
  }
)
