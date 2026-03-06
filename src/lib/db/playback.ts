import { db } from './index'
import type { PlaybackProgress } from '@/types/library'

const log = (...args: unknown[]) => console.log('[DB:Playback]', ...args)

export async function saveProgress(progress: PlaybackProgress): Promise<void> {
  log('saveProgress:', progress.bookId, 'chapter=', progress.chapterIndex, 'time=', progress.currentTime)
  await db.playbackProgress.put(progress)
}

export async function getProgress(bookId: string): Promise<PlaybackProgress | undefined> {
  const result = await db.playbackProgress.get(bookId)
  log('getProgress:', bookId, '->', result ? `chapter=${result.chapterIndex} time=${result.currentTime}` : 'undefined')
  return result
}

export async function deleteProgress(bookId: string): Promise<void> {
  log('deleteProgress:', bookId)
  await db.playbackProgress.delete(bookId)
}
