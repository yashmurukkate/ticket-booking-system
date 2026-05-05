import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { authAPI } from '../../api'
import { toast } from 'react-hot-toast'
import { HeadphonesIcon, ArrowRight, Loader2 } from 'lucide-react'

export default function RegisterPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'customer', phone: '', department: '' })
  const [loading, setLoading] = useState(false)

  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await authAPI.register(form)
      login(res.data.user, res.data.token)
      toast.success('Account created successfully!')
      navigate(form.role === 'agent' ? '/agent' : '/customer')
    } catch (err) {
      toast.error(err.response?.data?.errors?.[0]?.msg || err.response?.data?.error || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-950">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_50%,rgba(37,99,235,0.08),transparent_60%)]" />
      <div className="relative w-full max-w-md">
        <div className="flex items-center gap-2 mb-8 justify-center">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 flex items-center justify-center">
            <HeadphonesIcon size={18} className="text-white" />
          </div>
          <span className="text-xl font-bold text-slate-100">SupportDesk</span>
        </div>

        <div className="glass-card p-8">
          <h1 className="text-2xl font-bold text-slate-100 mb-1">Create account</h1>
          <p className="text-slate-400 text-sm mb-6">Join SupportDesk to manage your support tickets.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Full Name</label>
              <input id="name" type="text" className="input" value={form.name} onChange={set('name')}
                placeholder="John Doe" required />
            </div>
            <div>
              <label className="label">Email</label>
              <input id="reg-email" type="email" className="input" value={form.email} onChange={set('email')}
                placeholder="you@example.com" required />
            </div>
            <div>
              <label className="label">Password</label>
              <input id="reg-password" type="password" className="input" value={form.password} onChange={set('password')}
                placeholder="Min 6 characters" required minLength={6} />
            </div>
            <div>
              <label className="label">Phone (optional)</label>
              <input id="phone" type="text" className="input" value={form.phone} onChange={set('phone')}
                placeholder="+1 234 567 8900" />
            </div>

            {/* Role Selection */}
            <div>
              <label className="label">I am a</label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { val: 'customer', label: 'Customer', desc: 'Submit & track tickets' },
                  { val: 'agent',    label: 'Support Agent', desc: 'Manage & resolve tickets' },
                ].map(r => (
                  <button
                    key={r.val}
                    type="button"
                    onClick={() => setForm(f => ({ ...f, role: r.val }))}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      form.role === r.val
                        ? 'border-brand-500 bg-brand-600/15 text-brand-300'
                        : 'border-slate-700 bg-slate-800/40 text-slate-400 hover:border-slate-600'
                    }`}
                  >
                    <p className="font-semibold text-sm">{r.label}</p>
                    <p className="text-xs mt-0.5 opacity-70">{r.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {form.role === 'agent' && (
              <div>
                <label className="label">Department</label>
                <select id="department" className="select" value={form.department} onChange={set('department')}>
                  <option value="">Select department</option>
                  <option value="Technical">Technical</option>
                  <option value="Billing">Billing</option>
                  <option value="General">General</option>
                  <option value="Sales">Sales</option>
                </select>
              </div>
            )}

            <button id="register-btn" type="submit" disabled={loading}
              className="btn-primary w-full flex items-center justify-center gap-2 py-3 mt-2">
              {loading ? <Loader2 size={18} className="animate-spin" /> : <>Create Account <ArrowRight size={16} /></>}
            </button>
          </form>

          <p className="mt-5 text-center text-slate-500 text-sm">
            Already have an account?{' '}
            <Link to="/login" className="text-brand-400 hover:text-brand-300 font-medium">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
