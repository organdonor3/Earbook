import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { Download, Loader2, Check, Trash2, Subtitles, LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useUIStore } from '@/stores/ui-store'
import { useTranscription, MODEL_OPTIONS } from '@/hooks/use-transcription'
import { useAuth } from '@/lib/supabase/auth-context'
import { UserAvatar } from '@/components/auth/UserAvatar'
import { AuthProviderButton } from '@/components/auth/AuthProviderButton'

function SettingsPage() {
  const theme = useUIStore((s) => s.theme)
  const setTheme = useUIStore((s) => s.setTheme)
  const subtitlesEnabled = useUIStore((s) => s.subtitlesEnabled)
  const setSubtitlesEnabled = useUIStore((s) => s.setSubtitlesEnabled)
  const { modelProgress, loadModel, dispose, isModelReady } = useTranscription()
  const [selectedModel, setSelectedModel] = useState<string>(MODEL_OPTIONS[0].id)
  const { user, profile, signInWithGoogle, signInWithMicrosoft, signOut } = useAuth()

  return (
    <div className="flex-1 p-6 space-y-6 max-w-2xl">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Configure your Earbooks experience
        </p>
      </div>

      {/* Account */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Account</CardTitle>
          <CardDescription>
            {user ? 'Manage your account' : 'Sign in to unlock social features'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {user && profile ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <UserAvatar
                  displayName={profile.display_name}
                  avatarUrl={profile.avatar_url}
                  size="lg"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-medium">{profile.display_name || 'Anonymous'}</p>
                  <p className="text-sm text-muted-foreground">{user.email}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Link to="/profile">
                  <Button variant="outline" size="sm">Edit Profile</Button>
                </Link>
                <Button variant="ghost" size="sm" onClick={signOut}>
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Create an account to share books with friends, join book clubs, and get personalized recommendations.
              </p>
              <AuthProviderButton provider="google" onClick={signInWithGoogle} />
              <AuthProviderButton provider="microsoft" onClick={signInWithMicrosoft} />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Theme */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Appearance</CardTitle>
          <CardDescription>Choose your preferred theme</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            {(['light', 'dark', 'system'] as const).map((t) => (
              <Button
                key={t}
                variant={theme === t ? 'default' : 'outline'}
                size="sm"
                onClick={() => setTheme(t)}
              >
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Subtitles */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Subtitles</CardTitle>
          <CardDescription>Show transcription subtitles during playback</CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            variant={subtitlesEnabled ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSubtitlesEnabled(!subtitlesEnabled)}
          >
            <Subtitles className="h-4 w-4" />
            {subtitlesEnabled ? 'Enabled' : 'Disabled'}
          </Button>
        </CardContent>
      </Card>

      {/* AI Transcription */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">AI Transcription</CardTitle>
          <CardDescription>
            Download a Whisper model to transcribe audiobooks locally in your browser.
            Models are cached after the first download.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Model selection */}
          <div className="space-y-2">
            {MODEL_OPTIONS.map((model) => (
              <button
                key={model.id}
                onClick={() => setSelectedModel(model.id)}
                className={`w-full flex items-center justify-between rounded-lg border p-3 text-left transition-colors ${
                  selectedModel === model.id
                    ? 'border-primary bg-primary/5'
                    : 'hover:bg-muted/50'
                }`}
              >
                <div>
                  <p className="text-sm font-medium">{model.name}</p>
                  <p className="text-xs text-muted-foreground">{model.description}</p>
                </div>
                <Badge variant="outline" className="text-xs">
                  ~{Math.round(model.sizeBytes / 1_000_000)}MB
                </Badge>
              </button>
            ))}
          </div>

          {/* Download / Status */}
          <div className="flex items-center gap-3">
            <Button
              onClick={() => loadModel(selectedModel)}
              disabled={modelProgress.status === 'loading-model' || modelProgress.status === 'transcribing'}
            >
              {modelProgress.status === 'loading-model' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isModelReady ? (
                <Check className="h-4 w-4" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              {isModelReady ? 'Model Ready' : 'Download Model'}
            </Button>

            {isModelReady && (
              <Button variant="ghost" size="sm" onClick={dispose}>
                <Trash2 className="h-4 w-4" />
                Unload
              </Button>
            )}
          </div>

          {/* Progress */}
          {modelProgress.status !== 'idle' && modelProgress.message && (
            <div className="text-sm text-muted-foreground">
              {modelProgress.message}
              {modelProgress.status === 'loading-model' && modelProgress.progress > 0 && (
                <span className="ml-1">({Math.round(modelProgress.progress)}%)</span>
              )}
            </div>
          )}

          {modelProgress.status === 'error' && (
            <p className="text-sm text-destructive">{modelProgress.message}</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export const Route = createFileRoute('/settings')({
  component: SettingsPage,
})
