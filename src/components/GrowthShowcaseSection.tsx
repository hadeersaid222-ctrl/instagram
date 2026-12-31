import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  ExternalLink,
  Flame,
  Gift,
  Sparkles,
  Store,
  TrendingDown,
} from 'lucide-react';
import type { AppLanguage, AppRoute, StoreProject } from '../types/store';
import {
  computePlatformSavings,
  type CompetitorPlatformId,
} from '../utils/growthPlaybook';
import { SafeImage } from './SafeImage';

interface GrowthShowcaseSectionProps {
  lang: AppLanguage;
  projects: StoreProject[];
  onNavigate: (route: AppRoute) => void;
}

const COMPETITOR_OPTIONS: Array<{
  id: CompetitorPlatformId;
  labelAr: string;
  labelEn: string;
}> = [
  { id: 'shopify', labelAr: 'Shopify (بالدولار)', labelEn: 'Shopify (USD)' },
  { id: 'commission_platform', labelAr: 'منصة بعمولة مبيعات', labelEn: 'Commission Platform' },
  { id: 'custom_dev', labelAr: 'موقع برمجة خاصة', labelEn: 'Custom Dev Site' },
];

export function GrowthShowcaseSection({
  lang,
  projects,
  onNavigate,
}: GrowthShowcaseSectionProps) {
  const isAr = lang === 'ar';
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  const [platform, setPlatform] = useState<CompetitorPlatformId>('shopify');
  const [monthlySalesEgp, setMonthlySalesEgp] = useState<number>(80_000);

  const savings = useMemo(
    () => computePlatformSavings({ platform, monthlySalesEgp }),
    [platform, monthlySalesEgp]
  );

  // Showcase up to 6 real storefronts built in this workspace
  const showcaseProjects = useMemo(() => {
    const withSlug = projects.filter((p) => Boolean(p.preview?.slug));
    const prioritized = [...withSlug].sort((a, b) => {
      const aScore = (a.status === 'published' ? 2 : 0) + (a.products.length > 0 ? 1 : 0);
      const bScore = (b.status === 'published' ? 2 : 0) + (b.products.length > 0 ? 1 : 0);
      return bScore - aScore;
    });
    return prioritized.slice(0, 6);
  }, [projects]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-20 lg:pb-24 space-y-12">
      {/* =================== ANNUAL SAVINGS CALCULATOR =================== */}
      <section
        id="savings"
        className="bg-white border border-[#E2E8F0] rounded-3xl p-6 sm:p-8 lg:p-10 scroll-mt-20"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-5">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                <Calculator className="w-4 h-4" />
                {isAr ? 'حاسبة التوفير السنوي بالجنيه المصري' : 'Annual Savings Calculator (EGP)'}
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B1120] tracking-[-0.02em] leading-tight">
                {isAr ? (
                  <>
                    احسب هتوفر كام في السنة لما تنقل لـ{' '}
                    <span className="whitespace-nowrap">Swift Store</span>
                  </>
                ) : (
                  'See how much you save every year with Swift Store'
                )}
              </h2>
              <p className="text-sm text-[#475569] leading-relaxed">
                {isAr
                  ? 'من غير اشتراكات بالدولار ولا عمولات على كل أوردر. اختار منصتك الحالية وحرّك شريط مبيعاتك الشهرية.'
                  : 'No USD subscriptions or per-order commissions. Pick your current setup and slide your monthly sales.'}
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-[#334155]">
                {isAr ? 'بتبيع فين حالياً؟' : 'Current platform'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {COMPETITOR_OPTIONS.map((opt) => {
                  const active = platform === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPlatform(opt.id)}
                      className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition-colors text-center ${
                        active
                          ? 'bg-[#0B1120] border-[#0B1120] text-white'
                          : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#334155] hover:border-[#94A3B8]'
                      }`}
                    >
                      {isAr ? opt.labelAr : opt.labelEn}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="savings-sales-slider" className="text-xs font-bold text-[#334155]">
                  {isAr ? 'مبيعاتك الشهرية التقريبية' : 'Estimated monthly sales'}
                </label>
                <span className="text-sm font-extrabold text-[#2563EB] tabular-nums">
                  {monthlySalesEgp.toLocaleString('en-US')} {isAr ? 'ج.م / شهر' : 'EGP / mo'}
                </span>
              </div>
              <input
                id="savings-sales-slider"
                type="range"
                min={10_000}
                max={500_000}
                step={5_000}
                value={monthlySalesEgp}
                onChange={(e) => setMonthlySalesEgp(Number(e.target.value))}
                className="w-full accent-[#2563EB] cursor-pointer"
              />
              <div className="flex justify-between text-[11px] font-semibold text-[#64748B] tabular-nums">
                <span>{isAr ? '10 آلاف' : '10k'}</span>
                <span>{isAr ? '150 ألف' : '150k'}</span>
                <span>{isAr ? '300 ألف' : '300k'}</span>
                <span>{isAr ? '500 ألف ج.م' : '500k EGP'}</span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-2xl bg-violet-50 border border-violet-200 p-3.5 text-xs text-violet-900">
              <Gift className="w-4 h-4 text-[#6D28D9] shrink-0 mt-0.5" />
              <p className="font-semibold leading-relaxed">
                {isAr
                  ? 'عرض الاشتراك السنوي: شهرين مجانًا + تجهيز المتجر بالكامل + دومين باسمك أول سنة هدية.'
                  : 'Annual Offer: 2 months free + done-for-you setup + first-year custom domain gift.'}
              </p>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-3xl bg-[#0B1120] text-white p-6 sm:p-8 space-y-5 relative overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -end-20 w-56 h-56 rounded-full bg-emerald-500/20 blur-3xl"
              />
              <div className="relative space-y-1.5">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                  <TrendingDown className="w-4 h-4" />
                  {isAr ? 'صافي توفيرك السنوي المتوقع' : 'Estimated annual savings'}
                </p>
                <p className="text-4xl sm:text-5xl font-black tracking-[-0.03em] tabular-nums">
                  {savings.annualSavingsEgp.toLocaleString('en-US')}{' '}
                  <span className="text-lg font-bold text-emerald-300">{isAr ? 'ج.م' : 'EGP'}</span>
                </p>
                <p className="text-xs text-[#CBD5E1] font-semibold tabular-nums">
                  {isAr
                    ? `يعني بتوفر حوالي ${savings.monthlySavingsEgp.toLocaleString('en-US')} ج.م كل شهر في جيبك`
                    : `Save roughly ${savings.monthlySavingsEgp.toLocaleString('en-US')} EGP every single month`}
                </p>
              </div>

              <div className="relative grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="rounded-2xl bg-white/6 border border-white/10 p-4 space-y-1">
                  <p className="text-[11px] font-semibold text-[#94A3B8]">
                    {isAr ? 'تكلفتك السنوية حاليًا' : 'Current annual cost'}
                  </p>
                  <p className="text-lg font-extrabold text-rose-300 tabular-nums">
                    {savings.currentAnnualEgp.toLocaleString('en-US')} {isAr ? 'ج.م' : 'EGP'}
                  </p>
                  <p className="text-[11px] text-[#CBD5E1] leading-snug">
                    {isAr ? savings.breakdownCurrentAr : savings.breakdownCurrentEn}
                  </p>
                </div>

                <div className="rounded-2xl bg-emerald-500/12 border border-emerald-400/30 p-4 space-y-1">
                  <p className="text-[11px] font-semibold text-emerald-200">
                    {isAr ? savings.recommendedPlanAr : savings.recommendedPlanEn}
                  </p>
                  <p className="text-lg font-extrabold text-white tabular-nums">
                    {savings.swiftAnnualEgp.toLocaleString('en-US')} {isAr ? 'ج.م' : 'EGP'}
                  </p>
                  <p className="text-[11px] text-emerald-100/90 leading-snug">
                    {isAr ? '0% عمولة مبيعات + دومين بالجنيه المصري' : '0% commission + local EGP domain'}
                  </p>
                </div>
              </div>

              <div className="relative flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'create-store' })}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#6D28D9] hover:opacity-95 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 transition-opacity"
                >
                  {isAr ? 'ابدأ متجرك ووفّر فورًا' : 'Start & Save Today'}
                  <ArrowIcon className="w-4 h-4" />
                </button>
                <a
                  href="#pricing"
                  className="text-xs font-bold text-[#93C5FD] hover:text-white underline underline-offset-4"
                >
                  {isAr ? 'عرض تفاصيل الباقات الـ 3' : 'View the 3 plans'}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================== LIVE STORE SHOWCASE =================== */}
      {showcaseProjects.length > 0 && (
        <section id="showcase" className="space-y-6 scroll-mt-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB]">
                <Store className="w-4 h-4" />
                {isAr ? 'نماذج حية وتفاعلية' : 'Live Interactive Storefronts'}
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B1120] tracking-[-0.02em]">
                {isAr ? 'معرض متاجر حقيقية اتعملت هنا' : 'Real Stores Built on Swift Store'}
              </h2>
              <p className="text-sm text-[#475569]">
                {isAr
                  ? 'افتح أي متجر وتصفّح المنتجات والسلة والتصميم بنفسك قبل ما تبدأ.'
                  : 'Open any storefront to explore real products, cart, and checkout flow.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'create-store' })}
              className="px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:border-[#2563EB] text-xs font-bold text-[#0B1120] inline-flex items-center gap-1.5 w-fit whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#6D28D9]" />
              {isAr ? 'اعمل متجرك زيهم مجانًا' : 'Build Yours Free'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {showcaseProjects.map((project) => {
              const coverImg =
                project.products.find((pr) => pr.images?.[0])?.images?.[0] ||
                project.analysis.logoUrl ||
                '';
              const brandName = project.analysis.brandName || project.preview.slug;
              const category =
                project.analysis.businessCategory || (isAr ? 'متجر إلكتروني' : 'Online Store');
              const primaryColor = project.analysis.colors?.primary || '#2563EB';

              return (
                <article
                  key={project.id}
                  className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden flex flex-col justify-between hover:border-[#94A3B8] transition-colors"
                >
                  <div>
                    <div
                      className="h-36 w-full relative overflow-hidden flex items-center justify-center bg-[#F1F5F9]"
                      style={!coverImg ? { backgroundColor: `${primaryColor}18` } : undefined}
                    >
                      {coverImg ? (
                        <SafeImage
                          src={coverImg}
                          alt={brandName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span
                          className="text-3xl font-black opacity-80"
                          style={{ color: primaryColor }}
                        >
                          {brandName.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                      <span
                        dir="ltr"
                        className="absolute bottom-2.5 start-2.5 px-2.5 py-1 rounded-lg bg-[#0B1120]/85 text-white text-[11px] font-mono font-bold backdrop-blur-xs max-w-[90%] truncate"
                      >
                        {project.preview.slug}.swiftstore.site
                      </span>
                    </div>

                    <div className="p-4 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-base font-extrabold text-[#0B1120] leading-snug line-clamp-1">
                          {brandName}
                        </h3>
                        <span className="text-[11px] font-bold text-[#64748B] whitespace-nowrap shrink-0 tabular-nums">
                          {project.products.length} {isAr ? 'منتج' : 'items'}
                        </span>
                      </div>
                      <p className="text-xs text-[#64748B] font-semibold line-clamp-1">{category}</p>
                    </div>
                  </div>

                  <div className="px-4 pb-4">
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'preview', slug: project.preview.slug })}
                      className="w-full py-2.5 rounded-xl bg-[#F8FAFC] hover:bg-[#0B1120] border border-[#E2E8F0] hover:border-[#0B1120] text-[#0B1120] hover:text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      {isAr ? 'افتح المتجر الحي' : 'Open Live Store'}
                    </button>
                  </div>
                </article>
              );
            })}

            {showcaseProjects.length % 3 !== 0 && (
              <button
                type="button"
                onClick={() => onNavigate({ page: 'create-store' })}
                className="rounded-2xl border-2 border-dashed border-[#CBD5E1] hover:border-[#6D28D9] bg-[#F8FAFC] hover:bg-violet-50/40 p-6 flex flex-col items-center justify-center text-center gap-3 min-h-[248px] transition-colors"
              >
                <span className="w-11 h-11 rounded-2xl bg-white border border-[#E2E8F0] flex items-center justify-center text-[#6D28D9]">
                  <Sparkles className="w-5 h-5" />
                </span>
                <div className="space-y-1">
                  <p className="text-base font-extrabold text-[#0B1120]">
                    {isAr ? 'متجرك ممكن يكون هنا' : 'Your Store Could Be Next'}
                  </p>
                  <p className="text-xs text-[#64748B] max-w-[220px] leading-relaxed">
                    {isAr
                      ? 'حوّل صفحتك لمتجر إلكتروني جاهز بلينك مجاني في دقيقتين.'
                      : 'Turn your social page into a live store link in two minutes.'}
                  </p>
                </div>
                <span className="px-4 py-2 rounded-xl bg-[#0B1120] text-white text-xs font-extrabold inline-flex items-center gap-1.5">
                  {isAr ? 'اصنع متجرك الآن' : 'Build My Store'}
                  <ArrowIcon className="w-3.5 h-3.5" />
                </span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* =================== 7-DAY LAUNCH CHALLENGE STRIP =================== */}
      <section className="rounded-3xl bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-white p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white/90">
            <Flame className="w-4 h-4 text-amber-300" />
            {isAr ? 'تحدي الـ 7 أيام داخل لوحة المتجر' : 'Built-In 7-Day Launch Challenge'}
          </span>
          <h3 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.02em] leading-tight">
            {isAr
              ? 'من رسايل الـ DM لأول 10 أوردرات من متجرك في 7 أيام'
              : 'From DMs to your first 10 store orders in 7 days'}
          </h3>
          <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
            {isAr
              ? 'كل متجر بينزل معاه خطة إطلاق جاهزة بالبوستات والريلز ورسايل الواتساب + حاسبة صافي الربح ونقطة التعادل + كود QR جاهز للطباعة.'
              : 'Every store unlocks a ready 7-day launch playbook, net profit & break-even calculator, Egyptian seasonal packs, and printable QR codes.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate({ page: 'create-store' })}
          className="px-6 py-3 rounded-xl bg-white hover:bg-[#F8FAFC] text-[#0B1120] text-sm font-extrabold inline-flex items-center gap-2 shrink-0 transition-colors"
        >
          {isAr ? 'ابدأ التحدي مجانًا' : 'Start Challenge Free'}
          <ArrowIcon className="w-4 h-4" />
        </button>
      </section>
    </div>
  );
}
