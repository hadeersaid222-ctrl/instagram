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
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    badge: 'bg-emerald-600 text-white',
  },
  blue: {
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
    badge: 'bg-blue-600 text-white',
  },
  amber: {
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
    badge: 'bg-amber-500 text-[#0B1120]',
  },
  violet: {
    bg: 'bg-violet-50',
    text: 'text-violet-700',
    border: 'border-violet-200',
    badge: 'bg-violet-600 text-white',
  },
  rose: {
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
    badge: 'bg-rose-600 text-white',
  },
  teal: {
    bg: 'bg-teal-50',
    text: 'text-teal-700',
    border: 'border-teal-200',
    badge: 'bg-teal-600 text-white',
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
      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#64748B]">
        <span>{isAr ? 'التسويق' : 'Marketing'}</span>
        <span>‹</span>
        <span className="text-[#0B1120] font-bold">{isAr ? 'دليل البيع' : 'Sales Guide'}</span>
      </div>

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="text-[28px] sm:text-[32px] font-black text-[#0F2D27] leading-tight">
            {isAr ? 'دليل البيع' : 'Sales Guide'}
          </h1>
          <p className="text-sm text-[#475569] leading-relaxed">
            {isAr
              ? 'كيف تبيع المتاجر الناجحة أونلاين، وخطوات عملية تطبّقها مباشرة على متجرك في Swift Store.'
              : 'How top online stores convert in Egypt, with direct actions wired to your Swift Store.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenGrowthSuite}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#0F5144] hover:bg-[#0B3B31] text-white text-xs font-extrabold shadow-xs transition-colors shrink-0"
        >
          <Rocket className="w-4 h-4" />
          <span>{isAr ? 'أدوات النمو الكاملة' : 'Growth Suite'}</span>
        </button>
      </div>

      {/* Hero Insight Card: "المتجر لا يبيع وحده" + Real Live Visitor Counter */}
      <section className="rounded-[24px] bg-gradient-to-l from-[#0F2D27] via-[#0F5144] to-[#134E4A] text-white p-6 sm:p-7 space-y-5 shadow-md">
        <div className="space-y-2 max-w-3xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[#FDE68A] text-[11px] font-extrabold">
            <BookOpen className="w-3.5 h-3.5" />
            <span>{isAr ? 'قاعدة البيع الأساسية' : 'Core Selling Rule'}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black leading-snug">
            {isAr ? 'المتجر لا يبيع وحده' : 'A store does not sell by itself'}
          </h2>
          <p className="text-xs sm:text-sm text-emerald-50/90 leading-relaxed">
            {isAr
              ? 'المتاجر الناجحة لا تنتظر الزوار، بل تجلبهم كل يوم بالمحتوى والإعلانات، ثم تقنعهم بصفحة واضحة وخدمة سريعة. أغلب المتاجر الجديدة تتوقف عند إضافة المنتجات، والبيع الحقيقي يبدأ بعدها.'
              : 'Winning stores bring daily traffic through content and ads, then convert visitors with clear pages and fast WhatsApp support.'}
          </p>
        </div>

        {/* Live Store Stats Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 p-4 space-y-1">
            <div className="flex items-center justify-between text-emerald-100 text-[11.5px] font-bold">
              <span>{isAr ? 'زوار متجرك المسجّلين' : 'Tracked Visits'}</span>
              <Eye className="w-4 h-4 text-[#FDE68A]" />
            </div>
            <p className="text-2xl font-black tabular-nums">{diagnostics.viewsCount}</p>
            <p className="text-[11px] text-emerald-100/85 leading-relaxed">
              {diagnostics.trafficHeadline}
            </p>
          </div>

          <div className="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 p-4 space-y-1">
            <div className="flex items-center justify-between text-emerald-100 text-[11.5px] font-bold">
              <span>{isAr ? 'الطلبات المؤكدة' : 'Active Orders'}</span>
              <ShoppingBag className="w-4 h-4 text-[#FDE68A]" />
            </div>
            <p className="text-2xl font-black tabular-nums">{diagnostics.ordersCount}</p>
            <p className="text-[11px] text-emerald-100/85">
              {isAr
                ? `${diagnostics.productsCount === 1 ? 'منتج واحد' : diagnostics.productsCount === 2 ? 'منتجين' : diagnostics.productsCount >= 3 && diagnostics.productsCount <= 10 ? `${diagnostics.productsCount} منتجات` : `${diagnostics.productsCount} منتج`} • ${diagnostics.landingPagesCount} ${diagnostics.landingPagesCount >= 3 && diagnostics.landingPagesCount <= 10 ? 'صفحات هبوط' : 'صفحة هبوط'}`
                : `${diagnostics.productsCount} products • ${diagnostics.landingPagesCount} landing pages`}
            </p>
          </div>

          <div className="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 p-4 space-y-2">
            <div className="flex items-center justify-between text-emerald-100 text-[11.5px] font-bold">
              <span>{isAr ? 'جاهزية متجرك للبيع' : 'Sales Readiness'}</span>
              <span className="text-[#FDE68A] font-black">{progressPct}%</span>
            </div>
            <div className="h-2 rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full bg-[#F59E0B] rounded-full transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <p className="text-[11px] text-emerald-100/90 font-semibold">
              {isAr
                ? `أنجزت ${completedSteps} من ${totalSteps} خطوة تطبيقية`
                : `${completedSteps} of ${totalSteps} steps completed`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-white/15">
          <p className="text-xs text-[#FDE68A] font-semibold leading-relaxed">
            {diagnostics.trafficStatusText}
          </p>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateTab('landing')}
              className="px-4 py-2 rounded-full bg-[#F59E0B] hover:bg-[#D97706] text-[#0B1120] text-xs font-extrabold transition-colors"
            >
              {isAr ? 'أنشئ صفحة هبوط الآن' : 'Build Landing Page'}
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('pixels')}
              className="px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-colors"
            >
              {isAr ? 'ربط البيكسل' : 'Connect Pixel'}
            </button>
          </div>
        </div>
      </section>

      {/* Expand/Collapse Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <p className="text-xs font-bold text-[#64748B]">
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
            className="text-xs font-bold text-[#0F5144] hover:underline"
          >
            {isAr ? 'فتح الكل' : 'Expand all'}
          </button>
          <span className="text-[#CBD5E1]">•</span>
          <button
            type="button"
            onClick={() => setExpandedIds({})}
            className="text-xs font-bold text-[#64748B] hover:underline"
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
              className="bg-white rounded-[22px] border border-[#E2E8F0] shadow-xs overflow-hidden"
            >
              {/* Chapter Header */}
              <button
                type="button"
                onClick={() => toggleSection(section.id)}
                className="w-full px-5 sm:px-6 py-4 flex items-start sm:items-center justify-between gap-3 text-start hover:bg-[#FAFDFC] transition-colors"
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
                      <h3 className="text-[16px] font-extrabold text-[#0B1120] leading-snug">
                        {section.title}
                      </h3>
                      {allDone ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10.5px] font-bold">
                          <CheckCircle2 className="w-3 h-3" />
                          {isAr ? 'مكتمل' : 'Done'}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[#475569] text-[10.5px] font-bold tabular-nums">
                          {doneCount}/{section.steps.length}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#64748B] leading-relaxed">{section.subtitle}</p>
                  </div>
                </div>

                <div className="w-8 h-8 rounded-full bg-[#F8FAFC] text-[#475569] flex items-center justify-center shrink-0">
                  {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </div>
              </button>

              {/* Chapter Body */}
              {isOpen && (
                <div className="px-5 sm:px-6 pb-5 pt-1 border-t border-[#F1F5F9] space-y-4">
                  <div className="divide-y divide-[#F1F5F9]">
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
                                  ? 'bg-[#0F5144] border-[#0F5144] text-white'
                                  : 'bg-white border-[#CBD5E1] group-hover:border-[#0F5144]'
                              }`}
                            >
                              {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                            </span>
                            <span
                              className={`text-xs sm:text-[13.5px] leading-relaxed ${
                                isChecked
                                  ? 'text-[#64748B] line-through'
                                  : 'text-[#1E293B] font-medium'
                              }`}
                            >
                              {step.text}
                              {step.autoCompleted && (
                                <span className="inline-flex items-center ms-2 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold no-underline">
                                  {isAr ? 'مفعّل في متجرك' : 'Live'}
                                </span>
                              )}
                            </span>
                          </button>

                          {step.targetTab && step.actionLabel && (
                            <button
                              type="button"
                              onClick={() => onNavigateTab(step.targetTab!)}
                              className="self-end sm:self-center inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F8FAFC] hover:bg-[#ECFDF5] border border-[#E2E8F0] hover:border-[#0F5144] text-[11px] font-bold text-[#0F5144] transition-colors shrink-0"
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
                    <div className="rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] p-4 space-y-3">
                      <div className="flex items-center gap-2 text-[#92400E]">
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
                            <span className="text-[10.5px] font-bold text-[#78350F]">
                              {field.label}
                            </span>
                            <input
                              type="number"
                              min={0}
                              value={field.value}
                              onChange={(e) => field.set(Number(e.target.value) || 0)}
                              className="w-full px-3 py-1.5 rounded-xl bg-white border border-[#FCD34D] text-xs font-extrabold text-[#0B1120] focus:outline-none focus:border-[#D97706]"
                            />
                          </label>
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#FDE68A]">
                        <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
                          <span className="text-[#78350F]">
                            {isAr ? 'أقصى تكلفة إعلان للطلب:' : 'Break-even CPA:'}{' '}
                            <strong className="text-[#0B1120]">{adCalc.breakEvenCpa} ج</strong>
                          </span>
                          <span className="text-[#78350F]">
                            {isAr ? 'ROAS التعادل:' : 'Break-even ROAS:'}{' '}
                            <strong className="text-[#0B1120]">{adCalc.roasNeeded}x</strong>
                          </span>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                            adCalc.profitable
                              ? 'bg-emerald-600 text-white'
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
                    <div className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[#0B1120]">
                          {section.readyCopyTitle || (isAr ? 'نص جاهز للنسخ' : 'Ready-to-copy script')}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(section.id, section.readyCopyText!)}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#CBD5E1] hover:border-[#0F5144] text-[11px] font-bold text-[#0F5144] transition-colors"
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
                      <pre className="whitespace-pre-wrap font-sans text-xs text-[#334155] leading-relaxed bg-white rounded-xl border border-[#E2E8F0] p-3">
                        {section.readyCopyText}
                      </pre>
                    </div>
                  )}

                  {/* Primary Chapter Action Footer */}
                  <div className="flex items-center justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => onNavigateTab(section.targetTab)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0F5144] hover:bg-[#0B3B31] text-white text-xs font-extrabold transition-colors"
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
      <section className="rounded-[22px] bg-white border border-[#E2E8F0] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <HeartHandshake className="w-6 h-6" />
          </div>
          <div className="space-y-0.5">
            <h3 className="text-sm font-extrabold text-[#0B1120]">
              {isAr ? 'محتاج مراجعة سريعة لمتجرك أو خطة الإعلانات؟' : 'Need a quick store or ad review?'}
            </h3>
            <p className="text-xs text-[#64748B]">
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
            className="px-4 py-2 rounded-full border border-[#CBD5E1] bg-white hover:border-[#0F5144] text-xs font-bold text-[#0B1120] transition-colors"
          >
            {isAr ? 'خطة الإطلاق والربح' : 'Launch & Profit'}
          </button>
          <a
            href={supportWhatsAppHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-extrabold transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{isAr ? 'الدعم عبر واتساب' : 'WhatsApp Support'}</span>
          </a>
        </div>
      </section>
    </div>
  );
}
