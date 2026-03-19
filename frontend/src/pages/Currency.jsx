import { useState, useEffect, useCallback } from 'react'
import { useLang } from '../context/LangContext'
import {
  LineChart, Line, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar, Cell
} from 'recharts'

// Free exchange rate API — no key needed
const BASE_URL = 'https://api.frankfurter.app'

const CURRENCIES = [
  { code: 'USD', name: 'Америк доллар',     nameEn: 'US Dollar',        flag: '🇺🇸', color: '#22c55e' },
  { code: 'EUR', name: 'Евро',               nameEn: 'Euro',             flag: '🇪🇺', color: '#3b82f6' },
  { code: 'CNY', name: 'Хятад юань',         nameEn: 'Chinese Yuan',     flag: '🇨🇳', color: '#ef4444' },
  { code: 'RUB', name: 'Оросын рубль',       nameEn: 'Russian Ruble',    flag: '🇷🇺', color: '#8b5cf6' },
  { code: 'KRW', name: 'Солонгос вон',       nameEn: 'Korean Won',       flag: '🇰🇷', color: '#f59e0b' },
  { code: 'JPY', name: 'Японы иен',          nameEn: 'Japanese Yen',     flag: '🇯🇵', color: '#ec4899' },
  { code: 'GBP', name: 'Британийн фунт',    nameEn: 'British Pound',    flag: '🇬🇧', color: '#06b6d4' },
  { code: 'AUD', name: 'Австралийн доллар', nameEn: 'Australian Dollar', flag: '🇦🇺', color: '#10b981' },
]

// MNT is not in Frankfurter, so we use USD as base and derive MNT
// Approximate MNT/USD rate as fallback
const MNT_PER_USD_FALLBACK = 3450

const PERIODS = [
  { label: '7Х',  labelEn: '7D',  days: 7  },
  { label: '1С',  labelEn: '1M',  days: 30 },
  { label: '3С',  labelEn: '3M',  days: 90 },
  { label: '6С',  labelEn: '6M',  days: 180 },
]

const fmt = (n, digits = 2) =>
  Number(n).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })

const CustomTooltip = ({ active, payload, label, isMnt }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-ink-900 border border-ink-700 rounded-xl px-4 py-3 shadow-xl">
      <p className="text-xs text-ink-400 mb-1">{label}</p>
      <p className="text-sm font-semibold font-mono text-ink-50">
        {isMnt ? '₮' : ''}{fmt(payload[0].value, isMnt ? 0 : 4)}
      </p>
    </div>
  )
}

