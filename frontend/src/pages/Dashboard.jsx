import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useLang } from '../context/LangContext'
import api from '../utils/api'
import { formatCurrency, formatDateShort, maskAccountNumber } from '../utils/format'
import SpendingChart from '../components/SpendingChart'

const TxIcon = ({ type }) => {
  const cls = 'w-4 h-4'
  if (type === 'DEPOSIT')    return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={cls}><path d="M12 19V5m-7 7 7 7 7-7"/></svg>
  if (type === 'WITHDRAWAL') return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={cls}><path d="M12 5v14m7-7-7-7-7 7"/></svg>
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={cls}><path d="M7 16V4m0 0L4 7m3-3 3 3M17 8v12m0 0 3-3m-3 3-3-3"/></svg>
}

const txColor = type => {
  if (type === 'DEPOSIT')    return 'text-emerald-400 bg-emerald-400/10'
  if (type === 'WITHDRAWAL') return 'text-rose-400 bg-rose-400/10'
  return 'text-blue-400 bg-blue-400/10'
}

export default function Dashboard() {
  const { user } = useAuth()
  const { t } = useLang()
  const [accounts, setAccounts] = useState([])
  const [recent, setRecent] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([api.get('/accounts'), api.get('/transactions?limit=6')])
      .then(([acRes, txRes]) => {
        setAccounts(acRes.data)
        setRecent(txRes.data.transactions || [])
      }).finally(() => setLoading(false))
  }, [])

  const totalBalance = accounts.reduce((s, a) => s + parseFloat(a.balance), 0)

  const getGreeting = () => {
    const h = new Date().getHours()
    if (h < 12) return t.dashboard.greeting.morning
    if (h < 17) return t.dashboard.greeting.afternoon
    return t.dashboard.greeting.evening
  }

  if (loading) return (
    <div className="flex items-center justify-center h-full min-h-[400px]">
      <div className="w-8 h-8 border-2 border-gold-400 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="p-8 space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-ink-500 text-sm mb-1">{getGreeting()}</p>
          <h1 className="font-display text-3xl font-bold text-ink-50">{user?.firstName} {user?.lastName}</h1>
        </div>
        <Link to="/transfer" className="btn-primary flex items-center gap-2 text-sm">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><path d="M12 5v14M5 12l7-7 7 7"/></svg>
          {t.dashboard.newTransfer}
        </Link>
      </div>

      {/* Total balance */}
      <div className="card p-8 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-gold-400/5 to-transparent pointer-events-none" />
        <p className="label">{t.dashboard.totalBalance}</p>
        <p className="font-display text-5xl font-bold text-ink-50 mt-1">{formatCurrency(totalBalance, 'MNT')}</p>
        <div className="flex items-center gap-2 mt-3">
          <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-400/10 text-emerald-400 font-medium">{t.dashboard.active}</span>
          <span className="text-ink-500 text-sm">{accounts.length} {t.dashboard.accounts}</span>
        </div>
      </div>

      {/* Account cards */}
      <div>
        <h2 className="font-semibold text-ink-100 mb-4">{t.dashboard.accountsTitle}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {accounts.map((acc, i) => (
            <AccountCard key={acc.id} account={acc} delay={i * 80} t={t} />
          ))}
        </div>
      </div>

      {/* Spending chart */}
      <SpendingChart />

      {/* Recent transactions */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-ink-100">{t.dashboard.recentActivity}</h2>
          <Link to="/transactions" className="text-sm text-gold-400 hover:text-gold-300 transition-colors font-medium">
            {t.dashboard.viewAll}
          </Link>
        </div>
        <div className="card divide-y divide-ink-800">
          {recent.length === 0 ? (
            <div className="py-12 text-center text-ink-500 text-sm">{t.dashboard.noTransactions}</div>
          ) : recent.map((tx, i) => (
            <TxRow key={tx.id} tx={tx} delay={i * 50} t={t} />
          ))}
        </div>
      </div>
    </div>
  )
}

function AccountCard({ account, delay, t }) {
  return (
    <div className="card p-6 hover:border-ink-700 transition-all duration-200 cursor-default" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-start justify-between mb-4">
        <div className="w-10 h-10 rounded-xl bg-ink-800 flex items-center justify-center">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-5 h-5 text-gold-400">
            <rect x="2" y="7" width="20" height="14" rx="2"/>
            <path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"/>
            <line x1="12" y1="12" x2="12" y2="16"/><line x1="10" y1="14" x2="14" y2="14"/>
          </svg>
        </div>
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${account.isActive ? 'bg-emerald-400/10 text-emerald-400' : 'bg-rose-400/10 text-rose-400'}`}>
          {account.isActive ? t.dashboard.accountActive : t.dashboard.accountInactive}
        </span>
      </div>
      <p className="text-ink-400 text-xs mb-1 font-mono">{maskAccountNumber(account.accountNumber)}</p>
      <p className="font-display text-2xl font-bold text-ink-50 mb-1">{formatCurrency(account.balance, 'MNT')}</p>
      <p className="text-ink-500 text-xs">{t.dashboard.accountTypes[account.accountType]} · {account.currency}</p>
    </div>
  )
}

function TxRow({ tx, delay, t }) {
  const color = txColor(tx.type)
  return (
    <div className="flex items-center gap-4 px-5 py-4 hover:bg-ink-800/40 transition-colors" style={{ animationDelay: `${delay}ms` }}>
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}>
        <TxIcon type={tx.type} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-ink-100 truncate">{tx.description || t.transactions.types[tx.type]}</p>
        <p className="text-xs text-ink-500 mt-0.5">{formatDateShort(tx.createdAt)}</p>
      </div>
      <div className="text-right">
        <p className={`text-sm font-semibold font-mono ${tx.type === 'DEPOSIT' ? 'text-emerald-400' : 'text-rose-400'}`}>
          {tx.type === 'DEPOSIT' ? '+' : '-'}₮{Number(tx.amount).toLocaleString()}
        </p>
        <p className="text-xs text-ink-600 font-mono mt-0.5">{tx.reference}</p>
      </div>
    </div>
  )
}
