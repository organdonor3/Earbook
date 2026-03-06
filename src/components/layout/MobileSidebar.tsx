import { Link, useRouterState } from '@tanstack/react-router'
import {
  Home, Search, Library, Settings, Menu, Headphones,
  Users, BookOpenCheck, Bell, LogIn,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Separator } from '@/components/ui/separator'
import { useAuth } from '@/lib/supabase/auth-context'
import { UserAvatar } from '@/components/auth/UserAvatar'
import { cn } from '@/lib/utils'
import { useState } from 'react'

const coreNavItems = [
  { to: '/' as const, label: 'Home', icon: Home },
  { to: '/search' as const, label: 'Search', icon: Search },
  { to: '/library' as const, label: 'Library', icon: Library },
  { to: '/settings' as const, label: 'Settings', icon: Settings },
]

const socialNavItems = [
  { to: '/social/friends' as const, label: 'Friends', icon: Users },
  { to: '/clubs' as const, label: 'Book Clubs', icon: BookOpenCheck },
  { to: '/notifications' as const, label: 'Notifications', icon: Bell },
]

export function MobileSidebar() {
  const [open, setOpen] = useState(false)
  const location = useRouterState({ select: (s) => s.location })
  const { user, profile } = useAuth()

  const renderNavItems = (items: typeof coreNavItems) =>
    items.map(({ to, label, icon: Icon }) => {
      const isActive = location.pathname === to ||
        (to !== '/' && location.pathname.startsWith(to))

      return (
        <Link
          key={to}
          to={to}
          onClick={() => setOpen(false)}
          className={cn(
            "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
            "hover:bg-accent hover:text-accent-foreground",
            isActive
              ? "bg-accent text-accent-foreground"
              : "text-foreground/70"
          )}
        >
          <Icon className="h-4 w-4" />
          <span>{label}</span>
        </Link>
      )
    })

  return (
    <div className="md:hidden fixed top-0 left-0 right-0 z-50 flex items-center h-14 px-4 border-b bg-background">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <Menu className="h-4 w-4" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-64 p-0">
          <SheetHeader className="px-4 py-3">
            <SheetTitle className="flex items-center gap-2">
              <Headphones className="h-5 w-5" />
              Earbooks
            </SheetTitle>
          </SheetHeader>
          <Separator />
          <nav className="flex-1 p-2 space-y-1">
            {renderNavItems(coreNavItems)}

            {user && (
              <>
                <Separator className="my-2" />
                {renderNavItems(socialNavItems)}
              </>
            )}
          </nav>

          <Separator />

          {/* User section */}
          <div className="p-2">
            {user && profile ? (
              <Link
                to="/profile"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent"
              >
                <UserAvatar
                  displayName={profile.display_name}
                  avatarUrl={profile.avatar_url}
                  size="sm"
                />
                <span className="truncate">{profile.display_name || 'Profile'}</span>
              </Link>
            ) : (
              <Link
                to="/login"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent text-foreground/70"
              >
                <LogIn className="h-4 w-4" />
                <span>Sign In</span>
              </Link>
            )}
          </div>
        </SheetContent>
      </Sheet>

      <div className="flex items-center gap-2 ml-3">
        <Headphones className="h-4 w-4 text-primary" />
        <span className="font-semibold text-sm">Earbooks</span>
      </div>
    </div>
  )
}
