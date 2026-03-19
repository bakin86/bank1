import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useLang } from '../context/LangContext'
import { getInitials } from '../utils/format'
import LangToggle from './LangToggle'

const NavIcon = ({ name }) => {
  const cls = 'w-5 h-5'
  if (name === 'overview')     return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={cls}><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>
  if (name === 'transactions') return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={cls}><path d="M7 16V4m0 0L4 7m3-3 3 3M17 8v12m0 0 3-3m-3 3-3-3"/></svg>
  if (name === 'transfer')     return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={cls}><path d="M12 5v14M5 12l7-7 7 7"/></svg>
  if (name === 'currency')     return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={cls}><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"/><path d="M15 9.5a3.5 3.5 0 00-6 2.45c0 1.93 1.57 3.5 3.5 3.5.88 0 1.68-.33 2.29-.86"/><path d="M9 14.5h6"/></svg>
  return null
}

export default function Layout() {
  const { user, logout } = useAuth()
  const { t } = useLang()
  const navigate = useNavigate()

  const NAV = [
    { to: '/dashboard',    label: t.nav.overview,     icon: 'overview' },
    { to: '/transactions', label: t.nav.transactions, icon: 'transactions' },
    { to: '/transfer',     label: t.nav.transfer,     icon: 'transfer' },
    { to: '/currency',     label: t.nav.currency,     icon: 'currency' },
  ]

  const handleLogout = () => { logout(); navigate('/login') }

  return (
    <div className="flex min-h-screen bg-ink-950">
      <aside className="w-64 flex-shrink-0 border-r border-ink-800 flex flex-col">
        {/* Logo */}
        <div className="h-16 flex items-center px-6 border-b border-ink-800">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gold-400 flex items-center justify-center">
              <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4">
                <path d="M3 9l9-6 9 6v11a1 1 0 01-1 1H4a1 1 0 01-1-1V9z" fill="#0e0c18"/>
                <rect x="9" y="14" width="6" height="7" fill="#0e0c18" opacity=".6"/>
              </svg>
            </div>
            <span className="font-display font-bold text-lg text-ink-50 tracking-tight">{t.appName}</span>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV.map(({ to, label, icon }) => (
            <NavLink key={to} to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                  isActive ? 'bg-gold-400/10 text-gold-400 border border-gold-400/20' : 'text-ink-400 hover:text-ink-100 hover:bg-ink-800'
                }`
              }
            >
              <NavIcon name={icon} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Lang + User */}
        <div className="p-3 border-t border-ink-800 space-y-2">
          <div className="px-1">
            <LangToggle className="w-full justify-center" />
          </div>
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-ink-800 transition-colors group">
            <div className="w-8 h-8 rounded-full bg-ink-700 flex items-center justify-center text-xs font-semibold text-gold-400 flex-shrink-0">
              {getInitials(user?.firstName, user?.lastName)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-ink-100 truncate">{user?.firstName} {user?.lastName}</p>
              <p className="text-xs text-ink-500 truncate">{user?.email}</p>
            </div>
            <button onClick={handleLogout} title={t.nav.logout}
              className="opacity-0 group-hover:opacity-100 transition-opacity text-ink-500 hover:text-rose-400">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-4 h-4">
                <path d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h6a2 2 0 012 2v1"/>
              </svg>
            </button>
          </div>
        </div>
      </aside>
      <main className="flex-1 overflow-auto"><Outlet /></main>
    </div>
  )
}
