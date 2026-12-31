import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Eye,
  LayoutGrid,
  Megaphone,
  Plus,
  SearchCheck,
  Sparkles,
  Store,
  Tag,
} from 'lucide-react';
import type { AppLanguage, StoreOrder, StoreProject } from '../types/store';
import { formatCurrencyPriceLocalized } from '../utils/arabicLocale';
import { ORDER_STATUS_META } from '../utils/commerce';
import {
  buildDashboardChecklist,
  buildSvgPolyline,
  computeDashboardPulse,
} from '../utils/dashboardAtelier';
import { SafeImage } from './SafeImage';

type NavigableTab =
  | 'products_new'
  | 'products'
  | 'orders'
  | 'storefront'
  | 'design'
  | 'offers'
  | 'landing'
  | 'pixels'
  | 'seo'
  | 'settings';

interface DashboardAtelierProps {
  project: StoreProject;
  orders: StoreOrder[];
  categoriesCount: number;
  subdomainUrl: string;
  lang: AppLanguage;
  onNavigateTab: (tab: NavigableTab) => void;
  onOpenPreview: () => void;
  onCopyUrl: (url: string) => void;
}

export const DashboardAtelier: React.FC<DashboardAtelierProps> = ({
  project,
  orders,
  categoriesCount,
  subdomainUrl,
  lang,
  onNavigateTab,
  onOpenPreview,
  onCopyUrl,
}) => {
  const isAr = lang === 'ar';
  const [pulseView, setPulseView] = useState<'products' | 'orders'>(
    orders.length > 0 ? 'orders' : 'products'
  );
  const [copied, setCopied] = useState(false);

  const pulse = useMemo(() => computeDashboardPulse(project, orders), [project, orders]);
  const checklist = useMemo(() => buildDashboardChecklist(project), [project]);
  const completedCount = checklist.filter((item) => item.done).length;
  const progressRatio = checklist.length > 0 ? completedCount / checklist.length : 0;

  const spark = useMemo(
    () => buildSvgPolyline(pulse.sparklinePoints, 260, 68, 6),
    [pulse.sparklinePoints]
  );

  const brandAccent = project.commerce?.storeDesign?.primaryColor || '#0F4C46';
  const heroThumb = project.pages.heroImage || project.products[0]?.images?.[0] || '';
  const latestProducts = project.products.slice(0, 3);
  const latestOrders = orders.slice(0, 4);

  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  const handleCopy = () => {
    onCopyUrl(subdomainUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  // Ring math for checklist progress
  const ringR = 18;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC * (1 - progressRatio);

  const shortcuts: Array<{
    id: NavigableTab;
    title: string;
    subtitle: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    {
      id: 'storefront',
      title: isAr ? 'واجهة المتجر' : 'Storefront',
      subtitle: isAr ? 'رتّب أقسام الصفحة الرئيسية' : 'Curate home sections',
      icon: LayoutGrid,
    },
    {
      id: 'offers',
      title: isAr ? 'العروض التلقائية' : 'Automatic Offers',
      subtitle: isAr ? 'خصومات ترفع قيمة الطلب' : 'Boost average order value',
      icon: Tag,
    },
    {
      id: 'landing',
      title: isAr ? 'صفحات الهبوط' : 'Landing Pages',
      subtitle: isAr ? 'صفحات مركزة للإعلانات' : 'Focused pages for ads',
      icon: Megaphone,
    },
    {
      id: 'seo',
      title: isAr ? 'الظهور في جوجل' : 'Google Search',
      subtitle: isAr ? 'زيارات مجانية من البحث' : 'Organic search traffic',
      icon: SearchCheck,
    },
  ];

  return (
    <div className="space-y-5">
      {/* === ROW 1: ASYMMETRIC EDITORIAL HERO SPLIT === */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Dominant Focal Anchor (8 cols): Deep Forest Ink Studio */}
        <section className="lg:col-span-8 rounded-[24px] bg-[#0D2B27] text-white p-6 sm:p-8 flex flex-col justify-between gap-7 overflow-hidden relative">
          {/* Subtle architectural geometric arcs (not glowing neon blobs) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 420 260"
            className="pointer-events-none absolute -top-10 end-[-60px] w-[340px] h-[220px] opacity-[0.07]"
            fill="none"
          >
            <circle cx="260" cy="110" r="140" stroke="#F59E0B" strokeWidth="1.2" />
            <circle cx="260" cy="110" r="95" stroke="#FFFFFF" strokeWidth="1" />
            <line x1="40" y1="210" x2="380" y2="30" stroke="#FFFFFF" strokeWidth="0.8" />
          </svg>

          {/* Header row inside hero */}
          <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2 max-w-xl">
              <p className="text-xs font-medium text-[#A7C4BE]">
                {isAr ? 'استوديو متجرك' : 'Store Studio'}
                <span className="mx-2 opacity-50" aria-hidden="true">·</span>
                {project.status === 'published'
                  ? isAr ? 'منشور ومباشر' : 'Published'
                  : isAr ? 'جاهز للنشر' : 'Ready to publish'}
              </p>
              <h1
                dir="auto"
                className="text-3xl sm:text-[38px] leading-[1.18] font-bold tracking-tight text-white [text-wrap:balance]"
                style={{ fontFamily: "'Readex Pro', 'IBM Plex Sans Arabic', sans-serif" }}
              >
                {project.analysis.brandName}
              </h1>
              <p className="text-sm text-[#CBE0DB] leading-relaxed max-w-md">
                {isAr
                  ? 'كل ما تحتاجه لتدير مبيعاتك وتطوّر واجهة متجرك في مساحة واحدة هادئة وواضحة.'
                  : 'Everything you need to run sales and curate your storefront in one calm workspace.'}
              </p>
            </div>

            {/* Secondary action: quiet preview trigger */}
            <button
              type="button"
              onClick={onOpenPreview}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/20 hover:border-white/40 hover:bg-white/5 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Eye className="w-3.5 h-3.5" />
              {isAr ? 'معاينة المتجر' : 'Preview store'}
            </button>
          </div>

          {/* Center data focal band: Monumental Revenue + Real 7-day SVG Sparkline */}
          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-12 gap-5 items-end border-t border-white/10 pt-5">
            <div className="sm:col-span-6 space-y-1">
              <p className="text-xs font-medium text-[#A7C4BE]">
                {isAr ? 'إجمالي المبيعات المسجلة' : 'Recorded Revenue'}
                {pulse.ordersCount > 0 && (
                  <>
                    <span className="mx-1.5 opacity-50" aria-hidden="true">·</span>
                    <span>
                      {isAr
                        ? `متوسط الطلب ${formatCurrencyPriceLocalized(pulse.avgOrderValue, project.currency, isAr)}`
                        : `Avg ${formatCurrencyPriceLocalized(pulse.avgOrderValue, project.currency, isAr)}`}
                    </span>
                  </>
                )}
              </p>
              <p
                className="text-3xl sm:text-[42px] leading-none font-bold tracking-tight text-white tabular-nums"
                style={{ fontFamily: "'Readex Pro', 'IBM Plex Sans Arabic', sans-serif" }}
              >
                {formatCurrencyPriceLocalized(pulse.totalRevenue, project.currency, isAr)}
              </p>
            </div>

            <div className="sm:col-span-6 flex flex-col sm:items-end gap-1">
              <svg
                viewBox="0 0 260 68"
                className="w-full max-w-[260px] h-[64px] overflow-visible"
                role="img"
                aria-label={isAr ? 'حركة المبيعات في آخر 7 أيام' : '7-day sales curve'}
              >
                <defs>
                  <linearGradient id="atelierSparkFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {spark.hasData && <path d={spark.areaPath} fill="url(#atelierSparkFill)" />}
                <path
                  d={spark.linePath}
                  fill="none"
                  stroke={spark.hasData ? '#F59E0B' : 'rgba(255,255,255,0.28)'}
                  strokeWidth={spark.hasData ? '2.2' : '1.5'}
                  strokeDasharray={spark.hasData ? undefined : '4 5'}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <p className="text-[11px] text-[#A7C4BE]">
                {spark.hasData
                  ? isAr ? 'منحنى مبيعات آخر 7 أيام' : 'Sales activity · last 7 days'
                  : isAr ? 'يظهر منحنى المبيعات مع أول طلب مؤكد' : 'Curve activates with your first order'}
              </p>
            </div>
          </div>

          {/* Bottom bar: Store Link Copy + Single Primary Marigold CTA */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={handleCopy}
              className="group inline-flex items-center gap-2.5 text-xs text-[#D5E6E2] hover:text-white transition-colors min-w-0"
            >
              <span className="truncate max-w-[240px] sm:max-w-[300px] font-mono text-[12px]" dir="ltr">
                {subdomainUrl.replace(/^https?:\/\//, '')}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-[#FCD34D] shrink-0">
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? (isAr ? 'تم النسخ' : 'Copied') : (isAr ? 'نسخ' : 'Copy')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('products_new')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-[#0D2B27] text-xs font-extrabold transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              {isAr ? 'إضافة منتج جديد' : 'Add new product'}
            </button>
          </div>
        </section>

        {/* Sculptural Companion (4 cols): Live Mini Storefront Phone Frame */}
        <aside className="lg:col-span-4 rounded-[24px] bg-[#EBF2F0] border border-[#D7E4E0] p-5 flex flex-col items-center justify-between gap-4">
          <div className="w-full flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#0D2B27]">
              {isAr ? 'واجهة متجرك الآن' : 'Live storefront'}
            </p>
            <button
              type="button"
              onClick={() => onNavigateTab('design')}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0F4C46] hover:underline whitespace-nowrap shrink-0"
            >
              {isAr ? 'تخصيص الشكل' : 'Customize'}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Miniature Phone Shell (clean, unboxed editorial preview) */}
          <div className="w-full max-w-[218px] rounded-[26px] bg-white border-[5px] border-[#0D2B27] shadow-lg overflow-hidden">
            {/* Phone notch */}
            <div className="h-4 bg-[#0D2B27] flex items-center justify-center">
              <div className="w-12 h-1.5 rounded-full bg-white/25" />
            </div>

            {/* Store mini header */}
            <div
              className="px-3 py-2 flex items-center justify-between text-white text-[10px] font-bold"
              style={{ backgroundColor: brandAccent }}
            >
              <span className="truncate max-w-[120px]" dir="auto">
                {project.analysis.brandName}
              </span>
              <Store className="w-3 h-3 shrink-0 opacity-85" />
            </div>

            {/* Mini hero visual */}
            <div className="relative h-[86px] bg-[#F1F5F9] overflow-hidden">
              {heroThumb ? (
                <SafeImage
                  src={heroThumb}
                  alt={project.analysis.brandName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-[#E6EFEC] text-[#0F4C46]">
                  <Sparkles className="w-6 h-6 opacity-60" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent flex items-end p-2.5">
                <p className="text-[10px] font-bold text-white leading-tight line-clamp-2" dir="auto">
                  {project.pages.heroHeadline || (isAr ? 'اكتشف تشكيلتنا الجديدة' : 'Discover our collection')}
                </p>
              </div>
            </div>

            {/* Mini 2-column product shelf */}
            <div className="p-2.5 grid grid-cols-2 gap-2 bg-white">
              {(latestProducts.length > 0 ? latestProducts.slice(0, 2) : [null, null]).map((prod, idx) => (
                <div key={prod?.id || idx} className="space-y-1">
                  <div className="aspect-square rounded-lg bg-[#F1F5F9] overflow-hidden">
                    {prod?.images?.[0] ? (
                      <SafeImage src={prod.images[0]} alt={prod.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-[#E8EFED]" />
                    )}
                  </div>
                  <p className="text-[9px] font-semibold text-[#0F2F2C] truncate" dir="auto">
                    {prod?.name || (isAr ? 'منتج جديد' : 'Product')}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-[#4C6661] text-center">
            {isAr
              ? `${project.products.length} منتجات · ${categoriesCount} أقسام معروضة`
              : `${project.products.length} products · ${categoriesCount} categories`}
          </p>
        </aside>
      </div>

      {/* === ROW 2: UNIFIED ARCHITECTURAL LEDGER STRIP (Zero Nested Boxes) === */}
      <section className="rounded-[20px] bg-white border border-[#E2E8E5] overflow-hidden">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x-0 sm:divide-x rtl:sm:divide-x-reverse divide-[#E2E8E5]">
          {[
            {
              label: isAr ? 'زيارات المتجر' : 'Store views',
              value: pulse.views.toLocaleString('en-US'),
              note: isAr ? 'إجمالي زوار الرابط' : 'Total storefront visits',
            },
            {
              label: isAr ? 'الطلبات' : 'Orders',
              value: pulse.ordersCount.toLocaleString('en-US'),
              note:
                pulse.activeOrdersCount > 0
                  ? isAr ? `${pulse.activeOrdersCount} قيد المتابعة الآن` : `${pulse.activeOrdersCount} in progress`
                  : isAr ? 'لا توجد طلبات مفتوحة' : 'No open orders yet',
            },
            {
              label: isAr ? 'المنتجات الجاهزة' : 'Catalog items',
              value: pulse.productsCount.toLocaleString('en-US'),
              note: isAr ? `موزعة على ${categoriesCount} أقسام` : `Across ${categoriesCount} categories`,
            },
            {
              label: isAr ? 'معدل التحويل' : 'Conversion rate',
              value: `${pulse.conversionRate}%`,
              note: isAr ? 'نسبة الطلبات من الزيارات' : 'Orders divided by visits',
            },
          ].map((stat) => (
            <div key={stat.label} className="p-5 sm:p-6 space-y-1.5">
              <p className="text-xs font-medium text-[#5A706C]">{stat.label}</p>
              <p className="text-2xl sm:text-[32px] font-bold tracking-tight text-[#0D2B27] tabular-nums">
                <span
                  dir="ltr"
                  className="inline-block"
                  style={{ fontFamily: "'IBM Plex Mono', 'IBM Plex Sans Arabic', monospace" }}
                >
                  {stat.value}
                </span>
              </p>
              <p className="text-[11px] text-[#7A8F8B]">{stat.note}</p>
            </div>
          ))}
        </div>
      </section>

      {/* === ROW 3: ASYMMETRIC CREATIVE WORKSPACE === */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* 7 cols: Editorial Action Runway */}
        <section className="lg:col-span-7 rounded-[20px] bg-white border border-[#E2E8E5] p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#EDF2F0]">
            <div className="space-y-0.5">
              <h2 className="text-base font-extrabold text-[#0D2B27]">
                {isAr ? 'خطواتك الجاية للبيع' : 'Next steps to grow sales'}
              </h2>
              <p className="text-xs text-[#64748B]">
                {isAr
                  ? 'ترتيب عملي سريع يجهّز متجرك لأول مبيعات متكررة.'
                  : 'A focused checklist calculated from your live store setup.'}
              </p>
            </div>

            {/* Radial Progress Ring */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="relative w-11 h-11">
                <svg viewBox="0 0 44 44" className="w-11 h-11 -rotate-90">
                  <circle cx="22" cy="22" r={ringR} fill="none" stroke="#E6EFEC" strokeWidth="3.5" />
                  <circle
                    cx="22"
                    cy="22"
                    r={ringR}
                    fill="none"
                    stroke="#0F4C46"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeDasharray={ringC}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <span
                  className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-[#0D2B27] tabular-nums"
                  dir="ltr"
                >
                  {completedCount}/{checklist.length}
                </span>
              </div>
            </div>
          </div>

          <div className="divide-y divide-[#EDF2F0]">
            {checklist.map((item) => (
              <div
                key={item.id}
                className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-[11px] font-bold tabular-nums mt-0.5 ${
                      item.done
                        ? 'bg-[#0F4C46] text-white'
                        : 'bg-[#F1F5F3] text-[#4C6661]'
                    }`}
                  >
                    {item.done ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : item.index}
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <p
                      className={`text-sm font-bold leading-snug ${
                        item.done ? 'text-[#5A706C]' : 'text-[#0D2B27]'
                      }`}
                    >
                      {isAr ? item.titleAr : item.titleEn}
                    </p>
                    <p className="text-xs text-[#64748B]">
                      {isAr ? item.descAr : item.descEn}
                    </p>
                  </div>
                </div>

                {item.done ? (
                  <span className="text-xs font-bold text-[#0F766E] whitespace-nowrap shrink-0">
                    {isAr ? 'مكتمل' : 'Done'}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigateTab(item.targetTab)}
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0D2B27] hover:text-[#0F4C46] whitespace-nowrap shrink-0 transition-colors"
                  >
                    {isAr ? item.ctaAr : item.ctaEn}
                    <ArrowIcon className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* 5 cols: Interactive Store Pulse Shelf */}
        <section className="lg:col-span-5 rounded-[20px] bg-white border border-[#E2E8E5] p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-[#0D2B27]">
              {isAr ? 'نبض المتجر' : 'Store pulse'}
            </h2>

            {/* Functional segmented toggle */}
            <div className="inline-flex items-center gap-0.5 p-1 bg-[#F1F5F3] rounded-xl">
              <button
                type="button"
                onClick={() => setPulseView('products')}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap ${
                  pulseView === 'products'
                    ? 'bg-white text-[#0D2B27] shadow-sm'
                    : 'text-[#5A706C] hover:text-[#0D2B27]'
                }`}
              >
                {isAr ? 'المنتجات' : 'Products'}
              </button>
              <button
                type="button"
                onClick={() => setPulseView('orders')}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap ${
                  pulseView === 'orders'
                    ? 'bg-white text-[#0D2B27] shadow-sm'
                    : 'text-[#5A706C] hover:text-[#0D2B27]'
                }`}
              >
                {isAr ? 'الطلبات' : 'Orders'}
              </button>
            </div>
          </div>

          <div className="flex-1">
            {pulseView === 'products' ? (
              latestProducts.length === 0 ? (
                <div className="h-full min-h-[190px] flex flex-col items-center justify-center text-center gap-3 py-6">
                  <p className="text-sm font-bold text-[#0D2B27]">
                    {isAr ? 'لسه ما ضفتش منتجات' : 'No products added yet'}
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('products_new')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0D2B27] text-white text-xs font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {isAr ? 'أضف أول منتج' : 'Add first product'}
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-[#EDF2F0]">
                  {latestProducts.map((prod) => (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => onNavigateTab('products')}
                      className="w-full py-3 first:pt-1 last:pb-1 flex items-center gap-3 text-start hover:opacity-80 transition-opacity"
                    >
                      <SafeImage
                        src={prod.images[0]}
                        alt={prod.name}
                        className="w-12 h-12 rounded-xl object-cover shrink-0 bg-[#F1F5F3]"
                      />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p dir="auto" className="text-sm font-bold text-[#0D2B27] truncate">
                          {prod.name}
                        </p>
                        <p className="text-xs text-[#64748B] truncate" dir="auto">
                          {prod.category}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-[#0F4C46] tabular-nums whitespace-nowrap shrink-0">
                        {formatCurrencyPriceLocalized(prod.price, prod.currency, isAr)}
                      </span>
                    </button>
                  ))}
                </div>
              )
            ) : latestOrders.length === 0 ? (
              <div className="h-full min-h-[190px] flex flex-col items-center justify-center text-center gap-2 py-6">
                <p className="text-sm font-bold text-[#0D2B27]">
                  {isAr ? 'بانتظار أول طلب ليك' : 'Waiting for your first order'}
                </p>
                <p className="text-xs text-[#64748B] max-w-[240px] leading-relaxed">
                  {isAr
                    ? 'شارك رابط متجرك على إنستجرام وواتساب وهتظهر طلباتك هنا فور وصولها.'
                    : 'Share your store link on social media and new orders will appear here.'}
                </p>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0D2B27] text-white text-xs font-bold"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {isAr ? 'نسخ رابط المتجر' : 'Copy store link'}
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#EDF2F0]">
                {latestOrders.map((order) => {
                  const meta = ORDER_STATUS_META[order.status];
                  return (
                    <button
                      key={order.id}
                      type="button"
                      onClick={() => onNavigateTab('orders')}
                      className="w-full py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3 text-start hover:opacity-80 transition-opacity"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-sm font-bold text-[#0D2B27] truncate" dir="auto">
                          {order.customerName}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          {isAr ? meta?.ar : meta?.en}
                          <span className="mx-1.5 opacity-50" aria-hidden="true">·</span>
                          {order.governorate}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-[#0D2B27] tabular-nums whitespace-nowrap shrink-0">
                        {formatCurrencyPriceLocalized(order.total, order.currency, isAr)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab(pulseView === 'products' ? 'products' : 'orders')}
            className="w-full pt-3 border-t border-[#EDF2F0] inline-flex items-center justify-between text-xs font-bold text-[#0F4C46] hover:text-[#0D2B27] transition-colors"
          >
            <span>
              {pulseView === 'products'
                ? isAr ? 'عرض كل المنتجات' : 'View all products'
                : isAr ? 'إدارة كل الطلبات' : 'Manage all orders'}
            </span>
            <ArrowIcon className="w-3.5 h-3.5" />
          </button>
        </section>
      </div>

      {/* === ROW 4: QUICK-LAUNCH ATELIER DOCK === */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {shortcuts.map((sc) => {
          const Icon = sc.icon;
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => onNavigateTab(sc.id)}
              className="group rounded-2xl bg-white border border-[#E2E8E5] hover:border-[#0F4C46]/40 p-4 flex items-center justify-between gap-3 text-start transition-transform duration-150 hover:-translate-y-0.5"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 shrink-0 rounded-xl bg-[#F1F5F3] text-[#0D2B27] group-hover:bg-[#0D2B27] group-hover:text-[#F59E0B] transition-colors flex items-center justify-center">
                  <Icon className="w-[18px] h-[18px]" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-[#0D2B27] truncate">{sc.title}</p>
                  <p className="text-[11px] text-[#64748B] truncate">{sc.subtitle}</p>
                </div>
              </div>
              <ArrowIcon className="w-4 h-4 shrink-0 text-[#94A3B8] group-hover:text-[#0D2B27] transition-colors" />
            </button>
          );
        })}
      </section>
    </div>
  );
};
