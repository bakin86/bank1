import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLang } from '../context/LangContext'
import api from '../utils/api'
import { formatCurrency, maskAccountNumber } from '../utils/format'

const MONGOLIAN_BANKS = [
  { id: 'internal', name: 'Vault (Дотоод)', code: 'VAULT', logo: '🏦' },
  { id: 'khan',     name: 'Хаан Банк',      code: 'KHAN',  logo: '🦅' },
  { id: 'golomt',   name: 'Голомт Банк',    code: 'GOLOMT',logo: '🔷' },
  { id: 'tdb',      name: 'ТД Банк',         code: 'TDB',   logo: '🏛' },
  { id: 'xac',      name: 'ХАС Банк',        code: 'XAC',   logo: '💎' },
  { id: 'state',    name: 'Төрийн Банк',     code: 'STATE', logo: '⭐' },
  { id: 'ard',      name: 'Ард Банк',         code: 'ARD',   logo: '🔴' },
  { id: 'capitron', name: 'Капитрон Банк',   code: 'CAP',   logo: '🟡' },
  { id: 'bogd',     name: 'Богд Банк',        code: 'BOGD',  logo: '🟣' },
  { id: 'trade',    name: 'Кредит Банк',     code: 'CREDIT',logo: '🟢' },
]

const ACCOUNT_TYPES = [
  { value: 'CHECKING', label: 'Харилцах данс' },
  { value: 'SAVINGS',  label: 'Хадгаламжийн данс' },
  { value: 'CREDIT',   label: 'Кредит данс' },
]

const generateAccountNumber = () => 'BNK' + Math.floor(Math.random() * 9000000000 + 1000000000)

