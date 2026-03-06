import { UserAvatar } from '@/components/auth/UserAvatar'
import type { ChatMessage } from '@/types/social'

interface RoomChatMessageProps {
  message: ChatMessage
}

function formatTimestamp(isoString: string): string {
  const date = new Date(isoString)
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export function RoomChatMessage({ message }: RoomChatMessageProps) {
  const displayName = message.profile?.display_name ?? 'Anonymous'
  const avatarUrl = message.profile?.avatar_url ?? null

  return (
    <div className="flex items-start gap-2 py-1.5 group">
      <UserAvatar
        displayName={displayName}
        avatarUrl={avatarUrl}
        size="sm"
        className="mt-0.5 shrink-0"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="text-sm font-medium truncate">{displayName}</span>
          <span className="text-[10px] text-muted-foreground shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
            {formatTimestamp(message.created_at)}
          </span>
        </div>
        <p className="text-sm text-foreground/90 break-words">{message.message}</p>
      </div>
    </div>
  )
}
