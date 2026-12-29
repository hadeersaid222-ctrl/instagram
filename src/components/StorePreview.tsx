import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Instagram,
  MessageCircle,
  Monitor,
  ShoppingBag,
  Smartphone,
  Tablet,
  X,
} from 'lucide-react';
import type { AppLanguage, AppRoute, Product, StoreProject } from '../types/store';
import {
  buildWhatsAppHref,
  isPreviewAccessible,
  resolveProjectSiteType,
  sanitizeExternalHref,
} from '../utils/storeLogic';
import {
  AVAILABILITY_AR,
  formatCurrencyPriceLocalized,
  localizeCategoryToArabic,
  localizeCountryToArabic,
} from '../utils/arabicLocale';
import { resolveWebsitePreviewData } from '../utils/sectorContent';
import { SafeImage } from './SafeImage';

interface StorePreviewProps {
  lang?: AppLanguage;
  slug: string;
  initialProject?: StoreProject;
  agencyName?: string;
  previewDomain?: string;
  onNavigate: (route: AppRoute) => void;
  onOpenLeadModal: (brandName: string, projectId: string) => void;
}

type StorePage = 'home' | 'shop' | 'product' | 'about' | 'contact' | 'faq';
type ViewportMode = 'desktop' | 'tablet' | 'mobile';

interface BagItem {
  product: Product;
  variant: string;
  qty: number;
}

