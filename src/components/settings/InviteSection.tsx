import { useState } from 'react'
import { Mail, Send, Clock, CheckCircle2 } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useMyInvites, useSendInvite } from '@/queries/invite-queries'
import { useAuth } from '@/lib/supabase/auth-context'

export function InviteSection() {
  const { profile } = useAuth()
  const { data: invites = [] } = useMyInvites()
  const sendInvite = useSendInvite()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const remaining = profile?.invites_remaining ?? 0

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return
    setError('')
    setSuccess('')

    try {
      await sendInvite.mutateAsync(email.trim())
      setSuccess(`Invite sent to ${email.trim()}`)
      setEmail('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send invite')
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base">Invite Friends</CardTitle>
            <CardDescription>
              Send invites to friends via email
            </CardDescription>
          </div>
          <Badge variant="outline">
            {remaining} remaining
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleSend} className="flex gap-2">
          <Input
            type="email"
            placeholder="friend@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="flex-1"
          />
          <Button
            type="submit"
            disabled={remaining <= 0 || sendInvite.isPending}
            size="sm"
          >
            <Send className="h-4 w-4 mr-1" />
            {sendInvite.isPending ? 'Sending...' : 'Send'}
          </Button>
        </form>

        {remaining <= 0 && (
          <p className="text-xs text-muted-foreground">No invites remaining.</p>
        )}

        {error && <p className="text-sm text-destructive">{error}</p>}
        {success && <p className="text-sm text-green-600">{success}</p>}

        {invites.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Sent Invites
            </p>
            <div className="space-y-1">
              {invites.map((invite) => (
                <div
                  key={invite.id}
                  className="flex items-center gap-2 text-sm py-1"
                >
                  <Mail className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="flex-1 truncate">{invite.email}</span>
                  {invite.status === 'accepted' ? (
                    <Badge variant="default" className="text-xs gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      Accepted
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="text-xs gap-1">
                      <Clock className="h-3 w-3" />
                      Pending
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
