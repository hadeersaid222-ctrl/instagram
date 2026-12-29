import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Globe,
  Home,
  Layers,
  LayoutGrid,
  Minus,
  ShieldCheck,
  Shirt,
  Sparkles,
  Store,
  Users,
  Watch,
} from 'lucide-react';
import type {
  AppLanguage,
  AppRoute,
  SocialPlatform,
  StoreProject,
  TemplateId,
} from '../types/store';
import { COPY } from '../utils/i18n';
import { ASSET_IMAGES } from '../utils/seedData';
import { TEMPLATE_META, validateSocialProfileUrl } from '../utils/storeLogic';
import { BrandLogo } from './BrandLogo';
import { Navbar } from './Navbar';
import { SafeImage } from './SafeImage';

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
    labelEn: 'Editorial Daylight',
    labelAr: 'نهاري شيك',
    surface: '#FCFBF9',
    headerBg: '#1B1023',
    headerInk: '#FFFFFF',
    text: '#1B1023',
    primary: '#6D28D9',
    border: '#E6DFF0',
    serif: true,
    centered: false,
    summaryEn: 'Crisp light canvas · Playfair serif headings',
    summaryAr: 'خلفية فاتحة مريحة · عناوين كلاسيك شيك',
  },
  d2: {
    code: 'D2',
    labelEn: 'Noir Flagship',
    labelAr: 'دارك فاخر',
    surface: '#110E17',
    headerBg: '#09070C',
    headerInk: '#FFFFFF',
    text: '#F5F2FA',
    primary: '#7C3AED',
    border: '#2B2238',
    serif: false,
    centered: true,
    summaryEn: 'Deep obsidian showcase · High-contrast CTAs',
    summaryAr: 'واجهة غامقة فخمة · أزرار واضحة بتجذب العين',
  },
  d3: {
    code: 'D3',
    labelEn: 'Warm Atelier',
    labelAr: 'أتيليه دافي',
    surface: '#F6F1EA',
    headerBg: '#FFFFFF',
    headerInk: '#1F1B17',
    text: '#231D17',
    primary: '#2F4838',
    border: '#E2D8CB',
    serif: true,
    centered: true,
    summaryEn: 'Soft sand & emerald · Boutique masthead',
    summaryAr: 'ألوان رملية وزيتوني · ستايل بوتيك هادي',
  },
};

const CORE_SECTORS: Array<{
  id: TemplateId;
  icon: typeof Shirt;
  titleEn: string;
  titleAr: string;
  descEn: string;
  descAr: string;
}> = [
  {
    id: 'fashion',
    icon: Shirt,
    titleEn: 'Fashion Brands',
    titleAr: 'براندات الملابس والأزياء',
    descEn: 'Lookbook storefronts with sizes and collections.',
    descAr: 'واجهات شيك لعرض الكولكشن والمقاسات والألوان.',
  },
  {
    id: 'beauty',
    icon: Sparkles,
    titleEn: 'Beauty Brands',
    titleAr: 'التجميل والعناية بالبشرة',
    descEn: 'Clean layouts for skincare, scents, and bundles.',
    descAr: 'تصميم هادي للسيروم والعطور والباكيدجات.',
  },
  {
    id: 'accessories',
    icon: Watch,
    titleEn: 'Accessories',
    titleAr: 'الإكسسوارات والجلود',
    descEn: 'Crisp galleries for bags, watches, and jewelry.',
    descAr: 'معرض صور راقي للشنط والساعات والإكسسوارات.',
  },
  {
    id: 'home',
    icon: Home,
    titleEn: 'Home & Lifestyle',
    titleAr: 'الديكور والبيت',
    descEn: 'Warm spacing for ceramics, decor, and living.',
    descAr: 'أقسام مريحة للسيراميك والأنتيكات والشموع.',
  },
];