export function StorePreview({
  lang = 'ar',
  slug,
  initialProject,
  agencyName = 'Swift Mynd',
  previewDomain = 'preview.swiftmynd.com',
  onNavigate,
  onOpenLeadModal,
}: StorePreviewProps) {
  const isUiAr = lang === 'ar';
  const [project, setProject] = useState<StoreProject | null>(initialProject ?? null);
  const [loading, setLoading] = useState(!initialProject);
  const [error, setError] = useState('');

  const [viewport, setViewport] = useState<ViewportMode>('desktop');
  const [storePage, setStorePage] = useState<StorePage>('home');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedVariant, setSelectedVariant] = useState('');
  const [shopCategory, setShopCategory] = useState('All');
  const [bagOpen, setBagOpen] = useState(false);
  const [bag, setBag] = useState<BagItem[]>([]);
  const [copied, setCopied] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [contactSent, setContactSent] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(!initialProject);
    fetch(`/api/preview/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error || (isUiAr ? 'رابط المعاينة مش موجود.' : 'Store preview not found.'));
          setProject(null);
        } else {
          setProject(data.project);
        }
      })
      .catch(() => {
        if (active && !initialProject) {
          setError(isUiAr ? 'ما قدرناش نحمّل المعاينة دلوقتي.' : 'Could not load store preview.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const handleCopyLink = async () => {
    const shareUrl = `${window.location.origin}/?preview=${encodeURIComponent(slug)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  if (loading) {
    return (
      <div dir={isUiAr ? 'rtl' : 'ltr'} className="min-h-screen bg-[#F8F6FB] flex items-center justify-center p-6">
        <p className="text-sm font-medium text-[#4A3F55]">
          {isUiAr ? 'جاري تحميل المعاينة...' : 'Loading store preview...'}
        </p>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div dir={isUiAr ? 'rtl' : 'ltr'} className="min-h-screen bg-[#F8F6FB] flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-2xl font-bold text-[#1B1023]">
          {isUiAr ? 'المعاينة مش متاحة' : 'Preview Unavailable'}
        </h1>
        <p className="mt-2 text-sm text-[#4A3F55]">
          {error || (isUiAr ? 'رابط المعاينة ده مش موجود.' : 'This storefront link does not exist.')}
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'landing' })}
          className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-[#1B1023] hover:bg-[#6D28D9] rounded-lg transition-colors"
        >
          {isUiAr ? 'رجوع للصفحة الرئيسية' : 'Back to Swift Store AI'}
        </button>
      </div>
    );
  }

  const isSiteAr = project.language === 'ar' || isUiAr;
  const isWebsite = resolveProjectSiteType(project) === 'business_website';

  const access = isPreviewAccessible(project.preview);
  if (!access.accessible) {
    return (
      <div dir={isUiAr ? 'rtl' : 'ltr'} className="min-h-screen bg-[#F8F6FB] flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-2xl font-bold text-[#1B1023]">
          {isUiAr
            ? access.reason === 'expired'
              ? 'انتهت صلاحية رابط المعاينة'
              : 'رابط المعاينة متوقف'
            : access.reason === 'expired'
              ? 'Preview Link Expired'
              : 'Preview Link Disabled'}
        </h1>
        <p className="mt-2 text-sm text-[#4A3F55] max-w-md">
          {isUiAr ? (
            <>
              معاينة <strong>{project.analysis.brandName}</strong> حالياً{' '}
              {access.reason === 'expired' ? 'منتهية الصلاحية' : 'متوقفة'}. تواصل مع {agencyName} لتفعيل الرابط أو إطلاق الموقع بالكامل.
            </>
          ) : (
            <>
              The preview for <strong>{project.analysis.brandName}</strong> is currently {access.reason}. Contact {agencyName} to reactivate this preview link or launch the full store.
            </>
          )}
        </p>
        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={() => onOpenLeadModal(project.analysis.brandName, project.id)}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg"
          >
            {isUiAr ? (isWebsite ? 'اطلب تنفيذ موقعي' : 'اطلب تنفيذ متجري') : 'Build My Online Store'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'landing' })}
            className="px-5 py-2.5 text-sm font-medium text-[#1B1023] border border-[#DCD2EA] rounded-lg bg-white"
          >
            {isUiAr ? 'الرئيسية' : 'Home'}
          </button>
        </div>
      </div>
    );
  }

  const colors = project.analysis.colors;
  const headingFont =
    isSiteAr
      ? 'font-sans'
      : project.analysis.typography === 'luxury_serif'
        ? 'font-serif'
        : 'font-display';

  const navItems: Array<{ id: StorePage; label: string }> = [
    { id: 'home', label: isSiteAr ? 'الرئيسية' : 'Home' },
    { id: 'shop', label: isSiteAr ? (isWebsite ? 'الخدمات والأعمال' : 'المتجر') : isWebsite ? 'Services' : 'Shop' },
    { id: 'about', label: isSiteAr ? 'من نحن' : 'About' },
    { id: 'contact', label: isSiteAr ? 'تواصل معنا' : 'Contact' },
    { id: 'faq', label: isSiteAr ? 'الأسئلة الشائعة' : 'FAQ' },
  ];

  const resolvedSiteType = resolveProjectSiteType(project);
  const resolvedPreview = resolveWebsitePreviewData(project, resolvedSiteType, isSiteAr);
  const displayLocation = isSiteAr
    ? localizeCountryToArabic(project.pages.location)
    : project.pages.location;
  const previewItems = resolvedPreview.items;
  const categories = ['All', ...Array.from(new Set(previewItems.map((p) => p.category)))];
  const filteredProducts = previewItems.filter(
    (p) => shopCategory === 'All' || p.category === shopCategory
  );

  const openProduct = (p: Product) => {
    setSelectedProduct(p);
    setSelectedVariant(p.variations[0] || '');
    setStorePage('product');
  };

  const addToBag = (p: Product, variant: string) => {
    setBag((prev) => {
      const idx = prev.findIndex((item) => item.product.id === p.id && item.variant === variant);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [...prev, { product: p, variant, qty: 1 }];
    });
    setBagOpen(true);
  };

  const updateBagQty = (idx: number, delta: number) => {
    setBag((prev) =>
      prev
        .map((item, i) => (i === idx ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const bagCount = bag.reduce((sum, i) => sum + i.qty, 0);
  const bagSubtotal = bag.reduce((sum, i) => sum + (i.product.price || 0) * i.qty, 0);
  const hasUnpricedItems = bag.some((i) => i.product.price === null);

  const whatsAppHref = buildWhatsAppHref(
    project.pages.whatsappNumber,
    isSiteAr
      ? `أهلاً ${project.analysis.brandName}، شفت معاينة موقعكم وعايز أستفسر عن ${isWebsite ? 'خدماتكم' : 'منتجاتكم'}.`
      : `Hi ${project.analysis.brandName}, I viewed your store preview and would like to ask about your ${isWebsite ? 'services' : 'products'}.`
  );
  const instagramHref = sanitizeExternalHref(
    project.pages.instagramHandle
      ? `https://www.instagram.com/${project.pages.instagramHandle.replace(/^@/, '')}`
      : project.socialUrl
  );

  const handleContactSubmit = (e: FormEvent) => {
    e.preventDefault();
    setContactSent(true);
  };

  const frameWidthClass =
    viewport === 'mobile'
      ? 'max-w-[390px] mx-auto shadow-2xl rounded-2xl border border-slate-300 my-6 overflow-hidden'
      : viewport === 'tablet'
        ? 'max-w-[768px] mx-auto shadow-xl rounded-xl border border-slate-300 my-6 overflow-hidden'
        : 'w-full';

  const ctaBtnLabel = isUiAr
    ? isWebsite
      ? 'اطلب تنفيذ موقعي'
      : 'اطلب تنفيذ متجري'
    : 'Build My Online Store';

  return (
    <div dir={isUiAr ? 'rtl' : 'ltr'} className="min-h-screen bg-[#EDE8F4] flex flex-col">
      {/* Sticky Agency Preview Chrome */}
      <div className="sticky top-0 z-40 bg-[#1B1023] text-white border-b border-[#2E203B] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'website-builder', projectId: project.id })}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D6CBE3] hover:text-white whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
            {isUiAr ? 'المحرر' : 'Editor'}
          </button>
          <span className="text-[#4A3F55] hidden sm:inline">|</span>
          <span dir="ltr" className="font-mono text-xs text-[#D6CBE3] truncate max-w-[200px] sm:max-w-xs inline-block">
            {previewDomain}/{project.preview.slug}
          </span>
          <button
            type="button"
            onClick={handleCopyLink}
            aria-label={isUiAr ? 'نسخ رابط المعاينة' : 'Copy preview link'}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#C4B5FD] hover:text-white whitespace-nowrap"
          >
            {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            {isUiAr ? (copied ? 'تم النسخ' : 'نسخ اللينك') : copied ? 'Copied' : 'Copy link'}
          </button>
        </div>

        <div
          className="hidden md:flex items-center gap-1 bg-[#271834] p-1 rounded-lg border border-[#3E2B4F]"
          role="group"
          aria-label={isUiAr ? 'حجم الشاشة' : 'Preview viewport'}
        >
          {([
            { id: 'desktop', icon: Monitor, label: isUiAr ? 'كمبيوتر' : 'Desktop' },
            { id: 'tablet', icon: Tablet, label: isUiAr ? 'تابلت' : 'Tablet' },
            { id: 'mobile', icon: Smartphone, label: isUiAr ? 'موبايل' : 'Mobile' },
          ] as const).map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setViewport(id)}
              aria-label={label}
              className={`px-2.5 py-1 rounded text-xs inline-flex items-center gap-1 transition-colors ${
                viewport === id ? 'bg-[#6D28D9] text-white' : 'text-[#B7A8C8] hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">{label}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onOpenLeadModal(project.analysis.brandName, project.id)}
          className="px-4 py-1.5 text-xs font-semibold text-[#1B1023] bg-white hover:bg-[#F3EEFF] rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          {ctaBtnLabel}
        </button>
      </div>

      {/* Rendered Independent Storefront / Website */}
      <div className="flex-1">
        <div
          dir={isSiteAr ? 'rtl' : 'ltr'}
          style={{
            backgroundColor: colors.surface,
            color: colors.text,
            fontFamily: isSiteAr ? '"Cairo", "Tajawal", ui-sans-serif, system-ui, sans-serif' : undefined,
          }}
          className={`min-h-[calc(100vh-52px)] flex flex-col transition-all duration-200 ${frameWidthClass}`}
        >
          {/* Announcement */}
          {project.pages.announcementText && (
            <div
              style={{ backgroundColor: colors.primary }}
              className="text-white text-xs text-center py-2 px-4"
            >
              {project.pages.announcementText}
            </div>
          )}

          {/* Storefront Header */}
          <header className="border-b border-black/10 px-6 py-4 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setStorePage('home')}
              className={`text-base sm:text-lg font-bold whitespace-nowrap ${isSiteAr ? '' : 'tracking-[0.12em] uppercase'} ${headingFont}`}
            >
              {project.analysis.logoText}
            </button>

            <nav className={`${viewport === 'mobile' ? 'hidden' : 'hidden sm:flex'} items-center gap-6 text-sm`}>
              {navItems.map((pg) => (
                <button
                  key={pg.id}
                  type="button"
                  onClick={() => setStorePage(pg.id)}
                  className={`whitespace-nowrap transition-opacity ${
                    storePage === pg.id ? 'font-semibold underline underline-offset-4 opacity-100' : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  {pg.label}
                </button>
              ))}
            </nav>

            {isWebsite ? (
              <button
                type="button"
                onClick={() => setStorePage('contact')}
                style={{ backgroundColor: colors.primary }}
                className="px-3.5 py-1.5 text-xs font-semibold text-white rounded-md whitespace-nowrap hover:opacity-90"
              >
                {isSiteAr ? 'تواصل معنا' : 'Contact Us'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setBagOpen(true)}
                aria-label={isSiteAr ? `افتح سلة التسوق (${bagCount})` : `Open shopping bag with ${bagCount} items`}
                className="inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap"
              >
                <ShoppingBag className="w-4 h-4" />
                <span className="font-mono text-xs tabular-nums">{bagCount}</span>
              </button>
            )}
          </header>

          {/* Compact mobile/tablet-frame navigation strip */}
          <nav
            aria-label={isSiteAr ? 'صفحات الموقع' : 'Storefront pages'}
            className={`${viewport === 'mobile' ? 'flex' : 'flex sm:hidden'} items-center gap-5 px-6 py-2.5 border-b border-black/10 text-xs overflow-x-auto`}
          >
            {navItems.map((pg) => (
              <button
                key={pg.id}
                type="button"
                onClick={() => setStorePage(pg.id)}
                className={`whitespace-nowrap shrink-0 ${
                  storePage === pg.id ? 'font-semibold underline underline-offset-4 opacity-100' : 'opacity-70'
                }`}
              >
                {pg.label}
              </button>
            ))}
          </nav>

          {/* Store Page Content */}
          <div className="flex-1">
            {storePage === 'home' && (
              <>
                <section
                  className={`max-w-6xl mx-auto px-6 ${
                    viewport === 'mobile'
                      ? 'py-8 grid grid-cols-1 gap-6 items-start'
                      : 'py-12 lg:py-16 grid grid-cols-1 md:grid-cols-2 gap-10 items-center'
                  }`}
                >
                  <div className="space-y-4">
                    <p className="text-xs opacity-65 tracking-wide">
                      {isSiteAr
                        ? localizeCategoryToArabic(project.analysis.businessCategory)
                        : project.analysis.businessCategory}{' '}
                      · {displayLocation}
                    </p>
                    <h1
                      className={`${
                        viewport === 'mobile' ? 'text-2xl' : 'text-3xl sm:text-5xl'
                      } font-bold leading-[1.2] text-balance ${headingFont}`}
                    >
                      {resolvedPreview.headline}
                    </h1>
                    <p className="text-sm sm:text-base opacity-75 leading-relaxed max-w-md">
                      {resolvedPreview.subheadline}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setStorePage(isWebsite ? 'contact' : 'shop')}
                        style={{ backgroundColor: colors.primary }}
                        className="px-6 py-3 text-sm font-semibold text-white rounded-md hover:opacity-90 transition-opacity"
                      >
                        {project.pages.heroCtaText}
                      </button>
                      {whatsAppHref && (
                        <a
                          href={whatsAppHref}
                          target="_blank"
                          rel="noreferrer"
                          className="px-5 py-3 text-sm font-medium border border-black/20 rounded-md hover:bg-black/5 inline-flex items-center gap-1.5"
                        >
                          <MessageCircle className="w-4 h-4" />
                          {isSiteAr ? 'واتساب' : 'WhatsApp'}
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="aspect-[4/3] rounded-lg overflow-hidden bg-black/5">
                    <SafeImage
                      src={resolvedPreview.heroImage}
                      alt={project.seo.heroAltText || project.analysis.brandName}
                      className="w-full h-full object-cover"
                      fallbackTitle={project.analysis.brandName}
                    />
                  </div>
                </section>

                <section className="max-w-6xl mx-auto px-6 py-12 border-t border-black/10">
                  <div className="flex items-end justify-between mb-8">
                    <h2 className={`text-2xl font-bold ${headingFont}`}>
                      {isSiteAr ? (isWebsite ? 'أبرز الأعمال والخدمات' : 'مختارات مميزة') : isWebsite ? 'Featured Highlights' : 'Featured Collection'}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setStorePage('shop')}
                      className="text-sm font-medium underline underline-offset-4 opacity-80 hover:opacity-100"
                    >
                      {isSiteAr ? 'عرض الكل' : 'View all'}
                    </button>
                  </div>
                  <div
                    className={
                      viewport === 'mobile'
                        ? 'grid grid-cols-1 gap-6'
                        : viewport === 'tablet'
                          ? 'grid grid-cols-2 gap-6'
                          : previewItems.length === 4
                            ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6'
                            : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7'
                    }
                  >
                    {previewItems.slice(0, 4).map((p) => (
                      <div key={p.id} className="group flex flex-col">
                        <button
                          type="button"
                          onClick={() => openProduct(p)}
                          className="aspect-[4/3] rounded-lg overflow-hidden bg-black/5 mb-3 text-start"
                        >
                          <SafeImage
                            src={p.images[0]}
                            alt={p.name}
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                            fallbackTitle={p.name}
                          />
                        </button>
                        <p className="text-xs opacity-60">{p.category}</p>
                        <button
                          type="button"
                          onClick={() => openProduct(p)}
                          className="text-start text-base font-semibold mt-0.5 hover:underline"
                        >
                          {p.name}
                        </button>
                        {!isWebsite && (
                          <p className="text-sm font-mono tabular-nums mt-1 opacity-80">
                            {formatCurrencyPriceLocalized(p.price, p.currency, isSiteAr)}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </section>

                <section
                  style={{ backgroundColor: colors.secondary }}
                  className="py-14 px-6 border-y border-black/5"
                >
                  <div
                    className={`max-w-6xl mx-auto ${
                      viewport === 'mobile'
                        ? 'grid grid-cols-1 gap-6'
                        : 'grid grid-cols-1 md:grid-cols-2 gap-10 items-center'
                    }`}
                  >
                    <div className="aspect-[16/10] rounded-lg overflow-hidden bg-black/5">
                      <SafeImage
                        src={resolvedPreview.aboutImage}
                        alt={project.pages.aboutTitle}
                        className="w-full h-full object-cover"
                        fallbackTitle={project.analysis.brandName}
                      />
                    </div>
                    <div className="space-y-4">
                      <p className="text-xs opacity-60">{isSiteAr ? 'حكايتنا' : 'Our Story'}</p>
                      <h2 className={`text-3xl font-bold ${headingFont}`}>{project.pages.aboutTitle}</h2>
                      <p className="text-sm leading-relaxed opacity-80">{resolvedPreview.aboutStory}</p>
                      <button
                        type="button"
                        onClick={() => setStorePage('about')}
                        className="text-sm font-semibold underline underline-offset-4"
                      >
                        {isSiteAr
                          ? `اعرف أكتر عن ${project.analysis.brandName}`
                          : `Read more about ${project.analysis.brandName}`}
                      </button>
                    </div>
                  </div>
                </section>
              </>
            )}

            {storePage === 'shop' && (
              <section className="max-w-6xl mx-auto px-6 py-12">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                  <h1 className={`text-3xl font-bold ${headingFont}`}>
                    {isSiteAr
                      ? isWebsite
                        ? 'الخدمات والأعمال'
                        : 'تسوّق المنتجات'
                      : isWebsite
                        ? 'Services & Work'
                        : 'Shop Collection'}
                  </h1>
                  <div className="flex flex-wrap gap-2">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setShopCategory(cat)}
                        style={
                          shopCategory === cat
                            ? { backgroundColor: colors.primary, color: '#ffffff' }
                            : undefined
                        }
                        className={`px-3.5 py-1.5 text-xs font-medium rounded-md border ${
                          shopCategory === cat ? 'border-transparent' : 'border-black/15 opacity-75 hover:opacity-100'
                        }`}
                      >
                        {cat === 'All' && isSiteAr ? 'الكل' : cat}
                      </button>
                    ))}
                  </div>
                </div>
                <div
                  className={
                    viewport === 'mobile'
                      ? 'grid grid-cols-1 gap-6'
                      : viewport === 'tablet'
                        ? 'grid grid-cols-2 gap-6'
                        : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7'
                  }
                >
                  {filteredProducts.map((p) => (
                    <article key={p.id} className="flex flex-col">
                      <button
                        type="button"
                        onClick={() => openProduct(p)}
                        className="aspect-[4/3] rounded-lg overflow-hidden bg-black/5 mb-3"
                      >
                        <SafeImage src={p.images[0]} alt={p.name} className="w-full h-full object-cover" fallbackTitle={p.name} />
                      </button>
                      <p className="text-xs opacity-60">
                        {p.category}
                        {!isWebsite && (
                          <> · {isSiteAr ? AVAILABILITY_AR[p.availability] || p.availability : p.availability.replace('_', ' ')}</>
                        )}
                      </p>
                      <h2 className="text-base font-semibold mt-0.5">{p.name}</h2>
                      {!isWebsite && (
                        <p className="text-sm font-mono tabular-nums mt-1 mb-3 opacity-85">
                          {formatCurrencyPriceLocalized(p.price, p.currency, isSiteAr)}
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={() => openProduct(p)}
                        className="mt-auto py-2.5 text-xs font-semibold border border-black/20 rounded-md hover:bg-black/5"
                      >
                        {isSiteAr ? 'شوف التفاصيل' : 'View Details'}
                      </button>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {storePage === 'product' && selectedProduct && (
              <section className="max-w-6xl mx-auto px-6 py-12">
                <button
                  type="button"
                  onClick={() => setStorePage('shop')}
                  className="text-xs font-medium opacity-70 hover:opacity-100 mb-6 inline-flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                  {isSiteAr ? (isWebsite ? 'رجوع للأعمال والخدمات' : 'رجوع للمتجر') : 'Back to Shop'}
                </button>
                <div
                  className={
                    viewport === 'mobile'
                      ? 'grid grid-cols-1 gap-6 items-start'
                      : 'grid grid-cols-1 md:grid-cols-2 gap-10 items-start'
                  }
                >
                  <div className="aspect-[4/3] rounded-lg overflow-hidden bg-black/5">
                    <SafeImage
                      src={selectedProduct.images[0]}
                      alt={selectedProduct.name}
                      className="w-full h-full object-cover"
                      fallbackTitle={selectedProduct.name}
                    />
                  </div>
                  <div className="space-y-5">
                    <p className="text-xs opacity-60">
                      {selectedProduct.category}
                      {!isWebsite && (
                        <> · <span dir="ltr" className="font-mono inline-block">{selectedProduct.sku}</span></>
                      )}
                    </p>
                    <h1 className={`text-3xl font-bold ${headingFont}`}>{selectedProduct.name}</h1>
                    {!isWebsite && (
                      <p className="text-2xl font-mono tabular-nums font-semibold">
                        {formatCurrencyPriceLocalized(selectedProduct.price, selectedProduct.currency, isSiteAr)}
                      </p>
                    )}
                    <p className="text-sm leading-relaxed opacity-80">{selectedProduct.description}</p>

                    {!isWebsite && selectedProduct.variations.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold mb-2">{isSiteAr ? 'الاختيار' : 'Option'}</p>
                        <div className="flex flex-wrap gap-2">
                          {selectedProduct.variations.map((v) => (
                            <button
                              key={v}
                              type="button"
                              onClick={() => setSelectedVariant(v)}
                              className={`px-3.5 py-2 text-xs font-medium rounded-md border ${
                                selectedVariant === v
                                  ? 'border-black bg-black/5 font-semibold'
                                  : 'border-black/15 opacity-75'
                              }`}
                            >
                              {v}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-3 pt-2">
                      {isWebsite ? (
                        <button
                          type="button"
                          onClick={() => setStorePage('contact')}
                          style={{ backgroundColor: colors.primary }}
                          className="flex-1 min-w-[180px] py-3 px-6 text-sm font-semibold text-white rounded-md hover:opacity-90"
                        >
                          {isSiteAr ? 'اطلب استشارة / عرض سعر' : 'Request Quote'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addToBag(selectedProduct, selectedVariant)}
                          style={{ backgroundColor: colors.primary }}
                          className="flex-1 min-w-[180px] py-3 px-6 text-sm font-semibold text-white rounded-md hover:opacity-90"
                        >
                          {isSiteAr ? 'أضف للسلة' : 'Add to Bag'}
                        </button>
                      )}
                      {whatsAppHref && (
                        <a
                          href={whatsAppHref}
                          target="_blank"
                          rel="noreferrer"
                          className="py-3 px-5 text-sm font-medium border border-black/20 rounded-md hover:bg-black/5 inline-flex items-center gap-1.5"
                        >
                          <MessageCircle className="w-4 h-4" />
                          {isSiteAr ? 'اسأل على واتساب' : 'Ask on WhatsApp'}
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {storePage === 'about' && (
              <section className="max-w-4xl mx-auto px-6 py-16 space-y-6">
                <p className="text-xs opacity-60">
                  {isSiteAr ? `عن ${project.analysis.brandName}` : `About ${project.analysis.brandName}`}
                </p>
                <h1 className={`text-4xl font-bold ${headingFont}`}>{project.pages.aboutTitle}</h1>
                <p className="text-base leading-relaxed opacity-85">{resolvedPreview.aboutStory}</p>
                <div className="aspect-[16/9] rounded-lg overflow-hidden bg-black/5 mt-8">
                  <SafeImage src={resolvedPreview.aboutImage} alt={project.pages.aboutTitle} className="w-full h-full object-cover" fallbackTitle={project.analysis.brandName} />
                </div>
              </section>
            )}

            {storePage === 'contact' && (
              <section
                className={`max-w-4xl mx-auto px-6 py-12 ${
                  viewport === 'mobile' ? 'grid grid-cols-1 gap-8' : 'grid grid-cols-1 md:grid-cols-2 gap-10'
                }`}
              >
                <div className="space-y-4">
                  <h1 className={`text-3xl font-bold ${headingFont}`}>
                    {isSiteAr ? 'تواصل معنا' : 'Contact Us'}
                  </h1>
                  <p className="text-sm opacity-80 leading-relaxed">
                    {isSiteAr
                      ? `تواصل مع ${project.analysis.brandName} مباشرة لأي استفسار أو طلب عرض سعر.`
                      : `Reach ${project.analysis.brandName} directly for product questions, bulk inquiries, or order assistance.`}
                  </p>
                  <div className="space-y-2 text-sm pt-2">
                    <p>
                      <strong>{isSiteAr ? 'المكان: ' : 'Location: '}</strong>
                      {displayLocation}
                    </p>
                    {project.pages.contactEmail && (
                      <p>
                        <strong>{isSiteAr ? 'الإيميل: ' : 'Email: '}</strong>
                        <span dir="ltr" className="inline-block">{project.pages.contactEmail}</span>
                      </p>
                    )}
                    {project.pages.contactPhone && (
                      <p>
                        <strong>{isSiteAr ? 'التليفون: ' : 'Phone: '}</strong>
                        <span dir="ltr" className="inline-block">{project.pages.contactPhone}</span>
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-3 pt-2">
                    {whatsAppHref && (
                      <a href={whatsAppHref} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4">
                        <MessageCircle className="w-4 h-4" /> {isSiteAr ? 'واتساب' : 'WhatsApp'}
                      </a>
                    )}
                    {instagramHref && (
                      <a href={instagramHref} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4">
                        <Instagram className="w-4 h-4" /> {isSiteAr ? 'إنستجرام' : 'Instagram'} <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
                <form onSubmit={handleContactSubmit} className="space-y-3 border border-black/10 p-6 rounded-lg bg-white/70">
                  {contactSent ? (
                    <div className="py-8 text-center">
                      <Check className="w-8 h-8 text-emerald-700 mx-auto mb-2" />
                      <p className="text-sm font-semibold">
                        {isSiteAr ? 'تم تسجيل رسالتك (وضع المعاينة).' : 'Message noted (preview mode).'}
                      </p>
                    </div>
                  ) : (
                    <>
                      <input type="text" required placeholder={isSiteAr ? 'اسمك' : 'Your Name'} className="w-full px-3 py-2 text-sm border border-black/15 rounded-md bg-white" />
                      <input type="email" dir="ltr" required placeholder={isSiteAr ? 'بريدك الإلكتروني' : 'Your Email'} className="w-full px-3 py-2 text-sm border border-black/15 rounded-md bg-white text-start" />
                      <textarea rows={3} required placeholder={isSiteAr ? 'نقدر نساعدك إزاي؟' : 'How can we help?'} className="w-full px-3 py-2 text-sm border border-black/15 rounded-md bg-white resize-none" />
                      <button type="submit" style={{ backgroundColor: colors.primary }} className="w-full py-2.5 text-sm font-semibold text-white rounded-md">
                        {isSiteAr ? 'ابعت الرسالة' : 'Send Message'}
                      </button>
                    </>
                  )}
                </form>
              </section>
            )}

            {storePage === 'faq' && (
              <section className="max-w-3xl mx-auto px-6 py-16">
                <h1 className={`text-3xl font-bold mb-8 ${headingFont}`}>
                  {isSiteAr ? 'الأسئلة الشائعة' : 'Frequently Asked Questions'}
                </h1>
                <div className="divide-y divide-black/10 border-y border-black/10">
                  {project.pages.faq.map((item, idx) => (
                    <div key={item.id}>
                      <button
                        type="button"
                        onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                        className="w-full py-4 flex items-center justify-between text-start text-sm font-semibold"
                      >
                        {item.question}
                        <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`} />
                      </button>
                      {openFaq === idx && <p className="pb-4 text-sm opacity-75 leading-relaxed">{item.answer}</p>}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Storefront Footer + Conversion Banner */}
          <footer className="border-t border-black/10 mt-12">
            <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs opacity-75">
              <span>© {new Date().getFullYear()} {project.analysis.brandName} · {displayLocation}</span>
              <div className="flex items-center gap-4">
                {instagramHref && (
                  <a href={instagramHref} target="_blank" rel="noreferrer" className="hover:underline">
                    {isSiteAr ? 'إنستجرام' : 'Instagram'}
                  </a>
                )}
                <button type="button" onClick={() => setStorePage('faq')} className="hover:underline">
                  {isSiteAr ? 'الأسئلة الشائعة' : 'FAQ'}
                </button>
                <button type="button" onClick={() => setStorePage('contact')} className="hover:underline">
                  {isSiteAr ? 'تواصل معنا' : 'Contact'}
                </button>
              </div>
            </div>
            <div className="bg-[#1B1023] text-white px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <span>
                {isUiAr
                  ? `عايز تطلق ${isWebsite ? 'موقعك التعريفي' : 'متجرك الإلكتروني'}؟ من تطوير ${agencyName}.`
                  : `Want to launch your online store? Powered by ${agencyName}.`}
              </span>
              <button
                type="button"
                onClick={() => onOpenLeadModal(project.analysis.brandName, project.id)}
                className="px-4 py-1.5 font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-md whitespace-nowrap"
              >
                {ctaBtnLabel}
              </button>
            </div>
          </footer>
        </div>
      </div>

      {/* Bag Slide-Over (only for ecommerce stores) */}
      {!isWebsite && bagOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50">
          <div dir={isSiteAr ? 'rtl' : 'ltr'} className="bg-white w-full max-w-sm h-full flex flex-col text-slate-900 shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold">
                {isSiteAr ? `سلة التسوق (${bagCount})` : `Shopping Bag (${bagCount})`}
              </h2>
              <button type="button" aria-label={isSiteAr ? 'اقفل السلة' : 'Close shopping bag'} onClick={() => setBagOpen(false)} className="p-1.5 text-slate-500 hover:text-slate-900">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {bag.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-10">
                  {isSiteAr ? 'السلة فاضية دلوقتي.' : 'Your bag is empty.'}
                </p>
              ) : (
                bag.map((item, idx) => (
                  <div key={`${item.product.id}-${item.variant}`} className="flex gap-3 border-b border-slate-100 pb-4">
                    <div className="w-16 h-16 rounded-md overflow-hidden bg-slate-100 shrink-0">
                      <SafeImage src={item.product.images[0]} alt={item.product.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">{item.product.name}</p>
                      {item.variant && <p className="text-xs text-slate-500">{item.variant}</p>}
                      <p className="text-xs font-mono mt-1 tabular-nums">
                        {formatCurrencyPriceLocalized(item.product.price, item.product.currency, isSiteAr)}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <button type="button" onClick={() => updateBagQty(idx, -1)} className="w-6 h-6 border border-slate-300 rounded text-xs">−</button>
                        <span className="text-xs font-mono tabular-nums">{item.qty}</span>
                        <button type="button" onClick={() => updateBagQty(idx, 1)} className="w-6 h-6 border border-slate-300 rounded text-xs">+</button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            {bag.length > 0 && (
              <div className="p-5 border-t border-slate-200 space-y-3">
                <div className="flex justify-between text-sm font-semibold">
                  <span>{isSiteAr ? 'الإجمالي' : 'Subtotal'}</span>
                  <span className="font-mono tabular-nums">
                    {hasUnpricedItems
                      ? isSiteAr
                        ? 'فيه منتج سعره عند الطلب'
                        : 'Includes unpriced item'
                      : formatCurrencyPriceLocalized(bagSubtotal, project.currency, isSiteAr)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setBagOpen(false);
                    onOpenLeadModal(project.analysis.brandName, project.id);
                  }}
                  className="w-full py-2.5 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg"
                >
                  {isSiteAr ? 'اطلب تفعيل المتجر والدفع' : 'Request Live Store Checkout'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
