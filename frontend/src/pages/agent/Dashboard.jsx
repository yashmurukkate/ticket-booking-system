import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ticketAPI } from '../../api'
import { useAuth } from '../../context/AuthContext'
import { StatusBadge, PriorityBadge } from '../../components/Badges'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell
} from 'recharts'
import { Ticket, Clock, CheckCircle2, AlertTriangle, TrendingUp, Loader2 } from 'lucide-react'
import { format } from 'date-fns'

const STATUS_COLORS = { open: '#38bdf8', 'in-progress': '#fbbf24', resolved: '#34d399', closed: '#64748b' }
const PRIORITY_COLORS = { low: '#64748b', medium: '#fbbf24', high: '#f87171' }

function StatCard({ icon: Icon, label, value, sub, color }) {
  return (
    <div className="stat-card">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
        <Icon size={20} className="text-white" />
      </div>
      <div>
        <p className="text-2xl font-bold text-slate-100">{value ?? '—'}</p>
        <p className="text-sm text-slate-400">{label}</p>
        {sub && <p className="text-xs text-slate-600 mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="glass-card px-3 py-2 text-xs">
      <p className="text-slate-400 mb-1">{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ color: p.fill }}>{p.name}: <span className="font-bold">{p.value}</span></p>
      ))}
    </div>
  )
}

export default function AgentDashboard() {
  const { user } = useAuth()

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['ticket-stats'],
    queryFn: () => ticketAPI.getStats().then(r => r.data),
    refetchInterval: 60_000,
  })

  const { data: recentData } = useQuery({
    queryKey: ['all-tickets', 'recent'],
    queryFn: () => ticketAPI.getAll({ limit: 6, page: 1 }).then(r => r.data),
  })

  const recent = recentData?.tickets || []

  const statusData = stats ? Object.entries(stats.statusCounts || {}).map(([name, value]) => ({ name, value })) : []
  const categoryData = stats ? Object.entries(stats.categoryCounts || {}).map(([name, value]) => ({ name, value })) : []
  const dailyData = stats?.daily || []

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-100">
          {user?.role === 'admin' ? 'Admin Overview' : 'Agent Dashboard'}
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          {user?.role === 'admin' ? 'Full system overview and analytics.' : `Welcome back, ${user?.name?.split(' ')[0]}. Here are your tickets.`}
        </p>
      </div>

      {/* Stats */}
      {statsLoading ? (
        <div className="flex items-center justify-center py-16"><Loader2 className="animate-spin text-brand-500" size={32} /></div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={Ticket}       label="Total Tickets"   value={stats?.total}                            color="bg-brand-600"    />
          <StatCard icon={AlertTriangle} label="Open"           value={stats?.statusCounts?.open || 0}          color="bg-sky-500"      />
          <StatCard icon={Clock}         label="In Progress"    value={stats?.statusCounts?.['in-progress'] || 0} color="bg-amber-500" />
          <StatCard icon={CheckCircle2}  label="Avg Resolution" value={`${stats?.avgResolutionHours || 0}h`}    color="bg-emerald-500"  sub="average time" />
        </div>
      )}

      {/* Charts Row */}
      {stats && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Daily Volume */}
          <div className="lg:col-span-2 glass-card p-5">
            <h2 className="font-semibold text-slate-200 mb-4">Ticket Volume (Last 7 Days)</h2>
            {dailyData.length === 0 ? (
              <div className="flex items-center justify-center h-40 text-slate-600 text-sm">No data yet</div>
            ) : (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={dailyData.map(d => ({ date: d._id.slice(5), count: d.count }))}>
                  <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                  <Bar dataKey="count" name="Tickets" radius={[6, 6, 0, 0]} fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Status breakdown */}
          <div className="glass-card p-5">
            <h2 className="font-semibold text-slate-200 mb-4">By Status</h2>
            <div className="space-y-3">
              {statusData.map(({ name, value }) => (
                <div key={name}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-400 capitalize">{name}</span>
                    <span className="text-slate-300 font-semibold">{value}</span>
                  </div>
                  <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all"
                      style={{
                        width: `${stats.total ? (value / stats.total) * 100 : 0}%`,
                        backgroundColor: STATUS_COLORS[name] || '#64748b'
                      }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Category Chart */}
      {categoryData.length > 0 && (
        <div className="glass-card p-5">
          <h2 className="font-semibold text-slate-200 mb-4">Tickets by Category</h2>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={categoryData} layout="vertical">
              <XAxis type="number" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" width={80} tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
              <Bar dataKey="value" name="Tickets" radius={[0, 6, 6, 0]} fill="#6366f1" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Recent Tickets */}
      <div className="glass-card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700/50">
          <h2 className="font-semibold text-slate-200">Recent Tickets</h2>
          <Link to={`/${user?.role}/tickets`} className="text-sm text-brand-400 hover:text-brand-300">View all →</Link>
        </div>
        {recent.length === 0 ? (
          <div className="text-center py-12 text-slate-500">No tickets yet</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700/50">
                <th className="text-left px-5 py-3 text-slate-500 font-medium">Subject</th>
                <th className="text-left px-5 py-3 text-slate-500 font-medium hidden sm:table-cell">Customer</th>
                <th className="text-left px-5 py-3 text-slate-500 font-medium">Status</th>
                <th className="text-left px-5 py-3 text-slate-500 font-medium hidden md:table-cell">Priority</th>
              </tr>
            </thead>
            <tbody>
              {recent.map(t => (
                <tr key={t._id} className="table-row">
                  <td className="px-5 py-3">
                    <Link to={`/${user?.role}/tickets/${t._id}`}
                      className="text-slate-200 hover:text-brand-400 font-medium transition-colors line-clamp-1">
                      {t.subject}
                    </Link>
                  </td>
                  <td className="px-5 py-3 hidden sm:table-cell text-slate-400">{t.customerName || '—'}</td>
                  <td className="px-5 py-3"><StatusBadge status={t.status} /></td>
                  <td className="px-5 py-3 hidden md:table-cell"><PriorityBadge priority={t.priority} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