const FAQS: Array<{ qEn: string; aEn: string; qAr: string; aAr: string }> = [
  {
    qEn: 'Can I generate a store if my Instagram account is private or has no public posts?',
    aEn: 'Yes. Live extraction requires authorized Meta Business or Creator API permissions. If a profile cannot be read automatically, simply upload your logo and product images manually or describe your business to run the full AI builder.',
    qAr: 'ينفع أعمل موقع لو صفحتي على إنستجرام برايفت أو لسه جديدة؟',
    aAr: 'أكيد طبعًا! لو السحب التلقائي مش متاح أو الصفحة معليهاش بوستات لسه، تقدر ترفع اللوجو والصور بإيدك وتكتب البايو بتاعك وهنطلعلك التصميم كامل في ثواني.',
  },
  {
    qEn: 'Does every brand get its own independent preview link and data?',
    aEn: 'Yes. Every store project stores its own brand analysis, products, template, colors, pages, and preview URL configuration independently. One agency account can manage many client brands side by side.',
    qAr: 'كل براند بياخد لينك معاينة وبيانات لوحده؟',
    aAr: 'أيوه، كل مشروع ليه ألوانه وصوره ومنتجاته ولينك معاينة مستقل تقدر تبعته للعميل على واتساب، وكمان الوكالات تقدر تدير أكتر من عميل من مكان واحد.',
  },
  {
    qEn: 'What is the difference between the free preview and a paid store?',
    aEn: 'The AI preview lets you see your Instagram brand transformed into a multi-page storefront immediately. Once approved, our team builds the full production store with domain, payments, shipping, and WooCommerce setup.',
    qAr: 'إيه الفرق بين المعاينة المجانية والموقع أو المتجر الكامل؟',
    aAr: 'المعاينة المجانية بتورّيك شكل موقعك أو متجرك كامل بالصور والبيانات فورًا. ولما يعجبك التصميم، فريقنا في مصر بينفّذه كامل بدومين باسمك ودفع عند الاستلام أو إنستاباي وربط مع شركات الشحن.',
  },
  {
    qEn: 'Does the AI invent fake product prices?',
    aEn: 'No. Product prices are entered and verified manually by the brand or agency team. If no price is provided yet, storefronts clearly display "Price on request".',
    qAr: 'الذكاء الاصطناعي بيألف أسعار من دماغه؟',
    aAr: 'لا خالص! الأسعار إنت اللي بتكتبها وتأكدها بنفسك. ولو مفيش سعر متضاف لسه، الموقع بيعرض بوضوح «السعر عند الطلب».',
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
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const showcaseProjects = projects.filter((p) => p.isSampleShowcase).slice(0, 5);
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
    : '"Plus Jakarta Sans", "Cairo", ui-sans-serif, system-ui, sans-serif';

  return (
    <div className="min-h-screen bg-[#F8F6FB] text-[#1B1023]">
      <Navbar lang={lang} onNavigate={onNavigate} />

      <main>
        {/* Flagship Asymmetric Hero: Value Proposition + Interactive 3-Direction Stage */}
        <section className="max-w-7xl mx-auto px-6 pt-10 pb-14 lg:pt-14 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left Zone: Brand Thesis + Social URL Entry */}
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold text-[#6D28D9] tracking-wide mb-4">
                {agencyName} ·{' '}
                {isAr
                  ? 'حوّل صفحتك لموقع تعريفي أو متجر إلكتروني جاهز للبيع في مصر'
                  : 'Instagram to live online store · 3 AI design directions'}
              </p>

              <h1 className="text-[clamp(2.25rem,4.2vw,3.65rem)] font-bold tracking-tight text-[#1B1023] leading-[1.09] text-balance">
                {t.heroLead}{' '}
                <span className="text-[#6D28D9]">{t.heroAccent}</span>
              </h1>

              <p className="mt-5 text-base text-[#4A3F55] leading-relaxed max-w-xl">
                {t.heroSubtitle}
              </p>

              {/* High-Conversion URL Input Module */}
              <form
                onSubmit={handleHeroSubmit}
                className="mt-8 bg-white border border-[#E6DFF0] rounded-2xl p-5 shadow-[0_14px_38px_rgba(27,16,35,0.06)] space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div
                    className="inline-flex items-center gap-1 p-1 bg-[#F1ECF8] rounded-xl"
                    role="tablist"
                    aria-label="Select social platform"
                  >
                    {(['instagram', 'tiktok', 'linktree'] as SocialPlatform[]).map((p) => (
                      <button
                        key={p}
                        type="button"
                        role="tab"
                        aria-selected={platform === p}
                        onClick={() => {
                          setPlatform(p);
                          setUrlError('');
                        }}
                        className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                          platform === p
                            ? 'bg-white text-[#6D28D9] shadow-xs'
                            : 'text-[#4A3F55] hover:text-[#1B1023]'
                        }`}
                      >
                        {p === 'instagram' ? 'Instagram' : p === 'tiktok' ? 'TikTok' : 'Linktree'}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'design-gallery' })}
                    className="text-xs font-semibold text-[#6D28D9] hover:text-[#5B21B6] hover:underline underline-offset-4 whitespace-nowrap"
                  >
                    {isAr ? 'شوف 3 تصاميم جاهزة' : 'Open 3-Design Gallery'}
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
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
                        : platform === 'tiktok'
                          ? 'https://www.tiktok.com/@yourbrand'
                          : 'https://linktr.ee/yourbrand'
                    }
                    className="flex-1 min-w-0 px-4 py-3 text-sm border border-[#DCD2EA] rounded-xl bg-[#FDFCFE] text-[#1B1023] placeholder:text-[#7E728D] text-left focus:outline-none focus:ring-2 focus:ring-[#6D28D9] focus:border-[#6D28D9]"
                  />
                  <button
                    type="submit"
                    className="px-5 py-3 text-sm font-semibold text-white bg-[#1B1023] hover:bg-[#6D28D9] rounded-xl transition-colors whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] focus-visible:ring-offset-2"
                  >
                    {t.ctaGenerate}
                    <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                  </button>
                </div>

                {urlError ? (
                  <p className="text-xs font-medium text-red-600">{urlError}</p>
                ) : (
                  <p className="text-xs text-[#6B5F78]">{t.heroNote}</p>
                )}
              </form>

              {/* Quiet utility links */}
              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-[#4A3F55]">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'dashboard' })}
                  className="hover:text-[#6D28D9] transition-colors whitespace-nowrap"
                >
                  {isAr ? 'مشاريعك ومساحة العمل' : 'Client Workspace'}
                </button>
                <span className="text-[#D4CBE0]" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'admin' })}
                  className="hover:text-[#6D28D9] transition-colors whitespace-nowrap"
                >
                  {t.adminConsole}
                </button>
                <span className="hidden sm:inline text-[#D4CBE0]" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onOpenLeadModal}
                  className="hover:text-[#6D28D9] transition-colors whitespace-nowrap"
                >
                  {t.buildStoreCtaButton}
                </button>
              </div>
            </div>

            {/* Right Zone: Live Interactive 3-Direction Storefront Showcase */}
            <div className="lg:col-span-6 flex flex-col">
              <div className="bg-white border border-[#E6DFF0] rounded-2xl p-4 sm:p-5 shadow-[0_18px_50px_rgba(27,16,35,0.08)] flex-1 flex flex-col justify-between gap-4">
                {/* Switcher Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div
                    className="inline-flex items-center gap-1 p-1 bg-[#F1ECF8] rounded-xl"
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
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-white text-[#6D28D9] shadow-xs'
                              : 'text-[#4A3F55] hover:text-[#1B1023]'
                          }`}
                        >
                          {d.code} · {isAr ? d.labelAr : d.labelEn.split(' ')[0]}
                        </button>
                      );
                    })}
                  </div>
                  <span dir="ltr" className="font-mono text-[11px] text-[#6B5F78] hidden sm:inline">
                    preview.swiftmynd.com
                  </span>
                </div>

                {/* Morphing Live Storefront Preview Frame */}
                <div
                  style={{
                    backgroundColor: activeHeroDir.surface,
                    color: activeHeroDir.text,
                    borderColor: activeHeroDir.border,
                  }}
                  className="rounded-xl border overflow-hidden flex-1 flex flex-col transition-colors duration-200"
                >
                  {/* Mini Storefront Bar */}
                  <div
                    style={{
                      backgroundColor: activeHeroDir.headerBg,
                      color: activeHeroDir.headerInk,
                      borderColor: activeHeroDir.border,
                    }}
                    className={`px-4 py-2.5 border-b flex items-center justify-between gap-2 transition-colors duration-200 ${
                      heroDir === 'd3' ? 'flex-col py-2.5 gap-1' : ''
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
                    <div className="flex items-center gap-3 text-[10px] opacity-80">
                      <span>{isAr ? 'المتجر' : 'Shop'}</span>
                      <span>{isAr ? 'القصة' : 'About'}</span>
                      <span>{isAr ? 'تواصل' : 'Contact'}</span>
                    </div>
                  </div>

                  {/* Real Editorial Studio Hero Image */}
                  <div className="relative h-48 sm:h-56 overflow-hidden bg-[#EFEAF6]">
                    <SafeImage
                      src={ASSET_IMAGES.heroShowcase}
                      alt="Editorial showcase of skincare serum, navy linen garment, cognac leather handbag, and stoneware ceramic vase"
                      className="w-full h-full object-cover"
                      fallbackTitle="Swift Store AI Showcase"
                    />
                  </div>

                  {/* Storefront Headline Block */}
                  <div
                    className={`p-5 sm:p-6 space-y-2.5 flex-1 flex flex-col justify-center ${
                      activeHeroDir.centered ? 'text-center items-center' : 'text-start items-start'
                    }`}
                  >
                    <p className="text-[11px] opacity-65">
                      {isAr ? 'القاهرة · معمول مباشرة من إنستجرام' : 'Cairo · Generated from Instagram'}
                    </p>
                    <h2
                      style={{ fontFamily: isAr ? undefined : heroHeadingFont }}
                      className="text-xl sm:text-2xl font-bold leading-snug tracking-tight max-w-md text-balance"
                    >
                      {isAr
                        ? 'واجهة شيك بتعكس شخصية براندك وتخلّي العميل يثق فيك.'
                        : 'Curated essentials built to sell beyond DMs.'}
                    </h2>
                    <div className="pt-1 flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => onNavigate({ page: 'design-gallery' })}
                        style={{ backgroundColor: activeHeroDir.primary }}
                        className={`px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 ${
                          heroDir === 'd2'
                            ? 'rounded-full'
                            : heroDir === 'd3'
                              ? 'rounded-none uppercase tracking-wider'
                              : 'rounded-lg'
                        }`}
                      >
                        {isAr ? 'اتفرج على معرض التصاميم' : 'Explore live gallery'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({ page: 'preview', slug: 'noura-botanicals' })
                        }
                        className="text-xs font-medium underline underline-offset-4 opacity-80 hover:opacity-100"
                      >
                        {isAr ? 'معاينة كاملة' : 'Full preview'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Caption footer */}
                <div className="flex items-center justify-between gap-3 text-xs text-[#6B5F78]">
                  <span>{isAr ? activeHeroDir.summaryAr : activeHeroDir.summaryEn}</span>
                  <span className="font-semibold text-[#1B1023] shrink-0">
                    {isAr ? '3 تصاميم لكل براند' : '3 directions per brand'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 4 Core Retail Sectors — Clean Horizontal Hairline Strip */}
          <div className="mt-12 bg-white border border-[#E6DFF0] rounded-2xl overflow-hidden">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#EFEAF6] rtl:divide-x-reverse">
              {CORE_SECTORS.map((sector) => {
                const Icon = sector.icon;
                return (
                  <button
                    key={sector.id}
                    type="button"
                    onClick={() =>
                      onNavigate({
                        page: 'create-store',
                        prefillPlatform: platform,
                        prefillTemplate: sector.id,
                      })
                    }
                    className="group p-5 flex items-start gap-3.5 text-start hover:bg-[#F8F5FC] transition-colors"
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#F3EEFF] text-[#6D28D9] flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="w-4 h-4" strokeWidth={1.8} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#1B1023] group-hover:text-[#6D28D9] transition-colors">
                        {isAr ? sector.titleAr : sector.titleEn}
                      </p>
                      <p className="text-xs text-[#6B5F78] leading-snug mt-0.5">
                        {isAr ? sector.descAr : sector.descEn}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#A195B0] group-hover:text-[#6D28D9] shrink-0 mt-1 rtl:rotate-180" />
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works: Studio Desk Image + 3-Step Flow */}
        <section id="how-it-works" className="max-w-7xl mx-auto px-6 py-16 lg:py-20 border-t border-[#E6DFF0] scroll-mt-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            <div className="lg:col-span-6">
              <div className="h-full min-h-[300px] rounded-2xl overflow-hidden border border-[#E6DFF0] bg-[#EFEAF6]">
                <SafeImage
                  src={ASSET_IMAGES.workflowDesk}
                  alt="Overhead view of a brand design desk with laptop displaying a clean online storefront and color palette swatches"
                  className="w-full h-full object-cover"
                  fallbackTitle="Design Gallery Workflow"
                />
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col justify-between gap-8">
              <div>
                <p className="text-xs font-semibold text-[#6D28D9] mb-2">
                  {isAr ? 'الموضوع ببساطة' : 'How it works'}
                </p>
                <h2 className="text-3xl font-bold tracking-tight text-[#1B1023] leading-tight text-balance">
                  {isAr
                    ? 'من لينك صفحتك لـ 3 تصاميم جاهزة تختار بينهم وتبدأ شغل فورًا.'
                    : 'From social link to 3 live designs, custom pages, and launch.'}
                </h2>
              </div>

              <div className="divide-y divide-[#E6DFF0] border-y border-[#E6DFF0]">
                {[
                  {
                    num: '01',
                    titleEn: 'Paste Instagram, TikTok, or Linktree',
                    titleAr: 'حط لينك إنستجرام أو تيك توك أو ارفع صورك',
                    descEn: 'We validate the profile and build structured brand colors, story, and product catalog data without unauthorized scraping.',
                    descAr: 'بنحلل نوع صفحتك (موقع تعريفي ولا متجر) ونسحب اللوجو والصور المتاحة عشان نبنيلك شغل على مقاس مجالك.',
                  },
                  {
                    num: '02',
                    titleEn: 'Compare & edit 3 distinct directions',
                    titleAr: 'قارن بين 3 تصاميم وعدّلهم في لحظة',
                    descEn: 'Preview Editorial Daylight, Noir Flagship, and Warm Atelier side by side, then tweak colors, fonts, or headers with plain instructions.',
                    descAr: 'شوف ستايلات فاتحة وغامقة وكلاسيك جنب بعض، وعدّل الألوان والهيدر والعناوين بكلام عادي جدًا.',
                  },
                  {
                    num: '03',
                    titleEn: 'Select pages, features & launch plan',
                    titleAr: 'اختار الصفحات والمميزات واطلب التنفيذ',
                    descEn: 'Pick COD, WhatsApp ordering, online payment readiness, and transparent payment preference (InstaPay, kickoff deposit, or card link).',
                    descAr: 'حدد الدفع عند الاستلام وطلبات واتساب وشحن المحافظات أو إنستاباي وفودافون كاش وابدأ الإطلاق فورًا.',
                  },
                ].map((step) => (
                  <div key={step.num} className="py-5 flex items-start gap-5">
                    <span className="font-mono text-sm font-semibold text-[#6D28D9] tabular-nums pt-0.5">
                      {step.num}
                    </span>
                    <div>
                      <h3 className="text-base font-bold text-[#1B1023]">
                        {isAr ? step.titleAr : step.titleEn}
                      </h3>
                      <p className="mt-1 text-sm text-[#4A3F55] leading-relaxed">
                        {isAr ? step.descAr : step.descEn}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Live Sample Storefronts Gallery */}
        <section id="templates" className="bg-white border-y border-[#E6DFF0] py-20 scroll-mt-16">
          <div className="max-w-7xl mx-auto px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <h2 className="text-3xl font-bold tracking-tight text-[#1B1023]">
                  {isAr ? 'نماذج جاهزة لمجالات حقيقية في مصر' : 'Store templates built for real retail categories'}
                </h2>
                <p className="mt-2 text-sm text-[#4A3F55] max-w-xl">
                  {isAr
                    ? 'افتح أي نموذج وجرّبه بنفسك على الموبايل أو اللابتوب وشوف إزاي العميل هيطلب منك.'
                    : 'Select any sample showcase below to open its standalone live preview, switch viewport sizes, browse products, and submit a launch inquiry.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'design-gallery' })}
                className="text-sm font-semibold text-[#6D28D9] hover:text-[#5B21B6] whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
              >
                {isAr ? 'افتح معرض الـ 3 تصاميم' : 'Open Design Gallery'}
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {showcaseProjects.map((proj) => (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => onNavigate({ page: 'preview', slug: proj.preview.slug })}
                  className="group text-start bg-[#FDFCFE] border border-[#E6DFF0] rounded-2xl overflow-hidden hover:border-[#6D28D9] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] flex flex-col"
                >
                  <div className="aspect-[4/3] bg-[#F1ECF8] overflow-hidden">
                    <SafeImage
                      src={proj.pages.heroImage}
                      alt={proj.seo.heroAltText || proj.analysis.brandName}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      fallbackTitle={proj.analysis.brandName}
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <p className="text-xs text-[#6B5F78]">
                        {TEMPLATE_META[proj.templateId].name} · {proj.country}
                      </p>
                      <h3 className="mt-1.5 text-lg font-bold text-[#1B1023] group-hover:text-[#6D28D9] transition-colors">
                        {proj.analysis.brandName}
                      </h3>
                      <p className="mt-1 text-sm text-[#4A3F55] line-clamp-2 leading-relaxed">
                        {proj.analysis.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-[#EFEAF6] text-xs font-medium">
                      <span dir="ltr" className="font-mono text-[#6B5F78] truncate">
                        /preview/{proj.preview.slug}
                      </span>
                      <span className="whitespace-nowrap shrink-0 text-[#6D28D9] font-semibold group-hover:underline">
                        {isAr ? 'افتح المعاينة' : 'Open preview'}
                      </span>
                    </div>
                  </div>
                </button>
              ))}

              {/* Obsidian Flagship CTA Tile */}
              <button
                type="button"
                onClick={() => onNavigate({ page: 'create-store' })}
                className="text-start bg-[#1B1023] text-white rounded-2xl p-7 flex flex-col justify-between hover:bg-[#2B1D36] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9]"
              >
                <div>
                  <div className="w-11 h-11 rounded-xl bg-[#6D28D9] flex items-center justify-center mb-6">
                    <Store className="w-5 h-5 text-white" strokeWidth={1.75} />
                  </div>
                  <h3 className="text-xl font-bold leading-snug">
                    {isAr ? 'ابدأ مشروع جديد لبراندك دلوقتي' : 'Launch a new client storefront'}
                  </h3>
                  <p className="mt-3 text-sm text-[#D9CFE6] leading-relaxed">
                    {isAr
                      ? 'اعمل مساحة مستقلة لكل براند بألوانه وصوره ولينك معاينة جاهز تبعته لعميلك أو فريقك.'
                      : 'Create an independent workspace for any client brand with custom colors, products, editable copy, and an expiring preview link.'}
                  </p>
                </div>
                <span className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-[#C4B5FD]">
                  {isAr ? 'ابدأ خطوات الإنشاء' : 'Start Create Store Wizard'}
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* Capabilities Asymmetric Bento with Obsidian Anchor */}
        <section id="capabilities" className="max-w-7xl mx-auto px-6 py-20 scroll-mt-16">
          <div className="max-w-2xl mb-12">
            <h2 className="text-3xl font-bold tracking-tight text-[#1B1023]">
              {isAr
                ? 'مصمّم لأصحاب البراندات والوكالات في مصر'
                : 'Built for agencies converting social sellers into real stores'}
            </h2>
            <p className="mt-3 text-base text-[#4A3F55]">
              {isAr
                ? 'بدل ما تستنى أيام على ديزاين ثابت، هنا كل معاينة بتتبني على صورك الحقيقية بكتالوج كامل سهل التعديل.'
                : 'Instead of static mockups, every preview is backed by structured brand data, an editable catalog, and a white-label CRM pipeline.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 rounded-2xl p-8 bg-[#1B1023] text-white flex flex-col justify-between gap-6">
              <div>
                <div className="w-10 h-10 rounded-xl bg-[#6D28D9] text-white flex items-center justify-center mb-5">
                  <LayoutGrid className="w-5 h-5" strokeWidth={1.7} />
                </div>
                <h3 className="text-2xl font-bold tracking-tight">
                  01. {isAr ? '3 تصاميم مختلفة مخصوص لنوع صفحتك' : 'Structured AI Brand & 3-Direction Generation'}
                </h3>
                <p className="mt-3 text-sm sm:text-base text-[#D9CFE6] leading-relaxed max-w-2xl">
                  {isAr
                    ? 'النظام بيفرّق لوحده بين الموقع التعريفي/البورتفوليو والمتجر الإلكتروني، وبيولّدلك النصوص والعناوين وصفحات التعريف والأسئلة الشائعة بالعربي المصري جاهزة للتعديل.'
                    : 'Server-side Gemini workflows generate brand identity sheets, product descriptions, About & FAQ copy, and SEO metadata as validated JSON — rendered inside three distinct, responsive storefronts.'}
                </p>
              </div>
              <div className="pt-4 border-t border-[#2E203B] flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#C4B5FD]">
                <span>{isAr ? 'نهاري شيك' : 'Editorial Daylight'}</span>
                <span aria-hidden="true">·</span>
                <span>{isAr ? 'دارك فاخر' : 'Noir Flagship'}</span>
                <span aria-hidden="true">·</span>
                <span>{isAr ? 'أتيليه دافي' : 'Warm Atelier'}</span>
              </div>
            </div>

            <div className="border border-[#E6DFF0] rounded-2xl p-7 bg-white">
              <div className="w-10 h-10 rounded-xl bg-[#F3EEFF] text-[#6D28D9] flex items-center justify-center mb-4">
                <Users className="w-5 h-5" strokeWidth={1.7} />
              </div>
              <h3 className="text-lg font-bold text-[#1B1023]">
                02. {isAr ? 'إدارة أكتر من عميل باسم وكالتك' : 'Multi-Client & White-Label'}
              </h3>
              <p className="mt-2.5 text-sm text-[#4A3F55] leading-relaxed">
                {isAr
                  ? 'كل عميل ليه مساحته المستقلة بألوانه وصوره ولينك معاينته تحت اسم ودومين شركتك.'
                  : 'Each client brand maintains its own products, theme palette, SEO metadata, and preview link under your customizable agency name and domain.'}
              </p>
            </div>

            <div className="border border-[#E6DFF0] rounded-2xl p-7 bg-white">
              <div className="w-10 h-10 rounded-xl bg-[#F3EEFF] text-[#6D28D9] flex items-center justify-center mb-4">
                <ShieldCheck className="w-5 h-5" strokeWidth={1.7} />
              </div>
              <h3 className="text-lg font-bold text-[#1B1023]">
                03. {isAr ? 'استيراد مجاني وواضح بدون خداع' : 'Transparent Social Import'}
              </h3>
              <p className="mt-2.5 text-sm text-[#4A3F55] leading-relaxed">
                {isAr
                  ? 'بنسحب البيانات العامة المتاحة مجانًا، ولو أي بيانات ناقصة بتقدر تكمّلها أو ترفع صورك بإيدك في لحظة.'
                  : 'Zero unauthorized scraping. Accounts without official Meta OAuth permissions seamlessly switch to manual photo upload and description entry.'}
              </p>
            </div>

            <div className="md:col-span-2 border border-[#E6DFF0] rounded-2xl p-7 bg-white">
              <div className="w-10 h-10 rounded-xl bg-[#F3EEFF] text-[#6D28D9] flex items-center justify-center mb-4">
                <Layers className="w-5 h-5" strokeWidth={1.7} />
              </div>
              <h3 className="text-xl font-bold text-[#1B1023]">
                04. {isAr ? 'جاهز للسوق المصري وطرق الدفع عندنا' : 'Lead Conversion & 10-Brand Pilot Tracking'}
              </h3>
              <p className="mt-2.5 text-sm text-[#4A3F55] leading-relaxed max-w-2xl">
                {isAr
                  ? 'كل معاينة مرتبطة بطلب باقة التنفيذ مع خيارات الدفع المريحة في مصر زي إنستاباي، التحويل البنكي، الدفع عند الاستلام، أو رابط دفع Paymob بعد الاتفاق.'
                  : 'Every live preview connects straight to package selection, preferred payment checkout requests, and your agency CRM pipeline — tracking real brands tested toward your 10-brand validation pilot.'}
              </p>
            </div>
          </div>

          {/* Crisp Before / After Contrast */}
          <div className="mt-14 pt-12 border-t border-[#E6DFF0] grid grid-cols-1 md:grid-cols-2 gap-10">
            <div>
              <p className="text-xs font-semibold text-[#6B5F78] mb-4">
                {isAr ? 'من غير Swift Store AI' : 'Without Swift Store AI'}
              </p>
              <ul className="space-y-3 text-sm text-[#4A3F55]">
                {[
                  isAr ? 'أيام مستني ديزاين على Figma قبل ما تشوف نتيجة بجد' : 'Days waiting on static Figma slides before pitching a brand',
                  isAr ? 'الأوردرات بتضيع وسط زحمة رسائل الإنستجرام والدايركت' : 'Lost orders buried inside Instagram DMs and manual replies',
                  isAr ? 'صعب العميل يتخيل شكل موقعه أو متجره قبل ما يدفع' : 'Hard for founders to picture their store before committing',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <Minus className="w-4 h-4 text-[#9C8EB0] shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#6D28D9] mb-4">
                {isAr ? `مع Swift Store AI من ${agencyName}` : `With Swift Store AI`}
              </p>
              <ul className="space-y-3 text-sm text-[#1B1023] font-medium">
                {[
                  isAr ? '3 تصاميم تفاعلية باسم وصور صفحتك في دقايق' : '3 live, interactive storefront directions tailored to the brand',
                  isAr ? 'تعديل فوري للألوان والخطوط والعناوين قبل ما تختار الباقة' : 'Instant color, font, and layout tweaks before selecting pages',
                  isAr ? 'رحلة واضحة من المعاينة للطلب والتنفيذ جوه لوحة واحدة' : 'Clear handoff from preview to checkout request and CRM tracking',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#6D28D9] shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Live Examples / Case Studies Strip */}
        {projects.length > 0 && (
          <section className="max-w-7xl mx-auto px-6 pb-20">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-semibold text-[#6D28D9] mb-2">
                  {isAr ? 'أمثلة حية جاهزة للمعاينة' : 'Live Preview Showcase'}
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1B1023]">
                  {isAr
                    ? 'شوف بنفسك شكل المواقع والمتاجر اللي بتطلع'
                    : 'Explore real interactive previews'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'create-store' })}
                className="text-sm font-semibold text-[#6D28D9] hover:text-[#5B21B6] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                {isAr ? 'اعمل معاينة لبراندك' : 'Build your own preview'}
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {projects.slice(0, 3).map((proj) => (
                <article
                  key={proj.id}
                  className="bg-white border border-[#E6DFF0] rounded-2xl overflow-hidden flex flex-col justify-between hover:border-[#6D28D9]/50 transition-colors"
                >
                  <div>
                    <div className="aspect-[16/10] bg-[#F3EEFF] overflow-hidden relative">
                      <SafeImage
                        src={proj.pages.heroImage || proj.products[0]?.images[0] || ASSET_IMAGES.fashion}
                        alt={proj.analysis.brandName}
                        className="w-full h-full object-cover"
                        fallbackTitle={proj.analysis.brandName}
                      />
                      <span className="absolute top-3 start-3 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#1B1023]/85 text-white backdrop-blur-xs">
                        {proj.isSampleShowcase
                          ? isAr
                            ? 'نموذج تجريبي'
                            : 'Sample showcase'
                          : proj.siteType === 'business_website'
                            ? isAr
                              ? 'موقع تعريفي'
                              : 'Business site'
                            : isAr
                              ? 'متجر إلكتروني'
                              : 'Online store'}
                      </span>
                    </div>
                    <div className="p-5 space-y-1.5">
                      <h3 dir="auto" className="text-base font-bold text-[#1B1023]">
                        {proj.analysis.brandName}
                      </h3>
                      <p dir="auto" className="text-xs text-[#6B5F78]">
                        {proj.analysis.businessCategory}
                      </p>
                      <p dir="auto" className="text-xs text-[#4A3F55] leading-relaxed line-clamp-2 pt-1">
                        {proj.analysis.description || proj.pages.heroSubheadline}
                      </p>
                    </div>
                  </div>
                  <div className="px-5 pb-5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'preview', slug: proj.preview.slug })}
                      className="flex-1 py-2 text-xs font-semibold text-white bg-[#1B1023] hover:bg-[#6D28D9] rounded-lg transition-colors"
                    >
                      {isAr ? 'معاينة حية' : 'Open live preview'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'design-gallery', projectId: proj.id })}
                      className="px-3 py-2 text-xs font-semibold text-[#6D28D9] bg-[#F3EEFF] hover:bg-[#E7DCFF] rounded-lg transition-colors"
                    >
                      {isAr ? 'التصاميم' : 'Designs'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* FAQ */}
        <section id="faq" className="bg-white border-t border-[#E6DFF0] py-20 scroll-mt-16">
          <div className="max-w-3xl mx-auto px-6">
            <h2 className="text-3xl font-bold tracking-tight text-[#1B1023] mb-8">
              {isAr ? 'الأسئلة الشائعة' : 'Frequently asked questions'}
            </h2>
            <div className="divide-y divide-[#EFEAF6] border border-[#E6DFF0] bg-[#FDFCFE] rounded-2xl overflow-hidden px-6">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                const question = isAr ? item.qAr : item.qEn;
                const answer = isAr ? item.aAr : item.aEn;
                return (
                  <div key={item.qEn}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full py-5 flex items-center justify-between gap-4 text-start font-semibold text-[#1B1023] hover:text-[#6D28D9] transition-colors"
                    >
                      <span className="text-sm sm:text-base">{question}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 text-[#6B5F78] transition-transform ${
                          isOpen ? 'rotate-180 text-[#6D28D9]' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="pb-5 text-sm text-[#4A3F55] leading-relaxed">{answer}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Bottom Flagship CTA */}
        <section className="max-w-7xl mx-auto px-6 py-20">
          <div className="bg-[#1B1023] text-white rounded-3xl p-10 md:p-14 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-xl">
              <div className="mb-5">
                <BrandLogo tone="dark" size="sm" showWordmark={false} />
              </div>
              <h2 className="text-3xl font-bold tracking-tight text-balance">
                {t.buildStoreCtaTitle}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#D9CFE6] leading-relaxed">
                {isAr
                  ? `اعمل معاينتك المجانية دلوقتي، أو كلم فريق ${agencyName} مباشرة عشان نجهزلك الدومين وبوابات الدفع والشحن ونطلّع موقعك لايف.`
                  : `Generate a tailored storefront preview now, or talk directly with ${agencyName} about domain setup, WooCommerce integration, payments, and launch marketing.`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onOpenLeadModal}
                className="px-6 py-3.5 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-xl transition-colors whitespace-nowrap"
              >
                {t.buildStoreCtaButton}
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'create-store' })}
                className="px-6 py-3.5 text-sm font-semibold text-white border border-[#4A3F55] hover:bg-[#2B1D36] rounded-xl transition-colors whitespace-nowrap"
              >
                {t.ctaGenerate}
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E6DFF0] bg-white">
        <div className="max-w-7xl mx-auto px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 text-xs text-[#6B5F78]">
          <div className="space-y-2">
            <BrandLogo
              tone="light"
              size="sm"
              label={partnerModeEnabled ? agencyName : 'Swift Store AI'}
            />
            <p className="text-[#6B5F78]">
              {partnerModeEnabled
                ? partnerTagline?.trim() || (isAr ? `تنفيذ وتطوير ${agencyName}` : `Powered by ${agencyName}`)
                : isAr
                  ? `من تطوير ${agencyName}`
                  : `Powered by ${agencyName}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'design-gallery' })}
              className="hover:text-[#1B1023] transition-colors"
            >
              {isAr ? 'معرض التصاميم' : 'Design Gallery'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'dashboard' })}
              className="hover:text-[#1B1023] transition-colors"
            >
              {t.dashboard}
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'create-store' })}
              className="hover:text-[#1B1023] transition-colors"
            >
              {t.createStore}
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'admin' })}
              className="hover:text-[#1B1023] transition-colors"
            >
              {t.adminConsole}
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'login' })}
              className="hover:text-[#1B1023] transition-colors"
            >
              {isAr ? 'تسجيل الدخول' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={onToggleLang}
              className="inline-flex items-center gap-1.5 font-semibold text-[#6D28D9] hover:text-[#5B21B6] transition-colors"
            >
              <Globe className="w-3.5 h-3.5" />
              {t.switchLangLabel}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
