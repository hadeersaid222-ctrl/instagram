import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  HeartHandshake,
  Megaphone,
  MessageCircle,
  Package,
  RefreshCw,
  Rocket,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type { AppLanguage, StoreOrder, StoreProject } from '../types/store';
import {
  buildSalesGuideSections,
  calculateAdProfitability,
  computeSalesGuideDiagnostics,
  type SalesGuideSection,
} from '../utils/salesGuide';

interface SalesGuidePanelProps {
  project: StoreProject;
  orders: StoreOrder[];
  subdomainUrl: string;
  lang: AppLanguage;
  supportWhatsAppHref: string;
  onNavigateTab: (tab: string) => void;
  onOpenGrowthSuite: () => void;
  onNotify?: (message: string) => void;
}

const ACCENT_MAP: Record<
  SalesGuideSection['accent'],
  { bg: string; text: string; border: string; badge: string }
> = {
  emerald: {
    bg: 'bg-[#EBF2FF]',
    text: 'text-[#1D4ED8]',
    border: 'border-[#CFE0F8]',
    badge: 'bg-[#1D4ED8] text-white',
  },
  blue: {
    bg: 'bg-[#E6F1FE]',
    text: 'text-[#1B6EC2]',
    border: 'border-[#C5DDF9]',
    badge: 'bg-[#2589E6] text-white',
  },
  amber: {
    bg: 'bg-[#EEF3F9]',
    text: 'text-[#0F2A56]',
    border: 'border-[#CFDCED]',
    badge: 'bg-[#0A1628] text-white',
  },
  violet: {
    bg: 'bg-[#E8EEFA]',
    text: 'text-[#1E40AF]',
    border: 'border-[#CBD8F1]',
    badge: 'bg-[#1E40AF] text-white',
  },
  rose: {
    bg: 'bg-[#EDF4FC]',
    text: 'text-[#165A9F]',
    border: 'border-[#CADDF2]',
    badge: 'bg-[#165A9F] text-white',
  },
  teal: {
    bg: 'bg-[#E7F3FC]',
    text: 'text-[#0D63B5]',
    border: 'border-[#C2DFF7]',
    badge: 'bg-[#0D63B5] text-white',
  },
};

function getSectionIcon(id: string) {
  switch (id) {
    case 'home':
      return Sparkles;
    case 'products':
      return Package;
    case 'organic':
      return TrendingUp;
    case 'ads':
      return Megaphone;
    case 'trust':
      return ShieldCheck;
    case 'retention':
      return RefreshCw;
    case 'aov':
      return Award;
    default:
      return BookOpen;
  }
}