export default function Transfer() {
  const navigate = useNavigate()
  const { t } = useLang()

  // Views: 'transfer' | 'new-account'
  const [view, setView] = useState('transfer')

  const [accounts, setAccounts] = useState([])
  const [selectedBank, setSelectedBank] = useState('internal')
  const [form, setForm] = useState({
    fromAccountId: '',
    toAccountNumber: '',
    amount: '',
    description: '',
  })
  const [newAccountForm, setNewAccountForm] = useState({
    accountType: 'CHECKING',
  })

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const fetchAccounts = () =>
    api.get('/accounts').then(r => {
      setAccounts(r.data)
      if (r.data.length > 0)
        setForm(p => ({ ...p, fromAccountId: r.data[0].id }))
    })

  useEffect(() => { fetchAccounts() }, [])

  const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }))

  // ── Transfer submit ──────────────────────────────────────────────────────
  const handleTransferSubmit = async e => {
    e.preventDefault()
    setError(''); setSuccess('')

    const amount = parseFloat(form.amount)
    if (!amount || amount <= 0) { setError(t.errors.validAmount); return }
    if (!form.toAccountNumber.trim()) { setError(t.errors.enterAccountNumber); return }

    setLoading(true)
    try {
      const bank = MONGOLIAN_BANKS.find(b => b.id === selectedBank)
      const desc = form.description || `${bank?.name ?? ''} шилжүүлэг`

      if (selectedBank === 'internal') {
        await api.post('/transactions/transfer', {
          fromAccountId: form.fromAccountId,
          toAccountNumber: form.toAccountNumber.trim(),
          amount,
          description: desc,
        })
      } else {
        // External bank: treat as withdrawal with bank info in description
        await api.post('/transactions/withdraw', {
          accountId: form.fromAccountId,
          amount,
          description: `${bank.name} → ${form.toAccountNumber.trim()}${form.description ? ' · ' + form.description : ''}`,
        })
      }

      setSuccess(t.transfer.successTransfer)
      setForm(p => ({ ...p, amount: '', toAccountNumber: '', description: '' }))
      setTimeout(() => navigate('/transactions'), 1800)
    } catch (err) {
      setError(err.response?.data?.error || t.errors.transactionFailed)
    } finally {
      setLoading(false)
    }
  }

  // ── New account submit ───────────────────────────────────────────────────
  const handleNewAccount = async e => {
    e.preventDefault()
    setError(''); setSuccess('')
    setLoading(true)
    try {
      // Call backend to create account for current user
      // We'll use a self-service endpoint via auth/me approach
      await api.post('/accounts/create', {
        accountType: newAccountForm.accountType,
        accountNumber: generateAccountNumber(),
      })
      setSuccess(t.transfer.newAccountSuccess)
      await fetchAccounts()
      setTimeout(() => {
        setSuccess('')
        setView('transfer')
      }, 1500)
    } catch (err) {
      setError(err.response?.data?.error || 'Данс нээхэд алдаа гарлаа')
    } finally {
      setLoading(false)
    }
  }

  const selectedAccount = accounts.find(a => a.id === form.fromAccountId)
  const bank = MONGOLIAN_BANKS.find(b => b.id === selectedBank)

  return (
    <div className="p-8 max-w-2xl animate-fade-in">
      {/* Header with tab switcher */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink-50">{t.transfer.title}</h1>
          <p className="text-ink-500 text-sm mt-1">{t.transfer.subtitle}</p>
        </div>
        <button
          onClick={() => { setView(v => v === 'transfer' ? 'new-account' : 'transfer'); setError(''); setSuccess('') }}
          className="flex items-center gap-2 btn-ghost text-sm py-2 px-4"
        >
          {view === 'transfer' ? (
            <>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                <circle cx="12" cy="12" r="10"/><path d="M12 8v8M8 12h8"/>
              </svg>
              {t.transfer.newAccount}
            </>
          ) : (
            <>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                <path d="M7 16V4m0 0L4 7m3-3 3 3M17 8v12"/>
              </svg>
              {t.transfer.backToTransfer}
            </>
          )}
        </button>
      </div>

      {/* ── Transfer view ── */}
      {view === 'transfer' && (
        <form onSubmit={handleTransferSubmit} className="space-y-5">

          {/* Bank selector */}
          <div>
            <label className="label">{t.transfer.selectBank}</label>
            <div className="grid grid-cols-2 gap-2 mb-1">
              {MONGOLIAN_BANKS.map(b => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => { setSelectedBank(b.id); setForm(p => ({ ...p, toAccountNumber: '' })) }}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-sm font-medium transition-all duration-150 text-left ${
                    selectedBank === b.id
                      ? 'border-gold-400 bg-gold-400/10 text-gold-400'
                      : 'border-ink-700 bg-ink-800/50 text-ink-400 hover:border-ink-600 hover:text-ink-200'
                  }`}
                >
                  <span className="text-base leading-none">{b.logo}</span>
                  <span className="truncate">{b.name}</span>
                  {selectedBank === b.id && (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-3.5 h-3.5 ml-auto flex-shrink-0">
                      <path d="M5 13l4 4L19 7"/>
                    </svg>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-ink-800" />

          {/* From account */}
          <div>
            <label className="label">{t.transfer.fromAccount}</label>
            <select
              name="fromAccountId"
              value={form.fromAccountId}
              onChange={handleChange}
              className="input-field"
            >
              {accounts.map(a => (
                <option key={a.id} value={a.id}>
                  {t.dashboard?.accountTypes?.[a.accountType] ?? a.accountType} · {maskAccountNumber(a.accountNumber)} · {formatCurrency(a.balance, 'MNT')}
                </option>
              ))}
            </select>
          </div>

          {/* Balance preview */}
          {selectedAccount && (
            <div className="card px-4 py-3 flex items-center justify-between">
              <span className="text-xs text-ink-500">{t.transfer.availableBalance}</span>
              <span className="font-mono font-semibold text-ink-100 text-sm">
                {formatCurrency(selectedAccount.balance, 'MNT')}
              </span>
            </div>
          )}

          {/* To account number */}
          <div>
            <label className="label">
              {selectedBank === 'internal' ? t.transfer.toAccountNumber : t.transfer.toAccountNumberExt}
              {selectedBank !== 'internal' && (
                <span className="ml-2 text-gold-400 normal-case font-normal">— {bank?.name}</span>
              )}
            </label>
            <input
              name="toAccountNumber"
              value={form.toAccountNumber}
              onChange={handleChange}
              className="input-field font-mono"
              placeholder={selectedBank === 'internal' ? 'BNK1234567890' : t.transfer.accountNumberPlaceholder}
              required
            />
          </div>

          {/* Amount */}
          <div>
            <label className="label">{t.transfer.amount}</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-400 font-medium text-sm">₮</span>
              <input
                name="amount"
                type="number"
                step="1"
                min="1"
                value={form.amount}
                onChange={handleChange}
                className="input-field pl-8 font-mono"
                placeholder="0"
                required
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="label">
              {t.transfer.description}{' '}
              <span className="normal-case text-ink-600">{t.transfer.descriptionOptional}</span>
            </label>
            <input
              name="description"
              value={form.description}
              onChange={handleChange}
              className="input-field"
              placeholder={t.transfer.descriptionTransferPlaceholder}
            />
          </div>

          {/* Alerts */}
          {error && (
            <div className="px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">{error}</div>
          )}
          {success && (
            <div className="px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm flex items-center gap-2">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-4 h-4 flex-shrink-0">
                <path d="M5 13l4 4L19 7"/>
              </svg>
              {success}{t.transfer.redirecting}
            </div>
          )}

          <button type="submit" disabled={loading || !!success} className="btn-primary w-full flex items-center justify-center gap-2">
            {loading ? (
              <><div className="w-4 h-4 border-2 border-ink-950/40 border-t-ink-950 rounded-full animate-spin" />{t.transfer.processing}</>
            ) : (
              <>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                  <path d="M12 5v14M5 12l7-7 7 7"/>
                </svg>
                {t.transfer.submitTransfer}
              </>
            )}
          </button>

          {/* Info */}
          <div className="card p-5 space-y-2">
            <p className="text-xs font-semibold text-ink-400 uppercase tracking-wider">{t.transfer.infoTitle}</p>
            <ul className="space-y-1.5 text-sm text-ink-500">
              {(selectedBank === 'internal' ? t.transfer.infoTransfer : t.transfer.infoExternal).map((line, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-gold-400 mt-0.5 flex-shrink-0">·</span>{line}
                </li>
              ))}
              <li className="flex items-start gap-2">
                <span className="text-gold-400 mt-0.5 flex-shrink-0">·</span>{t.transfer.infoGeneral}
              </li>
            </ul>
          </div>
        </form>
      )}

      {/* ── New account view ── */}
      {view === 'new-account' && (
        <form onSubmit={handleNewAccount} className="space-y-6">
          <div className="card p-6 space-y-1">
            <p className="font-semibold text-ink-100">{t.transfer.newAccountTitle}</p>
            <p className="text-sm text-ink-500">{t.transfer.newAccountSubtitle}</p>
          </div>

          <div>
            <label className="label">{t.transfer.accountType}</label>
            <div className="space-y-2">
              {ACCOUNT_TYPES.map(type => (
                <label
                  key={type.value}
                  className={`flex items-center gap-4 p-4 rounded-xl border cursor-pointer transition-all duration-150 ${
                    newAccountForm.accountType === type.value
                      ? 'border-gold-400 bg-gold-400/5'
                      : 'border-ink-700 hover:border-ink-600'
                  }`}
                >
                  <input
                    type="radio"
                    name="accountType"
                    value={type.value}
                    checked={newAccountForm.accountType === type.value}
                    onChange={e => setNewAccountForm({ accountType: e.target.value })}
                    className="accent-yellow-400 w-4 h-4"
                  />
                  <div>
                    <p className={`font-medium text-sm ${newAccountForm.accountType === type.value ? 'text-gold-400' : 'text-ink-200'}`}>
                      {type.label}
                    </p>
                    <p className="text-xs text-ink-500 mt-0.5">
                      {type.value === 'CHECKING' && t.transfer.checkingDesc}
                      {type.value === 'SAVINGS'  && t.transfer.savingsDesc}
                      {type.value === 'CREDIT'   && t.transfer.creditDesc}
                    </p>
                  </div>
                  {newAccountForm.accountType === type.value && (
                    <div className="ml-auto w-5 h-5 rounded-full bg-gold-400 flex items-center justify-center">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="w-3 h-3 text-ink-950">
                        <path d="M5 13l4 4L19 7"/>
                      </svg>
                    </div>
                  )}
                </label>
              ))}
            </div>
          </div>

          {error && (
            <div className="px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">{error}</div>
          )}
          {success && (
            <div className="px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm flex items-center gap-2">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-4 h-4 flex-shrink-0">
                <path d="M5 13l4 4L19 7"/>
              </svg>
              {success}
            </div>
          )}

          <button type="submit" disabled={loading || !!success} className="btn-primary w-full flex items-center justify-center gap-2">
            {loading ? (
              <><div className="w-4 h-4 border-2 border-ink-950/40 border-t-ink-950 rounded-full animate-spin" />{t.transfer.processing}</>
            ) : t.transfer.openAccount}
          </button>
        </form>
      )}
    </div>
  )
}
