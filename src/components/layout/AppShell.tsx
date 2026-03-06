import type { ReactNode } from 'react'
import { Sidebar } from './Sidebar'
import { MobileSidebar } from './MobileSidebar'
import { PlayerBar } from './PlayerBar'
import { useUIStore } from '@/stores/ui-store'
import { usePlayerStore } from '@/stores/player-store'
import { cn } from '@/lib/utils'

interface AppShellProps {
  children: ReactNode
}

export function AppShell({ children }: AppShellProps) {
  const sidebarOpen = useUIStore((s) => s.sidebarOpen)
  const currentBook = usePlayerStore((s) => s.currentBook)

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Desktop sidebar */}
      <div className={cn(
        "hidden md:flex flex-col border-r bg-sidebar-background transition-all duration-300",
        sidebarOpen ? "w-64" : "w-16"
      )}>
        <Sidebar collapsed={!sidebarOpen} />
      </div>

      {/* Mobile sidebar */}
      <MobileSidebar />

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-h-0">
        <main className={cn(
          "flex-1 overflow-y-auto",
          currentBook && "pb-20"
        )}>
          {children}
        </main>

        {/* Bottom player bar - only shown when a book is loaded */}
        {currentBook && <PlayerBar />}
      </div>
    </div>
  )
}
