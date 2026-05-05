import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ticketAPI, userAPI } from '../api'
import { useAuth } from '../context/AuthContext'
import { StatusBadge, PriorityBadge, CategoryBadge } from '../components/Badges'
import { toast } from 'react-hot-toast'
import { ArrowLeft, Send, Loader2, User, Bot, Paperclip, Clock } from 'lucide-react'
import { format, formatDistanceToNow } from 'date-fns'

const STATUSES = ['open', 'in-progress', 'resolved', 'closed']

function CommentBubble({ comment }) {
  const isAgent = comment.authorRole !== 'customer'
  return (
    <div className={`flex gap-3 ${isAgent ? 'flex-row-reverse' : ''}`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
        isAgent ? 'bg-brand-600/30 text-brand-300' : 'bg-slate-700 text-slate-300'
      }`}>
        {comment.authorName?.charAt(0).toUpperCase()}
      </div>
      <div className={`max-w-[75%] ${isAgent ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">{comment.authorName}</span>
          {isAgent && (
            <span className="text-xs px-1.5 py-0.5 rounded bg-brand-900/40 text-brand-400 font-medium">Agent</span>
          )}
        </div>
        <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
          isAgent
            ? 'bg-brand-600/20 text-slate-200 border border-brand-600/20 rounded-tr-sm'
            : 'bg-slate-800/60 text-slate-200 border border-slate-700/50 rounded-tl-sm'
        }`}>
          {comment.content}
        </div>
        <span className="text-xs text-slate-600">
          {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
        </span>
      </div>
    </div>
  )
}

export default function TicketDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [comment, setComment] = useState('')
  const [newStatus, setNewStatus] = useState('')

  const { data: ticket, isLoading: ticketLoading } = useQuery({
    queryKey: ['ticket', id],
    queryFn: () => ticketAPI.getById(id).then(r => r.data),
  })

  const { data: comments = [], isLoading: commentsLoading } = useQuery({
    queryKey: ['comments', id],
    queryFn: () => ticketAPI.getComments(id).then(r => r.data),
    refetchInterval: 15_000,
  })

  const { data: agents = [] } = useQuery({
    queryKey: ['agents'],
    queryFn: () => userAPI.getAgents().then(r => r.data),
    enabled: user?.role !== 'customer',
  })

  const commentMut = useMutation({
    mutationFn: () => ticketAPI.addComment(id, { content: comment, authorName: user.name }),
    onSuccess: () => {
      setComment('')
      qc.invalidateQueries(['comments', id])
      qc.invalidateQueries(['ticket', id])
    },
    onError: () => toast.error('Failed to post reply'),
  })

  const updateMut = useMutation({
    mutationFn: (data) => ticketAPI.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries(['ticket', id])
      qc.invalidateQueries(['all-tickets'])
      toast.success('Ticket updated')
    },
    onError: () => toast.error('Update failed'),
  })

  if (ticketLoading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="animate-spin text-brand-500" size={36} />
    </div>
  )
  if (!ticket) return <div className="text-center py-20 text-slate-400">Ticket not found</div>

  const basePath = user?.role === 'customer' ? '/customer' : user?.role === 'agent' ? '/agent' : '/admin'
  const canManage = user?.role !== 'customer'

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Back */}
      <button onClick={() => navigate(`${basePath}/tickets`)}
        className="flex items-center gap-1.5 text-slate-400 hover:text-slate-200 text-sm transition-colors">
        <ArrowLeft size={15} /> Back to Tickets
      </button>

      {/* Ticket Header */}
      <div className="glass-card p-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-xs text-slate-500 font-mono">#{ticket._id.slice(-8)}</span>
              <CategoryBadge category={ticket.category} />
            </div>
            <h1 className="text-xl font-bold text-slate-100">{ticket.subject}</h1>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <StatusBadge   status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
          </div>
        </div>

        <p className="text-slate-300 text-sm leading-relaxed whitespace-pre-wrap bg-slate-800/30 rounded-xl p-4 border border-slate-700/40">
          {ticket.description}
        </p>

        {/* Meta */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4 pt-4 border-t border-slate-700/50 text-sm">
          <div>
            <p className="text-slate-500 text-xs mb-0.5">Submitted by</p>
            <p className="text-slate-300 font-medium">{ticket.customerName || 'Customer'}</p>
          </div>
          <div>
            <p className="text-slate-500 text-xs mb-0.5">Assigned to</p>
            <p className="text-slate-300 font-medium">{ticket.assignedAgentName || <span className="text-slate-600">Unassigned</span>}</p>
          </div>
          <div>
            <p className="text-slate-500 text-xs mb-0.5">Created</p>
            <p className="text-slate-300">{format(new Date(ticket.createdAt), 'MMM d, yyyy')}</p>
          </div>
          <div>
            <p className="text-slate-500 text-xs mb-0.5">Last updated</p>
            <p className="text-slate-300">{formatDistanceToNow(new Date(ticket.updatedAt), { addSuffix: true })}</p>
          </div>
        </div>

        {/* Attachments */}
        {ticket.attachments?.length > 0 && (
          <div className="mt-4 pt-4 border-t border-slate-700/50">
            <p className="text-xs text-slate-500 mb-2">Attachments</p>
            <div className="flex flex-wrap gap-2">
              {ticket.attachments.map((a, i) => (
                <a key={i} href={a.url} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 rounded-lg text-xs text-slate-300 hover:text-brand-400 transition-colors border border-slate-700">
                  <Paperclip size={12} /> {a.filename}
                </a>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Agent Controls */}
      {canManage && (
        <div className="glass-card p-5 space-y-4">
          <h2 className="font-semibold text-slate-200">Manage Ticket</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Status</label>
              <div className="flex gap-2 flex-wrap">
                {STATUSES.map(s => (
                  <button key={s} type="button"
                    onClick={() => updateMut.mutate({ status: s })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                      ticket.status === s
                        ? 'border-brand-500 bg-brand-600/20 text-brand-300'
                        : 'border-slate-700 text-slate-400 hover:border-slate-600'
                    }`}>
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="label">Assign Agent</label>
              <select className="select text-sm"
                value={ticket.assignedAgentId || ''}
                onChange={e => {
                  const agent = agents.find(a => a._id === e.target.value)
                  updateMut.mutate({ assignedAgentId: e.target.value || null, assignedAgentName: agent?.name || '' })
                }}>
                <option value="">Unassigned</option>
                {agents.map(a => (
                  <option key={a._id} value={a._id}>{a.name} — {a.department || 'General'}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Priority</label>
              <select className="select text-sm" value={ticket.priority}
                onChange={e => updateMut.mutate({ priority: e.target.value })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Conversation Thread */}
      <div className="glass-card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700/50">
          <h2 className="font-semibold text-slate-200">Conversation Thread</h2>
          <span className="text-xs text-slate-500">{comments.length} message{comments.length !== 1 ? 's' : ''}</span>
        </div>

        <div className="p-5 space-y-5 min-h-[120px] max-h-[480px] overflow-y-auto">
          {commentsLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="animate-spin text-brand-500" size={24} />
            </div>
          ) : comments.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-slate-500 text-sm">No replies yet. Start the conversation below.</p>
            </div>
          ) : (
            comments.map(c => <CommentBubble key={c._id} comment={c} />)
          )}
        </div>

        {/* Reply box */}
        {ticket.status !== 'closed' && (
          <div className="px-5 py-4 border-t border-slate-700/50">
            <div className="flex gap-3 items-end">
              <div className="w-8 h-8 rounded-full bg-brand-600/30 flex items-center justify-center text-xs font-bold text-brand-300 shrink-0">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 relative">
                <textarea
                  id="reply-input"
                  rows={2}
                  className="input resize-none pr-12"
                  value={comment}
                  onChange={e => setComment(e.target.value)}
                  placeholder="Write a reply..."
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey && comment.trim()) {
                      e.preventDefault()
                      commentMut.mutate()
                    }
                  }}
                />
                <button
                  id="send-reply"
                  disabled={!comment.trim() || commentMut.isPending}
                  onClick={() => commentMut.mutate()}
                  className="absolute right-3 bottom-3 text-brand-500 hover:text-brand-400 disabled:text-slate-600 transition-colors"
                >
                  {commentMut.isPending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                </button>
              </div>
            </div>
            <p className="text-xs text-slate-600 mt-1.5 ml-11">Press Enter to send, Shift+Enter for newline</p>
          </div>
        )}
        {ticket.status === 'closed' && (
          <div className="px-5 py-3 border-t border-slate-700/50 text-center">
            <p className="text-xs text-slate-500">This ticket is closed. Reopen it to continue the conversation.</p>
          </div>
        )}
      </div>
    </div>
  )
}
