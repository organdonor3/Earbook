import { useEffect, useState } from 'react'
import { useRoomStore } from '@/stores/room-store'
import { Wifi, WifiOff, RefreshCw } from 'lucide-react'
import { cn } from '@/lib/utils'

interface RoomSyncIndicatorProps {
  isConnected: boolean
}

type SyncStatus = 'in-sync' | 'syncing' | 'disconnected'

export function RoomSyncIndicator({ isConnected }: RoomSyncIndicatorProps) {
  const lastSyncTimestamp = useRoomStore((s) => s.lastSyncTimestamp)
  const [status, setStatus] = useState<SyncStatus>('disconnected')

  useEffect(() => {
    if (!isConnected) {
      setStatus('disconnected')
      return
    }

    function checkSync() {
      const age = Date.now() - lastSyncTimestamp
      if (lastSyncTimestamp === 0) {
        // No sync received yet but connected
        setStatus('syncing')
      } else if (age < 10_000) {
        setStatus('in-sync')
      } else {
        setStatus('syncing')
      }
    }

    checkSync()
    const interval = setInterval(checkSync, 3000)
    return () => clearInterval(interval)
  }, [isConnected, lastSyncTimestamp])

  const config = {
    'in-sync': {
      icon: Wifi,
      label: 'In Sync',
      className: 'text-green-600 dark:text-green-400',
      bgClassName: 'bg-green-100 dark:bg-green-900/30',
    },
    syncing: {
      icon: RefreshCw,
      label: 'Syncing...',
      className: 'text-yellow-600 dark:text-yellow-400',
      bgClassName: 'bg-yellow-100 dark:bg-yellow-900/30',
    },
    disconnected: {
      icon: WifiOff,
      label: 'Disconnected',
      className: 'text-red-600 dark:text-red-400',
      bgClassName: 'bg-red-100 dark:bg-red-900/30',
    },
  }[status]

  const Icon = config.icon

  return (
    <div
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium',
        config.bgClassName,
        config.className,
      )}
    >
      <Icon className={cn('h-3 w-3', status === 'syncing' && 'animate-spin')} />
      <span>{config.label}</span>
    </div>
  )
}
