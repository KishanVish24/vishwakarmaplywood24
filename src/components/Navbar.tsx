import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { Language } from '../types.ts';

interface NavbarProps {
  lang: Language;
  onToggleLang: () => void;
}

export function Navbar({ lang, onToggleLang }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { href: '#products', en: 'Products', hi: 'उत्पाद' },
    { href: '#team', en: 'Carpenters', hi: 'कारीगर टीम' },
    { href: '#work-gallery', en: 'Work Gallery', hi: 'कार्य गैलरी' },
    { href: '#studio', en: 'Design Studio', hi: 'डिज़ाइन स्टूडियो' },
    { href: '#booking', en: 'Track Visit', hi: 'बुकिंग देखें' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#FAFAF8]/95 backdrop-blur-md border-b border-[#E4DFD6]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          className="font-display text-xl font-bold tracking-tight text-[#1C1713] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-700 rounded-sm"
        >
          {lang === 'en' ? 'Vishwakarma' : 'विश्वकर्मा'}
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-700"
        >
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-amber-700 hover:text-[#1C1713] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-amber-700"
            >
              {lang === 'en' ? item.en : item.hi}
            </a>
          ))}
        </nav>

        {/* Zone 3: Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href="#booking"
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-[#1F1610] hover:bg-amber-800 rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-700"
          >
            {lang === 'en' ? 'Book Site Visit' : 'साइट विजिट बुक करें'}
          </a>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#E4DFD6] text-stone-800 hover:bg-stone-100 transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-[#FAFAF8] border-t border-[#E4DFD6] px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-stone-800 hover:bg-stone-100"
            >
              {lang === 'en' ? item.en : item.hi}
            </a>
          ))}
          <div className="pt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                onToggleLang();
                setMobileOpen(false);
              }}
              className="px-4 py-2.5 text-sm font-semibold rounded-lg border border-[#E4DFD6] text-stone-800 bg-white"
            >
              {lang === 'en' ? 'हिंदी में देखें' : 'Switch to English'}
            </button>
            <a
              href="#booking"
              onClick={() => setMobileOpen(false)}
              className="flex-1 text-center px-4 py-2.5 text-sm font-semibold text-white bg-[#1F1610] rounded-lg"
            >
              {lang === 'en' ? 'Book Site Visit' : 'साइट विजिट बुक करें'}
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
