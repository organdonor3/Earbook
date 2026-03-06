import { Link, useRouterState } from '@tanstack/react-router'
import {
  Home, Search, Library, Settings, PanelLeftClose, PanelLeft, Headphones,
  Users, BookOpenCheck, Bell, LogIn,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { Separator } from '@/components/ui/separator'
import { useUIStore } from '@/stores/ui-store'
import { useAuth } from '@/lib/supabase/auth-context'
import { UserAvatar } from '@/components/auth/UserAvatar'
import { cn } from '@/lib/utils'

interface SidebarProps {
  collapsed: boolean
}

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

export function Sidebar({ collapsed }: SidebarProps) {
  const toggleSidebar = useUIStore((s) => s.toggleSidebar)
  const location = useRouterState({ select: (s) => s.location })
  const { user, profile } = useAuth()

  const renderNavItems = (items: typeof coreNavItems) =>
    items.map(({ to, label, icon: Icon }) => {
      const isActive = location.pathname === to ||
        (to !== '/' && location.pathname.startsWith(to))

      const link = (
        <Link
          key={to}
          to={to}
          className={cn(
            "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
            "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
            isActive
              ? "bg-sidebar-accent text-sidebar-accent-foreground"
              : "text-sidebar-foreground/70",
            collapsed && "justify-center px-2"
          )}
        >
          <Icon className="h-4 w-4 shrink-0" />
          {!collapsed && <span>{label}</span>}
        </Link>
      )

      if (collapsed) {
        return (
          <Tooltip key={to}>
            <TooltipTrigger asChild>{link}</TooltipTrigger>
            <TooltipContent side="right">{label}</TooltipContent>
          </Tooltip>
        )
      }

      return link
    })

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className={cn(
        "flex items-center h-14 px-3",
        collapsed ? "justify-center" : "justify-between"
      )}>
        {!collapsed && (
          <div className="flex items-center gap-2">
            <Headphones className="h-5 w-5 text-primary" />
            <span className="font-semibold text-sidebar-foreground">Earbooks</span>
          </div>
        )}
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-sidebar-foreground"
          onClick={toggleSidebar}
        >
          {collapsed ? <PanelLeft className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </Button>
      </div>

      <Separator />

      {/* Core Navigation */}
      <nav className="flex-1 p-2 space-y-1">
        {renderNavItems(coreNavItems)}

        {/* Social Navigation (authenticated only) */}
        {user && (
          <>
            <Separator className="my-2" />
            {renderNavItems(socialNavItems)}
          </>
        )}
      </nav>

      <Separator />

      {/* User Section */}
      <div className="p-2">
        {user && profile ? (
          <Link
            to="/profile"
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground text-sidebar-foreground/70",
              collapsed && "justify-center px-2"
            )}
          >
            <UserAvatar
              displayName={profile.display_name}
              avatarUrl={profile.avatar_url}
              size="sm"
            />
            {!collapsed && (
              <span className="truncate">{profile.display_name || 'Profile'}</span>
            )}
          </Link>
        ) : (
          <Link
            to="/login"
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground text-sidebar-foreground/70",
              collapsed && "justify-center px-2"
            )}
          >
            <LogIn className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Sign In</span>}
          </Link>
        )}
      </div>
    </div>
  )
}
