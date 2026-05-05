import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  LayoutDashboard, Ticket, Users, PlusCircle, LogOut,
  HeadphonesIcon, Settings, BarChart3, Bell
} from 'lucide-react'

const navConfig = {
  customer: [
    { label: 'Dashboard',     to: '/customer',             icon: LayoutDashboard },
    { label: 'My Tickets',    to: '/customer/tickets',     icon: Ticket },
    { label: 'New Ticket',    to: '/customer/tickets/new', icon: PlusCircle },
  ],
  agent: [
    { label: 'Dashboard',     to: '/agent',                icon: LayoutDashboard },
    { label: 'All Tickets',   to: '/agent/tickets',        icon: Ticket },
  ],
  admin: [
    { label: 'Dashboard',     to: '/admin',                icon: LayoutDashboard },
    { label: 'All Tickets',   to: '/admin/tickets',        icon: Ticket },
    { label: 'Users',         to: '/admin/users',          icon: Users },
  ],
}

const roleColors = {
  customer: 'text-emerald-400',
  agent:    'text-brand-400',
  admin:    'text-violet-400',
}

const roleLabels = {
  customer: 'Customer',
  agent:    'Support Agent',
  admin:    'Administrator',
}

export default function Sidebar({ role }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const links = navConfig[role] || []

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const initials = user?.name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || '?'

  return (
    <aside className="w-64 shrink-0 glass border-r border-slate-700/50 flex flex-col">
      {/* Logo */}
      <div className="p-5 border-b border-slate-700/50">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 flex items-center justify-center shadow-lg shadow-brand-900/50">
            <HeadphonesIcon size={18} className="text-white" />
          </div>
          <div>
            <h1 className="font-bold text-slate-100 text-sm leading-tight">SupportDesk</h1>
            <p className="text-xs text-slate-500">Ticketing System</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto scrollbar-hidden">
        <p className="text-xs font-semibold text-slate-600 uppercase tracking-wider px-3 mb-2 mt-1">Menu</p>
        {links.map(({ label, to, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/customer' || to === '/agent' || to === '/admin'}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? 'active' : ''}`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* User Info */}
      <div className="p-3 border-t border-slate-700/50">
        <div className="flex items-center gap-3 px-3 py-2 rounded-xl mb-1">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-500 to-violet-600 flex items-center justify-center text-xs font-bold text-white shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-200 truncate">{user?.name}</p>
            <p className={`text-xs font-medium ${roleColors[role]}`}>{roleLabels[role]}</p>
          </div>
        </div>
        <button onClick={handleLogout} className="sidebar-link w-full text-red-400 hover:text-red-300 hover:bg-red-500/10">
          <LogOut size={16} />
          Sign Out
        </button>
      </div>
    </aside>
  )
}
