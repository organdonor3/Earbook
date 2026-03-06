import { useState } from 'react'
import { Send, Loader2, CheckCircle2, AlertCircle, X, Users, UserIcon } from 'lucide-react'
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { UserAvatar } from '@/components/auth/UserAvatar'
import { useFriends } from '@/queries/friends-queries'
import { useMyClubs } from '@/queries/clubs-queries'
import { useClubMembers } from '@/queries/clubs-queries'
import { useBookTransferSend } from '@/hooks/use-book-transfer-send'
import { useTransferStore } from '@/stores/transfer-store'
import { useAuth } from '@/lib/supabase/auth-context'
import type { Book, Chapter } from '@/types/book'
import type { BookClub } from '@/types/social'

interface SendBookDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  book: Book
  chapters: Chapter[]
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function ClubMembersList({
  club,
  selectedId,
  currentUserId,
  onSelect,
}: {
  club: BookClub
  selectedId: string | null
  currentUserId: string
  onSelect: (id: string, name: string) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const { data: members = [] } = useClubMembers(expanded ? club.id : '')

  const filteredMembers = members.filter((m) => m.user_id !== currentUserId)

  return (
    <div>
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2 px-2 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
      >
        <Users className="h-3.5 w-3.5" />
        {club.name}
        <span className="text-xs ml-auto">{expanded ? '−' : '+'}</span>
      </button>
      {expanded && (
        <div className="space-y-0.5 ml-2">
          {filteredMembers.length === 0 && (
            <p className="text-xs text-muted-foreground px-2 py-1">No other members</p>
          )}
          {filteredMembers.map((m) => (
            <button
              key={m.user_id}
              onClick={() => onSelect(m.user_id, m.profile?.display_name || 'Anonymous')}
              className={`w-full flex items-center gap-3 p-2 rounded-md text-left transition-colors ${
                selectedId === m.user_id
                  ? 'bg-primary/10 border border-primary'
                  : 'hover:bg-accent border border-transparent'
              }`}
            >
              <UserAvatar
                displayName={m.profile?.display_name ?? ''}
                avatarUrl={m.profile?.avatar_url}
                size="sm"
              />
              <span className="text-sm truncate">
                {m.profile?.display_name || 'Anonymous'}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export function SendBookDialog({ open, onOpenChange, book, chapters }: SendBookDialogProps) {
  const { user } = useAuth()
  const [selectedRecipient, setSelectedRecipient] = useState<string | null>(null)
  const [selectedName, setSelectedName] = useState('')
  const { data: friends = [] } = useFriends()
  const { data: clubs = [] } = useMyClubs()
  const { initTransfer, cancelTransfer } = useBookTransferSend()
  const activeTransfer = useTransferStore((s) => s.activeTransfer)

  const isTransferring = activeTransfer !== null
  const progress = activeTransfer?.progress

  const handleSelect = (id: string, name: string) => {
    if (selectedRecipient === id) {
      setSelectedRecipient(null)
      setSelectedName('')
    } else {
      setSelectedRecipient(id)
      setSelectedName(name)
    }
  }

  const handleSend = async () => {
    if (!selectedRecipient) return
    await initTransfer(book, chapters, selectedRecipient)
  }

  const handleCancel = () => {
    cancelTransfer()
  }

  const handleClose = () => {
    if (progress?.status === 'complete' || progress?.status === 'error' || progress?.status === 'cancelled') {
      useTransferStore.getState().clearTransfer()
    }
    setSelectedRecipient(null)
    setSelectedName('')
    onOpenChange(false)
  }

  // Progress view
  if (isTransferring && progress) {
    return (
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Sending "{book.title}"</DialogTitle>
            <DialogDescription>
              {progress.status === 'waiting' && `Waiting for ${selectedName} to accept...`}
              {progress.status === 'connecting' && 'Establishing connection...'}
              {progress.status === 'transferring' && `Sending to ${selectedName}`}
              {progress.status === 'complete' && 'Transfer complete!'}
              {progress.status === 'error' && 'Transfer failed'}
              {progress.status === 'cancelled' && 'Transfer cancelled'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {(progress.status === 'waiting' || progress.status === 'connecting') && (
              <div className="flex flex-col items-center gap-3 py-4">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                <Button variant="outline" size="sm" onClick={handleCancel}>
                  Cancel
                </Button>
              </div>
            )}

            {progress.status === 'transferring' && (
              <div className="space-y-3">
                <Progress
                  value={progress.totalBytes > 0 ? (progress.bytesTransferred / progress.totalBytes) * 100 : 0}
                  className="h-2"
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>
                    Chapter {progress.currentChapter + 1} of {progress.totalChapters}
                  </span>
                  <span>
                    {formatBytes(progress.bytesTransferred)} / {formatBytes(progress.totalBytes)}
                  </span>
                </div>
                <Button variant="outline" size="sm" className="w-full" onClick={handleCancel}>
                  <X className="h-4 w-4" />
                  Cancel Transfer
                </Button>
              </div>
            )}

            {progress.status === 'complete' && (
              <div className="flex flex-col items-center gap-3 py-4">
                <CheckCircle2 className="h-10 w-10 text-green-500" />
                <p className="text-sm text-muted-foreground">
                  Book sent to {selectedName}
                </p>
                <Button onClick={handleClose}>Close</Button>
              </div>
            )}

            {(progress.status === 'error' || progress.status === 'cancelled') && (
              <div className="flex flex-col items-center gap-3 py-4">
                <AlertCircle className="h-10 w-10 text-destructive" />
                <p className="text-sm text-muted-foreground">
                  {progress.error || 'Transfer was cancelled'}
                </p>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={handleClose}>Close</Button>
                  <Button onClick={handleSend}>Retry</Button>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  // Recipient selection view
  const hasFriends = friends.length > 0
  const hasClubs = clubs.length > 0

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Send "{book.title}"</DialogTitle>
          <DialogDescription>
            Choose a friend or club member to send this book to via P2P transfer
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {!hasFriends && !hasClubs ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              You need friends or club memberships to send books.
            </p>
          ) : (
            <>
              <div className="max-h-64 overflow-y-auto space-y-3">
                {hasFriends && (
                  <div>
                    <div className="flex items-center gap-2 px-2 py-1.5 text-sm font-medium text-muted-foreground">
                      <UserIcon className="h-3.5 w-3.5" />
                      Friends
                    </div>
                    <div className="space-y-0.5">
                      {friends.map((f) => (
                        <button
                          key={f.id}
                          onClick={() =>
                            handleSelect(f.profile!.id, f.profile?.display_name || 'Anonymous')
                          }
                          className={`w-full flex items-center gap-3 p-2 rounded-md text-left transition-colors ${
                            selectedRecipient === f.profile!.id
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
                  </div>
                )}

                {hasClubs && user && (
                  <div>
                    {clubs.map((club) => (
                      <ClubMembersList
                        key={club.id}
                        club={club}
                        selectedId={selectedRecipient}
                        currentUserId={user.id}
                        onSelect={handleSelect}
                      />
                    ))}
                  </div>
                )}
              </div>

              <Button
                className="w-full"
                onClick={handleSend}
                disabled={!selectedRecipient}
              >
                <Send className="h-4 w-4" />
                Send Book
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
