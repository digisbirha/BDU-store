import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BrainCircuit, ChevronRight, Mail, Menu, Moon, Phone, Search, Sun, X } from 'lucide-react';
import { useDarkMode } from '../hooks/useDarkMode';
import { useLanguage } from '../hooks/useLanguage';
import LanguageSwitcher from './LanguageSwitcher';
import bduLogo from '../assets/logo.png';

const navLinks = [
  { name: 'Home', path: '/' },
  { name: 'About Us', path: '/about' },
  { name: 'Features', path: '/features' },
  { name: 'How It Works', path: '/how-it-works' },
  { name: 'Contact Us', path: '/contact' },
];

export default function SharedHeader() {
  const location = useLocation();
  const navigate = useNavigate();
  const { darkMode, toggleDarkMode } = useDarkMode();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { t } = useLanguage();
  const navLabels = {
    Home: 'home',
    'About Us': 'about',
    Features: 'features',
    'How It Works': 'howItWorks',
    'Contact Us': 'contact',
  };
  const localizedNavLinks = navLinks.map((link) => ({ ...link, label: t(navLabels[link.name]) }));
  const headerRef = useRef(null);
  const searchResults = localizedNavLinks.filter((link) =>
    `${link.name} ${link.label}`.toLowerCase().includes(searchText.trim().toLowerCase())
  );

  const closeMenus = () => {
    setSearchOpen(false);
    setMobileMenuOpen(false);
    setSearchText('');
  };

  const goToSearchResult = (path) => {
    navigate(path);
    closeMenus();
  };

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (headerRef.current && !headerRef.current.contains(event.target)) closeMenus();
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') closeMenus();
      if (event.key === '/' && !['INPUT', 'TEXTAREA'].includes(event.target.tagName)) {
        event.preventDefault();
        setSearchOpen(true);
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleSearchKeyDown = (event) => {
    if (event.key === 'Enter' && searchResults[0]) goToSearchResult(searchResults[0].path);
  };

  return (
    <nav
      ref={headerRef}
      className={`${
        darkMode ? 'bg-[#07111f]/95 border-slate-700/80' : 'bg-white/95 border-slate-200'
      } sticky top-0 z-50 border-b backdrop-blur-md transition-colors duration-300`}
    >
      <div className="bg-[#5aaee8] text-white">
        <div className="mx-auto flex h-8 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3 text-[9px] font-semibold sm:gap-5 sm:text-[10px]">
            <a href="tel:+251583209653" className="inline-flex shrink-0 items-center gap-1.5 transition hover:text-[#082c4d]">
              <Phone size={13} aria-hidden="true" />
              <span>+251 58 320 9653</span>
            </a>
            <a href="mailto:bduinfo@bdu.edu.et" className="inline-flex items-center gap-1.5 transition hover:text-[#082c4d]">
              <Mail size={13} aria-hidden="true" />
              <span>bduinfo@bdu.edu.et</span>
            </a>
          </div>
          <div className="hidden shrink-0 items-center gap-1.5 lg:flex">
            <LanguageSwitcher darkMode={darkMode} compact />
            <div className="relative flex">
              <div
                className={`flex items-center overflow-hidden rounded-full border transition-all duration-200 ${
                  searchOpen
                    ? 'w-48 border-[#5aaee8]/60 bg-[#07111f]/95'
                    : 'w-0 border-transparent bg-transparent opacity-0 pointer-events-none'
                }`}
              >
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  placeholder={t('searchPages')}
                  className="w-full bg-transparent px-2.5 py-1 text-xs text-white placeholder-slate-400 outline-none"
                  aria-label={t('searchPages')}
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setSearchOpen((previous) => !previous);
                  setMobileMenuOpen(false);
                  setSearchText('');
                }}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-[#003366] text-white shadow-sm transition hover:bg-[#0b4f8a]"
                aria-label={t('toggleSearch')}
                aria-expanded={searchOpen}
                title={t('searchPages')}
              >
                {searchOpen ? <X size={15} /> : <Search size={15} />}
              </button>
              {searchOpen && searchText.trim() && (
                <div className="absolute right-0 top-9 z-50 w-48 overflow-hidden rounded-lg border border-[#5aaee8]/50 bg-[#07111f] text-left shadow-xl shadow-black/30">
                  {searchResults.length > 0 ? searchResults.map((link) => (
                    <button
                      key={link.name}
                      type="button"
                      onClick={() => goToSearchResult(link.path)}
                      className="block w-full px-3 py-2 text-left text-sm text-[#d9efff] transition hover:bg-[#003366] hover:text-white"
                    >
                      {link.label}
                    </button>
                  )) : (
                    <p className="px-3 py-2 text-sm text-[#a7c9e3]">{t('noSmartPageMatches')}</p>
                  )}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => toggleDarkMode()}
              className={`flex h-7 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-full px-2.5 text-[10px] font-bold shadow-sm transition ${
                darkMode ? 'bg-[#d4af37] text-[#003366]' : 'border border-white/70 bg-white text-[#003366] hover:bg-blue-50'
              }`}
              aria-label={darkMode ? t('switchToLightMode') : t('switchToDarkMode')}
              aria-pressed={darkMode}
              title={darkMode ? t('switchToLightMode') : t('switchToDarkMode')}
            >
              {darkMode ? <Sun size={13} /> : <Moon size={13} />}
              <span>{darkMode ? t('light') : t('dark')}</span>
            </button>
            <Link
              to="/login"
              onClick={closeMenus}
              className="inline-flex h-7 min-w-[68px] items-center justify-center rounded-full border border-[#d4af37]/50 bg-[#003366] px-3 text-[10px] font-bold text-white shadow-sm transition hover:bg-[#0b4f8a]"
              aria-label={t('login')}
            >
              {t('login')}
            </Link>
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Logo & Brand */}
          <Link to="/" onClick={closeMenus} className="flex shrink-0 items-center gap-3 group">
            <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border border-[#d4af37]/60 bg-white shadow-lg shadow-[#003366]/15 ring-1 ring-[#d4af37]/50 transition-transform duration-200 group-hover:scale-105">
              <img src={bduLogo} alt="BDU logo" className="h-full w-full object-cover" />
            </div>

            <div className="leading-tight">
              <div className={`flex items-center gap-2 ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                <BrainCircuit size={14} className={darkMode ? 'text-[#d4af37]' : 'text-[#003366]'} aria-hidden="true" />
                <h1 className={`text-base font-black tracking-[-0.03em] sm:text-lg ${darkMode ? 'text-white' : 'text-[#003366]'}`}>BDU Smart Store</h1>
              </div>

                <p className={`mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] ${darkMode ? 'text-[#d4af37]' : 'text-[#003366]'}`}>
                {t('universityName')}
              </p>

              <p className={`mt-2 hidden max-w-[420px] text-[10px] font-medium md:block ${darkMode ? 'text-[#b9d8ee]' : 'text-slate-600'}`}>
                {t('universityMotto')}
              </p>
            </div>
          </Link>

          {/* Desktop Navigation Menu */}
          <div className="hidden flex-1 items-center justify-center md:flex">
            {localizedNavLinks.map((link) => {
              const active = location.pathname === link.path;
              return (
                <Link
                  key={link.name}
                  to={link.path}
                  onClick={closeMenus}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 ${
                      active
                      ? darkMode ? 'border border-[#d4af37]/40 bg-[#003366] text-white shadow-lg shadow-[#003366]/20' : 'border border-[#d4af37]/40 bg-[#f8f1d8] text-[#003366] shadow-sm'
                      : darkMode ? 'text-[#b9d8ee] hover:bg-[#003366]/50 hover:text-white' : 'text-slate-700 hover:bg-[#eef5ff] hover:text-[#003366]'
                  }`}
                  aria-current={active ? 'page' : undefined}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>

          {/* Right Actions */}
          <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
            <div className="lg:hidden">
              <LanguageSwitcher darkMode={darkMode} />
            </div>
            {/* Search Bar */}
            <div className="relative hidden sm:flex lg:hidden">
              <div
                className={`flex items-center overflow-hidden rounded-full border transition-all duration-200 ${
                  searchOpen
                    ? 'w-48 border-[#5aaee8]/60 bg-[#07111f]/95'
                    : 'w-0 border-transparent bg-transparent opacity-0 pointer-events-none'
                }`}
              >
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  placeholder={t('searchPages')}
                  className="w-full bg-transparent px-3 py-2 text-sm text-white placeholder-slate-400 outline-none"
                  aria-label={t('searchPages')}
                  autoFocus={searchOpen}
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setSearchOpen((previous) => !previous);
                  setMobileMenuOpen(false);
                  setSearchText('');
                }}
                className={`flex h-10 w-10 items-center justify-center rounded-full text-white shadow-md transition ${
                  searchOpen ? 'bg-[#003366] shadow-[#003366]/30' : 'bg-[#003366] shadow-[#003366]/25 hover:bg-[#0b4f8a]'
                }`}
                aria-label={t('toggleSearch')}
                aria-expanded={searchOpen}
                title={t('searchPages')}
              >
                {searchOpen ? <X size={18} /> : <Search size={18} />}
              </button>

              {searchOpen && searchText.trim() && (
                <div className="absolute right-0 top-12 z-50 w-48 overflow-hidden rounded-xl border border-[#5aaee8]/50 bg-[#07111f] shadow-xl shadow-black/30">
                  {searchResults.length > 0 ? searchResults.map((link) => (
                    <button
                      key={link.name}
                      type="button"
                      onClick={() => goToSearchResult(link.path)}
                      className="block w-full px-3 py-2 text-left text-sm text-[#d9efff] transition hover:bg-[#003366] hover:text-white"
                    >
                      {link.label}
                    </button>
                  )) : (
                    <p className="px-3 py-2 text-sm text-[#a7c9e3]">{t('noSmartPageMatches')}</p>
                  )}
                </div>
              )}
            </div>

            {/* Dark Mode Toggle */}
            <button
              type="button"
              onClick={() => toggleDarkMode()}
                className={`hidden h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-bold shadow-md transition sm:flex lg:hidden ${
                darkMode ? 'bg-[#d4af37] text-[#003366] shadow-[#d4af37]/30' : 'border border-[#d4af37]/50 bg-white text-[#003366] shadow-[#d4af37]/20 hover:border-[#003366] hover:text-[#003366]'
              }`}
              aria-label={darkMode ? t('switchToLightMode') : t('switchToDarkMode')}
              aria-pressed={darkMode}
              title={darkMode ? t('switchToLightMode') : t('switchToDarkMode')}
            >
              {darkMode ? <Sun size={16} /> : <Moon size={16} />}
              <span>{darkMode ? t('light') : t('dark')}</span>
            </button>

            {/* Login Button */}
              <Link
              to="/login"
              onClick={closeMenus}
              className="ml-1 hidden min-w-[84px] shrink-0 items-center justify-center rounded-full border border-[#d4af37]/50 bg-[#003366] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#003366]/30 transition hover:bg-[#0b4f8a] hover:shadow-[#003366]/40 active:scale-95 sm:flex lg:hidden lg:ml-5"
              aria-label={t('login')}
            >
              {t('login')}
            </Link>

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen((previous) => !previous);
                setSearchOpen(false);
              }}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#003366] text-white shadow-md shadow-[#003366]/25 transition hover:bg-[#0b4f8a] md:hidden"
              aria-label={t('toggleMobileMenu')}
              aria-expanded={mobileMenuOpen}
              title={t('toggleMobileMenu')}
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#5aaee8]/30 bg-[#07111f]/95 backdrop-blur-sm">
            <div className="space-y-3 px-2 py-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-300" size={16} />
                <input
                  type="search"
                  value={searchText}
                  onChange={(event) => setSearchText(event.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  placeholder={t('searchPages')}
                  aria-label={t('searchPages')}
                  className="w-full rounded-xl border border-[#5aaee8]/40 bg-[#07111f] py-2.5 pl-10 pr-3 text-sm text-white placeholder-[#a7c9e3] outline-none focus:border-[#d4af37]"
                />
                {searchText.trim() && (
                  <div className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-xl border border-[#5aaee8]/50 bg-[#07111f] shadow-xl shadow-black/30">
                    {searchResults.length > 0 ? searchResults.map((link) => (
                      <button
                        key={link.name}
                        type="button"
                        onClick={() => goToSearchResult(link.path)}
                        className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm text-[#d9efff] transition hover:bg-[#003366] hover:text-white"
                      >
                        {link.label}
                        <ChevronRight size={15} />
                      </button>
                    )) : (
                      <p className="px-3 py-2.5 text-sm text-[#a7c9e3]">{t('noSmartPageMatches')}</p>
                    )}
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-1">
              {localizedNavLinks.map((link) => {
                const active = location.pathname === link.path;
                return (
                  <Link
                    key={link.name}
                    to={link.path}
                    onClick={closeMenus}
                    className={`flex items-center justify-between rounded-lg px-4 py-2.5 text-sm font-medium transition-all ${
                      active
                        ? 'border border-[#d4af37]/60 bg-[#003366] text-white'
                        : 'text-[#b9d8ee] hover:bg-[#003366]/50 hover:text-white'
                    }`}
                  >
                    {link.label}
                    <ChevronRight size={16} />
                  </Link>
                );
              })}
              </div>
              <div className="grid grid-cols-2 gap-2 border-t border-[#5aaee8]/25 pt-3">
                <button
                  type="button"
                  onClick={() => toggleDarkMode()}
                  aria-label={darkMode ? t('switchToLightMode') : t('switchToDarkMode')}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#5aaee8]/40 bg-[#071f3b] px-3 text-sm font-semibold text-white"
                >
                  {darkMode ? <Sun size={16} /> : <Moon size={16} />}
                  {darkMode ? t('light') : t('dark')}
                </button>
                <Link
                  to="/login"
                  onClick={closeMenus}
                  className="inline-flex h-10 items-center justify-center rounded-lg bg-[#d4af37] px-3 text-sm font-bold text-[#003366]"
                >
                  {t('login')}
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
