import { useState } from 'react'
import { Loader2, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface DiscussionComposerProps {
  /** When true, shows title input for new threads. When false, reply-only mode. */
  isThread?: boolean
  isPending?: boolean
  onSubmit: (data: { title?: string; body: string }) => void
}

export function DiscussionComposer({
  isThread = false,
  isPending = false,
  onSubmit,
}: DiscussionComposerProps) {
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!body.trim()) return
    if (isThread && !title.trim()) return

    onSubmit({
      title: isThread ? title.trim() : undefined,
      body: body.trim(),
    })

    setTitle('')
    setBody('')
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {isThread && (
        <Input
          placeholder="Thread title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      )}
      <textarea
        placeholder={isThread ? 'What do you want to discuss?' : 'Write a reply...'}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        className="border-input bg-transparent placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 flex min-h-[80px] w-full rounded-md border px-3 py-2 text-sm shadow-xs focus-visible:ring-[3px] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
        rows={isThread ? 4 : 2}
        required
      />
      <div className="flex justify-end">
        <Button
          type="submit"
          size="sm"
          disabled={isPending || !body.trim() || (isThread && !title.trim())}
        >
          {isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Send className="size-4" />
          )}
          {isThread ? 'Post Thread' : 'Reply'}
        </Button>
      </div>
    </form>
  )
}
