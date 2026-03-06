import { createFileRoute } from '@tanstack/react-router'
import { Loader2 } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { SharedBookCard } from '@/components/social/SharedBookCard'
import { useReceivedShares, useSentShares, useMarkShareRead } from '@/queries/shares-queries'
import { requireAuth } from '@/lib/supabase/require-auth'

function SharesPage() {
  const { data: received = [], isLoading: receivedLoading } = useReceivedShares()
  const { data: sent = [], isLoading: sentLoading } = useSentShares()
  const markRead = useMarkShareRead()

  const handleOpen = (shareId: string, isRead: boolean) => {
    if (!isRead) markRead.mutate(shareId)
  }

  return (
    <div className="flex-1 p-6 space-y-6 max-w-2xl">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Shared Books</h1>
        <p className="text-muted-foreground">Books shared between you and your friends</p>
      </div>

      <Tabs defaultValue="received">
        <TabsList>
          <TabsTrigger value="received">Received ({received.length})</TabsTrigger>
          <TabsTrigger value="sent">Sent ({sent.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="received" className="space-y-3 mt-4">
          {receivedLoading ? (
            <div className="flex justify-center py-6">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : received.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              No books shared with you yet.
            </p>
          ) : (
            received.map((share) => (
              <div key={share.id} onClick={() => handleOpen(share.id, !!share.read_at)}>
                <SharedBookCard share={share} />
              </div>
            ))
          )}
        </TabsContent>

        <TabsContent value="sent" className="space-y-3 mt-4">
          {sentLoading ? (
            <div className="flex justify-center py-6">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : sent.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              You haven't shared any books yet.
            </p>
          ) : (
            sent.map((share) => (
              <SharedBookCard key={share.id} share={share} />
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}

export const Route = createFileRoute('/social/shares')({
  beforeLoad: requireAuth,
  component: SharesPage,
})
