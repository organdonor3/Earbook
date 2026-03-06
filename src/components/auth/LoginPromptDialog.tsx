import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { AuthProviderButton } from './AuthProviderButton'
import { useAuth } from '@/lib/supabase/auth-context'

interface LoginPromptDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  feature?: string
}

export function LoginPromptDialog({ open, onOpenChange, feature }: LoginPromptDialogProps) {
  const { signInWithGoogle, signInWithMicrosoft } = useAuth()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Sign in to continue</DialogTitle>
          <DialogDescription>
            {feature
              ? `You need an account to ${feature}. Sign in to unlock social features like sharing, book clubs, and more.`
              : 'Sign in to unlock social features like sharing books, joining book clubs, and listening together with friends.'}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 pt-2">
          <AuthProviderButton provider="google" onClick={signInWithGoogle} />
          <AuthProviderButton provider="microsoft" onClick={signInWithMicrosoft} />
        </div>
      </DialogContent>
    </Dialog>
  )
}