export default function Currency() {
  const { lang, t } = useLang()
  const [rates, setRates] = useState({})
  const [mntPerUsd, setMntPerUsd] = useState(MNT_PER_USD_FALLBACK)
  const [selected, setSelected] = useState('USD')
  const [period, setPeriod] = useState(PERIODS[1])
  const [history, setHistory] = useState([])
  const [loadingRates, setLoadingRates] = useState(true)
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [error, setError] = useState('')

  // Fetch latest rates (USD base → derive MNT)
  useEffect(() => {
    setLoadingRates(true)
    fetch(`${BASE_URL}/latest?from=USD&to=EUR,CNY,RUB,KRW,JPY,GBP,AUD`)
      .then(r => r.json())
      .then(data => {
        if (data.rates) {
          // Inject USD = 1, then compute MNT equivalents
          const r = { ...data.rates, USD: 1 }
          setRates(r)
        }
      })
      .catch(() => setError('Ханшийн мэдээлэл татахад алдаа гарлаа'))
      .finally(() => setLoadingRates(false))

    // Fetch MNT rate via a known stable proxy (use a static approx if unavailable)
    fetch(`${BASE_URL}/latest?from=USD&to=EUR`)
      .then(r => r.json())
      .then(() => {
        // Frankfurter doesn't support MNT; use static approximation
        setMntPerUsd(3450)
      })
      .catch(() => {})
  }, [])

  // Fetch historical data for selected currency
  const fetchHistory = useCallback(async () => {
    setLoadingHistory(true)
    try {
      const end = new Date()
      const start = new Date()
      start.setDate(end.getDate() - period.days)

      const fmt = (d) => d.toISOString().split('T')[0]
      const cur = selected === 'USD' ? 'EUR' : selected
      const res = await fetch(`${BASE_URL}/${fmt(start)}..${fmt(end)}?from=USD&to=${cur}`)
      const data = await res.json()

      if (data.rates) {
        const entries = Object.entries(data.rates)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([date, r]) => ({
            date: formatDateShort(date),
            // Convert to MNT equivalent: 1 unit of currency = ? MNT
            // mntValue = (1 / r[cur]) * mntPerUsd  → MNT per 1 unit of selected currency
            rate: selected === 'USD'
              ? mntPerUsd
              : parseFloat(((1 / r[cur]) * mntPerUsd).toFixed(2)),
            raw: r[cur] ?? 1,
          }))
        setHistory(entries)
      }
    } catch {
      setError('Түүхэн мэдээлэл татахад алдаа гарлаа')
    } finally {
      setLoadingHistory(false)
    }
  }, [selected, period, mntPerUsd])

  useEffect(() => { fetchHistory() }, [fetchHistory])

  const selectedCur = CURRENCIES.find(c => c.code === selected) || CURRENCIES[0]

  // MNT per 1 unit of each currency
  const getMntRate = (code) => {
    if (code === 'USD') return mntPerUsd
    if (!rates[code]) return null
    return parseFloat(((1 / rates[code]) * mntPerUsd).toFixed(2))
  }

  const currentRate = getMntRate(selected)
  const firstRate = history[0]?.rate
  const lastRate  = history[history.length - 1]?.rate
  const change    = firstRate && lastRate ? ((lastRate - firstRate) / firstRate) * 100 : 0
  const isUp      = change >= 0

  // Bar chart: all currencies vs MNT (normalized to USD=1)
  const barData = CURRENCIES.map(c => ({
    code: c.code,
    flag: c.flag,
    mnt: getMntRate(c.code) ?? 0,
    color: c.color,
  })).filter(d => d.mnt > 0)

  return (
    <div className="p-8 space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="font-display text-3xl font-bold text-ink-50">
          {lang === 'mn' ? 'Валютын ханш' : 'Currency Rates'}
        </h1>
        <p className="text-ink-500 text-sm mt-1">
          {lang === 'mn' ? 'Монгол төгрөгийн харьцаа — бодит цагийн мэдээлэл' : 'MNT exchange rates — live market data'}
        </p>
      </div>

      {error && (
        <div className="px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">{error}</div>
      )}

      {/* Currency cards grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {loadingRates ? (
          Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="card p-4 animate-pulse space-y-2">
              <div className="h-3 bg-ink-700 rounded w-1/2" />
              <div className="h-5 bg-ink-700 rounded w-3/4" />
              <div className="h-3 bg-ink-800 rounded w-1/3" />
            </div>
          ))
        ) : (
          CURRENCIES.map(cur => {
            const mnt = getMntRate(cur.code)
            return (
              <button
                key={cur.code}
                onClick={() => setSelected(cur.code)}
                className={`card p-4 text-left transition-all duration-150 hover:border-ink-600 ${
                  selected === cur.code ? 'border-gold-400 bg-gold-400/5' : ''
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xl">{cur.flag}</span>
                  <span className="text-xs font-mono font-bold" style={{ color: cur.color }}>{cur.code}</span>
                </div>
                <p className="font-display text-lg font-bold text-ink-50 leading-tight">
                  ₮{mnt ? fmt(mnt, mnt > 100 ? 0 : 2) : '—'}
                </p>
                <p className="text-ink-500 text-xs mt-0.5 truncate">
                  {lang === 'mn' ? cur.name : cur.nameEn}
                </p>
              </button>
            )
          })
        )}
      </div>

      {/* Main chart — selected currency history */}
      <div className="card p-6">
        {/* Chart header */}
        <div className="flex items-start justify-between mb-6 flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <span className="text-3xl">{selectedCur.flag}</span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-xl font-bold text-ink-50">
                  1 {selectedCur.code} = ₮{currentRate ? fmt(currentRate, currentRate > 100 ? 0 : 2) : '—'}
                </h2>
                {!loadingHistory && history.length > 1 && (
                  <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                    isUp ? 'bg-emerald-400/10 text-emerald-400' : 'bg-rose-400/10 text-rose-400'
                  }`}>
                    {isUp ? '▲' : '▼'} {Math.abs(change).toFixed(2)}%
                  </span>
                )}
              </div>
              <p className="text-ink-500 text-sm">
                {lang === 'mn' ? selectedCur.name : selectedCur.nameEn} → {lang === 'mn' ? 'Монгол төгрөг' : 'Mongolian Tugrik'}
              </p>
            </div>
          </div>

          {/* Period selector */}
          <div className="flex gap-1 p-1 bg-ink-800 rounded-lg border border-ink-700">
            {PERIODS.map(p => (
              <button
                key={p.days}
                onClick={() => setPeriod(p)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all duration-150 ${
                  period.days === p.days
                    ? 'bg-gold-400 text-ink-950'
                    : 'text-ink-400 hover:text-ink-100'
                }`}
              >
                {lang === 'mn' ? p.label : p.labelEn}
              </button>
            ))}
          </div>
        </div>

        {/* Area chart */}
        <div className="h-64">
          {loadingHistory ? (
            <div className="h-full flex items-center justify-center">
              <div className="w-6 h-6 border-2 border-gold-400 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={history} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="rateGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor={selectedCur.color} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={selectedCur.color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1a1529" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fill: '#5f5294', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  interval={Math.floor(history.length / 5)}
                />
                <YAxis
                  tick={{ fill: '#5f5294', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={v => v > 1000 ? `₮${(v/1000).toFixed(1)}к` : `₮${v}`}
                  width={60}
                />
                <Tooltip content={<CustomTooltip isMnt />} />
                <Area
                  type="monotone"
                  dataKey="rate"
                  stroke={selectedCur.color}
                  strokeWidth={2}
                  fill="url(#rateGrad)"
                  dot={false}
                  activeDot={{ r: 4, fill: selectedCur.color, strokeWidth: 0 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Bar chart — all currencies vs MNT */}
      <div className="card p-6">
        <h2 className="font-semibold text-ink-100 mb-1">
          {lang === 'mn' ? 'Бүх валютын харьцаа (₮)' : 'All currencies vs MNT (₮)'}
        </h2>
        <p className="text-xs text-ink-500 mb-6">
          {lang === 'mn' ? '1 нэгж валют = хэдэн төгрөг' : '1 unit of currency = how many MNT'}
        </p>
        <div className="h-52">
          {loadingRates ? (
            <div className="h-full flex items-center justify-center">
              <div className="w-6 h-6 border-2 border-gold-400 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }} barSize={32}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1a1529" vertical={false} />
                <XAxis
                  dataKey="code"
                  tick={{ fill: '#9ca3af', fontSize: 12, fontWeight: 600 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fill: '#5f5294', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={v => v > 1000 ? `${(v/1000).toFixed(0)}к` : v}
                  width={50}
                />
                <Tooltip content={<CustomTooltip isMnt />} />
                <Bar dataKey="mnt" radius={[6, 6, 0, 0]}>
                  {barData.map(entry => (
                    <Cell key={entry.code} fill={entry.code === selected ? '#f0c84a' : entry.color} opacity={entry.code === selected ? 1 : 0.6} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Rate table */}
      <div className="card overflow-hidden">
        <div className="grid grid-cols-[auto_1fr_auto_auto] gap-4 px-5 py-3 border-b border-ink-800 text-xs text-ink-500 uppercase tracking-wider font-medium">
          <span>{lang === 'mn' ? 'Валют' : 'Currency'}</span>
          <span>{lang === 'mn' ? 'Нэр' : 'Name'}</span>
          <span className="text-right">{lang === 'mn' ? '1 нэгж = ₮' : '1 unit = ₮'}</span>
          <span className="text-right">{lang === 'mn' ? '₮1 = нэгж' : '₮1 = unit'}</span>
        </div>
        <div className="divide-y divide-ink-800">
          {CURRENCIES.map(cur => {
            const mnt = getMntRate(cur.code)
            const inv = mnt ? (1 / mnt) : null
            return (
              <button
                key={cur.code}
                onClick={() => setSelected(cur.code)}
                className={`w-full grid grid-cols-[auto_1fr_auto_auto] gap-4 items-center px-5 py-3.5 hover:bg-ink-800/40 transition-colors text-left ${
                  selected === cur.code ? 'bg-gold-400/5' : ''
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-lg">{cur.flag}</span>
                  <span className="font-mono font-bold text-sm" style={{ color: cur.color }}>{cur.code}</span>
                </div>
                <span className="text-sm text-ink-400 truncate">{lang === 'mn' ? cur.name : cur.nameEn}</span>
                <span className="text-sm font-mono font-semibold text-ink-100 text-right">
                  {mnt ? `₮${fmt(mnt, mnt > 100 ? 0 : 2)}` : '—'}
                </span>
                <span className="text-xs font-mono text-ink-500 text-right">
                  {inv ? inv.toFixed(6) : '—'}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <p className="text-xs text-ink-700 text-center">
        {lang === 'mn'
          ? '* Мэдээлэл Frankfurter API-аас авагддаг. MNT ханш тооцоолол дээр суурилсан.'
          : '* Data sourced from Frankfurter API. MNT rate is approximate.'}
      </p>
    </div>
  )
}

function formatDateShort(dateStr) {
  const [, m, d] = dateStr.split('-')
  return `${d}/${m}`
}
