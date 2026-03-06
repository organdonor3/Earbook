import { useState } from 'react'
import { Send, Loader2 } from 'lucide-react'
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { UserAvatar } from '@/components/auth/UserAvatar'
import { useFriends } from '@/queries/friends-queries'
import { useShareBook } from '@/queries/shares-queries'
import type { BookRef } from '@/types/social'

interface ShareBookDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  bookRef: BookRef
}

export function ShareBookDialog({ open, onOpenChange, bookRef }: ShareBookDialogProps) {
  const [selectedFriend, setSelectedFriend] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const { data: friends = [] } = useFriends()
  const shareBook = useShareBook()

  const handleShare = async () => {
    if (!selectedFriend) return
    await shareBook.mutateAsync({ recipientId: selectedFriend, bookRef, note })
    setSelectedFriend(null)
    setNote('')
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Share "{bookRef.title}"</DialogTitle>
          <DialogDescription>Send this book to a friend</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {friends.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              You need to add friends before you can share books.
            </p>
          ) : (
            <>
              <div className="space-y-1 max-h-48 overflow-y-auto">
                {friends.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setSelectedFriend(
                      f.profile!.id === selectedFriend ? null : f.profile!.id,
                    )}
                    className={`w-full flex items-center gap-3 p-2 rounded-md text-left transition-colors ${
                      selectedFriend === f.profile!.id
                        ? 'bg-primary/10 border border-primary'
                        : 'hover:bg-accent border border-transparent'
                    }`}
                  >
                    <UserAvatar
                      displayName={f.profile?.display_name ?? ''}
                      avatarUrl={f.profile?.avatar_url}
                      size="sm"
                    />
                    <span className="text-sm font-medium truncate">
                      {f.profile?.display_name || 'Anonymous'}
                    </span>
                  </button>
                ))}
              </div>

              <Textarea
                placeholder="Add a note (optional)"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
              />

              <Button
                className="w-full"
                onClick={handleShare}
                disabled={!selectedFriend || shareBook.isPending}
              >
                {shareBook.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Share
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
