import { useState, useEffect, useCallback } from 'react'
import { useLang } from '../context/LangContext'
import api from '../utils/api'
import { formatDate } from '../utils/format'

/*
  Direction logic using myAccountIds from backend:
  ─────────────────────────────────────────────────
  ORLOGO    — DEPOSIT where fromAccountId is NOT mine (external income, salary)
  IRSEN     — TRANSFER where toAccountId is mine (someone sent me money)
  ILGEESEN  — TRANSFER where fromAccountId is mine (I sent money out)
  ZARLAGA   — WITHDRAWAL where fromAccountId is mine (cash out, spending)
  SHIMTGEL  — PAYMENT type
*/
const classify = (tx, myIds) => {
  if (tx.type === 'PAYMENT') return 'SHIMTGEL'

  if (tx.type === 'DEPOSIT') return 'ORLOGO'

  if (tx.type === 'WITHDRAWAL') return 'ZARLAGA'

  if (tx.type === 'TRANSFER') {
    const iSent     = tx.fromAccountId && myIds.includes(tx.fromAccountId)
    const iReceived = tx.toAccountId   && myIds.includes(tx.toAccountId)
    if (iSent)     return 'ILGEESEN'
    if (iReceived) return 'IRSEN'
    return 'ILGEESEN'
  }

  return 'ORLOGO'
}

const CFG = {
  ORLOGO:   { pill: 'bg-emerald-400/10 text-emerald-400', amount: 'text-emerald-400', sign: '+', icon: 'down'    },
  IRSEN:    { pill: 'bg-blue-400/10 text-blue-400',       amount: 'text-emerald-400', sign: '+', icon: 'receive' },
  ILGEESEN: { pill: 'bg-rose-400/10 text-rose-400',       amount: 'text-rose-400',    sign: '-', icon: 'send'    },
  ZARLAGA:  { pill: 'bg-orange-400/10 text-orange-400',   amount: 'text-rose-400',    sign: '-', icon: 'up'      },
  SHIMTGEL: { pill: 'bg-purple-400/10 text-purple-400',   amount: 'text-rose-400',    sign: '-', icon: 'fee'     },
}

const Icon = ({ name }) => {
  const c = 'w-3.5 h-3.5'
  if (name === 'down')    return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className={c}><path d="M12 5v14m-7-7 7 7 7-7"/></svg>
  if (name === 'up')      return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className={c}><path d="M12 19V5m7 7-7-7-7 7"/></svg>
  if (name === 'send')    return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className={c}><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg>
  if (name === 'receive') return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className={c}><path d="M3 12h18M3 12l4-4M3 12l4 4"/></svg>
  if (name === 'fee')     return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className={c}><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/></svg>
  return null
}

const FILTERS = {
  mn: [
    { id: 'ALL',      label: 'Бүх төрөл' },
    { id: 'ORLOGO',   label: 'Орлого' },
    { id: 'IRSEN',    label: 'Хоорондын орлого' },
    { id: 'ILGEESEN', label: 'Хоорондын зарлага' },
    { id: 'ZARLAGA',  label: 'Зарлага' },
    { id: 'SHIMTGEL', label: 'Шимтгэл' },
  ],
  en: [
    { id: 'ALL',      label: 'All' },
    { id: 'ORLOGO',   label: 'Income' },
    { id: 'IRSEN',    label: 'Incoming transfer' },
    { id: 'ILGEESEN', label: 'Outgoing transfer' },
    { id: 'ZARLAGA',  label: 'Spending' },
    { id: 'SHIMTGEL', label: 'Fees' },
  ],
}

const LABELS = {
  mn: { ORLOGO: 'Орлого', IRSEN: 'Хоорондын орлого', ILGEESEN: 'Хоорондын зарлага', ZARLAGA: 'Зарлага', SHIMTGEL: 'Шимтгэл' },
  en: { ORLOGO: 'Income', IRSEN: 'Incoming transfer', ILGEESEN: 'Outgoing transfer',  ZARLAGA: 'Spending', SHIMTGEL: 'Fees' },
}

const LIMIT = 15

