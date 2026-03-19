import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useLang } from '../context/LangContext'
import LangToggle from '../components/LangToggle'

export default function Login() {
  const { login } = useAuth()
  const { t } = useLang()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }))

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(form.email, form.password)
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.error || t.errors.loginFailed)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-ink-950 bg-mesh flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 border-r border-ink-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gold-400 flex items-center justify-center">
              <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
                <path d="M3 9l9-6 9 6v11a1 1 0 01-1 1H4a1 1 0 01-1-1V9z" fill="#0e0c18"/>
                <rect x="9" y="14" width="6" height="7" fill="#0e0c18" opacity=".6"/>
              </svg>
            </div>
            <span className="font-display font-bold text-xl text-ink-50 tracking-tight">{t.appName}</span>
          </div>
        </div>
        <div className="animate-fade-up">
          <p className="text-ink-500 text-sm uppercase tracking-widest mb-4 font-medium">{t.login.modernBanking}</p>
          <h1 className="font-display text-5xl font-bold text-ink-50 leading-tight mb-6 whitespace-pre-line">
            {t.login.heroTitle.split('\n').map((line, i) =>
              i === 1 ? <span key={i} className="text-gold-400">{line}</span> : <span key={i}>{line}<br/></span>
            )}
          </h1>
          <p className="text-ink-400 text-lg leading-relaxed max-w-md">{t.login.heroSubtitle}</p>
        </div>
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: t.login.stats.uptime,       value: '99.9%' },
            { label: t.login.stats.transactions, value: '2M+' },
            { label: t.login.stats.countries,    value: '42' },
          ].map(s => (
            <div key={s.label} className="card p-4">
              <p className="font-display text-2xl font-bold text-gold-400">{s.value}</p>
              <p className="text-ink-500 text-xs mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md animate-fade-up">
          <div className="flex justify-end mb-6">
            <LangToggle />
          </div>
          <div className="mb-8">
            <h2 className="font-display text-3xl font-bold text-ink-50 mb-2">{t.login.title}</h2>
            <p className="text-ink-400">{t.login.subtitle}</p>
          </div>
          {error && (
            <div className="mb-6 px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">{error}</div>
          )}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="label">{t.login.email}</label>
              <input name="email" type="email" autoComplete="email" value={form.email} onChange={handleChange}
                className="input-field" placeholder={t.login.emailPlaceholder} required />
            </div>
            <div>
              <label className="label">{t.login.password}</label>
              <input name="password" type="password" autoComplete="current-password" value={form.password} onChange={handleChange}
                className="input-field" placeholder={t.login.passwordPlaceholder} required />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full mt-2 flex items-center justify-center gap-2">
              {loading ? (
                <><div className="w-4 h-4 border-2 border-ink-950/40 border-t-ink-950 rounded-full animate-spin" />{t.login.submitting}</>
              ) : t.login.submit}
            </button>
          </form>
          <p className="mt-6 text-center text-sm text-ink-500">
            {t.login.noAccount}{' '}
            <Link to="/register" className="text-gold-400 font-medium hover:text-gold-300 transition-colors">{t.login.createOne}</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
