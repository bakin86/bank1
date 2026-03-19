import { useLang } from '../context/LangContext'

export default function LangToggle({ className = '' }) {
  const { lang, toggle, t } = useLang()

  return (
    <button
      onClick={toggle}
      className={`flex items-center gap-1 px-3 py-1.5 rounded-lg border border-ink-700
        hover:border-gold-400/50 hover:bg-ink-800 transition-all duration-150 text-xs font-semibold
        tracking-wider ${className}`}
      title={lang === 'mn' ? 'Switch to English' : 'Монгол хэл рүү солих'}
    >
      <span className={lang === 'mn' ? 'text-gold-400' : 'text-ink-500'}>{t.lang.mn}</span>
      <span className="text-ink-700">/</span>
      <span className={lang === 'en' ? 'text-gold-400' : 'text-ink-500'}>{t.lang.en}</span>
    </button>
  )
}
