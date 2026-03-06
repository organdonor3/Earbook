import { useState } from 'react'
import { Radio } from 'lucide-react'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useCreateRoom } from '@/queries/rooms-queries'
import type { BookRef } from '@/types/social'

interface CreateRoomDialogProps {
  bookRef: BookRef
  clubId?: string
  trigger?: React.ReactNode
}

export function CreateRoomDialog({ bookRef, clubId, trigger }: CreateRoomDialogProps) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(`Reading: ${bookRef.title}`)
  const [maxParticipants, setMaxParticipants] = useState(10)
  const createRoom = useCreateRoom()

  const handleCreate = () => {
    if (!name.trim()) return
    createRoom.mutate(
      { name: name.trim(), bookRef, clubId, maxParticipants },
      {
        onSuccess: (room) => {
          setOpen(false)
          window.location.href = `/room/${room.id}`
        },
      },
    )
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button variant="outline" size="sm">
            <Radio className="h-4 w-4 mr-2" />
            Start Room
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Reading Room</DialogTitle>
          <DialogDescription>
            Start a live reading session for &quot;{bookRef.title}&quot;
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="room-name">Room Name</Label>
            <Input id="room-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="room-max">Max Participants</Label>
            <Input
              id="room-max"
              type="number"
              min={2}
              max={50}
              value={maxParticipants}
              onChange={(e) => setMaxParticipants(Number(e.target.value))}
            />
          </div>
        </div>
        <DialogFooter>
          <Button onClick={handleCreate} disabled={!name.trim() || createRoom.isPending}>
            {createRoom.isPending ? 'Creating...' : 'Create Room'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
