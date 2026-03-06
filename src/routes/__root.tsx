import { createRootRoute, Outlet } from '@tanstack/react-router'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AppShell } from '@/components/layout/AppShell'
import { ErrorBoundary } from '@/components/common/ErrorBoundary'
import { SubtitleOverlay } from '@/components/player/SubtitleOverlay'
import { ReadAlongPanel } from '@/components/reader/ReadAlongPanel'
import { TransferOverlay } from '@/components/transfer/TransferOverlay'
import { useAudioEngine } from '@/hooks/use-audio-engine'
import { useTheme } from '@/hooks/use-theme'
import { usePlaybackPersist } from '@/hooks/use-playback-persist'
import { useKeyboardShortcuts } from '@/hooks/use-keyboard-shortcuts'
import { useMediaSession } from '@/hooks/use-media-session'
import { useSleepTimer } from '@/hooks/use-sleep-timer'
import { useActivityTracker } from '@/hooks/use-activity-tracker'
import { useNotificationsRealtime } from '@/hooks/use-notifications-realtime'
import '@/lib/sources/init'

function RootLayout() {
  useAudioEngine()
  useTheme()
  usePlaybackPersist()
  useKeyboardShortcuts()
  useMediaSession()
  useSleepTimer()
  useActivityTracker()
  useNotificationsRealtime()

  return (
    <TooltipProvider>
      <AppShell>
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </AppShell>
      <SubtitleOverlay />
      <ReadAlongPanel />
      <TransferOverlay />
    </TooltipProvider>
  )
}

export const Route = createRootRoute({
  component: RootLayout,
})
