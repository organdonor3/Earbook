import { useState, useRef } from 'react'
import { Camera, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { UserAvatar } from '@/components/auth/UserAvatar'
import { useUploadAvatar } from '@/queries/profile-queries'

interface AvatarUploadProps {
  displayName: string
  currentAvatarUrl?: string | null
}

export function AvatarUpload({ displayName, currentAvatarUrl }: AvatarUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const uploadAvatar = useUploadAvatar()

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Show preview immediately
    const reader = new FileReader()
    reader.onload = () => setPreview(reader.result as string)
    reader.readAsDataURL(file)

    await uploadAvatar.mutateAsync(file)
    setPreview(null)
  }

  return (
    <div className="flex items-center gap-4">
      <div className="relative">
        <UserAvatar
          displayName={displayName}
          avatarUrl={preview ?? currentAvatarUrl}
          size="lg"
        />
        <Button
          variant="outline"
          size="icon"
          className="absolute -bottom-1 -right-1 h-6 w-6 rounded-full"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploadAvatar.isPending}
        >
          {uploadAvatar.isPending ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <Camera className="h-3 w-3" />
          )}
        </Button>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileSelect}
      />
    </div>
  )
}
