import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Droplets,
  ExternalLink,
  Globe,
  Home,
  Menu,
  Shirt,
  Watch,
  X,
} from 'lucide-react';
import type { AppLanguage, AppRoute, TemplateId } from '../types/store';
import { COPY } from '../utils/i18n';
import { BrandLogo } from './BrandLogo';

interface NavbarProps {
  lang: AppLanguage;
  onNavigate: (route: AppRoute) => void;
  onToggleLang?: () => void;
  agencyName?: string;
}

const MEGA_DEMOS: Array<{
  id: TemplateId;
  icon: typeof Shirt;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
}> = [
  {
    id: 'fashion',
    icon: Shirt,
    titleAr: 'الملابس والأزياء',
    titleEn: 'Fashion & Apparel',
    descAr: 'كولكشنات، مقاسات، وألوان جاهزة للطلب.',
    descEn: 'Lookbooks with sizes, colors & quick bag.',
  },
  {
    id: 'beauty',
    icon: Droplets,
    titleAr: 'العناية والتجميل',
    titleEn: 'Beauty & Skincare',
    descAr: 'سيروم وعطور وباكيدجات عناية منظمة.',
    descEn: 'Serums, fragrance & clean bundle cards.',
  },
  {
    id: 'accessories',
    icon: Watch,
    titleAr: 'الإكسسوارات والجلود',
    titleEn: 'Leather & Watches',
    descAr: 'معرض فاخر للشنط والساعات والإكسسوارات.',
    descEn: 'Crisp detail grids for bags & watches.',
  },
  {
    id: 'home',
    icon: Home,
    titleAr: 'الديكور والبيت',
    titleEn: 'Home & Objects',
    descAr: 'واجهات هادئة للسيراميك والشموع والديكور.',
    descEn: 'Editorial grids for ceramics & interiors.',
  },
];

