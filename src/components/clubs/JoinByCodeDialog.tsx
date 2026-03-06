import { useState } from 'react'
import { TicketCheck } from 'lucide-react'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useJoinClubByCode } from '@/queries/clubs-queries'

export function JoinByCodeDialog() {
  const [open, setOpen] = useState(false)
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const joinClub = useJoinClubByCode()

  const handleJoin = () => {
    if (!code.trim()) return
    setError('')
    joinClub.mutate(code.trim(), {
      onSuccess: () => {
        setOpen(false)
        setCode('')
      },
      onError: (err) => {
        setError(err instanceof Error ? err.message : 'Failed to join')
      },
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <TicketCheck className="h-4 w-4 mr-2" />
          Join by Code
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Join Book Club</DialogTitle>
          <DialogDescription>Enter the invite code shared with you.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2 py-2">
          <Label htmlFor="invite-code">Invite Code</Label>
          <Input
            id="invite-code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="e.g. ABC123"
            className="uppercase tracking-widest text-center font-mono"
          />
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
        <DialogFooter>
          <Button onClick={handleJoin} disabled={!code.trim() || joinClub.isPending}>
            {joinClub.isPending ? 'Joining...' : 'Join'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
