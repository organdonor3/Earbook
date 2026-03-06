import { useEffect, useRef } from 'react'
import { useAuth } from '@/lib/supabase/auth-context'
import { usePlayerStore } from '@/stores/player-store'
import { useLogActivity } from '@/queries/activity-queries'
import type { BookRef } from '@/types/social'

function bookToRef(book: { id: string; sourceType: string; sourceId: string; title: string; authors: { firstName: string; lastName: string }[]; coverUrl?: string }): BookRef {
  return {
    id: book.id,
    sourceType: book.sourceType as BookRef['sourceType'],
    sourceId: book.sourceId,
    title: book.title,
    authors: book.authors.map((a) => ({ firstName: a.firstName, lastName: a.lastName })),
    coverUrl: book.coverUrl,
  }
}

export function useActivityTracker() {
  const { user } = useAuth()
  const logActivity = useLogActivity()
  const lastBookIdRef = useRef<string | null>(null)

  useEffect(() => {
    if (!user) return

    const unsub = usePlayerStore.subscribe((state, prev) => {
      // Track listen_start when a new book is loaded
      if (state.currentBook && state.currentBook.id !== lastBookIdRef.current) {
        lastBookIdRef.current = state.currentBook.id
        logActivity.mutate({
          activity: 'listen_start',
          bookRef: bookToRef(state.currentBook),
          metadata: { chapterIndex: state.currentChapterIndex },
        })
      }
    })

    return unsub
  }, [user, logActivity])
}
