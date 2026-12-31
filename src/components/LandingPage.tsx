import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  ArrowUpLeft,
  ArrowUpRight,
  Bot,
  Check,
  ChevronDown,
  Columns2,
  CreditCard,
  ExternalLink,
  FileSpreadsheet,
  Globe,
  Layers,
  Megaphone,
  Minus,
  Package,
  Palette,
  SearchCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Store,
  Truck,
  Type,
  Wand2,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  AppRoute,
  SeasonalPackId,
  SocialPlatform,
  StoreProject,
} from '../types/store';
import { SWIFT_OPTIONAL_ADDONS, SWIFT_SETUP_SERVICES, SWIFT_STORE_PLANS } from '../utils/storeReadiness';
import { COPY } from '../utils/i18n';
import {
  ARABIC_FONT_OPTIONS,
  SEASONAL_PACKS,
  STYLE_PRESETS,
  type ArabicFontChoice,
} from '../utils/salesBoosters';
import { ASSET_IMAGES } from '../utils/seedData';
import { validateSocialProfileUrl } from '../utils/storeLogic';
import {
  READY_TEMPLATES,
  TEMPLATE_GALLERY_FILTERS,
  type ReadyTemplateIdea,
  type TemplateGalleryFilter,
} from '../utils/templateCatalog';
import { BrandLogo } from './BrandLogo';
import { FreeToolsSection } from './FreeToolsSection';
import { GrowthShowcaseSection } from './GrowthShowcaseSection';
import { MarketingGrowthSections } from './MarketingGrowthSections';
import { Navbar } from './Navbar';
import { SafeImage } from './SafeImage';
import { TemplateCompareModal } from './TemplateCompareModal';
import { TemplatePickModal } from './TemplatePickModal';

interface LandingPageProps {
  lang: AppLanguage;
  onToggleLang: () => void;
  projects: StoreProject[];
  agencyName: string;
  partnerModeEnabled?: boolean;
  partnerTagline?: string;
  onNavigate: (route: AppRoute) => void;
  onOpenLeadModal: () => void;
}

type HeroPreviewKey = 'd1' | 'd2' | 'd3';

const HERO_DIRECTIONS: Record<
  HeroPreviewKey,
  {
    code: string;
    labelEn: string;
    labelAr: string;
    surface: string;
    headerBg: string;
    headerInk: string;
    text: string;
    primary: string;
    border: string;
    serif: boolean;
    centered: boolean;
    summaryEn: string;
    summaryAr: string;
  }
> = {
  d1: {
    code: 'D1',
    labelEn: 'Editorial',
    labelAr: 'نهاري',
    surface: '#FFFFFF',
    headerBg: '#0B1120',
    headerInk: '#FFFFFF',
    text: '#0B1120',
    primary: '#4F46E5',
    border: '#E2E8F0',
    serif: true,
    centered: false,
    summaryEn: 'Crisp light canvas · Editorial storefront',
    summaryAr: 'خلفية فاتحة هادية · تنظيم كلاسيك راقي',
  },
  d2: {
    code: 'D2',
    labelEn: 'Noir',
    labelAr: 'داكن',
    surface: '#0F172A',
    headerBg: '#060A13',
    headerInk: '#FFFFFF',
    text: '#F4F4F5',
    primary: '#3B82F6',
    border: '#27272A',
    serif: false,
    centered: true,
    summaryEn: 'Deep obsidian flagship · High-contrast layout',
    summaryAr: 'واجهة داكنة فخمة · تباين عالي للصور',
  },
  d3: {
    code: 'D3',
    labelEn: 'Atelier',
    labelAr: 'بوتيك',
    surface: '#F5F2EC',
    headerBg: '#FFFFFF',
    headerInk: '#1A1816',
    text: '#1A1816',
    primary: '#3730A3',
    border: '#E1DBD1',
    serif: true,
    centered: true,
    summaryEn: 'Warm stone & pine · Boutique masthead',
    summaryAr: 'ألوان طبيعية دافئة · ستايل بوتيك هادئ',
  },
};

const ECOSYSTEM_MARKS = [
  { ar: 'إنستاباي', en: 'InstaPay' },
  { ar: 'فودافون كاش', en: 'Vodafone Cash' },
  { ar: 'الدفع عند الاستلام', en: 'Cash on Delivery' },
  { ar: 'بوسطة', en: 'Bosta' },
  { ar: 'أرامكس', en: 'Aramex' },
  { ar: 'Paymob / فوري', en: 'Paymob / Fawry' },
  { ar: 'واتساب بزنس', en: 'WhatsApp Business' },
  { ar: 'Meta & TikTok Pixel', en: 'Meta & TikTok Pixel' },
];

const FAQS: Array<{ qEn: string; aEn: string; qAr: string; aAr: string }> = [
  {
    qEn: 'Can I build a storefront if my Instagram page is private or brand new?',
    aEn: 'Yes. If automatic profile reading is unavailable, upload your logo and product photos directly and enter a short bio to generate the complete multi-page design.',
    qAr: 'ينفع أعمل موقع لو صفحتي برايفت أو لسه جديدة؟',
    aAr: 'أيوه طبعًا. لو السحب التلقائي مش متاح أو الصفحة معليهاش بوستات لسه، تقدر ترفع اللوجو والصور بإيدك وتكتب وصف قصير وهنجهزلك التصميم كامل في ثواني.',
  },
  {
    qEn: 'Does every brand get its own independent preview link and catalog?',
    aEn: 'Yes. Each project maintains isolated colors, products, orders, shipping rates, and an expiring preview link under one workspace.',
    qAr: 'كل براند بياخد لينك معاينة وبيانات لوحده؟',
    aAr: 'بالظبط. كل مشروع ليه ألوانه ومنتجاته وأوردراته وأسعار الشحن الخاصة بيه، ولينك معاينة مستقل تقدر تبعته للعميل على واتساب فورًا.',
  },
  {
    qEn: 'What is included when I move from preview to a live store?',
    aEn: 'You get full cart checkout with Egypt governorate shipping, coupons, COD / InstaPay / Vodafone Cash, single-product ad funnels, order tracking by phone, and optional custom domain or Paymob/Bosta setup.',
    qAr: 'إيه اللي باخده لما أحوّل المعاينة لمتجر شغال؟',
    aAr: 'سلة شراء كاملة بشحن 27 محافظة مصرية، كوبونات خصم، دفع عند الاستلام وإنستاباي وفودافون كاش، صفحة بيع مباشر لكل منتج، تتبع الطلبات برقم الموبايل، ولوحة لإدارة الأوردرات.',
  },
  {
    qEn: 'Are product prices ever invented automatically?',
    aEn: 'No. You enter and confirm every price yourself. Items without a confirmed price clearly display "Price on request".',
    qAr: 'هل الموقع بيألف أسعار من دماغه؟',
    aAr: 'لا خالص. إنت اللي بتحدد وتأكد كل سعر بنفسك، وأي منتج أو خدمة من غير سعر بتظهر بوضوح بعبارة «السعر عند الطلب».',
  },
  {
    qEn: 'Can I migrate my store to Swift Store from another platform?',
    aEn: 'Yes. From Settings › Data Import you can migrate products directly from Shopify, WooCommerce, Easy Orders, or Wuilt, or upload an Excel/CSV file from the Products page.',
    qAr: 'هل أقدر أنقل متجري لـ Swift Store من منصة تانية؟',
    aAr: 'أيوه. من «الإعدادات ‹ استيراد البيانات» تقدر تنقل منتجاتك مباشرة من Shopify أو WooCommerce أو Easy Orders أو Wuilt، أو ترفعها بملف Excel أو CSV من صفحة المنتجات من أي منصة.',
  },
];

