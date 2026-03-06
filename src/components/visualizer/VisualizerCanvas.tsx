import { useRef, useEffect } from 'react'
import { useUIStore } from '@/stores/ui-store'
import { usePlayerStore } from '@/stores/player-store'
import { visualizerRegistry } from '@/lib/visualizers/registry'
import { audioAnalyzer } from '@/lib/audio/audio-analyzer'
import { audioEngine } from '@/lib/audio/audio-engine'
import type { VisualizerPlugin } from '@/lib/visualizers/types'

export function VisualizerCanvas() {
  const containerRef = useRef<HTMLDivElement>(null)
  const pluginRef = useRef<VisualizerPlugin | null>(null)
  const rafRef = useRef<number>(0)
  const activeVisualizer = useUIStore((s) => s.activeVisualizer)
  const isPlaying = usePlayerStore((s) => s.isPlaying)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let cancelled = false

    async function setup() {
      const plugin = await visualizerRegistry.create(activeVisualizer)
      if (cancelled || !plugin) return

      plugin.init(container!)
      pluginRef.current = plugin

      // Attach analyzer
      const analyserNode = audioEngine.getAnalyserNode()
      if (analyserNode) {
        audioAnalyzer.attach(analyserNode)
      }

      // Animation loop
      let lastTime = performance.now()
      const animate = (time: number) => {
        if (cancelled) return
        const delta = (time - lastTime) / 1000
        lastTime = time
        const data = audioAnalyzer.analyze()
        plugin.update(data, delta)
        rafRef.current = requestAnimationFrame(animate)
      }
      rafRef.current = requestAnimationFrame(animate)
    }

    setup()

    // Resize observer
    const resizeObserver = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (pluginRef.current && width > 0 && height > 0) {
        pluginRef.current.resize(width, height)
      }
    })
    resizeObserver.observe(container)

    return () => {
      cancelled = true
      cancelAnimationFrame(rafRef.current)
      resizeObserver.disconnect()
      if (pluginRef.current) {
        pluginRef.current.dispose()
        pluginRef.current = null
      }
    }
  }, [activeVisualizer])

  // Re-attach analyzer when playback starts
  useEffect(() => {
    if (isPlaying) {
      const analyserNode = audioEngine.getAnalyserNode()
      if (analyserNode) {
        audioAnalyzer.attach(analyserNode)
      }
    }
  }, [isPlaying])

  return <div ref={containerRef} className="absolute inset-0 w-full h-full" />
}
