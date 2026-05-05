const STATUS_MAP = {
  'open':        { label: 'Open',        cls: 'bg-sky-500/15 text-sky-400 border-sky-500/30'     },
  'in-progress': { label: 'In Progress', cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
  'resolved':    { label: 'Resolved',    cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
  'closed':      { label: 'Closed',      cls: 'bg-slate-500/15 text-slate-400 border-slate-500/30' },
}

const PRIORITY_MAP = {
  'low':    { label: 'Low',    cls: 'bg-slate-500/15 text-slate-400 border-slate-500/30' },
  'medium': { label: 'Medium', cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
  'high':   { label: 'High',   cls: 'bg-red-500/15 text-red-400 border-red-500/30'       },
}

const CATEGORY_MAP = {
  'Technical': { label: 'Technical', cls: 'bg-purple-500/15 text-purple-400 border-purple-500/30' },
  'Billing':   { label: 'Billing',   cls: 'bg-green-500/15 text-green-400 border-green-500/30'    },
  'General':   { label: 'General',   cls: 'bg-blue-500/15 text-blue-400 border-blue-500/30'       },
  'Sales':     { label: 'Sales',     cls: 'bg-pink-500/15 text-pink-400 border-pink-500/30'       },
  'Other':     { label: 'Other',     cls: 'bg-slate-500/15 text-slate-400 border-slate-500/30'    },
}

export function StatusBadge({ status }) {
  const s = STATUS_MAP[status] || { label: status, cls: 'bg-slate-500/15 text-slate-400 border-slate-500/30' }
  return (
    <span className={`badge border ${s.cls}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {s.label}
    </span>
  )
}

export function PriorityBadge({ priority }) {
  const p = PRIORITY_MAP[priority] || { label: priority, cls: 'bg-slate-500/15 text-slate-400 border-slate-500/30' }
  return <span className={`badge border ${p.cls}`}>{p.label}</span>
}

export function CategoryBadge({ category }) {
  const c = CATEGORY_MAP[category] || { label: category, cls: 'bg-slate-500/15 text-slate-400 border-slate-500/30' }
  return <span className={`badge border ${c.cls}`}>{c.label}</span>
}