export function LandingPage({
  lang,
  onToggleLang,
  projects,
  agencyName,
  partnerModeEnabled,
  partnerTagline,
  onNavigate,
  onOpenLeadModal,
}: LandingPageProps) {
  const t = COPY[lang];
  const isAr = lang === 'ar';
  const [urlInput, setUrlInput] = useState('');
  const [platform, setPlatform] = useState<SocialPlatform>('instagram');
  const [urlError, setUrlError] = useState('');
  const [heroDir, setHeroDir] = useState<HeroPreviewKey>('d1');
  const [demoFilter, setDemoFilter] = useState<TemplateGalleryFilter>('all');
  const [selectedTemplate, setSelectedTemplate] = useState<ReadyTemplateIdea | null>(null);
  const [stylePresetId, setStylePresetId] = useState<string>('default');
  const [fontChoice, setFontChoice] = useState<ArabicFontChoice>('ibm_plex');

  useEffect(() => {
    try {
      const refCode = new URLSearchParams(window.location.search).get('ref')?.trim();
      if (!refCode) return;
      const key = `swift_ref_tracked_${refCode.toUpperCase()}`;
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, '1');
      window.sessionStorage.setItem('swift_ref_code', refCode.toUpperCase());
      fetch(`/api/referrals/${encodeURIComponent(refCode)}/click`, { method: 'POST' }).catch(() => {});
    } catch {
      // ignore storage errors
    }
  }, []);
  const [seasonalPreview, setSeasonalPreview] = useState<SeasonalPackId>('none');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [billingModel, setBillingModel] = useState<'monthly' | 'annual'>('monthly');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const activeStylePreset =
    STYLE_PRESETS.find((s) => s.id === stylePresetId) || STYLE_PRESETS[0];
  const activeFontMeta =
    ARABIC_FONT_OPTIONS.find((f) => f.id === fontChoice) || ARABIC_FONT_OPTIONS[0];
  const activeSeasonMeta = SEASONAL_PACKS[seasonalPreview];
  const compareTemplates = READY_TEMPLATES.filter((tpl) => compareIds.includes(tpl.id));

  const toggleCompareTemplate = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const filteredTemplates =
    demoFilter === 'all'
      ? READY_TEMPLATES
      : READY_TEMPLATES.filter((tpl) => tpl.filterTags.includes(demoFilter));

  const activeHeroDir = HERO_DIRECTIONS[heroDir];

  const handleHeroSubmit = (e: FormEvent) => {
    e.preventDefault();
    setUrlError('');
    if (!urlInput.trim()) {
      onNavigate({ page: 'create-store', prefillPlatform: platform });
      return;
    }
    const validation = validateSocialProfileUrl(urlInput, platform);
    if (!validation.valid) {
      setUrlError(validation.error || 'Enter a valid profile link.');
      return;
    }
    onNavigate({
      page: 'create-store',
      prefillUrl: validation.normalizedUrl,
      prefillPlatform: platform,
    });
  };

  const heroHeadingFont = activeHeroDir.serif
    ? '"Playfair Display", "Cormorant Garamond", Georgia, serif'
    : '"Plus Jakarta Sans", "IBM Plex Sans Arabic", ui-sans-serif, system-ui, sans-serif';

  const CornerArrow = isAr ? ArrowUpLeft : ArrowUpRight;

  return (
    <div className="min-h-screen bg-[#F6F7FB] text-[#0B1120]">
      <Navbar
        lang={lang}
        onNavigate={onNavigate}
        onToggleLang={onToggleLang}
        agencyName={agencyName}
      />

      <main>
        {/* =================== HERO STAGE — World-Class Multi-Device ThemeForest Showcase =================== */}
        <section className="relative bg-white border-b border-[#E2E8F0] overflow-x-clip">
          {/* Subtle architectural dot-grid backdrop */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(#CBD5E1_1px,transparent_1px)] [background-size:24px_24px] opacity-55 pointer-events-none"
          />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-12 lg:pt-10 lg:pb-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
              {/* Text & Instant Builder Bar */}
              <div className="lg:col-span-6 space-y-6">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#EEF2FF] border border-[#C7D2FE] text-[12px] font-semibold text-[#4F46E5]">
                  <Layers className="w-3.5 h-3.5" />
                  <span>
                    {isAr
                      ? 'منصة تصميم المتاجر والمواقع الجاهزة في مصر'
                      : 'Multi-device storefront & website studio'}
                  </span>
                </div>

                <h1
                  className={`text-[clamp(2.15rem,4vw,3.45rem)] font-bold text-[#0B1120] text-balance ${
                    isAr
                      ? 'leading-[1.48] sm:leading-[1.42] tracking-normal'
                      : 'leading-[1.15] tracking-[-0.02em]'
                  }`}
                >
                  {isAr ? (
                    <>
                      <span className="block">ابني متجر أو موقع احترافي</span>
                      <span className="inline-block mt-1 pb-1 bg-gradient-to-l from-[#2563EB] to-[#6D28D9] bg-clip-text text-transparent">
                        يبهر عملائك من أول نظرة.
                      </span>
                    </>
                  ) : (
                    <>
                      Build world-class storefronts{' '}
                      <span className="bg-gradient-to-r from-[#2563EB] to-[#6D28D9] bg-clip-text text-transparent">
                        that convert from the first click.
                      </span>
                    </>
                  )}
                </h1>

                <p className="text-[15.5px] sm:text-[16px] text-[#334155] leading-[1.7] max-w-xl">
                  {t.heroSubtitle}
                </p>

                {/* Signature URL Builder Bar */}
                <form
                  onSubmit={handleHeroSubmit}
                  className="bg-white border border-[#CBD5E1] rounded-2xl p-4 sm:p-5 shadow-[0_20px_50px_-24px_rgba(11,17,32,0.18)] space-y-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div
                      className="inline-flex items-center gap-1 p-1 bg-[#EEF2F7] rounded-lg"
                      role="tablist"
                      aria-label="Select social platform"
                    >
                      {(['instagram', 'facebook', 'tiktok', 'linktree'] as SocialPlatform[]).map((p) => (
                        <button
                          key={p}
                          type="button"
                          role="tab"
                          aria-selected={platform === p}
                          onClick={() => {
                            setPlatform(p);
                            setUrlError('');
                          }}
                          className={`px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                            platform === p
                              ? 'bg-white text-[#0B1120] shadow-xs'
                              : 'text-[#64748B] hover:text-[#0B1120]'
                          }`}
                        >
                          {p === 'instagram'
                            ? 'Instagram'
                            : p === 'facebook'
                              ? 'Facebook'
                              : p === 'tiktok'
                                ? 'TikTok'
                                : 'Linktree'}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onNavigate({ page: 'diy-builder' })}
                        className="text-xs font-bold text-[#6D28D9] hover:text-[#4C1D95] hover:underline underline-offset-4 whitespace-nowrap"
                      >
                        {isAr ? 'ابني موقعك بنفسك' : 'Build It Yourself'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate({ page: 'design-gallery' })}
                        className="text-xs font-bold text-[#4F46E5] hover:text-[#3730A3] hover:underline underline-offset-4 whitespace-nowrap"
                      >
                        {isAr ? 'استعرض 3 تصاميم جاهزة' : 'View 3-Design Gallery'}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <label htmlFor="hero-social-url" className="sr-only">
                      {isAr ? 'لينك صفحة السوشيال' : 'Social profile URL'}
                    </label>
                    <input
                      id="hero-social-url"
                      type="text"
                      dir="ltr"
                      value={urlInput}
                      onChange={(e) => {
                        setUrlInput(e.target.value);
                        if (urlError) setUrlError('');
                      }}
                      placeholder={
                        platform === 'instagram'
                          ? 'https://www.instagram.com/yourbrand'
                          : platform === 'facebook'
                            ? 'https://www.facebook.com/yourbrand'
                            : platform === 'tiktok'
                              ? 'https://www.tiktok.com/@yourbrand'
                              : 'https://linktr.ee/yourbrand'
                      }
                      className="flex-1 min-w-0 px-3.5 py-3 text-sm border border-[#CBD5E1] rounded-xl bg-[#F9FAFC] text-[#0B1120] placeholder:text-[#94A3B8] text-left focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5]"
                    />
                    <button
                      type="submit"
                      className="px-5 py-3 text-sm font-bold text-white bg-gradient-to-l from-[#2563EB] to-[#6D28D9] hover:from-[#1D4ED8] hover:to-[#5B21B6] rounded-xl transition-all whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-2 shadow-[0_10px_24px_-10px_rgba(79,70,229,0.65)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:ring-offset-2"
                    >
                      {t.ctaGenerate}
                      <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                    </button>
                  </div>

                  {urlError ? (
                    <p className="text-xs font-medium text-red-700">{urlError}</p>
                  ) : (
                    <p className="text-xs text-[#64748B]">{t.heroNote}</p>
                  )}
                </form>

                {/* Commercial Highlight Metrics */}
                <div className="pt-2 grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-[#E2E8F0]">
                  {[
                    { value: '3+', label: isAr ? 'تصاميم لكل براند' : 'Directions / brand' },
                    { value: '27', label: isAr ? 'محافظة شحن' : 'Shipping zones' },
                    { value: '3', label: isAr ? 'طرق دفع محلية' : 'Local payments' },
                    { value: 'RTL', label: isAr ? 'عربي وإنجليزي' : 'AR / EN ready' },
                  ].map((m) => (
                    <div key={m.label}>
                      <p className="font-mono text-xl font-bold text-[#0B1120] tabular-nums">
                        {m.value}
                      </p>
                      <p className="text-[11.5px] text-[#64748B] mt-0.5">{m.label}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Multi-Device ThemeForest Preview Composition (Browser + Floating Phone) */}
              <div className="lg:col-span-6">
                <div className="relative pb-4 sm:pb-6 lg:pe-8">
                  {/* Main Browser Frame */}
                  <div className="rounded-2xl bg-white border border-[#CBD5E1] shadow-[0_30px_70px_-28px_rgba(11,17,32,0.28)] overflow-hidden">
                    {/* Classic Browser Chrome */}
                    <div className="h-11 px-4 bg-[#F1F5F9] border-b border-[#E2E8F0] flex items-center justify-between gap-3">
                      <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#E11D48]/70" />
                        <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]/70" />
                        <span className="w-2.5 h-2.5 rounded-full bg-[#3B82F6]/80" />
                      </div>

                      <div
                        dir="ltr"
                        className="hidden sm:flex items-center justify-center px-3 py-1 rounded-md bg-white border border-[#E2E8F0] text-[11px] font-mono text-[#64748B] truncate max-w-[240px]"
                      >
                        preview.swiftmynd.com/noura
                      </div>

                      {/* Live Style Switcher inside Browser Chrome */}
                      <div
                        className="inline-flex items-center gap-0.5 p-0.5 bg-[#E2E8F0] rounded-md shrink-0"
                        role="group"
                        aria-label="Preview live storefront style"
                      >
                        {(['d1', 'd2', 'd3'] as HeroPreviewKey[]).map((key) => {
                          const d = HERO_DIRECTIONS[key];
                          const active = heroDir === key;
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => setHeroDir(key)}
                              className={`px-2 py-1 text-[10.5px] font-bold rounded transition-colors whitespace-nowrap ${
                                active
                                  ? 'bg-white text-[#0B1120] shadow-xs'
                                  : 'text-[#475569] hover:text-[#0B1120]'
                              }`}
                            >
                              <span className="font-mono">{d.code}</span>{' '}
                              <span className="hidden xl:inline">{isAr ? d.labelAr : d.labelEn}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Live Preview Viewport */}
                    <div
                      style={{
                        backgroundColor: activeHeroDir.surface,
                        color: activeHeroDir.text,
                      }}
                      className="transition-colors duration-200"
                    >
                      {/* Store Mini Header */}
                      <div
                        style={{
                          backgroundColor: activeHeroDir.headerBg,
                          color: activeHeroDir.headerInk,
                          borderColor: activeHeroDir.border,
                        }}
                        className={`px-5 py-3 border-b flex items-center justify-between gap-2 transition-colors duration-200 ${
                          heroDir === 'd3' ? 'flex-col gap-1' : ''
                        }`}
                      >
                        <span
                          style={{ fontFamily: heroHeadingFont }}
                          className={`font-bold text-xs ${
                            heroDir === 'd3' ? 'tracking-[0.18em] uppercase' : 'tracking-tight'
                          }`}
                        >
                          NOURA STUDIO
                        </span>
                        <div className="flex items-center gap-4 text-[11px] opacity-85">
                          <span>{isAr ? 'المتجر' : 'Shop'}</span>
                          <span>{isAr ? 'القصة' : 'Story'}</span>
                          <span>{isAr ? 'تواصل' : 'Contact'}</span>
                        </div>
                      </div>

                      {/* Store Hero Banner */}
                      <div className="relative h-48 sm:h-52 overflow-hidden bg-[#E2E8F0]">
                        <SafeImage
                          src={ASSET_IMAGES.heroShowcase}
                          alt="Editorial showcase of skincare serum, navy linen garment, cognac leather handbag, and stoneware ceramic vase"
                          className="w-full h-full object-cover"
                          fallbackTitle="Swift Store Showcase"
                        />
                      </div>

                      {/* Store Copy */}
                      <div
                        className={`p-5 sm:p-6 space-y-2.5 sm:pe-40 ${
                          activeHeroDir.centered ? 'text-center flex flex-col items-center sm:pe-6 sm:pb-16' : 'text-start'
                        }`}
                      >
                        <p className="text-[11px] opacity-65 font-medium">
                          {isAr ? 'القاهرة · متجر إلكتروني جاهز' : 'Cairo · Ready-to-order storefront'}
                        </p>
                        <h2
                          style={{ fontFamily: isAr ? undefined : heroHeadingFont }}
                          className="text-lg sm:text-[21px] font-bold leading-snug max-w-sm"
                        >
                          {isAr
                            ? 'واجهة واضحة بتعكس قيمة براندك وتزوّد المبيعات.'
                            : 'Editorial storefronts built to convert beyond DMs.'}
                        </h2>
                        <div className="pt-1 flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            onClick={() => onNavigate({ page: 'design-gallery' })}
                            style={{ backgroundColor: activeHeroDir.primary }}
                            className={`px-4 py-2 text-xs font-bold text-white transition-opacity hover:opacity-90 ${
                              heroDir === 'd3' ? 'rounded-none' : 'rounded-lg'
                            }`}
                          >
                            {isAr ? 'معرض التصاميم' : 'Explore gallery'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onNavigate({ page: 'preview', slug: 'noura-botanicals' })}
                            className="text-xs font-semibold underline underline-offset-4 opacity-80 hover:opacity-100"
                          >
                            {isAr ? 'معاينة كاملة' : 'Full preview'}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Preview Meta Footer */}
                    <div className="px-4 py-2.5 bg-[#F9FAFC] border-t border-[#E2E8F0] flex items-center justify-between text-[11px] text-[#64748B]">
                      <span>{isAr ? activeHeroDir.summaryAr : activeHeroDir.summaryEn}</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#4F46E5]">
                        <Smartphone className="w-3 h-3" />
                        {isAr ? 'متجاوب 100%' : 'Responsive'}
                      </span>
                    </div>
                  </div>

                  {/* Floating Mobile Phone Preview (Signature ThemeForest Multi-Device Look) */}
                  <div
                    aria-hidden="true"
                    className="hidden sm:block absolute bottom-0 end-0 w-[148px] rounded-[22px] bg-[#0B1120] p-1.5 shadow-[0_24px_48px_-14px_rgba(11,17,32,0.45)] border border-white/15"
                  >
                    <div className="w-10 h-1 rounded-full bg-white/25 mx-auto my-1" />
                    <div
                      style={{ backgroundColor: activeHeroDir.surface, color: activeHeroDir.text }}
                      className="rounded-[16px] overflow-hidden"
                    >
                      <div
                        style={{ backgroundColor: activeHeroDir.headerBg, color: activeHeroDir.headerInk }}
                        className="px-2.5 py-1.5 flex items-center justify-between text-[8px] font-bold"
                      >
                        <span>NOURA</span>
                        <ShoppingBag className="w-2.5 h-2.5" />
                      </div>
                      <div className="h-20 overflow-hidden">
                        <SafeImage
                          src={ASSET_IMAGES.beauty}
                          alt="Mobile preview"
                          className="w-full h-full object-cover"
                          fallbackTitle="Noura"
                        />
                      </div>
                      <div className="p-2 space-y-1">
                        <p className="text-[8px] font-bold leading-tight">
                          {isAr ? 'سيروم فيتامين سي' : 'Vitamin C Serum'}
                        </p>
                        <div className="flex items-center justify-between">
                          <span dir="ltr" className="text-[7.5px] font-mono font-bold">
                            680 EGP
                          </span>
                          <span
                            style={{ backgroundColor: activeHeroDir.primary }}
                            className="px-1.5 py-0.5 rounded text-[7px] font-bold text-white"
                          >
                            {isAr ? 'اطلب' : 'Buy'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =================== EGYPTIAN COMMERCE ECOSYSTEM RIBBON =================== */}
        <section className="bg-[#0B1120] text-[#E4E4E7] py-4 border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-center lg:justify-between gap-x-6 gap-y-2 text-xs font-semibold">
            <span className="text-[#93C5FD] shrink-0">
              {isAr ? 'مجهّز بالكامل للسوق المصري:' : 'Built for Egyptian commerce:'}
            </span>
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[#D4D4D8]">
              {ECOSYSTEM_MARKS.map((item) => (
                <span key={item.en} className="whitespace-nowrap opacity-90 hover:opacity-100 transition-opacity">
                  {isAr ? item.ar : item.en}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* =================== READY TEMPLATES & DESIGN IDEAS MARKETPLACE =================== */}
        <section
          id="templates"
          style={{
            backgroundColor: activeStylePreset.surface,
            color: activeStylePreset.text,
            fontFamily: activeFontMeta.cssFamily,
          }}
          className="transition-colors duration-300 border-b border-[#E2E8F0] scroll-mt-20"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-20 lg:py-24">
            <div className="text-center max-w-2xl mx-auto mb-8 space-y-3">
              <p
                style={{ color: activeStylePreset.isDark ? '#93C5FD' : activeStylePreset.accent }}
                className="text-xs font-bold"
              >
                {isAr ? 'قوالب وأفكار تصميم جاهزة 2027' : 'Ready Templates & Design Ideas'}
              </p>
              <h2
                style={{ color: activeStylePreset.text }}
                className="text-3xl sm:text-4xl font-bold tracking-[-0.02em]"
              >
                {isAr ? 'اختار القالب اللي يعجبك وحط لينك صفحتك' : 'Pick a template, paste your page link'}
              </h2>
              <p
                style={{ color: activeStylePreset.isDark ? '#CBD5E1' : '#475569' }}
                className="text-[15px] leading-relaxed"
              >
                {isAr
                  ? 'جرّب ستايل الألوان والخط العربي والموسم على القوالب فوراً، وقارن بين قالبين جنب بعض قبل ما تبدأ.'
                  : 'Preview colors, Arabic typography, and seasonal banners live, and compare any two templates side by side.'}
              </p>
            </div>

            {/* Live Style, Font & Seasonal Switcher Bar */}
            <div
              style={{
                backgroundColor: activeStylePreset.cardBg,
                borderColor: activeStylePreset.border,
              }}
              className="mb-6 rounded-2xl border p-4 shadow-sm flex flex-col xl:flex-row xl:items-center justify-between gap-4"
            >
              {/* Style Personalities */}
              <div className="flex flex-wrap items-center gap-2">
                <span
                  style={{ color: activeStylePreset.isDark ? '#94A3B8' : '#475569' }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold me-1"
                >
                  <Palette className="w-3.5 h-3.5" />
                  {isAr ? 'الشخصية:' : 'Style:'}
                </span>
                {STYLE_PRESETS.map((preset) => {
                  const active = stylePresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setStylePresetId(preset.id)}
                      style={
                        active
                          ? {
                              background: `linear-gradient(270deg, ${preset.accent}, ${preset.accentAlt})`,
                              color: '#FFFFFF',
                              borderColor: 'transparent',
                            }
                          : {
                              backgroundColor: activeStylePreset.isDark ? '#1E293B' : '#F8FAFC',
                              color: activeStylePreset.isDark ? '#E2E8F0' : '#334155',
                              borderColor: activeStylePreset.border,
                            }
                      }
                      className="px-3 py-1.5 text-[11.5px] font-bold rounded-lg border inline-flex items-center gap-1.5 transition-all whitespace-nowrap"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-white/50"
                        style={{ backgroundColor: preset.accent }}
                      />
                      {isAr ? preset.ar : preset.en}
                    </button>
                  );
                })}
              </div>

              {/* Font & Season Controls */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <Type className="w-3.5 h-3.5 text-[#64748B]" />
                  <select
                    value={fontChoice}
                    onChange={(e) => setFontChoice(e.target.value as ArabicFontChoice)}
                    aria-label={isAr ? 'اختيار الخط العربي' : 'Arabic Font'}
                    style={{
                      backgroundColor: activeStylePreset.isDark ? '#1E293B' : '#F8FAFC',
                      color: activeStylePreset.text,
                      borderColor: activeStylePreset.border,
                    }}
                    className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border focus:outline-none"
                  >
                    {ARABIC_FONT_OPTIONS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {isAr ? f.labelAr : f.labelEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <select
                    value={seasonalPreview}
                    onChange={(e) => setSeasonalPreview(e.target.value as SeasonalPackId)}
                    aria-label={isAr ? 'معاينة باقة موسمية' : 'Seasonal Pack'}
                    style={{
                      backgroundColor: activeStylePreset.isDark ? '#1E293B' : '#F8FAFC',
                      color: activeStylePreset.text,
                      borderColor: activeStylePreset.border,
                    }}
                    className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border focus:outline-none"
                  >
                    {(Object.keys(SEASONAL_PACKS) as SeasonalPackId[]).map((sid) => (
                      <option key={sid} value={sid}>
                        {isAr ? `موسم: ${SEASONAL_PACKS[sid].ar}` : `Season: ${SEASONAL_PACKS[sid].en}`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Live Seasonal Campaign Banner Preview */}
            {seasonalPreview !== 'none' && (
              <div
                className={`mb-6 rounded-xl bg-gradient-to-l ${activeSeasonMeta.bgClass} text-white px-5 py-3 flex flex-wrap items-center justify-between gap-3 shadow-lg`}
              >
                <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold">
                  <span className="px-2 py-0.5 rounded bg-white/20 text-[11px]">
                    {isAr ? activeSeasonMeta.badgeAr : activeSeasonMeta.badgeEn}
                  </span>
                  <span>{isAr ? activeSeasonMeta.bannerAr : activeSeasonMeta.bannerEn}</span>
                </div>
                <span className="text-[11px] font-bold bg-black/25 px-3 py-1 rounded-full whitespace-nowrap">
                  {isAr
                    ? `ينتهي خلال ${activeSeasonMeta.countdownHours}:00:00`
                    : `Ends in ${activeSeasonMeta.countdownHours}:00:00`}
                </span>
              </div>
            )}

            {/* Interactive Category Filter Bar */}
            <div
              className="flex flex-wrap items-center justify-center gap-1.5 mb-10"
              role="tablist"
              aria-label={isAr ? 'تصفية القوالب حسب المجال' : 'Filter templates by category'}
            >
              {TEMPLATE_GALLERY_FILTERS.map((cat) => {
                const active = demoFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setDemoFilter(cat.id)}
                    style={
                      active
                        ? {
                            background: `linear-gradient(270deg, ${activeStylePreset.accent}, ${activeStylePreset.accentAlt})`,
                            color: '#FFFFFF',
                          }
                        : {
                            backgroundColor: activeStylePreset.cardBg,
                            color: activeStylePreset.isDark ? '#E2E8F0' : '#334155',
                            borderColor: activeStylePreset.border,
                          }
                    }
                    className={`px-3 py-1.5 text-xs font-semibold rounded-full transition-all whitespace-nowrap ${
                      active ? 'shadow-[0_8px_18px_-8px_rgba(79,70,229,0.65)]' : 'border hover:border-[#4F46E5]'
                    }`}
                  >
                    {isAr ? cat.ar : cat.en}
                  </button>
                );
              })}
            </div>

            {/* 3-Column Browser-Frame Ready Templates Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {filteredTemplates.map((tpl) => {
                const isCompared = compareIds.includes(tpl.id);
                return (
                  <article
                    key={tpl.id}
                    style={{
                      backgroundColor: activeStylePreset.cardBg,
                      borderColor: isCompared ? activeStylePreset.accent : activeStylePreset.border,
                    }}
                    className={`group border rounded-2xl overflow-hidden shadow-[0_12px_32px_-20px_rgba(11,17,32,0.18)] hover:shadow-[0_24px_50px_-20px_rgba(79,70,229,0.28)] transition-all duration-300 flex flex-col ${
                      isCompared ? 'ring-2 ring-[#4F46E5]/35' : ''
                    }`}
                  >
                    {/* Mini Browser Chrome Bar */}
                    <div
                      style={{
                        backgroundColor: activeStylePreset.isDark ? '#0F172A' : '#F1F5F9',
                        borderColor: activeStylePreset.border,
                      }}
                      className="h-9 px-3.5 border-b flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                        <span className="w-2 h-2 rounded-full bg-[#FB7185]/80" />
                        <span className="w-2 h-2 rounded-full bg-[#FBBF24]/80" />
                        <span className="w-2 h-2 rounded-full bg-[#34D399]/80" />
                      </div>
                      <span
                        style={{ color: activeStylePreset.isDark ? '#94A3B8' : '#64748B' }}
                        className="text-[10.5px] font-semibold truncate"
                      >
                        {isAr ? tpl.categoryLabelAr : tpl.categoryLabelEn}
                      </span>
                      <div className="flex items-center gap-1 shrink-0" aria-label="Palette">
                        {tpl.palette.map((hex) => (
                          <span
                            key={hex}
                            className="w-2.5 h-2.5 rounded-full border border-black/15"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Preview Image with ThemeForest Hover Overlay */}
                    <div className="relative aspect-[4/3] bg-[#E2E8F0] overflow-hidden">
                      <SafeImage
                        src={tpl.image}
                        alt={isAr ? tpl.nameAr : tpl.nameEn}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        fallbackTitle={tpl.nameEn}
                      />
                      <span className="absolute top-3 start-3 z-10 px-2.5 py-1 text-[10.5px] font-bold rounded-md bg-[#0B1120]/85 text-white backdrop-blur-xs">
                        {seasonalPreview !== 'none'
                          ? isAr ? activeSeasonMeta.badgeAr : activeSeasonMeta.badgeEn
                          : isAr ? tpl.badgeAr : tpl.badgeEn}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleCompareTemplate(tpl.id)}
                        aria-pressed={isCompared}
                        className={`absolute top-3 end-3 z-10 px-2.5 py-1 text-[10.5px] font-bold rounded-md backdrop-blur-xs inline-flex items-center gap-1 transition-colors cursor-pointer ${
                          isCompared
                            ? 'bg-[#4F46E5] text-white shadow-md'
                            : 'bg-white/92 text-[#0B1120] hover:bg-white shadow-sm'
                        }`}
                      >
                        {isCompared ? <Check className="w-3 h-3" /> : <Columns2 className="w-3 h-3" />}
                        {isAr ? (isCompared ? 'محدد' : 'مقارنة') : isCompared ? 'Selected' : 'Compare'}
                      </button>
                      <div className="absolute inset-0 bg-[#0B1120]/65 opacity-0 group-hover:opacity-100 transition-opacity duration-250 flex flex-col items-center justify-center gap-2.5 p-4 pointer-events-none group-hover:pointer-events-auto">
                        <button
                          type="button"
                          onClick={() => setSelectedTemplate(tpl)}
                          style={{
                            background: `linear-gradient(270deg, ${activeStylePreset.accent}, ${activeStylePreset.accentAlt})`,
                          }}
                          className="w-44 py-2.5 text-xs font-bold text-white rounded-lg inline-flex items-center justify-center gap-1.5 shadow-lg"
                        >
                          {isAr ? 'اختار القالب وابدأ' : 'Use This Template'}
                          <CornerArrow className="w-3.5 h-3.5" />
                        </button>
                        {tpl.demoSlug && (
                          <button
                            type="button"
                            onClick={() => onNavigate({ page: 'preview', slug: tpl.demoSlug! })}
                            className="w-44 py-2.5 text-xs font-bold text-[#0B1120] bg-white hover:bg-[#F6F7FB] rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            {isAr ? 'معاينة حية' : 'Live Demo'}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Card Details */}
                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3
                            style={{ color: activeStylePreset.text }}
                            className="text-[17px] font-bold"
                          >
                            {isAr ? tpl.nameAr : tpl.nameEn}
                          </h3>
                          <span className="text-[10.5px] font-bold text-[#4F46E5] bg-[#EEF2FF] px-2 py-0.5 rounded shrink-0">
                            {tpl.directionHint}
                          </span>
                        </div>
                        <p
                          style={{ color: activeStylePreset.isDark ? '#CBD5E1' : '#475569' }}
                          className="mt-1.5 text-xs sm:text-[13px] line-clamp-2 leading-relaxed"
                        >
                          {isAr ? tpl.taglineAr : tpl.taglineEn}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {(isAr ? tpl.highlightsAr : tpl.highlightsEn).map((feat) => (
                            <span
                              key={feat}
                              style={{
                                backgroundColor: activeStylePreset.isDark ? '#1E293B' : '#F6F7FB',
                                borderColor: activeStylePreset.border,
                                color: activeStylePreset.isDark ? '#E2E8F0' : '#334155',
                              }}
                              className="text-[10.5px] font-semibold px-2 py-0.5 rounded border"
                            >
                              {feat}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div
                        style={{ borderColor: activeStylePreset.border }}
                        className="pt-3 border-t flex items-center justify-between gap-2"
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedTemplate(tpl)}
                          style={{
                            background: `linear-gradient(270deg, ${activeStylePreset.accent}, ${activeStylePreset.accentAlt})`,
                          }}
                          className="flex-1 py-2.5 px-3 rounded-lg text-xs font-bold text-white hover:opacity-95 transition-opacity inline-flex items-center justify-center gap-1.5"
                        >
                          {isAr ? 'اختار القالب وابدأ' : 'Use Template'}
                          <CornerArrow className="w-3.5 h-3.5" />
                        </button>
                        {tpl.demoSlug ? (
                          <button
                            type="button"
                            onClick={() => onNavigate({ page: 'preview', slug: tpl.demoSlug! })}
                            style={{
                              color: activeStylePreset.text,
                              borderColor: activeStylePreset.border,
                            }}
                            className="py-2.5 px-3 rounded-lg text-xs font-semibold border hover:border-[#4F46E5] inline-flex items-center gap-1 transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            {isAr ? 'معاينة' : 'Demo'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setSelectedTemplate(tpl)}
                            style={{
                              color: activeStylePreset.isDark ? '#CBD5E1' : '#475569',
                              borderColor: activeStylePreset.border,
                            }}
                            className="py-2.5 px-3 rounded-lg text-xs font-semibold border hover:opacity-80"
                          >
                            {isAr ? 'التفاصيل' : 'Details'}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}

              {/* Signature Obsidian Create-Your-Own Tile */}
              <button
                type="button"
                onClick={() => onNavigate({ page: 'create-store' })}
                className="text-start bg-[#0B1120] border border-[#1E293B] text-white rounded-2xl p-8 flex flex-col justify-between hover:bg-[#162033] transition-colors shadow-[0_18px_40px_-20px_rgba(11,17,32,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]"
              >
                <div>
                  <p className={`text-xs font-semibold text-[#93C5FD] mb-5 ${isAr ? '' : 'font-mono tracking-[0.12em]'}`}>
                    {isAr ? 'ابدأ متجرك الخاص' : 'START CUSTOM STORE'}
                  </p>
                  <h3 className="text-2xl font-bold leading-snug">
                    {isAr ? 'عايز نموذج متفصّل على براندك؟' : 'Want a storefront built around your brand?'}
                  </h3>
                  <p className="mt-3 text-sm text-[#CBD5E1] leading-relaxed">
                    {isAr
                      ? 'حط لينك صفحتك أو ارفع صورك واختار بين 3 تصاميم كاملة بألوانك وهويتك في دقايق.'
                      : 'Paste your social link or upload product photos and preview 3 custom directions in minutes.'}
                  </p>
                </div>
                <span className="mt-10 px-5 py-3 rounded-xl bg-[#4F46E5] hover:bg-[#6D28D9] inline-flex items-center justify-center gap-2 text-sm font-bold text-white w-fit transition-colors">
                  {t.ctaGenerate}
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* =================== WORKFLOW SPLIT WITH FLOATING ORDER CARD =================== */}
        <section id="how-it-works" className="bg-white border-y border-[#E2E8F0] py-20 lg:py-24 scroll-mt-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <div className="lg:col-span-6 relative pb-6">
              <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[#E2E8F0] bg-[#E2E8F0] shadow-[0_24px_60px_-28px_rgba(11,17,32,0.22)]">
                <SafeImage
                  src={ASSET_IMAGES.workflowDesk}
                  alt="Design workspace displaying an online storefront and color palette swatches"
                  className="w-full h-full object-cover"
                  fallbackTitle="Design Workflow"
                />
              </div>

              {/* Floating Live Order Proof Card */}
              <div className="hidden sm:flex items-center gap-3.5 absolute bottom-0 end-4 bg-white border border-[#E2E8F0] rounded-xl px-4 py-3 shadow-[0_18px_40px_-14px_rgba(11,17,32,0.2)]">
                <span className="w-10 h-10 rounded-lg bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center shrink-0">
                  <Package className="w-5 h-5" />
                </span>
                <div>
                  <p className="text-xs font-bold text-[#0B1120]">
                    {isAr ? 'طلب جديد · القاهرة الجديدة' : 'New Order · New Cairo'}
                  </p>
                  <p className="text-[11px] text-[#64748B] mt-0.5 tabular-nums">
                    {isAr ? 'الدفع عند الاستلام · 1,170 ج.م' : 'Cash on Delivery · EGP 1,170'}
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-6">
              <div>
                <p className="text-xs font-bold text-[#4F46E5] mb-2">
                  {isAr ? 'طريقة الشغل' : 'How It Works'}
                </p>
                <h2 className="text-3xl font-bold text-[#0B1120] leading-[1.2] tracking-[-0.02em]">
                  {isAr
                    ? 'من لينك صفحتك لمتجر شغال في 3 خطوات بس.'
                    : 'Three straightforward steps to launch.'}
                </h2>
              </div>

              <div className="space-y-4">
                {[
                  {
                    num: '01',
                    titleAr: 'حط لينك صفحتك أو ارفع صورك مباشرة',
                    titleEn: 'Add your social link or upload photos',
                    descAr: 'بننظم الهوية والألوان والأقسام والمنتجات أو الخدمات بشكل مرتب يناسب مجال شغلك.',
                    descEn: 'We organize branding, categories, and catalog items tailored to your sector.',
                  },
                  {
                    num: '02',
                    titleAr: 'قارن بين 3 تصاميم عالمية وعدّلها فورًا',
                    titleEn: 'Compare 3 complete directions live',
                    descAr: 'النهاري والداكن والبوتيك ببياناتك الحقيقية — بدّل الهيدر أو الألوان أو الأقسام بضغطة واحدة.',
                    descEn: 'Switch between Editorial, Noir, and Atelier layouts and customize effortlessly.',
                  },
                  {
                    num: '03',
                    titleAr: 'فعّل الشحن والدفع وابدأ استقبل طلباتك',
                    titleEn: 'Turn on checkout, shipping & go live',
                    descAr: 'سلة شراء كاملة، شحن 27 محافظة، كوبونات، وصفحة بيع مباشر لكل منتج لرفع نتائج إعلاناتك.',
                    descEn: 'Real cart checkout, shipping zones, coupons, and 1-step ad funnels ready on day one.',
                  },
                ].map((step) => (
                  <div
                    key={step.num}
                    className="p-5 rounded-xl bg-[#F9FAFC] border border-[#E2E8F0] flex items-start gap-4"
                  >
                    <span className="font-mono text-xs font-bold text-[#4F46E5] bg-[#EEF2FF] border border-[#C7D2FE] w-8 h-8 rounded-lg flex items-center justify-center shrink-0 tabular-nums">
                      {step.num}
                    </span>
                    <div>
                      <h3 className="text-[15px] font-bold text-[#0B1120]">
                        {isAr ? step.titleAr : step.titleEn}
                      </h3>
                      <p className="mt-1 text-sm text-[#475569] leading-relaxed">
                        {isAr ? step.descAr : step.descEn}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* =================== CAPABILITIES GRID =================== */}
        <section id="capabilities" className="max-w-7xl mx-auto px-4 sm:px-6 py-20 lg:py-24 scroll-mt-20">
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
            <p className="text-xs font-bold text-[#4F46E5]">
              {isAr ? 'إمكانيات المنصة' : 'Built-In Features'}
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#0B1120] tracking-[-0.02em]">
              {isAr ? 'كل اللي محتاجه متجرك للبيع الفعلي' : 'Everything you need to run real sales'}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                icon: ShoppingBag,
                titleAr: 'سلة شراء وصفحة بيع مباشر لكل منتج',
                titleEn: 'Bag checkout & 1-step product funnels',
                descAr: 'فورم طلب سريع مناسب لإعلانات فيسبوك وتيك توك مع ملخص أوردر فوري على واتساب.',
                descEn: 'Built for paid social traffic with one-step forms and instant WhatsApp summaries.',
              },
              {
                icon: Truck,
                titleAr: 'حساب شحن تلقائي لـ 27 محافظة',
                titleEn: '27-governorate shipping calculator',
                descAr: 'ظبّط تسعيرة القاهرة والجيزة وإسكندرية والدلتا والصعيد وحد الشحن المجاني بسهولة.',
                descEn: 'Configure regional rates and free shipping thresholds per storefront.',
              },
              {
                icon: CreditCard,
                titleAr: 'دفع محلي يناسب كل عملائك',
                titleEn: 'Local Egyptian payment options',
                descAr: 'الدفع عند الاستلام، إنستاباي، فودافون كاش، أو تفعيل Paymob / فوري عند الحاجة.',
                descEn: 'Support Cash on Delivery, InstaPay, Vodafone Cash, or Paymob/Fawry add-on.',
              },
              {
                icon: SearchCheck,
                titleAr: 'تتبع الأوردر برقم الموبايل',
                titleEn: 'Zero-login order tracking',
                descAr: 'عميلك يتابع حالة طلبه بنفسه من غير تسجيل حساب أو باسورد.',
                descEn: 'Customers track fulfillment status with just their phone number.',
              },
              {
                icon: FileSpreadsheet,
                titleAr: 'رفع منتجات بالجملة CSV',
                titleEn: 'Bulk CSV catalog import',
                descAr: 'ضيف عشرات المنتجات بالمقاسات والألوان والأسعار في ثواني من ملف إكسل.',
                descEn: 'Import products, variants, and pricing in bulk from Arabic or English spreadsheets.',
              },
              {
                icon: Layers,
                titleAr: 'تحكم كامل في الكوبونات والبيكسل',
                titleEn: 'Coupons & Meta/TikTok Pixel',
                descAr: 'أكواد خصم بنسبة أو مبلغ ثابت مع ربط بيكسل الإعلانات لقياس المبيعات بدقة.',
                descEn: 'Run percent or fixed promo codes and track Purchase events accurately.',
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.titleEn}
                  className="bg-white border border-[#E2E8F0] rounded-2xl p-6 hover:border-[#4F46E5]/50 transition-colors"
                >
                  <span className="w-10 h-10 rounded-xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" strokeWidth={1.75} />
                  </span>
                  <h3 className="text-[16px] font-bold text-[#0B1120]">
                    {isAr ? feat.titleAr : feat.titleEn}
                  </h3>
                  <p className="mt-2 text-sm text-[#475569] leading-relaxed">
                    {isAr ? feat.descAr : feat.descEn}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Crisp Before vs After Strip */}
          <div className="mt-12 bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-8 divide-y md:divide-y-0 md:divide-x rtl:md:divide-x-reverse divide-[#E2E8F0]">
            <div className="pb-6 md:pb-0 md:pe-8">
              <p className="text-xs font-bold text-[#64748B] mb-4">
                {isAr ? 'البيع التقليدي عبر الدايركت' : 'Manual DM selling'}
              </p>
              <ul className="space-y-3 text-sm text-[#475569]">
                {[
                  isAr ? 'أيام انتظار لتصميم ثابت قبل ما تشوف متجرك' : 'Days waiting on static mockups',
                  isAr ? 'تفاصيل الطلبات والعناوين بتضيع في الرسايل' : 'Orders buried inside chat DMs',
                  isAr ? 'صعوبة تكبير الإعلانات من غير صفحة بيع سريعة' : 'Slow conversions from paid ads',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <Minus className="w-4 h-4 text-[#A1A1AA] shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-6 md:pt-0 md:ps-8">
              <p className="text-xs font-bold text-[#4F46E5] mb-4">
                {isAr ? `مع Swift Store من ${agencyName}` : 'With Swift Store'}
              </p>
              <ul className="space-y-3 text-sm text-[#0B1120] font-medium">
                {[
                  isAr ? '3 تصاميم تفاعلية باسم وصور صفحتك في دقايق' : '3 tailored interactive storefront directions',
                  isAr ? 'سلة شراء وحساب شحن وكوبونات محفوظة في لوحة الطلبات' : 'Full cart, shipping math & coupon tracking',
                  isAr ? 'إضافات اختيارية بأسعار واضحة تناسب كل مرحلة' : 'Modular add-ons as your store scales',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#4F46E5] shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* =================== 6 CORE SWIFT STORE AI PILLARS =================== */}
        <section id="ai-pillars" className="bg-[#F6F7FB] border-t border-[#E2E8F0] py-20 lg:py-24 scroll-mt-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-12 space-y-2">
              <p className="text-xs font-bold text-[#2563EB]">
                {isAr ? 'مميزات Swift Store AI' : 'Why Swift Store AI'}
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0B1120] tracking-[-0.02em]">
                {isAr
                  ? 'مش مجرد موقع — انتقال كامل من البيع في الرسائل للبيع المنظم'
                  : 'Six pillars that replace DM chaos with an organized brand store'}
              </h2>
              <p className="text-sm sm:text-[15px] text-[#475569] leading-relaxed">
                {isAr
                  ? 'حوّل حساب Instagram إلى متجر إلكتروني متكامل في دقائق، يعرض منتجاتك وينظم طلباتك ويمنح عملاءك تجربة شراء سهلة دون تعقيدات تقنية.'
                  : 'Everything an established Instagram brand needs to launch, market, and manage orders under one roof.'}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[
                {
                  icon: Smartphone,
                  tagAr: 'ميزة أساسية',
                  tagEn: 'Core Feature',
                  titleAr: 'Instagram Auto Import',
                  titleEn: 'Instagram Auto Import',
                  descAr:
                    'أدخل رابط حسابك والنظام يستخرج بيانات المنتجات المتاحة والمصرح باستخدامها، ويجهّز الكتالوج تلقائيًا.',
                  descEn:
                    'Enter your social link and import authorized product data directly into a ready storefront catalog.',
                  accent: 'bg-blue-50 text-[#2563EB] border-blue-100',
                },
                {
                  icon: Wand2,
                  tagAr: 'هوية مخصصة',
                  tagEn: 'Brand-Matched',
                  titleAr: 'AI Store Designer',
                  titleEn: 'AI Store Designer',
                  descAr:
                    'الذكاء الاصطناعي يحلل ألوان البراند ونشاطه ويصمم واجهة متجر تناسب هويته، بدل الاعتماد على قوالب ثابتة فقط.',
                  descEn:
                    'Analyzes your brand palette and niche to tailor storefront layouts beyond rigid static templates.',
                  accent: 'bg-indigo-50 text-[#4F46E5] border-indigo-100',
                },
                {
                  icon: Sparkles,
                  tagAr: 'محتوى وSEO',
                  tagEn: 'Copy & SEO',
                  titleAr: 'AI Product Studio',
                  titleEn: 'AI Product Studio',
                  descAr:
                    'كتابة وصف المنتجات، اقتراح الأسماء والتصنيفات، تحسين الصور، كتابة عناوين SEO، والترجمة للعربية والإنجليزية.',
                  descEn:
                    'Generates descriptions, category tags, SEO titles, enhanced imagery, and bilingual AR/EN copy.',
                  accent: 'bg-violet-50 text-[#6D28D9] border-violet-100',
                },
                {
                  icon: Bot,
                  tagAr: 'خدمة عملاء',
                  tagEn: '24/7 Replies',
                  titleAr: 'AI Sales Assistant',
                  titleEn: 'AI Sales Assistant',
                  descAr:
                    'مساعد يرد على استفسارات العملاء عن المنتجات والأسعار والمقاسات، ويتابع الطلبات عبر قنوات التواصل المتاحة.',
                  descEn:
                    'Answers buyer questions on pricing, sizing, and availability while keeping order updates organized.',
                  accent: 'bg-emerald-50 text-emerald-700 border-emerald-100',
                },
                {
                  icon: Megaphone,
                  tagAr: 'نمو المبيعات',
                  tagEn: 'Growth Engine',
                  titleAr: 'Smart Marketing',
                  titleEn: 'Smart Marketing',
                  descAr:
                    'اكتشاف المنتجات الأكثر طلبًا، تحليل المبيعات، اقتراح عروض وإعلانات، ومتابعة السلات المتروكة تلقائيًا.',
                  descEn:
                    'Spots bestsellers, analyzes sales trends, suggests promos, and recovers abandoned carts.',
                  accent: 'bg-amber-50 text-amber-700 border-amber-100',
                },
                {
                  icon: Store,
                  tagAr: 'إدارة موحدة',
                  tagEn: 'Unified Hub',
                  titleAr: 'Social Commerce Hub',
                  titleEn: 'Social Commerce Hub',
                  descAr:
                    'إدارة المتجر والطلبات والمخزون من لوحة تحكم واحدة على الدومين الفرعي الخاص بك، مع قابلية الربط بقنوات البيع الأخرى.',
                  descEn:
                    'Manage products, stock, orders, and add-ons from one dedicated merchant admin portal.',
                  accent: 'bg-slate-100 text-[#0B1120] border-slate-200',
                },
              ].map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <article
                    key={pillar.titleEn}
                    className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-3 hover:border-[#2563EB]/40 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`w-10 h-10 rounded-xl border flex items-center justify-center ${pillar.accent}`}
                      >
                        <Icon className="w-5 h-5" strokeWidth={1.8} />
                      </span>
                      <span className="text-[11px] font-bold text-[#64748B]">
                        {isAr ? pillar.tagAr : pillar.tagEn}
                      </span>
                    </div>
                    <h3 dir="ltr" className="text-base font-extrabold text-[#0B1120] text-start">
                      {isAr ? pillar.titleAr : pillar.titleEn}
                    </h3>
                    <p className="text-sm text-[#475569] leading-relaxed">
                      {isAr ? pillar.descAr : pillar.descEn}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* =================== FREE LEAD-MAGNET TOOLS =================== */}
        <FreeToolsSection lang={lang} onNavigate={onNavigate} />

        {/* =================== STORE MIGRATION & PARTNER REFERRALS =================== */}
        <MarketingGrowthSections lang={lang} projects={projects} onNavigate={onNavigate} />

        {/* =================== SAVINGS CALCULATOR, LIVE SHOWCASE & 7-DAY CHALLENGE =================== */}
        <GrowthShowcaseSection lang={lang} projects={projects} onNavigate={onNavigate} />

        {/* =================== HYBRID SAAS PRICING & SETUP SERVICES =================== */}
        <section id="pricing" className="bg-white border-y border-[#E2E8F0] py-20 lg:py-24 scroll-mt-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div className="max-w-2xl">
                <p className="text-xs font-bold text-[#2563EB] mb-2">
                  {isAr ? 'النموذج الهجين · اشتراك ثابت بدون عمولة' : 'Hybrid Model · Flat Monthly Subscription'}
                </p>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0B1120] tracking-[-0.02em]">
                  {isAr ? '3 باقات واضحة تناسب كل مرحلة' : '3 Clear Plans for Every Stage'}
                </h2>
                <p className="mt-2 text-sm sm:text-[15px] text-[#475569]">
                  {isAr
                    ? 'ابدأ فورًا بلينك متجر مجاني، وعند النمو أو التوسّع تشتري دومين باسمك بالجنيه المصري أو تربط دومينك الخاص.'
                    : 'Start with a free store link, then buy a domain in EGP or connect your own domain on Growth and Scale.'}
                </p>
              </div>

              <div
                className="inline-flex items-center gap-1 p-1 bg-[#EEF2F7] rounded-xl shrink-0 w-fit"
                role="radiogroup"
                aria-label={isAr ? 'نظام الدفع' : 'Billing model'}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={billingModel === 'monthly'}
                  onClick={() => setBillingModel('monthly')}
                  className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
                    billingModel === 'monthly'
                      ? 'bg-white text-[#0B1120] shadow-xs'
                      : 'text-[#64748B] hover:text-[#0B1120]'
                  }`}
                >
                  {isAr ? 'شهري' : 'Monthly'}
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={billingModel === 'annual'}
                  onClick={() => setBillingModel('annual')}
                  className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
                    billingModel === 'annual'
                      ? 'bg-white text-[#0B1120] shadow-xs'
                      : 'text-[#64748B] hover:text-[#0B1120]'
                  }`}
                >
                  {isAr ? 'سنوي (شهرين مجانًا)' : 'Annual (2 months free)'}
                </button>
              </div>
            </div>

            {billingModel === 'annual' && (
              <div className="mb-8 max-w-4xl mx-auto rounded-2xl bg-violet-50 border border-violet-200 px-5 py-3 text-center text-xs sm:text-sm font-extrabold text-violet-900">
                {isAr
                  ? 'عرض الاشتراك السنوي: شهرين مجانًا + تجهيز المتجر بالكامل + دومين باسمك أول سنة هدية'
                  : 'Annual Plan Bonus: 2 months free + done-for-you store setup + first-year custom domain gift'}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto">
              {SWIFT_STORE_PLANS.map((pkg) => {
                const isFeatured = Boolean(pkg.featured);
                const priceDisplay =
                  pkg.monthlyEgp === 0
                    ? isAr ? '0 جنيه' : 'Free'
                    : billingModel === 'annual'
                      ? isAr
                        ? `${pkg.annualTotalEgp.toLocaleString('en-US')} جنيه / سنويًا`
                        : `${Math.round(pkg.annualTotalEgp / 50)} USD / yr`
                      : isAr
                        ? `${pkg.monthlyEgp.toLocaleString('en-US')} جنيه / شهر`
                        : `${Math.round(pkg.monthlyEgp / 50)} USD / mo`;

                return (
                  <div
                    key={pkg.id}
                    className={`rounded-2xl p-6 flex flex-col justify-between transition-all ${
                      isFeatured
                        ? 'bg-[#0B1120] text-white border border-[#0B1120] shadow-[0_24px_50px_-20px_rgba(11,17,32,0.45)]'
                        : 'bg-[#F9FAFC] text-[#0B1120] border border-[#E2E8F0]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <h3 className="text-base font-extrabold">
                          {isAr ? pkg.nameAr : pkg.nameEn}
                        </h3>
                        {isFeatured && (
                          <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-l from-[#2563EB] to-[#7C3AED] text-white text-[10.5px] font-bold">
                            {isAr ? pkg.badgeAr : pkg.badgeEn}
                          </span>
                        )}
                      </div>

                      <p
                        dir="auto"
                        className={`text-2xl font-extrabold tabular-nums ${
                          isFeatured ? 'text-[#93C5FD]' : 'text-[#2563EB]'
                        }`}
                      >
                        {priceDisplay}
                      </p>

                      {pkg.monthlyEgp > 0 && (
                        <p className={`text-[11px] mt-1 font-semibold ${isFeatured ? 'text-emerald-300' : 'text-emerald-700'}`}>
                          {billingModel === 'annual'
                            ? isAr
                              ? `بدلًا من ${(pkg.monthlyEgp * 12).toLocaleString('en-US')} جنيه · شهرين مجانًا`
                              : `Save 2 months vs ${(pkg.monthlyEgp * 12).toLocaleString('en-US')} EGP`
                            : isAr
                              ? `${pkg.aiCreditsMonthly} رصيد AI شهريًا · 0% عمولة مبيعات`
                              : `${pkg.aiCreditsMonthly} AI credits/mo · 0% commission`}
                        </p>
                      )}

                      <p
                        className={`mt-2 text-xs leading-relaxed ${
                          isFeatured ? 'text-[#CBD5E1]' : 'text-[#475569]'
                        }`}
                      >
                        {isAr ? pkg.taglineAr : pkg.taglineEn}
                      </p>

                      <ul className="mt-5 pt-5 border-t border-current/10 space-y-2.5 text-xs">
                        {(isAr ? pkg.featuresAr : pkg.featuresEn).map((item) => (
                          <li key={item} className="flex items-start gap-2">
                            <Check
                              className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                                isFeatured ? 'text-[#93C5FD]' : 'text-[#2563EB]'
                              }`}
                            />
                            <span className={isFeatured ? 'text-[#E4E4E7]' : 'text-[#3F3F46]'}>
                              {item}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        pkg.id === 'free'
                          ? onNavigate({ page: 'create-store' })
                          : onOpenLeadModal()
                      }
                      className={`mt-6 w-full py-2.5 rounded-xl text-xs font-bold transition-all ${
                        isFeatured
                          ? 'bg-gradient-to-l from-[#2563EB] to-[#6D28D9] hover:opacity-95 text-white shadow-[0_10px_24px_-10px_rgba(79,70,229,0.65)]'
                          : 'bg-white border border-[#CBD5E1] hover:border-[#0B1120] text-[#0B1120]'
                      }`}
                    >
                      {pkg.id === 'free'
                        ? isAr ? 'ابدأ بلينك مجاني' : 'Start with Free Link'
                        : isAr ? 'اختار الباقة' : 'Choose Plan'}
                    </button>
                  </div>
                );
              })}
            </div>

            <p className="mt-4 text-[11px] text-[#64748B] text-center leading-relaxed">
              {isAr
                ? 'لا توجد عمولة من Swift Store AI على مبيعاتك — تدفع اشتراكك فقط. في باقتي النمو والتوسّع يمكنك شراء دومين باسمك بالجنيه المصري أو ربط دومينك الخاص مباشرة.'
                : '0% commission on store sales. Growth and Scale support buying a domain in EGP or connecting your own custom domain.'}
            </p>

            {/* Professional Done-For-You Setup Services Table (Swift Mynd) */}
            <div className="mt-10 bg-[#F6F7FB] border border-[#E2E8F0] rounded-2xl p-6 sm:p-7 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  <h3 className="text-lg font-extrabold text-[#0B1120]">
                    {isAr
                      ? `رسوم تجهيز اختيارية من فريق ${agencyName} (من 799 إلى 1,999 جنيه)`
                      : `Optional Done-for-You Store Setup (${agencyName})`}
                  </h3>
                  <p className="text-xs text-[#475569] mt-1">
                    {isAr
                      ? 'عايز توفر وقتك؟ فريقنا يستورد منتجاتك ويصمم هويتك بالكامل حسب عدد المنتجات ومستوى التخصيص — أو ابدأ بنفسك مجانًا.'
                      : 'Want us to build it for you? Optional setup priced by product count and customization level.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenLeadModal}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#0B1120] hover:bg-[#1E293B] rounded-xl whitespace-nowrap shrink-0"
                >
                  {isAr ? 'اطلب تجهيز متجرك' : 'Request Setup'}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {SWIFT_SETUP_SERVICES.map((srv) => (
                  <div
                    key={srv.id}
                    className="bg-white border border-[#E2E8F0] rounded-xl px-4 py-3.5 flex items-center justify-between gap-3"
                  >
                    <span className="text-xs sm:text-sm font-bold text-[#0B1120]">
                      {isAr ? srv.serviceAr : srv.serviceEn}
                    </span>
                    <span className="text-xs font-extrabold text-[#2563EB] whitespace-nowrap shrink-0">
                      {isAr ? srv.priceAr : srv.priceEn}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Optional Add-ons Compact Strip */}
            <div className="mt-6 p-5 rounded-2xl bg-white border border-[#E2E8F0] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-bold text-[#0B1120]">
                  {isAr ? 'إضافات اختيارية مقترحة (ليست إجبارية):' : 'Optional add-ons (never required):'}
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#475569]">
                  {SWIFT_OPTIONAL_ADDONS.map((addon) => (
                    <span key={addon.id} className="inline-flex items-center gap-1.5">
                      <span>{isAr ? addon.labelAr : addon.labelEn}</span>
                      <span className="font-bold text-[#2563EB]">
                        ({isAr ? addon.priceAr : addon.priceEn})
                      </span>
                    </span>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'merchant-admin', tab: 'addons' })}
                className="px-4 py-2 text-xs font-bold text-[#2563EB] bg-[#EEF2FF] border border-[#C7D2FE] hover:bg-[#E0E7FF] rounded-lg whitespace-nowrap shrink-0 transition-colors"
              >
                {isAr ? 'تصفّح متجر الإضافات (10)' : 'Browse Add-ons (10)'}
              </button>
            </div>
          </div>
        </section>

        {/* =================== FAQ =================== */}
        <section id="faq" className="max-w-3xl mx-auto px-4 sm:px-6 py-20 lg:py-24 scroll-mt-20">
          <div className="text-center mb-10">
            <p className="text-xs font-bold text-[#4F46E5] mb-2">
              {isAr ? 'إجابات سريعة' : 'FAQ'}
            </p>
            <h2 className="text-3xl font-bold text-[#0B1120] tracking-[-0.02em]">
              {isAr ? 'الأسئلة الشائعة' : 'Frequently asked questions'}
            </h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.qEn}
                  className={`bg-white border rounded-xl overflow-hidden transition-colors ${
                    isOpen ? 'border-[#4F46E5]/40' : 'border-[#E2E8F0]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-start font-bold text-[#0B1120] hover:text-[#4F46E5] transition-colors"
                  >
                    <span className="text-[14.5px]">{isAr ? item.qAr : item.qEn}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-[#64748B] transition-transform ${
                        isOpen ? 'rotate-180 text-[#4F46E5]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="px-5 pb-4 text-sm text-[#475569] leading-relaxed">
                      {isAr ? item.aAr : item.aEn}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* =================== CLOSING BANNER =================== */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-20">
          <div className="relative overflow-hidden bg-[#0B1120] text-white rounded-2xl p-8 sm:p-12 lg:p-14 flex flex-col lg:flex-row lg:items-center justify-between gap-8 shadow-[0_30px_70px_-30px_rgba(11,17,32,0.5)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -end-24 w-72 h-72 rounded-full bg-[#2563EB]/25 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -start-24 w-72 h-72 rounded-full bg-[#6D28D9]/25 blur-3xl"
            />
            <div className="relative max-w-xl">
              <div className="mb-5">
                <BrandLogo tone="dark" size="sm" showWordmark={false} />
              </div>
              <h2 className="text-3xl font-bold leading-snug text-balance">
                {t.buildStoreCtaTitle}
              </h2>
              <p className="mt-3 text-sm sm:text-[15px] text-[#CBD5E1] leading-relaxed">
                {isAr
                  ? `ابدأ معاينتك المجانية دلوقتي، أو تواصل مع فريق ${agencyName} عشان نجهزلك الدومين وبوابات الدفع والشحن وتنطلق.`
                  : `Create your free preview now, or talk with ${agencyName} to launch with a custom domain, payments, and shipping.`}
              </p>
            </div>
            <div className="relative flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onOpenLeadModal}
                className="px-6 py-3 text-sm font-bold text-white bg-gradient-to-l from-[#2563EB] to-[#6D28D9] hover:from-[#1D4ED8] hover:to-[#5B21B6] rounded-xl transition-all whitespace-nowrap shadow-[0_10px_28px_-10px_rgba(37,99,235,0.65)]"
              >
                {t.buildStoreCtaButton}
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'create-store' })}
                className="px-6 py-3 text-sm font-bold text-white border border-white/20 hover:bg-white/10 rounded-xl transition-colors whitespace-nowrap"
              >
                {t.ctaGenerate}
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* =================== CLASSIC 4-COLUMN COMMERCIAL DARK FOOTER =================== */}
      <footer className="bg-[#0B1120] text-[#D4D4D8] border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-14 pb-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/10">
            <div className="space-y-4">
              <BrandLogo
                tone="dark"
                size="md"
                label={partnerModeEnabled ? agencyName : 'Swift Store'}
              />
              <p className="text-xs text-[#A1A1AA] leading-relaxed max-w-xs">
                {partnerModeEnabled
                  ? partnerTagline?.trim() ||
                    (isAr ? `تنفيذ وتطوير ${agencyName}` : `Powered by ${agencyName}`)
                  : isAr
                    ? `منصة متكاملة من ${agencyName} لتحويل صفحات إنستجرام وفيسبوك وتيك توك إلى متاجر إلكترونية ومواقع تعريفية احترافية في مصر.`
                    : `Complete platform by ${agencyName} turning social profiles into production-ready storefronts and websites.`}
              </p>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-bold text-white">
                {isAr ? 'النماذج والتنقل' : 'Product'}
              </p>
              <ul className="space-y-2.5 text-xs text-[#A1A1AA]">
                <li>
                  <a href="#templates" className="hover:text-white transition-colors">
                    {isAr ? 'النماذج الجاهزة' : 'Live Demos'}
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'design-gallery' })}
                    className="hover:text-white transition-colors"
                  >
                    {isAr ? 'معرض الـ 3 تصاميم' : '3-Design Gallery'}
                  </button>
                </li>
                <li>
                  <a href="#pricing" className="hover:text-white transition-colors">
                    {isAr ? 'الباقات والأسعار' : 'Pricing Plans'}
                  </a>
                </li>
                <li>
                  <a href="#faq" className="hover:text-white transition-colors">
                    {isAr ? 'الأسئلة الشائعة' : 'FAQ'}
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-bold text-white">
                {isAr ? 'أدوات التشغيل' : 'Workspace'}
              </p>
              <ul className="space-y-2.5 text-xs text-[#A1A1AA]">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'create-store' })}
                    className="hover:text-white transition-colors"
                  >
                    {t.createStore}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'dashboard' })}
                    className="hover:text-white transition-colors"
                  >
                    {t.dashboard}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'theme-marketplace' })}
                    className="hover:text-white transition-colors"
                  >
                    {isAr ? 'متجر الثيمات والتطبيقات' : 'Theme & Apps Marketplace'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'developer-hub' })}
                    className="hover:text-white transition-colors"
                  >
                    Swift Developer Hub
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'admin' })}
                    className="hover:text-white transition-colors"
                  >
                    {t.adminConsole}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'login' })}
                    className="hover:text-white transition-colors"
                  >
                    {isAr ? 'تسجيل الدخول' : 'Sign In'}
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-bold text-white">
                {isAr ? 'ابدأ مشروعك' : 'Get Started'}
              </p>
              <p className="text-xs text-[#A1A1AA] leading-relaxed">
                {isAr
                  ? 'جاهز تطلق متجرك بدومين خاص ودفع أونلاين وشحن لجميع المحافظات؟'
                  : 'Ready to launch with a custom domain, online payments, and courier sync?'}
              </p>
              <button
                type="button"
                onClick={onOpenLeadModal}
                className="px-4 py-2 text-xs font-bold text-white bg-[#4F46E5] hover:bg-[#6D28D9] rounded-lg transition-colors"
              >
                {t.buildStoreCtaButton}
              </button>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#A1A1AA]">
            <p>
              © {new Date().getFullYear()} {partnerModeEnabled ? agencyName : 'Swift Store'} ·{' '}
              {isAr ? 'جميع الحقوق محفوظة' : 'All rights reserved'}
            </p>
            <button
              type="button"
              onClick={onToggleLang}
              className="inline-flex items-center gap-1.5 font-semibold text-white hover:text-[#93C5FD] transition-colors"
            >
              <Globe className="w-3.5 h-3.5" />
              {t.switchLangLabel}
            </button>
          </div>
        </div>
      </footer>

      {/* Floating Compare Templates Bar */}
      {compareIds.length > 0 && (
        <div className="fixed bottom-5 inset-x-0 z-40 flex justify-center px-4 pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#0B1120] text-white border border-white/15 shadow-[0_20px_50px_-10px_rgba(11,17,32,0.55)]">
            <Columns2 className="w-4 h-4 text-[#93C5FD] shrink-0" />
            <span className="text-xs font-bold whitespace-nowrap">
              {isAr
                ? `تم تحديد ${compareIds.length} من 2 قوالب للمقارنة`
                : `${compareIds.length} of 2 templates selected`}
            </span>
            <button
              type="button"
              disabled={compareIds.length < 2}
              onClick={() => setCompareOpen(true)}
              className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-white disabled:opacity-45 whitespace-nowrap"
            >
              {isAr ? 'قارن الآن' : 'Compare Now'}
            </button>
            <button
              type="button"
              onClick={() => {
                setCompareIds([]);
                setCompareOpen(false);
              }}
              aria-label={isAr ? 'إلغاء المقارنة' : 'Clear comparison'}
              className="p-1 text-[#94A3B8] hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {compareOpen && compareTemplates.length >= 2 && (
        <TemplateCompareModal
          templates={compareTemplates}
          lang={lang}
          onClose={() => setCompareOpen(false)}
          onPreviewDemo={(tpl) => {
            setCompareOpen(false);
            if (tpl.demoSlug) onNavigate({ page: 'preview', slug: tpl.demoSlug });
          }}
          onChoose={(tpl) => {
            setCompareOpen(false);
            setSelectedTemplate(tpl);
          }}
        />
      )}

      <TemplatePickModal
        template={selectedTemplate}
        lang={lang}
        onClose={() => setSelectedTemplate(null)}
        onPreviewDemo={(tpl) => {
          setSelectedTemplate(null);
          if (tpl.demoSlug) onNavigate({ page: 'preview', slug: tpl.demoSlug });
        }}
        onStartWithTemplate={({ template, platform: chosenPlatform, url }) => {
          setSelectedTemplate(null);
          onNavigate({
            page: 'create-store',
            prefillPlatform: chosenPlatform,
            prefillUrl: url || undefined,
            prefillTemplate: template.templateId,
            prefillSiteType: template.siteType,
            prefillVertical: template.verticalMode,
            prefillTemplateName: isAr ? template.nameAr : template.nameEn,
            prefillDirectionHint: template.directionHint,
          });
        }}
      />
    </div>
  );
}
