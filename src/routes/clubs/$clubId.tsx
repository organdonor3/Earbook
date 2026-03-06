import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { BookOpen, Copy, MessageSquare, Users, LogOut } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { ClubMemberList } from '@/components/clubs/ClubMemberList'
import { DiscussionThread } from '@/components/clubs/DiscussionThread'
import { UserAvatar } from '@/components/auth/UserAvatar'
import { useClubDetail, useClubMembers, useLeaveClub } from '@/queries/clubs-queries'
import { useClubDiscussions, useCreateThread } from '@/queries/discussions-queries'
import { useAuth } from '@/lib/supabase/auth-context'
import { requireAuth } from '@/lib/supabase/require-auth'

function ClubDetailPage() {
  const { clubId } = Route.useParams()
  const { user } = useAuth()
  const { data: club, isLoading } = useClubDetail(clubId)
  const { data: members = [] } = useClubMembers(clubId)
  const { data: discussions = [] } = useClubDiscussions(clubId)
  const createThread = useCreateThread()
  const leaveClub = useLeaveClub()

  const [selectedThread, setSelectedThread] = useState<string | null>(null)
  const [newTitle, setNewTitle] = useState('')
  const [newBody, setNewBody] = useState('')
  const [showNewThread, setShowNewThread] = useState(false)

  const isOwner = club?.owner_id === user?.id

  const handleCreateThread = () => {
    if (!newTitle.trim() || !newBody.trim()) return
    createThread.mutate(
      { clubId, title: newTitle.trim(), body: newBody.trim() },
      {
        onSuccess: () => {
          setNewTitle('')
          setNewBody('')
          setShowNewThread(false)
        },
      },
    )
  }

  if (isLoading) return <p className="p-6 text-muted-foreground">Loading...</p>
  if (!club) return <p className="p-6 text-muted-foreground">Club not found</p>

  return (
    <div className="flex-1 p-6 space-y-6 max-w-3xl">
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">{club.name}</h1>
          {club.description && <p className="text-muted-foreground">{club.description}</p>}
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigator.clipboard.writeText(club.invite_code)}
          >
            <Copy className="h-3 w-3 mr-1" />
            {club.invite_code}
          </Button>
          {!isOwner && (
            <Button variant="outline" size="sm" onClick={() => leaveClub.mutate(clubId)}>
              <LogOut className="h-3 w-3 mr-1" />
              Leave
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <BookOpen className="h-4 w-4" />
            Current Book
          </CardTitle>
        </CardHeader>
        <CardContent>
          {club.current_book_ref ? (
            <div className="flex items-center gap-3">
              {club.current_book_ref.coverUrl ? (
                <img src={club.current_book_ref.coverUrl} alt="" className="h-12 w-8 rounded object-cover" />
              ) : (
                <div className="h-12 w-8 rounded bg-muted flex items-center justify-center">
                  <BookOpen className="h-4 w-4 text-muted-foreground" />
                </div>
              )}
              <div>
                <p className="text-sm font-medium">{club.current_book_ref.title}</p>
                <p className="text-xs text-muted-foreground">
                  {club.current_book_ref.authors.map((a) => `${a.firstName} ${a.lastName}`.trim()).join(', ')}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No book selected yet</p>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-[1fr_250px]">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                Discussions
              </CardTitle>
              <Button size="sm" variant="outline" onClick={() => setShowNewThread(!showNewThread)}>
                New Thread
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {showNewThread && (
              <div className="space-y-2 p-3 rounded-md border">
                <Input
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Thread title"
                />
                <Textarea
                  value={newBody}
                  onChange={(e) => setNewBody(e.target.value)}
                  placeholder="What's on your mind?"
                  rows={3}
                />
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setShowNewThread(false)}>Cancel</Button>
                  <Button size="sm" onClick={handleCreateThread} disabled={createThread.isPending}>Post</Button>
                </div>
              </div>
            )}

            {selectedThread ? (
              <div>
                <Button variant="ghost" size="sm" onClick={() => setSelectedThread(null)} className="mb-2">
                  Back to threads
                </Button>
                <DiscussionThread threadId={selectedThread} clubId={clubId} />
              </div>
            ) : discussions.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No discussions yet. Start one!</p>
            ) : (
              discussions.map((d) => (
                <div
                  key={d.id}
                  className="p-3 rounded-md border cursor-pointer hover:bg-accent transition-colors"
                  onClick={() => setSelectedThread(d.id)}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <UserAvatar
                      displayName={d.author?.display_name ?? ''}
                      avatarUrl={d.author?.avatar_url ?? null}
                      size="sm"
                    />
                    <span className="text-xs text-muted-foreground">{d.author?.display_name}</span>
                  </div>
                  <p className="text-sm font-medium">{d.title}</p>
                  <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{d.body}</p>
                  {(d.reply_count ?? 0) > 0 && (
                    <Badge variant="secondary" className="text-[10px] mt-1">
                      {d.reply_count} {d.reply_count === 1 ? 'reply' : 'replies'}
                    </Badge>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="h-4 w-4" />
              Members ({members.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ClubMemberList members={members} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export const Route = createFileRoute('/clubs/$clubId')({
  beforeLoad: requireAuth,
  component: ClubDetailPage,
})
