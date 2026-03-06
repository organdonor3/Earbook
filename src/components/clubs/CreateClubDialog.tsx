import { useState } from 'react'
import { Plus } from 'lucide-react'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { useCreateClub } from '@/queries/clubs-queries'

export function CreateClubDialog() {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [isPublic, setIsPublic] = useState(true)
  const createClub = useCreateClub()

  const handleCreate = () => {
    if (!name.trim()) return
    createClub.mutate(
      { name: name.trim(), description: description.trim(), isPublic },
      {
        onSuccess: () => {
          setOpen(false)
          setName('')
          setDescription('')
          setIsPublic(true)
        },
      },
    )
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-4 w-4 mr-2" />
          Create Club
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Book Club</DialogTitle>
          <DialogDescription>Start a new book club and invite friends to join.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="club-name">Name</Label>
            <Input id="club-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Mystery Lovers" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="club-desc">Description</Label>
            <Textarea id="club-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What's this club about?" rows={3} />
          </div>
          <div className="flex items-center gap-2">
            <Checkbox id="club-public" checked={isPublic} onCheckedChange={(v) => setIsPublic(!!v)} />
            <Label htmlFor="club-public" className="text-sm">Public club (discoverable by others)</Label>
          </div>
        </div>
        <DialogFooter>
          <Button onClick={handleCreate} disabled={!name.trim() || createClub.isPending}>
            {createClub.isPending ? 'Creating...' : 'Create'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
