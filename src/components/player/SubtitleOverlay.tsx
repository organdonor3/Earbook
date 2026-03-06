import { useMemo } from 'react'
import { usePlayerStore } from '@/stores/player-store'
import { useUIStore } from '@/stores/ui-store'
import { useChapterTranscription } from '@/hooks/use-transcription'

export function SubtitleOverlay() {
  const currentBook = usePlayerStore((s) => s.currentBook)
  const currentChapterIndex = usePlayerStore((s) => s.currentChapterIndex)
  const currentTime = usePlayerStore((s) => s.currentTime)
  const subtitlesEnabled = useUIStore((s) => s.subtitlesEnabled)

  const { data: cues } = useChapterTranscription(
    currentBook?.id,
    currentChapterIndex
  )

  const currentCue = useMemo(() => {
    if (!cues) return null
    return cues.find(
      (cue) => currentTime >= cue.startTime && currentTime < cue.endTime
    ) ?? null
  }, [cues, currentTime])

  if (!subtitlesEnabled || !currentCue) return null

  return (
    <div className="fixed bottom-20 left-1/2 -translate-x-1/2 max-w-lg px-4 z-40 pointer-events-none">
      <div className="bg-black/75 text-white text-sm rounded-lg px-4 py-2 text-center leading-relaxed">
        {currentCue.text}
      </div>
    </div>
  )
}
