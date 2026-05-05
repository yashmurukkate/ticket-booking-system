import { useState } from 'react'
import { Bell, Search, X } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { notificationAPI } from '../api'
import { formatDistanceToNow } from 'date-fns'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { user } = useAuth()
  const [notifOpen, setNotifOpen] = useState(false)
  const qc = useQueryClient()

  const { data } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationAPI.getAll({ limit: 10 }).then(r => r.data),
    refetchInterval: 30_000,
  })

  const markAllMut = useMutation({
    mutationFn: () => notificationAPI.markAllRead(),
    onSuccess: () => qc.invalidateQueries(['notifications']),
  })

  const markOneMut = useMutation({
    mutationFn: (id) => notificationAPI.markRead(id),
    onSuccess: () => qc.invalidateQueries(['notifications']),
  })

  const unreadCount = data?.unreadCount || 0
  const notifications = data?.notifications || []

  return (
    <header className="h-16 glass border-b border-slate-700/50 flex items-center px-6 gap-4 relative z-40">
      {/* Search bar */}
      <div className="flex-1 max-w-sm relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
        <input
          className="input pl-9 py-2 text-sm h-9"
          placeholder="Search tickets..."
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              const role = user?.role
              const base = role === 'customer' ? '/customer' : role === 'agent' ? '/agent' : '/admin'
              window.location.href = `${base}/tickets?search=${e.target.value}`
            }
          }}
        />
      </div>

      <div className="flex items-center gap-2 ml-auto">
        {/* Notification Bell */}
        <div className="relative">
          <button
            id="notif-btn"
            onClick={() => setNotifOpen(o => !o)}
            className="relative w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-800 transition-colors text-slate-400 hover:text-slate-100"
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-slate-950" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-12 w-80 glass-card overflow-hidden z-50 animate-fade-in">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700/50">
                <span className="font-semibold text-slate-200">Notifications</span>
                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button
                      onClick={() => markAllMut.mutate()}
                      className="text-xs text-brand-400 hover:text-brand-300"
                    >
                      Mark all read
                    </button>
                  )}
                  <button onClick={() => setNotifOpen(false)} className="text-slate-500 hover:text-slate-300">
                    <X size={14} />
                  </button>
                </div>
              </div>
              <div className="max-h-72 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="text-center text-slate-500 text-sm py-8">No notifications</p>
                ) : notifications.map(n => (
                  <div
                    key={n._id}
                    onClick={() => !n.read && markOneMut.mutate(n._id)}
                    className={`px-4 py-3 border-b border-slate-800/50 cursor-pointer hover:bg-slate-800/40 transition-colors ${!n.read ? 'bg-brand-900/10' : ''}`}
                  >
                    <div className="flex items-start gap-2">
                      {!n.read && <span className="w-2 h-2 rounded-full bg-brand-500 mt-1.5 shrink-0" />}
                      <div className={!n.read ? '' : 'ml-4'}>
                        <p className="text-sm font-medium text-slate-200">{n.title}</p>
                        <p className="text-xs text-slate-400 mt-0.5">{n.message}</p>
                        <p className="text-xs text-slate-600 mt-1">
                          {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
