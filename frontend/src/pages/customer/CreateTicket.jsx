import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ticketAPI } from '../../api'
import { toast } from 'react-hot-toast'
import { Upload, X, Loader2, ArrowLeft, Paperclip } from 'lucide-react'

const CATEGORIES = ['Technical', 'Billing', 'General', 'Sales', 'Other']
const PRIORITIES  = ['low', 'medium', 'high']

export default function CreateTicket() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const fileRef = useRef(null)

  const [form, setForm] = useState({
    subject: '', description: '', category: 'General', priority: 'medium',
  })
  const [files, setFiles] = useState([])

  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }))

  const mutation = useMutation({
    mutationFn: (fd) => ticketAPI.create(fd),
    onSuccess: () => {
      qc.invalidateQueries(['my-tickets'])
      toast.success('Ticket submitted successfully!')
      navigate('/customer/tickets')
    },
    onError: (err) => {
      toast.error(err.response?.data?.error || 'Failed to create ticket')
    },
  })

  const handleFiles = (e) => {
    const selected = Array.from(e.target.files).slice(0, 5)
    setFiles(prev => {
      const names = new Set(prev.map(f => f.name))
      return [...prev, ...selected.filter(f => !names.has(f.name))].slice(0, 5)
    })
  }

  const removeFile = (name) => setFiles(f => f.filter(x => x.name !== name))

  const handleSubmit = (e) => {
    e.preventDefault()
    const fd = new FormData()
    Object.entries(form).forEach(([k, v]) => fd.append(k, v))
    files.forEach(f => fd.append('attachments', f))
    mutation.mutate(fd)
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-slate-400 hover:text-slate-200 text-sm mb-3 transition-colors">
          <ArrowLeft size={15} /> Back
        </button>
        <h1 className="text-2xl font-bold text-slate-100">Submit New Ticket</h1>
        <p className="text-slate-400 text-sm mt-1">Describe your issue and we'll assign someone to help you.</p>
      </div>

      <form onSubmit={handleSubmit} className="glass-card p-6 space-y-5">
        {/* Subject */}
        <div>
          <label className="label">Subject <span className="text-red-400">*</span></label>
          <input id="subject" type="text" className="input" value={form.subject} onChange={set('subject')}
            placeholder="Brief description of your issue" required />
        </div>

        {/* Category & Priority */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Category</label>
            <select id="category" className="select" value={form.category} onChange={set('category')}>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Priority</label>
            <div className="flex gap-2">
              {PRIORITIES.map(p => (
                <button key={p} type="button"
                  onClick={() => setForm(f => ({ ...f, priority: p }))}
                  className={`flex-1 py-2.5 rounded-xl border text-sm font-medium capitalize transition-all ${
                    form.priority === p
                      ? p === 'high'   ? 'border-red-500 bg-red-500/15 text-red-400'
                      : p === 'medium' ? 'border-amber-500 bg-amber-500/15 text-amber-400'
                      :                  'border-slate-500 bg-slate-500/15 text-slate-300'
                      : 'border-slate-700 text-slate-500 hover:border-slate-600'
                  }`}>
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="label">Description <span className="text-red-400">*</span></label>
          <textarea id="description" className="input min-h-[140px] resize-y" value={form.description}
            onChange={set('description')}
            placeholder="Please provide detailed information about your issue..." required />
        </div>

        {/* File Upload */}
        <div>
          <label className="label">Attachments (optional, max 5)</label>
          <div
            onClick={() => fileRef.current?.click()}
            className="border-2 border-dashed border-slate-700 rounded-xl p-6 text-center cursor-pointer hover:border-brand-500 hover:bg-brand-900/5 transition-all"
          >
            <Upload size={24} className="mx-auto text-slate-600 mb-2" />
            <p className="text-slate-400 text-sm">Click to upload or drag & drop</p>
            <p className="text-slate-600 text-xs mt-1">PDF, Images, Docs up to 10MB each</p>
            <input ref={fileRef} type="file" multiple className="hidden" onChange={handleFiles}
              accept=".jpg,.jpeg,.png,.gif,.pdf,.doc,.docx,.txt,.zip" />
          </div>
          {files.length > 0 && (
            <div className="mt-3 space-y-2">
              {files.map(f => (
                <div key={f.name} className="flex items-center gap-2 px-3 py-2 bg-slate-800/60 rounded-lg">
                  <Paperclip size={14} className="text-slate-500 shrink-0" />
                  <span className="text-sm text-slate-300 flex-1 truncate">{f.name}</span>
                  <span className="text-xs text-slate-500">{(f.size / 1024).toFixed(1)} KB</span>
                  <button type="button" onClick={() => removeFile(f.name)} className="text-slate-600 hover:text-red-400 transition-colors">
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button type="submit" id="submit-ticket" disabled={mutation.isPending}
            className="btn-primary flex items-center gap-2 px-6 py-3">
            {mutation.isPending ? <Loader2 size={16} className="animate-spin" /> : 'Submit Ticket'}
          </button>
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary px-6 py-3">
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}
