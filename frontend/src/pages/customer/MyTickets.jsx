import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ticketAPI } from '../../api'
import { StatusBadge, PriorityBadge, CategoryBadge } from '../../components/Badges'
import { PlusCircle, Search, Ticket, Loader2, Filter } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

const STATUSES   = ['', 'open', 'in-progress', 'resolved', 'closed']
const PRIORITIES = ['', 'low', 'medium', 'high']

export default function MyTickets() {
  const [search,   setSearch]   = useState('')
  const [status,   setStatus]   = useState('')
  const [priority, setPriority] = useState('')
  const [page,     setPage]     = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ['my-tickets', search, status, priority, page],
    queryFn: () => ticketAPI.getAll({ search, status, priority, page, limit: 10 }).then(r => r.data),
    keepPreviousData: true,
  })

  const tickets = data?.tickets || []
  const pages   = data?.pages   || 1

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">My Tickets</h1>
          <p className="text-slate-400 text-sm mt-1">{data?.total ?? 0} total tickets</p>
        </div>
        <Link to="/customer/tickets/new" className="btn-primary flex items-center gap-2">
          <PlusCircle size={16} /> New Ticket
        </Link>
      </div>

      {/* Filters */}
      <div className="glass-card p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[180px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input className="input pl-8 py-2 text-sm" placeholder="Search tickets..."
            value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
        </div>
        <select className="select w-auto py-2 text-sm" value={status}
          onChange={e => { setStatus(e.target.value); setPage(1) }}>
          <option value="">All Statuses</option>
          {STATUSES.filter(Boolean).map(s => (
            <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
          ))}
        </select>
        <select className="select w-auto py-2 text-sm" value={priority}
          onChange={e => { setPriority(e.target.value); setPage(1) }}>
          <option value="">All Priorities</option>
          {PRIORITIES.filter(Boolean).map(p => (
            <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
          ))}
        </select>
        {(search || status || priority) && (
          <button className="btn-secondary text-sm py-2" onClick={() => { setSearch(''); setStatus(''); setPriority(''); setPage(1) }}>
            Clear
          </button>
        )}
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="animate-spin text-brand-500" size={32} />
          </div>
        ) : tickets.length === 0 ? (
          <div className="text-center py-20">
            <Ticket size={40} className="mx-auto text-slate-700 mb-3" />
            <p className="text-slate-400 font-medium">No tickets found</p>
            <p className="text-slate-500 text-sm mt-1">Try adjusting your filters or create a new ticket</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700/50">
                <th className="text-left px-5 py-3 text-slate-500 font-medium">Subject</th>
                <th className="text-left px-5 py-3 text-slate-500 font-medium hidden sm:table-cell">Category</th>
                <th className="text-left px-5 py-3 text-slate-500 font-medium">Status</th>
                <th className="text-left px-5 py-3 text-slate-500 font-medium hidden md:table-cell">Priority</th>
                <th className="text-left px-5 py-3 text-slate-500 font-medium hidden lg:table-cell">Submitted</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map(t => (
                <tr key={t._id} className="table-row">
                  <td className="px-5 py-3">
                    <Link to={`/customer/tickets/${t._id}`}
                      className="text-slate-200 hover:text-brand-400 font-medium transition-colors line-clamp-1 block">
                      {t.subject}
                    </Link>
                    <span className="text-xs text-slate-600 font-mono">#{t._id.slice(-6)}</span>
                  </td>
                  <td className="px-5 py-3 hidden sm:table-cell"><CategoryBadge category={t.category} /></td>
                  <td className="px-5 py-3"><StatusBadge status={t.status} /></td>
                  <td className="px-5 py-3 hidden md:table-cell"><PriorityBadge priority={t.priority} /></td>
                  <td className="px-5 py-3 hidden lg:table-cell text-slate-500 text-xs">
                    {formatDistanceToNow(new Date(t.createdAt), { addSuffix: true })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {/* Pagination */}
        {pages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-slate-700/50">
            <span className="text-xs text-slate-500">Page {page} of {pages}</span>
            <div className="flex gap-2">
              <button className="btn-secondary text-xs py-1.5 px-3" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Prev</button>
              <button className="btn-secondary text-xs py-1.5 px-3" disabled={page >= pages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