export function Navbar({ lang, onNavigate, onToggleLang, agencyName = 'Swift Mynd' }: NavbarProps) {
  const t = COPY[lang];
  const isAr = lang === 'ar';
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const megaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (megaRef.current && !megaRef.current.contains(e.target as Node)) {
        setMegaOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMegaOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onEsc);
    };
  }, []);

  const navLinks = [
    { href: '#how-it-works', label: t.navHowItWorks },
    { href: '#capabilities', label: t.navCapabilities },
    { href: '#pricing', label: isAr ? 'الباقات والأسعار' : 'Pricing' },
    { href: '#faq', label: t.navFaq },
  ];

  return (
    <>
      {/* Tier 1: Slim Commercial Utility Top Bar (ThemeForest Style) */}
      <div className="bg-[#0B1120] text-[#D4D4D8] text-[11.5px] border-t-2 border-t-transparent [border-image:linear-gradient(90deg,#2563EB,#6D28D9)_1] border-b border-b-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-9 flex items-center justify-between gap-4">
          <p className="truncate font-medium">
            {isAr
              ? `من ${agencyName} · الدفع عند الاستلام، إنستاباي، فودافون كاش وشحن 27 محافظة جاهزين من أول يوم`
              : `By ${agencyName} · Cash on Delivery, InstaPay, Vodafone Cash & 27-governorate shipping built in`}
          </p>

          <div className="hidden sm:flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'dashboard' })}
              className="hover:text-white transition-colors whitespace-nowrap"
            >
              {t.dashboard}
            </button>
            <span className="text-white/20" aria-hidden="true">|</span>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'login' })}
              className="hover:text-white transition-colors whitespace-nowrap"
            >
              {isAr ? 'دخول' : 'Sign In'}
            </button>
            {onToggleLang && (
              <>
                <span className="text-white/20" aria-hidden="true">|</span>
                <button
                  type="button"
                  onClick={onToggleLang}
                  className="inline-flex items-center gap-1 text-white font-semibold hover:text-[#93C5FD] transition-colors whitespace-nowrap"
                >
                  <Globe className="w-3 h-3" />
                  {t.switchLangLabel}
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Tier 2: Crisp Sticky White Main Header with Mega Dropdown */}
      <header
        className={`sticky top-0 z-40 transition-all duration-200 border-b ${
          scrolled
            ? 'bg-white/98 backdrop-blur-md border-[#CBD5E1] shadow-[0_8px_30px_-18px_rgba(11,17,32,0.22)]'
            : 'bg-white/95 backdrop-blur-md border-[#E2E8F0]'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[72px] flex items-center justify-between gap-4 lg:gap-8">
          {/* Logo */}
          <button
            type="button"
            onClick={() => onNavigate({ page: 'landing' })}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1120] rounded-md shrink-0"
          >
            <BrandLogo tone="light" size="md" label={t.brandName} />
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-7 text-[13.5px] font-semibold text-[#3F3F46]">
            {/* Mega-dropdown trigger for Pre-Built Demos */}
            <div ref={megaRef} className="relative">
              <button
                type="button"
                aria-expanded={megaOpen}
                onClick={() => setMegaOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1 py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  megaOpen ? 'text-[#4F46E5]' : 'hover:text-[#0B1120]'
                }`}
              >
                {t.navTemplates}
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    megaOpen ? 'rotate-180 text-[#4F46E5]' : 'opacity-70'
                  }`}
                />
              </button>

              {megaOpen && (
                <div className="absolute top-full start-0 pt-2 w-[520px] z-50">
                  <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-[0_24px_60px_-20px_rgba(11,17,32,0.25)] p-4">
                    <div className="grid grid-cols-2 gap-2">
                      {MEGA_DEMOS.map((item) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setMegaOpen(false);
                              onNavigate({ page: 'create-store', prefillTemplate: item.id });
                            }}
                            className="group p-3 rounded-xl hover:bg-[#F6F7FB] text-start flex items-start gap-3 transition-colors"
                          >
                            <span className="w-9 h-9 rounded-lg bg-[#EEF2FF] text-[#4F46E5] group-hover:bg-[#4F46E5] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                              <Icon className="w-4 h-4" strokeWidth={1.8} />
                            </span>
                            <div className="min-w-0">
                              <p className="text-[13px] font-bold text-[#0B1120] group-hover:text-[#4F46E5] transition-colors">
                                {isAr ? item.titleAr : item.titleEn}
                              </p>
                              <p className="text-[11.5px] text-[#64748B] leading-snug mt-0.5">
                                {isAr ? item.descAr : item.descEn}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-3 pt-3 border-t border-[#E2E8F0] flex items-center justify-between px-1">
                      <a
                        href="#templates"
                        onClick={() => setMegaOpen(false)}
                        className="text-xs font-semibold text-[#475569] hover:text-[#0B1120] transition-colors"
                      >
                        {isAr ? 'استعرض كل النماذج الحية' : 'Browse all live demos'}
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          setMegaOpen(false);
                          onNavigate({ page: 'design-gallery' });
                        }}
                        className="text-xs font-bold text-[#4F46E5] hover:underline underline-offset-4 inline-flex items-center gap-1"
                      >
                        {isAr ? 'افتح معرض الـ 3 تصاميم' : 'Open 3-Design Gallery'}
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="hover:text-[#4F46E5] transition-colors whitespace-nowrap shrink-0 py-2"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'preview', slug: 'noura-botanicals' })}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold text-[#0B1120] border border-[#CBD5E1] hover:border-[#0B1120] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              {isAr ? 'ديمو حي' : 'Live Demo'}
            </button>

            <button
              type="button"
              onClick={() => onNavigate({ page: 'create-store' })}
              className="px-4 py-2.5 text-[13px] font-bold text-white bg-gradient-to-l from-[#2563EB] to-[#6D28D9] hover:from-[#1D4ED8] hover:to-[#5B21B6] rounded-lg transition-all whitespace-nowrap shrink-0 shadow-[0_8px_22px_-8px_rgba(79,70,229,0.6)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:ring-offset-2"
            >
              {t.ctaGenerate}
            </button>

            <button
              type="button"
              aria-label={mobileOpen ? (isAr ? 'إغلاق القائمة' : 'Close menu') : isAr ? 'فتح القائمة' : 'Open menu'}
              onClick={() => setMobileOpen((prev) => !prev)}
              className="lg:hidden p-2 rounded-lg border border-[#E2E8F0] text-[#0B1120] hover:bg-[#F6F7FB]"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-[#E2E8F0] bg-white px-4 py-4 space-y-3">
            <div className="flex flex-col divide-y divide-[#E2E8F0] text-sm font-semibold text-[#0B1120]">
              <a
                href="#templates"
                onClick={() => setMobileOpen(false)}
                className="py-2.5 hover:text-[#4F46E5]"
              >
                {t.navTemplates}
              </a>
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="py-2.5 hover:text-[#4F46E5]"
                >
                  {link.label}
                </a>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onNavigate({ page: 'design-gallery' });
                }}
                className="py-2.5 text-start text-[#4F46E5]"
              >
                {isAr ? 'معرض الـ 3 تصاميم' : '3-Design Gallery'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onNavigate({ page: 'dashboard' });
                }}
                className="py-2.5 text-start hover:text-[#4F46E5]"
              >
                {t.dashboard}
              </button>
            </div>
            <div className="pt-2 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onNavigate({ page: 'preview', slug: 'noura-botanicals' });
                }}
                className="flex-1 py-2.5 text-xs font-semibold border border-[#CBD5E1] rounded-lg text-[#0B1120]"
              >
                {isAr ? 'جرّب ديمو حي' : 'Live Demo'}
              </button>
              {onToggleLang && (
                <button
                  type="button"
                  onClick={onToggleLang}
                  className="px-4 py-2.5 text-xs font-semibold bg-[#F6F7FB] rounded-lg text-[#0B1120] inline-flex items-center gap-1.5"
                >
                  <Globe className="w-3.5 h-3.5" />
                  {t.switchLangLabel}
                </button>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
