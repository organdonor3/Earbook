import { Loader2, CheckCircle2, AlertCircle, X, Download } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { useBookTransferReceive } from '@/hooks/use-book-transfer-receive'
import { useTransferStore } from '@/stores/transfer-store'
import type { Notification } from '@/types/social'

interface ReceiveTransferDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  notification: Notification
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function ReceiveTransferDialog({ open, onOpenChange, notification }: ReceiveTransferDialogProps) {
  const { acceptTransfer, rejectTransfer, cancelTransfer } = useBookTransferReceive()
  const activeTransfer = useTransferStore((s) => s.activeTransfer)

  const data = notification.data as Record<string, unknown>
  const transferId = data.transferId as string
  const bookTitle = (data.bookTitle as string) || 'Unknown Book'
  const senderName = (data.senderName as string) || 'Someone'
  const totalBytes = (data.totalBytes as number) || 0
  const chapterCount = (data.chapterCount as number) || 0

  const isTransferring = activeTransfer !== null && activeTransfer.transferId === transferId
  const progress = isTransferring ? activeTransfer.progress : null

  const handleAccept = () => {
    acceptTransfer(transferId, data)
  }

  const handleDecline = () => {
    rejectTransfer(transferId)
    onOpenChange(false)
  }

  const handleCancel = () => {
    cancelTransfer()
  }

  const handleClose = () => {
    if (progress?.status === 'complete' || progress?.status === 'error' || progress?.status === 'cancelled') {
      useTransferStore.getState().clearTransfer()
    }
    onOpenChange(false)
  }

  // Progress view (after accepting)
  if (isTransferring && progress) {
    return (
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Receiving "{bookTitle}"</DialogTitle>
            <DialogDescription>
              {progress.status === 'connecting' && 'Establishing connection...'}
              {progress.status === 'transferring' && `Receiving from ${senderName}`}
              {progress.status === 'complete' && 'Transfer complete!'}
              {progress.status === 'error' && 'Transfer failed'}
              {progress.status === 'cancelled' && 'Transfer cancelled'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {progress.status === 'connecting' && (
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
                  Added to your library
                </p>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={handleClose}>Close</Button>
                  <Link to="/library">
                    <Button onClick={handleClose}>Open Library</Button>
                  </Link>
                </div>
              </div>
            )}

            {(progress.status === 'error' || progress.status === 'cancelled') && (
              <div className="flex flex-col items-center gap-3 py-4">
                <AlertCircle className="h-10 w-10 text-destructive" />
                <p className="text-sm text-muted-foreground">
                  {progress.error || 'Transfer was cancelled'}
                </p>
                <Button variant="outline" onClick={handleClose}>Close</Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  // Offer view (before accepting)
  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Book Transfer</DialogTitle>
          <DialogDescription>
            {senderName} wants to send you a book
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="flex items-start gap-4 p-3 rounded-lg border bg-muted/30">
            <Download className="h-8 w-8 text-muted-foreground shrink-0 mt-0.5" />
            <div className="min-w-0 space-y-1">
              <p className="font-medium text-sm leading-tight">{bookTitle}</p>
              <p className="text-xs text-muted-foreground">
                {chapterCount} chapter{chapterCount !== 1 ? 's' : ''} &middot; {formatBytes(totalBytes)}
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={handleDecline}>
              Decline
            </Button>
            <Button className="flex-1" onClick={handleAccept}>
              <Download className="h-4 w-4" />
              Accept
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
