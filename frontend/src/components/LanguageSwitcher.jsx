import { Languages } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';

export default function LanguageSwitcher({ darkMode = false, className = '' }) {
  const { language, setLanguage, t } = useLanguage();
  const surfaceClass = darkMode ? 'border-slate-600 bg-slate-900' : 'border-slate-200 bg-white';
  const selectedClass = darkMode ? 'bg-[#d4af37] text-[#003366]' : 'bg-[#0b3156] text-white';
  const idleClass = darkMode ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100';

  return (
    <div
      role="group"
      aria-label={t('switchLanguage')}
      className={`inline-flex h-10 shrink-0 items-center gap-0.5 rounded-lg border p-1 ${surfaceClass} ${className}`}
    >
      <Languages className={`mx-1 hidden h-4 w-4 shrink-0 sm:block ${darkMode ? 'text-[#d4af37]' : 'text-[#0b3156]'}`} aria-hidden="true" />
      <button
        type="button"
        onClick={() => setLanguage('en')}
        aria-pressed={language === 'en'}
        className={`h-7 rounded-md px-2 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#d4af37] ${language === 'en' ? selectedClass : idleClass}`}
      >
        <span className="sm:hidden">EN</span>
        <span className="hidden sm:inline">English</span>
      </button>
      <button
        type="button"
        onClick={() => setLanguage('am')}
        aria-pressed={language === 'am'}
        className={`h-7 rounded-md px-2 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#d4af37] ${language === 'am' ? selectedClass : idleClass}`}
      >
        <span className="sm:hidden">አማ</span>
        <span className="hidden sm:inline">አማርኛ</span>
      </button>
    </div>
  );
}