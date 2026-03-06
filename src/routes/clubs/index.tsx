import { createFileRoute } from '@tanstack/react-router'
import { Users } from 'lucide-react'
import { ClubCard } from '@/components/clubs/ClubCard'
import { CreateClubDialog } from '@/components/clubs/CreateClubDialog'
import { JoinByCodeDialog } from '@/components/clubs/JoinByCodeDialog'
import { useMyClubs } from '@/queries/clubs-queries'
import { requireAuth } from '@/lib/supabase/require-auth'

function ClubsPage() {
  const { data: clubs = [], isLoading } = useMyClubs()

  return (
    <div className="flex-1 p-6 space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Book Clubs</h1>
          <p className="text-muted-foreground">Create or join clubs to read together</p>
        </div>
        <div className="flex gap-2">
          <JoinByCodeDialog />
          <CreateClubDialog />
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground text-center py-8">Loading...</p>
      ) : clubs.length === 0 ? (
        <div className="text-center py-12 space-y-2">
          <Users className="h-10 w-10 mx-auto text-muted-foreground" />
          <p className="text-sm text-muted-foreground">You're not in any clubs yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {clubs.map((club) => (
            <ClubCard key={club.id} club={club} />
          ))}
        </div>
      )}
    </div>
  )
}

export const Route = createFileRoute('/clubs/')({
  beforeLoad: requireAuth,
  component: ClubsPage,
})
