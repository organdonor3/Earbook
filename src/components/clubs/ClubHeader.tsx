import { useState } from 'react'
import { Users, Copy, Check, Settings, LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { useAuth } from '@/lib/supabase/auth-context'
import { useLeaveClub } from '@/queries/clubs-queries'
import type { BookClub } from '@/types/social'

interface ClubHeaderProps {
  club: BookClub
  onOpenSettings?: () => void
}

export function ClubHeader({ club, onOpenSettings }: ClubHeaderProps) {
  const { user } = useAuth()
  const [copied, setCopied] = useState(false)
  const leaveClub = useLeaveClub()

  const isOwner = user?.id === club.owner_id

  const copyInviteCode = async () => {
    await navigator.clipboard.writeText(club.invite_code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleLeave = async () => {
    if (!confirm('Are you sure you want to leave this club?')) return
    await leaveClub.mutateAsync(club.id)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight truncate">
              {club.name}
            </h1>
            {club.is_public && (
              <Badge variant="secondary">Public</Badge>
            )}
          </div>
          {club.description && (
            <p className="text-muted-foreground">{club.description}</p>
          )}
          <div className="flex items-center gap-4 text-sm text-muted-foreground pt-1">
            <span className="flex items-center gap-1.5">
              <Users className="size-4" />
              {club.member_count ?? 0} {club.member_count === 1 ? 'member' : 'members'}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {isOwner && onOpenSettings && (
            <Button variant="outline" size="sm" onClick={onOpenSettings}>
              <Settings className="size-4" />
              Settings
            </Button>
          )}
          {!isOwner && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleLeave}
              disabled={leaveClub.isPending}
            >
              <LogOut className="size-4" />
              Leave
            </Button>
          )}
        </div>
      </div>

      {/* Invite code section */}
      <div className="flex items-center gap-2 text-sm">
        <span className="text-muted-foreground">Invite code:</span>
        <code className="bg-muted px-2 py-0.5 rounded text-xs font-mono">
          {club.invite_code}
        </code>
        <Button variant="ghost" size="icon-xs" onClick={copyInviteCode}>
          {copied ? (
            <Check className="size-3 text-green-500" />
          ) : (
            <Copy className="size-3" />
          )}
        </Button>
      </div>

      <Separator />
    </div>
  )
}
