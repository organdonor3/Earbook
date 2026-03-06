import { useState } from 'react'
import { Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { UserAvatar } from '@/components/auth/UserAvatar'
import { useDiscussionThread, useCreateReply } from '@/queries/discussions-queries'
import type { ClubDiscussion } from '@/types/social'

interface DiscussionThreadProps {
  threadId: string
  clubId: string
}

export function DiscussionThread({ threadId, clubId }: DiscussionThreadProps) {
  const { data, isLoading } = useDiscussionThread(threadId)
  const createReply = useCreateReply()
  const [replyText, setReplyText] = useState('')

  const handleReply = () => {
    if (!replyText.trim()) return
    createReply.mutate(
      { threadId, clubId, body: replyText.trim() },
      { onSuccess: () => setReplyText('') },
    )
  }

  if (isLoading) return <p className="text-sm text-muted-foreground py-4">Loading...</p>
  if (!data) return null

  return (
    <div className="space-y-4">
      <PostItem post={data.thread} isThread />
      {data.replies.length > 0 && (
        <div className="ml-6 border-l-2 pl-4 space-y-3">
          {data.replies.map((r) => (
            <PostItem key={r.id} post={r} />
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <Textarea
          value={replyText}
          onChange={(e) => setReplyText(e.target.value)}
          placeholder="Write a reply..."
          rows={2}
          className="flex-1"
        />
        <Button size="icon" onClick={handleReply} disabled={!replyText.trim() || createReply.isPending}>
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}

function PostItem({ post, isThread }: { post: ClubDiscussion; isThread?: boolean }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <UserAvatar
          displayName={post.author?.display_name ?? ''}
          avatarUrl={post.author?.avatar_url ?? null}
          size="sm"
        />
        <span className="text-sm font-medium">{post.author?.display_name ?? 'Unknown'}</span>
        <span className="text-xs text-muted-foreground">
          {new Date(post.created_at).toLocaleDateString()}
        </span>
      </div>
      {isThread && post.title && (
        <h3 className="font-medium">{post.title}</h3>
      )}
      <p className="text-sm text-muted-foreground whitespace-pre-wrap">{post.body}</p>
    </div>
  )
}
