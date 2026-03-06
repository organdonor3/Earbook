import { useState, useRef, useEffect } from 'react'
import { Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { UserAvatar } from '@/components/auth/UserAvatar'
import { useRoomChat, useSendChatMessage } from '@/queries/rooms-queries'
import { useAuth } from '@/lib/supabase/auth-context'

interface RoomChatProps {
  roomId: string
}

export function RoomChat({ roomId }: RoomChatProps) {
  const { user } = useAuth()
  const { data: messages = [] } = useRoomChat(roomId)
  const sendMessage = useSendChatMessage()
  const [text, setText] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight })
  }, [messages.length])

  const handleSend = () => {
    if (!text.trim()) return
    sendMessage.mutate({ roomId, message: text.trim() })
    setText('')
  }

  return (
    <div className="flex flex-col h-full">
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.map((m) => (
          <div key={m.id} className="flex items-start gap-2">
            <UserAvatar
              displayName={m.profile?.display_name ?? ''}
              avatarUrl={m.profile?.avatar_url ?? null}
              size="sm"
              className="mt-0.5"
            />
            <div className="min-w-0">
              <div className="flex items-baseline gap-1.5">
                <span className="text-xs font-medium">{m.profile?.display_name ?? 'Unknown'}</span>
                <span className="text-[10px] text-muted-foreground">
                  {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <p className="text-sm break-words">{m.message}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="border-t p-2 flex gap-2">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
          placeholder="Type a message..."
          className="flex-1"
        />
        <Button size="icon" onClick={handleSend} disabled={!text.trim()}>
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