export default function Transactions() {
  const { lang, t } = useLang()
  const [allTx,    setAllTx]    = useState([])
  const [myIds,    setMyIds]    = useState([])
  const [filter,   setFilter]   = useState('ALL')
  const [page,     setPage]     = useState(1)
  const [loading,  setLoading]  = useState(true)

  const fetchAll = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/transactions?limit=500')
      setAllTx(data.transactions || [])
      setMyIds(data.myAccountIds  || [])
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { fetchAll() }, [fetchAll])

  // Re-classify whenever myIds or filter changes
  const filtered = filter === 'ALL'
    ? allTx
    : allTx.filter(tx => classify(tx, myIds) === filter)

  const totalPages = Math.ceil(filtered.length / LIMIT)
  const paginated  = filtered.slice((page - 1) * LIMIT, page * LIMIT)

  const handleFilter = f => { setFilter(f); setPage(1) }

  const filters = FILTERS[lang] || FILTERS.mn
  const labels  = LABELS[lang]  || LABELS.mn

  return (
    <div className="p-8 space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="font-display text-3xl font-bold text-ink-50">{t.transactions.title}</h1>
        <p className="text-ink-500 text-sm mt-1">{t.transactions.subtitle}</p>
      </div>

      {/* Filter pills */}
      <div className="flex items-center gap-2 flex-wrap">
        {filters.map(f => (
          <button key={f.id} onClick={() => handleFilter(f.id)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-150 ${
              filter === f.id
                ? 'bg-gold-400 text-ink-950'
                : 'bg-ink-800 text-ink-400 hover:text-ink-100 border border-ink-700'
            }`}>
            {f.label}
          </button>
        ))}
        <span className="ml-auto text-xs text-ink-600 font-mono">
          {filtered.length} {t.transactions.records}
        </span>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="grid grid-cols-[auto_1fr_auto_auto] gap-4 px-5 py-3 border-b border-ink-800 text-xs text-ink-500 uppercase tracking-wider font-medium">
          <span>{t.transactions.columns.type}</span>
          <span>{t.transactions.columns.description}</span>
          <span className="text-right">{t.transactions.columns.date}</span>
          <span className="text-right">{t.transactions.columns.amount}</span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-6 h-6 border-2 border-gold-400 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : paginated.length === 0 ? (
          <div className="py-16 text-center text-ink-500 text-sm">{t.transactions.noTransactions}</div>
        ) : (
          <div className="divide-y divide-ink-800">
            {paginated.map((tx, i) => {
              const cat = classify(tx, myIds)
              const cfg = CFG[cat]
              const lbl = labels[cat] || cat

              return (
                <div key={tx.id}
                  className="grid grid-cols-[auto_1fr_auto_auto] gap-4 items-center px-5 py-4 hover:bg-ink-800/40 transition-colors"
                  style={{ animationDelay: `${i * 20}ms` }}>

                  {/* Pill */}
                  <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium w-fit whitespace-nowrap ${cfg.pill}`}>
                    <Icon name={cfg.icon} />
                    {lbl}
                  </div>

                  {/* Description */}
                  <div className="min-w-0">
                    <p className="text-sm text-ink-100 font-medium truncate">{tx.description || lbl}</p>
                    <p className="text-xs text-ink-500 font-mono mt-0.5">{tx.reference}</p>
                    {(tx.fromAccount || tx.toAccount) && (
                      <p className="text-xs text-ink-700 mt-0.5">
                        {tx.fromAccount?.accountNumber}
                        {tx.fromAccount && tx.toAccount ? ' → ' : ''}
                        {tx.toAccount?.accountNumber}
                      </p>
                    )}
                  </div>

                  {/* Date */}
                  <p className="text-xs text-ink-500 text-right whitespace-nowrap">{formatDate(tx.createdAt)}</p>

                  {/* Amount */}
                  <p className={`text-sm font-semibold font-mono text-right whitespace-nowrap ${cfg.amount}`}>
                    {cfg.sign}₮{Number(tx.amount).toLocaleString()}
                  </p>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-ink-500">
            {t.transactions.pagination.page} {page} {t.transactions.pagination.of} {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
              className="btn-ghost text-sm py-2 px-3 disabled:opacity-30">
              {t.transactions.pagination.prev}
            </button>
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
              className="btn-ghost text-sm py-2 px-3 disabled:opacity-30">
              {t.transactions.pagination.next}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
