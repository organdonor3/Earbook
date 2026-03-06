import type { SubtitleCue } from '@/types/transcription'

/**
 * Pad a number with leading zeros to a given width.
 */
function pad(value: number, width: number): string {
  return String(value).padStart(width, '0')
}

/**
 * Format seconds into a WebVTT timestamp: HH:MM:SS.mmm
 */
function formatTimestamp(seconds: number): string {
  const totalMs = Math.round(seconds * 1000)
  const ms = totalMs % 1000
  const totalSeconds = Math.floor(totalMs / 1000)
  const s = totalSeconds % 60
  const totalMinutes = Math.floor(totalSeconds / 60)
  const m = totalMinutes % 60
  const h = Math.floor(totalMinutes / 60)

  return `${pad(h, 2)}:${pad(m, 2)}:${pad(s, 2)}.${pad(ms, 3)}`
}

/**
 * Convert an array of SubtitleCue objects into a WebVTT formatted string.
 *
 * @example
 * ```
 * const vtt = generateVtt([
 *   { startTime: 0, endTime: 2.5, text: 'Hello world' },
 *   { startTime: 2.5, endTime: 5.0, text: 'This is a test' },
 * ])
 * ```
 */
export function generateVtt(cues: SubtitleCue[]): string {
  const lines: string[] = ['WEBVTT', '']

  for (let i = 0; i < cues.length; i++) {
    const cue = cues[i]
    lines.push(String(i + 1))
    lines.push(`${formatTimestamp(cue.startTime)} --> ${formatTimestamp(cue.endTime)}`)
    lines.push(cue.text)
    lines.push('')
  }

  return lines.join('\n')
}
