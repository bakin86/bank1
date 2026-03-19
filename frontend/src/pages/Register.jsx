import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useLang } from '../context/LangContext'
import LangToggle from '../components/LangToggle'

export default function Register() {
  const { register } = useAuth()
  const { t } = useLang()
  const navigate = useNavigate()
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', phone: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }))

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    if (form.password.length < 8) { setError(t.errors.passwordLength); return }
    setLoading(true)
    try {
      await register(form)
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.error || t.errors.registerFailed)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-ink-950 bg-mesh flex">
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 border-r border-ink-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gold-400 flex items-center justify-center">
            <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
              <path d="M3 9l9-6 9 6v11a1 1 0 01-1 1H4a1 1 0 01-1-1V9z" fill="#0e0c18"/>
              <rect x="9" y="14" width="6" height="7" fill="#0e0c18" opacity=".6"/>
            </svg>
          </div>
          <span className="font-display font-bold text-xl text-ink-50 tracking-tight">{t.appName}</span>
        </div>
        <div className="animate-fade-up space-y-6">
          <div>
            <p className="text-ink-500 text-sm uppercase tracking-widest mb-4 font-medium">{t.register.getStartedFree}</p>
            <h1 className="font-display text-5xl font-bold text-ink-50 leading-tight mb-6">
              {t.register.heroTitle.split('\n').map((line, i) =>
                i === 1 ? <span key={i} className="text-gold-400">{line}</span> : <span key={i}>{line}<br/></span>
              )}
            </h1>
            <p className="text-ink-400 text-lg leading-relaxed max-w-md">{t.register.heroSubtitle}</p>
          </div>
          <div className="space-y-3">
            {t.register.features.map(f => (
              <div key={f} className="flex items-center gap-3 text-ink-300 text-sm">
                <div className="w-5 h-5 rounded-full bg-gold-400/20 flex items-center justify-center flex-shrink-0">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-3 h-3 text-gold-400">
                    <path d="M5 13l4 4L19 7"/>
                  </svg>
                </div>
                {f}
              </div>
            ))}
          </div>
        </div>
        <p className="text-ink-600 text-xs">{t.register.sslNote}</p>
      </div>

      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md animate-fade-up">
          <div className="flex justify-end mb-6">
            <LangToggle />
          </div>
          <div className="mb-8">
            <h2 className="font-display text-3xl font-bold text-ink-50 mb-2">{t.register.title}</h2>
            <p className="text-ink-400">{t.register.subtitle}</p>
          </div>
          {error && (
            <div className="mb-6 px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">{error}</div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">{t.register.firstName}</label>
                <input name="firstName" value={form.firstName} onChange={handleChange}
                  className="input-field" placeholder={t.register.firstNamePlaceholder} required />
              </div>
              <div>
                <label className="label">{t.register.lastName}</label>
                <input name="lastName" value={form.lastName} onChange={handleChange}
                  className="input-field" placeholder={t.register.lastNamePlaceholder} required />
              </div>
            </div>
            <div>
              <label className="label">{t.register.email}</label>
              <input name="email" type="email" autoComplete="email" value={form.email} onChange={handleChange}
                className="input-field" placeholder={t.register.emailPlaceholder} required />
            </div>
            <div>
              <label className="label">{t.register.phone} <span className="normal-case text-ink-600">{t.register.phoneOptional}</span></label>
              <input name="phone" type="tel" value={form.phone} onChange={handleChange}
                className="input-field" placeholder={t.register.phonePlaceholder} />
            </div>
            <div>
              <label className="label">{t.register.password}</label>
              <input name="password" type="password" autoComplete="new-password" value={form.password} onChange={handleChange}
                className="input-field" placeholder={t.register.passwordPlaceholder} required />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full mt-2 flex items-center justify-center gap-2">
              {loading ? (
                <><div className="w-4 h-4 border-2 border-ink-950/40 border-t-ink-950 rounded-full animate-spin" />{t.register.submitting}</>
              ) : t.register.submit}
            </button>
          </form>
          <p className="mt-6 text-center text-sm text-ink-500">
            {t.register.hasAccount}{' '}
            <Link to="/login" className="text-gold-400 font-medium hover:text-gold-300 transition-colors">{t.register.signIn}</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
