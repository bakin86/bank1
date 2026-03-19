import { useState, useEffect } from 'react'
import { useLang } from '../context/LangContext'
import api from '../utils/api'
import {
  AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell
} from 'recharts'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-ink-900 border border-ink-700 rounded-xl px-4 py-3 shadow-xl text-left">
      <p className="text-xs text-ink-400 mb-1.5">{label}</p>
      {payload.map(p => (
        <p key={p.name} className="text-sm font-semibold font-mono" style={{ color: p.color }}>
          {p.name === 'Орлого' || p.name === 'Income' ? '+' : p.name === 'Зарлага' || p.name === 'Spending' ? '-' : ''}₮{Number(p.value).toLocaleString()}
        </p>
      ))}
    </div>
  )
}

export default function SpendingChart() {
  const { lang } = useLang()
  const [monthlyData, setMonthlyData] = useState([])
  const [typeData, setTypeData] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('monthly')

  useEffect(() => {
    api.get('/transactions?limit=200').then(({ data }) => {
      const txs = data.transactions || []
      buildMonthly(txs)
      buildByType(txs)
    }).finally(() => setLoading(false))
  }, [])

  const buildMonthly = (txs) => {
    const months = {}
    const now = new Date()
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const label = d.toLocaleString(lang === 'mn' ? 'mn-MN' : 'en-US', { month: 'short' })
      months[key] = { month: label, income: 0, spending: 0 }
    }
    txs.forEach(tx => {
      const key = tx.createdAt.slice(0, 7)
      if (!months[key]) return
      const amt = parseFloat(tx.amount)
      if (tx.type === 'DEPOSIT') months[key].income += amt
      if (tx.type === 'WITHDRAWAL' || tx.type === 'TRANSFER') months[key].spending += amt
    })
    setMonthlyData(Object.values(months).map(m => ({
      ...m,
      income: Math.round(m.income),
      spending: Math.round(m.spending),
    })))
  }

  const buildByType = (txs) => {
    const counts = { DEPOSIT: 0, WITHDRAWAL: 0, TRANSFER: 0, PAYMENT: 0 }
    const totals = { DEPOSIT: 0, WITHDRAWAL: 0, TRANSFER: 0, PAYMENT: 0 }
    txs.forEach(tx => {
      counts[tx.type] = (counts[tx.type] || 0) + 1
      totals[tx.type] = (totals[tx.type] || 0) + parseFloat(tx.amount)
    })
    const labels = lang === 'mn'
      ? { DEPOSIT: 'Орлого', WITHDRAWAL: 'Зарлага', TRANSFER: 'Шилжүүлэг', PAYMENT: 'Төлбөр' }
      : { DEPOSIT: 'Income', WITHDRAWAL: 'Spending', TRANSFER: 'Transfer', PAYMENT: 'Payment' }
    const colors = { DEPOSIT: '#10b981', WITHDRAWAL: '#f43f5e', TRANSFER: '#3b82f6', PAYMENT: '#8b5cf6' }
    setTypeData(
      Object.keys(counts)
        .filter(k => counts[k] > 0)
        .map(k => ({ name: labels[k], count: counts[k], total: Math.round(totals[k]), color: colors[k] }))
    )
  }

  const tabs = [
    { id: 'monthly', label: lang === 'mn' ? 'Сарын дүн' : 'Monthly' },
    { id: 'breakdown', label: lang === 'mn' ? 'Төрлөөр' : 'By type' },
  ]

  if (loading) return (
    <div className="card p-6 flex items-center justify-center h-64">
      <div className="w-6 h-6 border-2 border-gold-400 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="font-semibold text-ink-100">
            {lang === 'mn' ? 'Гүйлгээний статистик' : 'Transaction statistics'}
          </h2>
          <p className="text-xs text-ink-500 mt-0.5">
            {lang === 'mn' ? 'Сүүлийн 6 сар' : 'Last 6 months'}
          </p>
        </div>
        <div className="flex gap-1 p-1 bg-ink-800 rounded-lg border border-ink-700">
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                activeTab === tab.id ? 'bg-gold-400 text-ink-950' : 'text-ink-400 hover:text-ink-100'
              }`}>
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Monthly income vs spending */}
      {activeTab === 'monthly' && (
        <>
          <div className="flex items-center gap-5 mb-4">
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              <span className="text-xs text-ink-400">{lang === 'mn' ? 'Орлого' : 'Income'}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-rose-400" />
              <span className="text-xs text-ink-400">{lang === 'mn' ? 'Зарлага' : 'Spending'}</span>
            </div>
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="spendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#f43f5e" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1a1529" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#5f5294', fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: '#5f5294', fontSize: 10 }} tickLine={false} axisLine={false}
                  tickFormatter={v => v >= 1000000 ? `${(v/1000000).toFixed(1)}M` : v >= 1000 ? `${(v/1000).toFixed(0)}К` : v}
                  width={52} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="income"
                  name={lang === 'mn' ? 'Орлого' : 'Income'}
                  stroke="#10b981" strokeWidth={2} fill="url(#incGrad)" dot={false}
                  activeDot={{ r: 4, fill: '#10b981', strokeWidth: 0 }} />
                <Area type="monotone" dataKey="spending"
                  name={lang === 'mn' ? 'Зарлага' : 'Spending'}
                  stroke="#f43f5e" strokeWidth={2} fill="url(#spendGrad)" dot={false}
                  activeDot={{ r: 4, fill: '#f43f5e', strokeWidth: 0 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </>
      )}

      {/* Breakdown by type */}
      {activeTab === 'breakdown' && (
        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={typeData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }} barSize={40}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1a1529" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: '#9ca3af', fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fill: '#5f5294', fontSize: 10 }} tickLine={false} axisLine={false}
                tickFormatter={v => v >= 1000000 ? `${(v/1000000).toFixed(1)}M` : v >= 1000 ? `${(v/1000).toFixed(0)}К` : v}
                width={52} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="total" radius={[6, 6, 0, 0]}>
                {typeData.map(entry => (
                  <Cell key={entry.name} fill={entry.color} opacity={0.85} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Summary row */}
      <div className="grid grid-cols-2 gap-3 mt-5 pt-5 border-t border-ink-800">
        {typeData.map(item => (
          <div key={item.name} className="flex items-center gap-2.5">
            <div className="w-2 h-8 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
            <div>
              <p className="text-xs text-ink-500">{item.name}</p>
              <p className="text-sm font-semibold font-mono text-ink-100">
                ₮{item.total.toLocaleString()}
              </p>
            </div>
            <span className="ml-auto text-xs font-mono text-ink-600">{item.count}x</span>
          </div>
        ))}
      </div>
    </div>
  )
}
