import { UserAvatar } from '@/components/auth/UserAvatar'
import { Badge } from '@/components/ui/badge'
import type { ClubMember } from '@/types/social'

interface ClubMemberListProps {
  members: ClubMember[]
}

export function ClubMemberList({ members }: ClubMemberListProps) {
  return (
    <div className="space-y-2">
      {members.map((m) => (
        <div key={m.user_id} className="flex items-center gap-2">
          <UserAvatar
            displayName={m.profile?.display_name ?? ''}
            avatarUrl={m.profile?.avatar_url ?? null}
            size="sm"
          />
          <span className="text-sm flex-1">{m.profile?.display_name ?? 'Unknown'}</span>
          {m.role !== 'member' && (
            <Badge variant="secondary" className="text-[10px]">{m.role}</Badge>
          )}
        </div>
      ))}
    </div>
  )
}
