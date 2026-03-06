import { X, Upload, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { useTransferStore } from '@/stores/transfer-store'
import { useBookTransferSend } from '@/hooks/use-book-transfer-send'
import { useBookTransferReceive } from '@/hooks/use-book-transfer-receive'

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function TransferOverlay() {
  const activeTransfer = useTransferStore((s) => s.activeTransfer)
  const { cancelTransfer: cancelSend } = useBookTransferSend()
  const { cancelTransfer: cancelReceive } = useBookTransferReceive()

  if (!activeTransfer) return null

  const { role, bookTitle, progress } = activeTransfer

  // Don't show overlay for terminal states — the dialog handles those
  if (progress.status === 'complete' || progress.status === 'error' || progress.status === 'cancelled') {
    return null
  }

  const isSender = role === 'sender'
  const Icon = isSender ? Upload : Download
  const label = isSender ? 'Sending' : 'Receiving'
  const handleCancel = isSender ? cancelSend : cancelReceive

  const percentage = progress.totalBytes > 0
    ? (progress.bytesTransferred / progress.totalBytes) * 100
    : 0

  return (
    <div className="fixed bottom-4 right-4 z-50 w-72 rounded-lg border bg-background shadow-lg p-3 space-y-2">
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 text-muted-foreground shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium truncate">{label}: {bookTitle}</p>
          <p className="text-xs text-muted-foreground">
            {progress.status === 'waiting' && 'Waiting for response...'}
            {progress.status === 'connecting' && 'Connecting...'}
            {progress.status === 'transferring' && `${formatBytes(progress.bytesTransferred)} / ${formatBytes(progress.totalBytes)}`}
          </p>
        </div>
        <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={handleCancel}>
          <X className="h-3 w-3" />
        </Button>
      </div>
      {progress.status === 'transferring' && (
        <Progress value={percentage} className="h-1.5" />
      )}
    </div>
  )
}
