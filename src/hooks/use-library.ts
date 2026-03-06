import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getAllLibraryItems,
  addToLibrary,
  removeFromLibrary,
  getLibraryItem,
  updateLastPlayed,
} from '@/lib/db/library'
import type { Book, Chapter } from '@/types/book'

export function useLibraryItems() {
  return useQuery({
    queryKey: ['library'],
    queryFn: getAllLibraryItems,
    staleTime: 0,
  })
}

export function useLibraryItem(bookId: string | undefined) {
  return useQuery({
    queryKey: ['library', bookId],
    queryFn: () => (bookId ? getLibraryItem(bookId).then((item) => item ?? null) : null),
    enabled: !!bookId,
    staleTime: 0,
  })
}

export function useAddToLibrary() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ book, chapters }: { book: Book; chapters: Chapter[] }) =>
      addToLibrary(book, chapters),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['library'] })
    },
  })
}

export function useRemoveFromLibrary() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (bookId: string) => removeFromLibrary(bookId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['library'] })
    },
  })
}

export function useUpdateLastPlayed() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (bookId: string) => updateLastPlayed(bookId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['library'] })
    },
  })
}
