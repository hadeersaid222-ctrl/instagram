import type { AppLanguage, AppRoute } from '../types/store';
import { COPY } from '../utils/i18n';
import { BrandLogo } from './BrandLogo';

interface NavbarProps {
  lang: AppLanguage;
  onNavigate: (route: AppRoute) => void;
}

export function Navbar({ lang, onNavigate }: NavbarProps) {
  const t = COPY[lang];

  return (
    <header className="sticky top-0 z-40 bg-[#F8F6FB]/92 backdrop-blur-md border-b border-[#E6DFF0]">
      <div className="max-w-7xl mx-auto px-6 h-[68px] flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onNavigate({ page: 'landing' })}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] rounded-lg shrink-0"
        >
          <BrandLogo tone="light" size="md" label={t.brandName} />
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#4A3F55]">
          <a
            href="#how-it-works"
            className="hover:text-[#1B1023] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {t.navHowItWorks}
          </a>
          <a
            href="#templates"
            className="hover:text-[#1B1023] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {t.navTemplates}
          </a>
          <a
            href="#capabilities"
            className="hover:text-[#1B1023] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {t.navCapabilities}
          </a>
          <a
            href="#faq"
            className="hover:text-[#1B1023] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {t.navFaq}
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'create-store' })}
            className="px-4 py-2 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F8F6FB]"
          >
            {t.ctaGenerate}
          </button>
        </div>
      </div>
    </header>
  );
}
