import { useState } from 'react'
import {
  UserPlus,
  Check,
  BookOpen,
  Users,
  MessageSquare,
  Radio,
  Star,
  Download,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useMarkNotificationRead } from '@/queries/notifications-queries'
import { ReceiveTransferDialog } from '@/components/transfer/ReceiveTransferDialog'
import type { Notification, NotificationType } from '@/types/social'

const iconMap: Record<NotificationType, React.ComponentType<{ className?: string }>> = {
  friend_request: UserPlus,
  friend_accepted: Check,
  book_shared: BookOpen,
  club_invite: Users,
  club_discussion_reply: MessageSquare,
  room_invite: Radio,
  recommendation: Star,
  book_transfer: Download,
}

function formatRelativeTime(dateString: string): string {
  const now = Date.now()
  const date = new Date(dateString).getTime()
  const seconds = Math.floor((now - date) / 1000)

  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  const weeks = Math.floor(days / 7)
  if (weeks < 4) return `${weeks}w ago`
  const months = Math.floor(days / 30)
  if (months < 12) return `${months}mo ago`
  const years = Math.floor(days / 365)
  return `${years}y ago`
}

interface NotificationItemProps {
  notification: Notification
}

export function NotificationItem({ notification }: NotificationItemProps) {
  const Icon = iconMap[notification.type] ?? Star
  const markRead = useMarkNotificationRead()
  const [transferOpen, setTransferOpen] = useState(false)

  const handleClick = () => {
    if (!notification.read) {
      markRead.mutate(notification.id)
    }
    if (notification.type === 'book_transfer') {
      setTransferOpen(true)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={cn(
          'flex w-full items-start gap-3 rounded-md px-3 py-3 text-left transition-colors hover:bg-accent',
          !notification.read && 'bg-accent/50',
        )}
      >
        <div
          className={cn(
            'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
            notification.read
              ? 'bg-muted text-muted-foreground'
              : 'bg-primary/10 text-primary',
          )}
        >
          <Icon className="h-4 w-4" />
        </div>

        <div className="flex-1 min-w-0 space-y-0.5">
          <p
            className={cn(
              'text-sm leading-tight',
              !notification.read && 'font-medium',
            )}
          >
            {notification.title}
          </p>
          {notification.body && (
            <p className="text-xs text-muted-foreground line-clamp-2">
              {notification.body}
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            {formatRelativeTime(notification.created_at)}
          </p>
        </div>

        {!notification.read && (
          <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary" />
        )}
      </button>

      {notification.type === 'book_transfer' && (
        <ReceiveTransferDialog
          open={transferOpen}
          onOpenChange={setTransferOpen}
          notification={notification}
        />
      )}
    </>
  )
}
