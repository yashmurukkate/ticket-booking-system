import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ticketAPI } from '../../api'
import { useAuth } from '../../context/AuthContext'
import { StatusBadge, PriorityBadge } from '../../components/Badges'
import { PlusCircle, Ticket, Clock, CheckCircle2, XCircle, Loader2 } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="stat-card">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
        <Icon size={20} className="text-white" />
      </div>
      <div>
        <p className="text-2xl font-bold text-slate-100">{value ?? '—'}</p>
        <p className="text-sm text-slate-400">{label}</p>
      </div>
    </div>
  )
}

export default function CustomerDashboard() {
  const { user } = useAuth()

  const { data, isLoading } = useQuery({
    queryKey: ['my-tickets'],
    queryFn: () => ticketAPI.getAll({ limit: 50 }).then(r => r.data),
  })

  const tickets = data?.tickets || []

  const open       = tickets.filter(t => t.status === 'open').length
  const inProgress = tickets.filter(t => t.status === 'in-progress').length
  const resolved   = tickets.filter(t => t.status === 'resolved').length
  const closed     = tickets.filter(t => t.status === 'closed').length
  const recent     = [...tickets].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Welcome back, {user?.name?.split(' ')[0]} 👋</h1>
          <p className="text-slate-400 text-sm mt-1">Here's a summary of your support requests.</p>
        </div>
        <Link to="/customer/tickets/new" className="btn-primary flex items-center gap-2">
          <PlusCircle size={16} /> New Ticket
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Ticket}      label="Open"        value={open}       color="bg-sky-500" />
        <StatCard icon={Clock}       label="In Progress" value={inProgress}  color="bg-amber-500" />
        <StatCard icon={CheckCircle2} label="Resolved"   value={resolved}    color="bg-emerald-500" />
        <StatCard icon={XCircle}     label="Closed"      value={closed}      color="bg-slate-500" />
      </div>

      {/* Recent Tickets */}
      <div className="glass-card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700/50">
          <h2 className="font-semibold text-slate-200">Recent Tickets</h2>
          <Link to="/customer/tickets" className="text-sm text-brand-400 hover:text-brand-300">View all →</Link>
        </div>
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="animate-spin text-brand-500" size={32} />
          </div>
        ) : recent.length === 0 ? (
          <div className="text-center py-16">
            <Ticket size={40} className="mx-auto text-slate-700 mb-3" />
            <p className="text-slate-400 font-medium">No tickets yet</p>
            <p className="text-slate-500 text-sm mt-1">Create your first support request</p>
            <Link to="/customer/tickets/new" className="btn-primary inline-flex items-center gap-2 mt-4">
              <PlusCircle size={16} /> Create Ticket
            </Link>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700/50">
                <th className="text-left px-5 py-3 text-slate-500 font-medium">Subject</th>
                <th className="text-left px-5 py-3 text-slate-500 font-medium hidden sm:table-cell">Category</th>
                <th className="text-left px-5 py-3 text-slate-500 font-medium">Status</th>
                <th className="text-left px-5 py-3 text-slate-500 font-medium hidden md:table-cell">Priority</th>
                <th className="text-left px-5 py-3 text-slate-500 font-medium hidden lg:table-cell">Created</th>
              </tr>
            </thead>
            <tbody>
              {recent.map(t => (
                <tr key={t._id} className="table-row">
                  <td className="px-5 py-3">
                    <Link to={`/customer/tickets/${t._id}`}
                      className="text-slate-200 hover:text-brand-400 font-medium transition-colors line-clamp-1">
                      {t.subject}
                    </Link>
                  </td>
                  <td className="px-5 py-3 hidden sm:table-cell text-slate-400">{t.category}</td>
                  <td className="px-5 py-3"><StatusBadge status={t.status} /></td>
                  <td className="px-5 py-3 hidden md:table-cell"><PriorityBadge priority={t.priority} /></td>
                  <td className="px-5 py-3 hidden lg:table-cell text-slate-500">
                    {formatDistanceToNow(new Date(t.createdAt), { addSuffix: true })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
