import { Check, ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../hooks/useLanguage';

function CountryFlag({ language, compact }) {
  const flagSize = compact
    ? 'h-4 w-6'
    : 'h-5 w-7';

  if (language === 'am') {
    return (
      <svg viewBox="0 0 30 20" className={`${flagSize} shrink-0 rounded-[2px] shadow-sm ring-1 ring-black/10`} aria-hidden="true">
        <rect width="30" height="20" fill="#078930" />
        <rect y="6.67" width="30" height="6.66" fill="#FCDD09" />
        <rect y="13.33" width="30" height="6.67" fill="#DA121A" />
        <circle cx="15" cy="10" r="4.25" fill="#0F47AF" />
        <path d="m15 6.6 1 2.35 2.55.15-1.95 1.65.65 2.45-2.25-1.3-2.25 1.3.65-2.45-1.95-1.65 2.55-.15z" fill="#FCDD09" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 60 36" className={`${flagSize} shrink-0 rounded-[2px] shadow-sm ring-1 ring-black/10`} aria-hidden="true">
      <rect width="60" height="36" fill="#012169" />
      <path d="M0 0h6l54 30.6V36h-6L0 5.4zm60 0h-6L0 30.6V36h6L60 5.4z" fill="#fff" />
      <path d="M0 0h2.5L60 33.5V36h-2.5L0 2.5zm60 0h-2.5L0 33.5V36h2.5L60 2.5z" fill="#C8102E" />
      <path d="M0 12h60v12H0zM24 0h12v36H24z" fill="#fff" />
      <path d="M0 15h60v6H0zM27 0h6v36h-6z" fill="#C8102E" />
    </svg>
  );
}

export default function LanguageSwitcher({ darkMode = false, compact = false, className = '', variant = 'select', menuItem = false }) {
  const { language, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const surfaceClass = darkMode ? 'border-slate-600 bg-slate-900' : 'border-slate-200 bg-white';
  const textClass = darkMode ? 'text-slate-100' : 'text-slate-700';

  useEffect(() => {
    if (!open) return undefined;
    const handlePointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        rootRef.current?.querySelector('button[aria-haspopup="menu"]')?.focus();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  if (variant === 'property-admin') {
    const surface = darkMode
      ? 'border-emerald-700 bg-[#0b3023] text-emerald-50'
      : 'border-emerald-200 bg-white text-emerald-950';
    const menuSurface = darkMode
      ? 'border-emerald-800 bg-[#0b3023]'
      : 'border-emerald-200 bg-white';

    return (
      <div ref={rootRef} className={`relative inline-flex ${className}`}>
        {open && (
          <div
            role="menu"
            aria-label={t('switchLanguage')}
            className={`absolute left-0 top-full z-[120] mt-2 w-full min-w-[10rem] overflow-hidden rounded-xl border p-1.5 shadow-xl shadow-emerald-950/15 ${menuSurface}`}
          >
            {[
              { value: 'en', label: 'English' },
              { value: 'am', label: 'አማርኛ' },
            ].map(({ value, label }) => {
              const selected = language === value;
              return (
                <button
                  key={value}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  onClick={() => {
                    setLanguage(value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                    selected
                      ? darkMode ? 'bg-emerald-800 text-white' : 'bg-emerald-100 text-emerald-950'
                      : darkMode ? 'text-emerald-100 hover:bg-emerald-900/70' : 'text-slate-700 hover:bg-emerald-50'
                  }`}
                >
                  <CountryFlag language={value} compact />
                  <span className="flex-1">{label}</span>
                  {selected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        )}
        <button
          type="button"
          role={menuItem ? 'menuitem' : undefined}
          aria-label={t('switchLanguage')}
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
          className={`inline-flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
            menuItem
              ? `h-auto w-full justify-start rounded-lg border border-transparent px-3 py-2.5 shadow-none ${darkMode ? 'hover:bg-emerald-900/70' : 'hover:bg-emerald-50'}`
              : `h-10 rounded-xl border shadow-md hover:border-emerald-500 ${compact ? 'min-w-[7.25rem] px-2.5' : 'min-w-[10rem] px-3'}`
          } ${surface}`}
        >
          <CountryFlag language={language} compact={compact} />
          <span className="flex-1 text-left text-xs font-bold">{compact ? language === 'en' ? 'EN' : 'አማ' : language === 'en' ? 'English' : 'አማርኛ'}</span>
          <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
      </div>
    );
  }

  if (variant === 'segmented') {
    return (
      <div className={`w-full ${className}`}>
        <p className={`mb-2 text-xs font-semibold ${textClass}`}>{t('switchLanguage')}</p>
        <div
          role="group"
          aria-label={t('switchLanguage')}
          className={`grid grid-cols-2 gap-1 rounded-xl p-1 ${darkMode ? 'bg-slate-800' : 'bg-slate-100'}`}
        >
          {[
            { value: 'en', label: 'English' },
            { value: 'am', label: 'አማርኛ' },
          ].map(({ value, label }) => {
            const selected = language === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setLanguage(value)}
                aria-pressed={selected}
                className={`flex min-h-11 items-center justify-center gap-2 rounded-lg border px-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37] ${
                  selected
                    ? 'border-[#003366] bg-[#003366] text-white shadow-sm'
                    : `${darkMode ? 'border-transparent text-slate-200 hover:bg-slate-700' : 'border-transparent text-slate-700 hover:border-slate-200 hover:bg-white'}`
                }`}
              >
                <CountryFlag language={value} compact />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative inline-flex shrink-0 items-center gap-2.5 rounded-md border shadow-sm transition-all duration-200 hover:border-[#5aaee8] hover:shadow-md focus-within:ring-2 focus-within:ring-[#d4af37] ${compact ? 'h-8 min-w-[8.5rem] px-2.5' : 'h-11 min-w-[9.5rem] rounded-lg px-3'} ${surfaceClass} ${textClass} ${className}`}
    >
      <CountryFlag language={language} compact={compact} />
      <span className={`min-w-0 flex-1 truncate font-semibold ${compact ? 'text-xs' : 'text-sm'}`}>
        {language === 'en' ? 'English' : 'አማርኛ'}
      </span>
      <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
      <select
        value={language}
        onChange={(event) => setLanguage(event.target.value)}
        title={language === 'en' ? 'English' : 'አማርኛ'}
        aria-label={t('switchLanguage')}
        className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0 focus-visible:outline-none"
      >
        <option value="en" className="bg-white text-slate-900">English</option>
        <option value="am" className="bg-white text-slate-900">አማርኛ</option>
      </select>
    </div>
  );
}