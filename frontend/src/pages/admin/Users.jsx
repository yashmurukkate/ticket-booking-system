import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { userAPI } from '../../api'
import { toast } from 'react-hot-toast'
import { Search, Loader2, Users, Shield, User, Headphones, Trash2, ToggleLeft, ToggleRight } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

const ROLE_COLORS = {
  admin:    { cls: 'bg-violet-500/15 text-violet-400 border-violet-500/30', icon: Shield },
  agent:    { cls: 'bg-brand-500/15 text-brand-400 border-brand-500/30',   icon: Headphones },
  customer: { cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30', icon: User },
}

function RoleBadge({ role }) {
  const cfg = ROLE_COLORS[role] || ROLE_COLORS.customer
  const Icon = cfg.icon
  return (
    <span className={`badge border ${cfg.cls}`}>
      <Icon size={11} /> {role.charAt(0).toUpperCase() + role.slice(1)}
    </span>
  )
}

export default function AdminUsers() {
  const qc = useQueryClient()
  const [search,   setSearch]   = useState('')
  const [roleFilter, setRole]   = useState('')
  const [page,     setPage]     = useState(1)
  const [confirm,  setConfirm]  = useState(null)

  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', search, roleFilter, page],
    queryFn: () => userAPI.getAll({ search, role: roleFilter, page, limit: 15 }).then(r => r.data),
    keepPreviousData: true,
  })

  const updateMut = useMutation({
    mutationFn: ({ id, payload }) => userAPI.update(id, payload),
    onSuccess: () => { qc.invalidateQueries(['admin-users']); toast.success('User updated') },
    onError: () => toast.error('Update failed'),
  })

  const deleteMut = useMutation({
    mutationFn: (id) => userAPI.remove(id),
    onSuccess: () => { qc.invalidateQueries(['admin-users']); toast.success('User deleted'); setConfirm(null) },
    onError: () => toast.error('Delete failed'),
  })

  const users = data?.users || []
  const pages = data?.pages  || 1

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-100">User Management</h1>
        <p className="text-slate-400 text-sm mt-1">{data?.total ?? 0} total users</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Customers', role: 'customer', icon: User,       color: 'bg-emerald-600' },
          { label: 'Agents',    role: 'agent',    icon: Headphones, color: 'bg-brand-600' },
          { label: 'Admins',    role: 'admin',    icon: Shield,     color: 'bg-violet-600' },
        ].map(r => {
          const count = users.filter(u => u.role === r.role).length
          return (
            <div key={r.label} className="stat-card">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${r.color}`}>
                <r.icon size={18} className="text-white" />
              </div>
              <div>
                <p className="text-xl font-bold text-slate-100">{data?.total ? '...' : 0}</p>
                <p className="text-sm text-slate-400">{r.label}</p>
              </div>
            </div>
          )
        })}
      </div>

      {/* Filters */}
      <div className="glass-card p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[180px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input className="input pl-8 py-2 text-sm" placeholder="Search users…"
            value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
        </div>
        <select className="select w-auto py-2 text-sm" value={roleFilter}
          onChange={e => { setRole(e.target.value); setPage(1) }}>
          <option value="">All Roles</option>
          <option value="customer">Customer</option>
          <option value="agent">Agent</option>
          <option value="admin">Admin</option>
        </select>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="animate-spin text-brand-500" size={32} />
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-20">
            <Users size={40} className="mx-auto text-slate-700 mb-3" />
            <p className="text-slate-400">No users found</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700/50">
                <th className="text-left px-5 py-3 text-slate-500 font-medium">User</th>
                <th className="text-left px-5 py-3 text-slate-500 font-medium">Role</th>
                <th className="text-left px-5 py-3 text-slate-500 font-medium hidden md:table-cell">Status</th>
                <th className="text-left px-5 py-3 text-slate-500 font-medium hidden lg:table-cell">Joined</th>
                <th className="text-right px-5 py-3 text-slate-500 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u._id} className="table-row">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-500 to-violet-600 flex items-center justify-center text-xs font-bold text-white shrink-0">
                        {u.name?.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-slate-200 font-medium">{u.name}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3"><RoleBadge role={u.role} /></td>
                  <td className="px-5 py-3 hidden md:table-cell">
                    <span className={`badge border ${u.isActive ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' : 'bg-red-500/10 text-red-400 border-red-500/30'}`}>
                      <span className="w-1.5 h-1.5 rounded-full bg-current" />
                      {u.isActive ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td className="px-5 py-3 hidden lg:table-cell text-slate-500 text-xs">
                    {formatDistanceToNow(new Date(u.createdAt), { addSuffix: true })}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => updateMut.mutate({ id: u._id, payload: { isActive: !u.isActive } })}
                        className="text-slate-500 hover:text-slate-300 transition-colors"
                        title={u.isActive ? 'Disable user' : 'Enable user'}
                      >
                        {u.isActive ? <ToggleRight size={18} className="text-emerald-400" /> : <ToggleLeft size={18} />}
                      </button>
                      <select className="select w-auto py-1 text-xs"
                        value={u.role}
                        onChange={e => updateMut.mutate({ id: u._id, payload: { role: e.target.value } })}>
                        <option value="customer">Customer</option>
                        <option value="agent">Agent</option>
                        <option value="admin">Admin</option>
                      </select>
                      <button
                        onClick={() => setConfirm(u._id)}
                        className="text-slate-600 hover:text-red-400 transition-colors"
                        title="Delete user"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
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

      {/* Delete confirmation modal */}
      {confirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="glass-card p-6 w-full max-w-sm animate-fade-in">
            <h2 className="text-lg font-bold text-slate-100 mb-2">Delete User?</h2>
            <p className="text-slate-400 text-sm mb-5">This action cannot be undone.</p>
            <div className="flex gap-3">
              <button className="btn-danger flex-1" onClick={() => deleteMut.mutate(confirm)} disabled={deleteMut.isPending}>
                {deleteMut.isPending ? <Loader2 size={16} className="animate-spin mx-auto" /> : 'Delete'}
              </button>
              <button className="btn-secondary flex-1" onClick={() => setConfirm(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
