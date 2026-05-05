import { useState, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { authAPI } from '../../api'
import { toast } from 'react-hot-toast'
import { HeadphonesIcon, Eye, EyeOff, ArrowRight, Loader2 } from 'lucide-react'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await authAPI.login(form)
      login(res.data.user, res.data.token)
      toast.success(`Welcome back, ${res.data.user.name}!`)
      const role = res.data.user.role
      navigate(role === 'admin' ? '/admin' : role === 'agent' ? '/agent' : '/customer')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  const fillDemo = (email, password) => setForm({ email, password })

  return (
    <div className="min-h-screen flex">
      {/* Left Panel */}
      <div className="hidden lg:flex w-1/2 bg-gradient-to-br from-slate-950 via-brand-950 to-slate-950 flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_50%,rgba(37,99,235,0.15),transparent_60%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_20%,rgba(124,58,237,0.1),transparent_50%)]" />
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 flex items-center justify-center shadow-xl">
              <HeadphonesIcon size={20} className="text-white" />
            </div>
            <span className="text-xl font-bold text-white">SupportDesk</span>
          </div>
        </div>
        <div className="relative z-10">
          <h2 className="text-4xl font-bold text-white leading-tight mb-4">
            Resolve faster.<br />
            <span className="bg-gradient-to-r from-brand-400 to-violet-400 bg-clip-text text-transparent">
              Support smarter.
            </span>
          </h2>
          <p className="text-slate-400 text-lg leading-relaxed">
            A unified platform for customers and support agents to manage tickets efficiently.
          </p>
          {/* Feature pills */}
          <div className="flex flex-wrap gap-2 mt-6">
            {['Real-time updates','Priority management','Multi-role access','Ticket analytics'].map(f => (
              <span key={f} className="px-3 py-1 rounded-full bg-slate-800/60 border border-slate-700 text-slate-300 text-sm">
                {f}
              </span>
            ))}
          </div>
        </div>
        <div className="relative z-10 text-slate-600 text-sm">© 2025 SupportDesk</div>
      </div>

      {/* Right Panel */}
      <div className="flex-1 flex items-center justify-center p-8 bg-slate-950">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 flex items-center justify-center">
              <HeadphonesIcon size={16} className="text-white" />
            </div>
            <span className="font-bold text-slate-100">SupportDesk</span>
          </div>

          <div className="mb-8">
            <h1 className="text-3xl font-bold text-slate-100">Sign in</h1>
            <p className="text-slate-400 mt-1">Welcome back! Enter your credentials to continue.</p>
          </div>

          {/* Demo quick-fill buttons */}
          <div className="mb-5 p-4 glass-card space-y-2">
            <p className="text-xs text-slate-500 font-medium mb-2">Quick login (demo)</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => fillDemo('admin@support.com','Admin@123')}
                className="text-xs px-3 py-1.5 rounded-lg bg-violet-600/20 text-violet-400 border border-violet-600/30 hover:bg-violet-600/30 transition-colors">
                Admin
              </button>
              <button type="button" onClick={() => fillDemo('alice@support.com','Agent@123')}
                className="text-xs px-3 py-1.5 rounded-lg bg-brand-600/20 text-brand-400 border border-brand-600/30 hover:bg-brand-600/30 transition-colors">
                Agent Alice
              </button>
              <button type="button" onClick={() => fillDemo('bob@support.com','Agent@123')}
                className="text-xs px-3 py-1.5 rounded-lg bg-brand-600/20 text-brand-400 border border-brand-600/30 hover:bg-brand-600/30 transition-colors">
                Agent Bob
              </button>
              <button type="button" onClick={() => fillDemo('john@example.com','Customer@123')}
                className="text-xs px-3 py-1.5 rounded-lg bg-emerald-600/20 text-emerald-400 border border-emerald-600/30 hover:bg-emerald-600/30 transition-colors">
                Customer
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Email address</label>
              <input id="email" type="email" className="input" value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                placeholder="you@example.com" required />
            </div>
            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input id="password" type={showPw ? 'text' : 'password'} className="input pr-10"
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  placeholder="••••••••" required />
                <button type="button" onClick={() => setShowPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300">
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <button id="login-btn" type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2 py-3">
              {loading ? <Loader2 size={18} className="animate-spin" /> : <>Sign In <ArrowRight size={16} /></>}
            </button>
          </form>
          <p className="mt-6 text-center text-slate-500 text-sm">
            Don't have an account?{' '}
            <Link to="/register" className="text-brand-400 hover:text-brand-300 font-medium">Create one</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