export function SalesGuidePanel({
  project,
  orders,
  subdomainUrl,
  lang,
  supportWhatsAppHref,
  onNavigateTab,
  onOpenGrowthSuite,
  onNotify,
}: SalesGuidePanelProps) {
  const isAr = lang === 'ar';
  const storageKey = `swift_sales_guide_checks_${project.id}`;

  const [manualChecks, setManualChecks] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(manualChecks));
    } catch {
      // ignore storage errors
    }
  }, [manualChecks, storageKey]);

  const diagnostics = useMemo(
    () => computeSalesGuideDiagnostics(project, orders),
    [project, orders]
  );

  const sections = useMemo(
    () => buildSalesGuideSections(project, orders, subdomainUrl),
    [project, orders, subdomainUrl]
  );

  // Open the "ads" and "home" sections by default so the core playbook shines immediately
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({
    home: true,
    ads: true,
  });

  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Built-in Quick Ad Profitability Calculator (CPA vs Profit)
  const [calcPrice, setCalcPrice] = useState(550);
  const [calcCost, setCalcCost] = useState(220);
  const [calcShip, setCalcShip] = useState(50);
  const [calcCpa, setCalcCpa] = useState(110);

  const adCalc = useMemo(
    () =>
      calculateAdProfitability({
        sellingPrice: calcPrice,
        productCost: calcCost,
        shippingAndReturnBuffer: calcShip,
        cpa: calcCpa,
      }),
    [calcPrice, calcCost, calcShip, calcCpa]
  );

  const totalSteps = useMemo(
    () => sections.reduce((sum, s) => sum + s.steps.length, 0),
    [sections]
  );
  const completedSteps = useMemo(() => {
    let count = 0;
    for (const s of sections) {
      for (const st of s.steps) {
        if (manualChecks[st.id] ?? Boolean(st.autoCompleted)) {
          count += 1;
        }
      }
    }
    return count;
  }, [sections, manualChecks]);

  const progressPct = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

  const toggleStep = (stepId: string, current: boolean) => {
    setManualChecks((prev) => ({ ...prev, [stepId]: !current }));
  };

  const toggleSection = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      onNotify?.(isAr ? 'تم نسخ النص جاهز للاستخدام' : 'Script copied!');
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      onNotify?.(isAr ? 'تعذر النسخ التلقائي' : 'Could not copy');
    }
  };

  const BackArrow = isAr ? ArrowLeft : ArrowRight;

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="max-w-4xl min-w-0 space-y-5 pb-16">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6B809C]">
        <span>{isAr ? 'التسويق' : 'Marketing'}</span>
        <span>‹</span>
        <span className="text-[#0A1628] font-bold">{isAr ? 'دليل البيع' : 'Sales Guide'}</span>
      </div>

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="text-[28px] sm:text-[32px] font-black text-[#0A1628] leading-tight">
            {isAr ? 'دليل البيع' : 'Sales Guide'}
          </h1>
          <p className="text-sm text-[#4F6480] leading-relaxed">
            {isAr
              ? 'كيف تبيع المتاجر الناجحة أونلاين، وخطوات عملية تطبّقها مباشرة على متجرك في Swift Store.'
              : 'How top online stores convert in Egypt, with direct actions wired to your Swift Store.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenGrowthSuite}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-extrabold shadow-xs transition-colors shrink-0"
        >
          <Rocket className="w-4 h-4" />
          <span>{isAr ? 'أدوات النمو الكاملة' : 'Growth Suite'}</span>
        </button>
      </div>

      {/* Hero Insight Card: Swift Mynd Royal-to-Cerulean Glow on Midnight Navy */}
      <section className="rounded-[24px] bg-[#0A1628] bg-[radial-gradient(circle_at_30%_22%,rgba(40,148,236,0.42),rgba(29,78,216,0.28)_44%,rgba(10,22,40,0.98)_82%)] border border-[#1E3A6E] text-white p-6 sm:p-7 space-y-5 shadow-md">
        <div className="space-y-2 max-w-3xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#2589E6]/25 border border-[#60A5FA]/35 text-[#DBEAFE] text-[11px] font-extrabold">
            <BookOpen className="w-3.5 h-3.5 text-[#93C5FD]" />
            <span>{isAr ? 'قاعدة البيع الأساسية' : 'Core Selling Rule'}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black leading-snug text-white">
            {isAr ? 'المتجر لا يبيع وحده' : 'A store does not sell by itself'}
          </h2>
          <p className="text-xs sm:text-sm text-[#DBEAFE]/90 leading-relaxed">
            {isAr
              ? 'المتاجر الناجحة لا تنتظر الزوار، بل تجلبهم كل يوم بالمحتوى والإعلانات، ثم تقنعهم بصفحة واضحة وخدمة سريعة. أغلب المتاجر الجديدة تتوقف عند إضافة المنتجات، والبيع الحقيقي يبدأ بعدها.'
              : 'Winning stores bring daily traffic through content and ads, then convert visitors with clear pages and fast WhatsApp support.'}
          </p>
        </div>

        {/* Live Store Stats Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl bg-white/[0.07] backdrop-blur-sm border border-white/[0.14] p-4 space-y-1">
            <div className="flex items-center justify-between text-[#C7D6EA] text-[11.5px] font-bold">
              <span>{isAr ? 'زوار متجرك المسجّلين' : 'Tracked Visits'}</span>
              <Eye className="w-4 h-4 text-[#7CC4FF]" />
            </div>
            <p className="text-2xl font-black tabular-nums text-white">{diagnostics.viewsCount}</p>
            <p className="text-[11px] text-[#BFD0E6] leading-relaxed">
              {diagnostics.trafficHeadline}
            </p>
          </div>

          <div className="rounded-2xl bg-white/[0.07] backdrop-blur-sm border border-white/[0.14] p-4 space-y-1">
            <div className="flex items-center justify-between text-[#C7D6EA] text-[11.5px] font-bold">
              <span>{isAr ? 'الطلبات المؤكدة' : 'Active Orders'}</span>
              <ShoppingBag className="w-4 h-4 text-[#7CC4FF]" />
            </div>
            <p className="text-2xl font-black tabular-nums text-white">{diagnostics.ordersCount}</p>
            <p className="text-[11px] text-[#BFD0E6]">
              {isAr
                ? `${diagnostics.productsCount === 1 ? 'منتج واحد' : diagnostics.productsCount === 2 ? 'منتجين' : diagnostics.productsCount >= 3 && diagnostics.productsCount <= 10 ? `${diagnostics.productsCount} منتجات` : `${diagnostics.productsCount} منتج`} • ${diagnostics.landingPagesCount} ${diagnostics.landingPagesCount >= 3 && diagnostics.landingPagesCount <= 10 ? 'صفحات هبوط' : 'صفحة هبوط'}`
                : `${diagnostics.productsCount} products • ${diagnostics.landingPagesCount} landing pages`}
            </p>
          </div>

          <div className="rounded-2xl bg-white/[0.07] backdrop-blur-sm border border-white/[0.14] p-4 space-y-2">
            <div className="flex items-center justify-between text-[#C7D6EA] text-[11.5px] font-bold">
              <span>{isAr ? 'جاهزية متجرك للبيع' : 'Sales Readiness'}</span>
              <span className="text-[#93C5FD] font-black tabular-nums">{progressPct}%</span>
            </div>
            <div className="h-2 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full bg-gradient-to-l from-[#60A5FA] via-[#2589E6] to-[#1D4ED8] rounded-full transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <p className="text-[11px] text-[#C7D6EA] font-semibold">
              {isAr
                ? `أنجزت ${completedSteps} من ${totalSteps} خطوة تطبيقية`
                : `${completedSteps} of ${totalSteps} steps completed`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/15">
          <p className="text-xs text-[#DBEAFE] font-semibold leading-relaxed">
            {diagnostics.trafficStatusText}
          </p>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateTab('landing')}
              className="px-4 py-2 rounded-full bg-white hover:bg-[#EBF2FF] text-[#0A1628] text-xs font-extrabold shadow-xs transition-colors"
            >
              {isAr ? 'أنشئ صفحة هبوط الآن' : 'Build Landing Page'}
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('pixels')}
              className="px-4 py-2 rounded-full bg-white/[0.12] hover:bg-white/[0.2] border border-white/20 text-white text-xs font-bold transition-colors"
            >
              {isAr ? 'ربط البيكسل' : 'Connect Pixel'}
            </button>
          </div>
        </div>
      </section>

      {/* Expand/Collapse Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <p className="text-xs font-bold text-[#4F6480]">
          {isAr
            ? 'علّم على كل خطوة تخلّصها (الخطوات اللي اتطبّقت في متجرك بتتعلم تلقائيًا ✓)'
            : 'Check off steps as you go (live store setups auto-check automatically).'}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setExpandedIds(Object.fromEntries(sections.map((s) => [s.id, true])))
            }
            className="text-xs font-bold text-[#1D4ED8] hover:underline"
          >
            {isAr ? 'فتح الكل' : 'Expand all'}
          </button>
          <span className="text-[#CBD6E6]">•</span>
          <button
            type="button"
            onClick={() => setExpandedIds({})}
            className="text-xs font-bold text-[#6B809C] hover:underline"
          >
            {isAr ? 'طي الكل' : 'Collapse all'}
          </button>
        </div>
      </div>

      {/* Playbook Chapters */}
      <div className="space-y-3.5">
        {sections.map((section) => {
          const isOpen = Boolean(expandedIds[section.id]);
          const accent = ACCENT_MAP[section.accent];
          const Icon = getSectionIcon(section.id);

          const doneCount = section.steps.filter(
            (st) => manualChecks[st.id] ?? Boolean(st.autoCompleted)
          ).length;
          const allDone = doneCount === section.steps.length && section.steps.length > 0;

          return (
            <section
              key={section.id}
              className="bg-white rounded-[22px] border border-[#DDE5F0] shadow-xs overflow-hidden"
            >
              {/* Chapter Header */}
              <button
                type="button"
                onClick={() => toggleSection(section.id)}
                className="w-full px-5 sm:px-6 py-4 flex items-start sm:items-center justify-between gap-3 text-start hover:bg-[#F6F9FD] transition-colors"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-2xl ${accent.bg} ${accent.text} border ${accent.border} flex items-center justify-center shrink-0 mt-0.5 sm:mt-0`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black ${accent.badge}`}
                      >
                        {section.badge}
                      </span>
                      <h3 className="text-[16px] font-extrabold text-[#0A1628] leading-snug">
                        {section.title}
                      </h3>
                      {allDone ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EBF2FF] text-[#1D4ED8] text-[10.5px] font-bold">
                          <CheckCircle2 className="w-3 h-3" />
                          {isAr ? 'مكتمل' : 'Done'}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-[#F0F5FB] text-[#3B5270] text-[10.5px] font-bold tabular-nums">
                          {doneCount}/{section.steps.length}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#6B809C] leading-relaxed">{section.subtitle}</p>
                  </div>
                </div>

                <div className="w-8 h-8 rounded-full bg-[#F4F7FB] text-[#4F6480] flex items-center justify-center shrink-0">
                  {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </div>
              </button>

              {/* Chapter Body */}
              {isOpen && (
                <div className="px-5 sm:px-6 pb-5 pt-1 border-t border-[#EBF0F7] space-y-4">
                  <div className="divide-y divide-[#EBF0F7]">
                    {section.steps.map((step) => {
                      const isChecked = manualChecks[step.id] ?? Boolean(step.autoCompleted);
                      return (
                        <div
                          key={step.id}
                          className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                        >
                          <button
                            type="button"
                            onClick={() => toggleStep(step.id, isChecked)}
                            className="flex items-start gap-3 text-start min-w-0 flex-1 group"
                          >
                            <span
                              className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                                isChecked
                                  ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                                  : 'bg-white border-[#CBD6E6] group-hover:border-[#2563EB]'
                              }`}
                            >
                              {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                            </span>
                            <span
                              className={`text-xs sm:text-[13.5px] leading-relaxed ${
                                isChecked
                                  ? 'text-[#6B809C]'
                                  : 'text-[#132642] font-medium'
                              }`}
                            >
                              {step.text}
                              {step.autoCompleted && (
                                <span className="inline-flex items-center ms-2 px-1.5 py-0.5 rounded bg-[#EBF2FF] text-[#1D4ED8] text-[10px] font-bold">
                                  {isAr ? 'مفعّل في متجرك' : 'Live'}
                                </span>
                              )}
                            </span>
                          </button>

                          {step.targetTab && step.actionLabel && (
                            <button
                              type="button"
                              onClick={() => onNavigateTab(step.targetTab!)}
                              className="self-end sm:self-center inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F6F9FD] hover:bg-[#EBF2FF] border border-[#DDE5F0] hover:border-[#2563EB] text-[11px] font-bold text-[#1D4ED8] transition-colors shrink-0"
                            >
                              <span>{step.actionLabel}</span>
                              <BackArrow className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Quick Ad Profitability Calculator embedded inside the Ads section */}
                  {section.id === 'ads' && (
                    <div className="rounded-2xl bg-[#F4F8FE] border border-[#CFE0F8] p-4 space-y-3">
                      <div className="flex items-center gap-2 text-[#1E40AF]">
                        <Calculator className="w-4 h-4" />
                        <h4 className="text-xs sm:text-sm font-extrabold">
                          {isAr
                            ? 'حاسبة ربح الإعلان السريعة (تأكد إن إعلانك كسبان)'
                            : 'Quick Ad Profitability Calculator'}
                        </h4>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {[
                          {
                            label: isAr ? 'سعر البيع (ج)' : 'Selling Price',
                            value: calcPrice,
                            set: setCalcPrice,
                          },
                          {
                            label: isAr ? 'تكلفة المنتج (ج)' : 'Product Cost',
                            value: calcCost,
                            set: setCalcCost,
                          },
                          {
                            label: isAr ? 'شحن / مرتجع (ج)' : 'Ship/Return Buffer',
                            value: calcShip,
                            set: setCalcShip,
                          },
                          {
                            label: isAr ? 'تكلفة الطلب إعلان (ج)' : 'Ad CPA',
                            value: calcCpa,
                            set: setCalcCpa,
                          },
                        ].map((field) => (
                          <label key={field.label} className="block space-y-1">
                            <span className="text-[10.5px] font-bold text-[#284874]">
                              {field.label}
                            </span>
                            <input
                              type="number"
                              min={0}
                              value={field.value}
                              onChange={(e) => field.set(Number(e.target.value) || 0)}
                              className="w-full px-3 py-1.5 rounded-xl bg-white border border-[#C5D8F2] text-xs font-extrabold text-[#0A1628] tabular-nums text-start focus:outline-none focus:border-[#1D4ED8]"
                            />
                          </label>
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#D7E4F6]">
                        <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
                          <span className="text-[#3B5270]">
                            {isAr ? 'أقصى تكلفة إعلان للطلب:' : 'Break-even CPA:'}{' '}
                            <strong className="text-[#0A1628] tabular-nums">{adCalc.breakEvenCpa} ج</strong>
                          </span>
                          <span className="text-[#3B5270]">
                            {isAr ? 'ROAS التعادل:' : 'Break-even ROAS:'}{' '}
                            <strong className="text-[#0A1628] tabular-nums">{adCalc.roasNeeded}x</strong>
                          </span>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                            adCalc.profitable
                              ? 'bg-[#1D4ED8] text-white'
                              : 'bg-rose-600 text-white'
                          }`}
                        >
                          {adCalc.profitable
                            ? isAr
                              ? `إعلانك كسبان: +${adCalc.netProfitPerOrder} ج للطلب`
                              : `Profitable: +${adCalc.netProfitPerOrder} EGP/order`
                            : isAr
                              ? `إعلانك خسران: ${adCalc.netProfitPerOrder} ج للطلب`
                              : `Losing: ${adCalc.netProfitPerOrder} EGP/order`}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Ready-to-copy Script Card */}
                  {section.readyCopyText && (
                    <div className="rounded-2xl bg-[#F4F7FB] border border-[#DDE5F0] p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[#0A1628]">
                          {section.readyCopyTitle || (isAr ? 'نص جاهز للنسخ' : 'Ready-to-copy script')}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(section.id, section.readyCopyText!)}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#CFDCED] hover:border-[#1D4ED8] text-[11px] font-bold text-[#1D4ED8] transition-colors"
                        >
                          {copiedId === section.id ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>{isAr ? 'تم النسخ' : 'Copied'}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>{isAr ? 'نسخ النص' : 'Copy'}</span>
                            </>
                          )}
                        </button>
                      </div>
                      <pre className="whitespace-pre-wrap font-sans text-xs text-[#2E425D] leading-relaxed bg-white rounded-xl border border-[#DDE5F0] p-3">
                        {section.readyCopyText}
                      </pre>
                    </div>
                  )}

                  {/* Primary Chapter Action Footer */}
                  <div className="flex items-center justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => onNavigateTab(section.targetTab)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-extrabold transition-colors"
                    >
                      <span>{section.actionLabel}</span>
                      <BackArrow className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Bottom Support Banner wired to 01097649856 */}
      <section className="rounded-[22px] bg-white border border-[#DDE5F0] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#EBF2FF] border border-[#CFE0F8] text-[#1D4ED8] flex items-center justify-center shrink-0">
            <HeartHandshake className="w-6 h-6" />
          </div>
          <div className="space-y-0.5">
            <h3 className="text-sm font-extrabold text-[#0A1628]">
              {isAr ? 'محتاج مراجعة سريعة لمتجرك أو خطة الإعلانات؟' : 'Need a quick store or ad review?'}
            </h3>
            <p className="text-xs text-[#6B809C]">
              {isAr
                ? 'تواصل معانا مباشرة عبر واتساب وهنساعدك تجهّز صفحتك الرئيسية وأول صفحة هبوط.'
                : 'Message us on WhatsApp for direct setup help.'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigateTab('launch_toolkit')}
            className="px-4 py-2 rounded-full border border-[#CFDCED] bg-white hover:border-[#1D4ED8] text-xs font-bold text-[#0A1628] transition-colors"
          >
            {isAr ? 'خطة الإطلاق والربح' : 'Launch & Profit'}
          </button>
          <a
            href={supportWhatsAppHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0A1628] hover:bg-[#162C4D] text-white text-xs font-extrabold transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{isAr ? 'الدعم عبر واتساب' : 'WhatsApp Support'}</span>
          </a>
        </div>
      </section>
    </div>
  );
}
