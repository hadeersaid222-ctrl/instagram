import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  MessageCircle,
  RefreshCw,
  Share2,
  Upload,
  Users,
} from 'lucide-react';
import type { AppLanguage, AppRoute, ReferralPartner, StoreProject } from '../types/store';
import {
  buildReferralShareUrl,
  MIGRATION_HIGHLIGHTS,
  PARTNER_COMMISSION_PERCENT,
} from '../utils/marketingGrowth';

interface MarketingGrowthSectionsProps {
  lang: AppLanguage;
  projects: StoreProject[];
  onNavigate: (route: AppRoute) => void;
}

export function MarketingGrowthSections({
  lang,
  projects,
  onNavigate,
}: MarketingGrowthSectionsProps) {
  const isAr = lang === 'ar';
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  // Partner / Media Buyer Referral Signup
  const [partnerName, setPartnerName] = useState('');
  const [partnerPhone, setPartnerPhone] = useState('');
  const [partnerPage, setPartnerPage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [partnerError, setPartnerError] = useState('');
  const [createdPartner, setCreatedPartner] = useState<ReferralPartner | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const shareUrl = createdPartner
    ? buildReferralShareUrl(
        typeof window !== 'undefined' ? window.location.origin : 'https://swiftstore.site',
        createdPartner.code
      )
    : '';

  const handlePartnerSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPartnerError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/referrals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: partnerName.trim(),
          phone: partnerPhone.trim(),
          pageUrl: partnerPage.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPartnerError(
          data.error || (isAr ? 'تأكد من كتابة الاسم ورقم الواتساب بشكل صحيح.' : 'Please enter a valid name and WhatsApp number.')
        );
        return;
      }
      setCreatedPartner(data.partner as ReferralPartner);
    } catch {
      setPartnerError(isAr ? 'تعذّر الاتصال الآن، جرّب تاني بعد لحظة.' : 'Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyShareUrl = () => {
    if (!shareUrl) return;
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleStartMigration = () => {
    const firstProject = projects[0];
    if (firstProject) {
      onNavigate({
        page: 'merchant-admin',
        projectId: firstProject.id,
        slug: firstProject.preview.slug,
        tab: 'data_import',
      });
    } else {
      onNavigate({ page: 'create-store' });
    }
  };

  return (
    <section
      id="migrate"
      className="max-w-7xl mx-auto px-4 sm:px-6 pb-20 lg:pb-24 space-y-6 scroll-mt-20"
    >
      {/* Dedicated Store Migration Banner */}
      <div className="bg-[#0B1120] text-white rounded-3xl p-6 sm:p-8 lg:p-10 border border-[#1E293B] relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -end-24 w-72 h-72 rounded-full bg-[#2563EB]/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -start-24 w-72 h-72 rounded-full bg-[#7C3AED]/25 blur-3xl"
        />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[#93C5FD] text-[11px] font-bold">
              <RefreshCw className="w-3.5 h-3.5" />
              {isAr ? 'تحدي نقل المتجر في دقيقة · بدون دولار' : '1-Minute Store Migration'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight tracking-[-0.02em]">
              {isAr
                ? 'عندك متجر على Shopify أو Easy Orders أو Wuilt؟ انقله هنا بدون عمولة.'
                : 'Moving from Shopify, WooCommerce, Easy Orders, or Wuilt?'}
            </h2>
            <p className="text-sm text-[#CBD5E1] leading-relaxed">
              {isAr
                ? 'من «الإعدادات ‹ استيراد البيانات» انقل كل منتجاتك وأسعارك وصورك ومخزونك بضغطة، واستقبل مبيعاتك بـ 0% عمولة ودومين باسمك بالجنيه المصري.'
                : 'From Settings › Data Import, bring over products, prices, images, and stock in seconds — with 0% sales commission and EGP domains.'}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleStartMigration}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#6D28D9] hover:opacity-95 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 transition-opacity"
              >
                <Upload className="w-4 h-4" />
                {isAr ? 'ابدأ نقل متجرك الآن' : 'Migrate My Store Now'}
              </button>
              <a
                href="#pricing"
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                {isAr ? 'قارن الباقات الـ 3' : 'Compare 3 Plans'}
                <ArrowIcon className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-3 gap-3">
            {MIGRATION_HIGHLIGHTS.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl bg-white/6 border border-white/12 p-4 space-y-1 hover:bg-white/10 transition-colors"
              >
                <p dir="ltr" className="text-sm font-extrabold text-white text-start">
                  {item.label}
                </p>
                <p className="text-[11px] text-[#93C5FD] font-semibold">
                  {isAr ? item.subAr : item.subEn}
                </p>
              </div>
            ))}
            <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/30 p-4 space-y-1">
              <p className="text-sm font-extrabold text-emerald-300">
                {isAr ? '0% عمولة مبيعات' : '0% Commission'}
              </p>
              <p className="text-[11px] text-emerald-100/90 font-semibold">
                {isAr ? 'دومين باسمك بالجنيه' : 'Local EGP Domains'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Partner / Media Buyer Referral Program */}
      <div
        id="partners"
        className="bg-white border border-[#E2E8F0] rounded-3xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center scroll-mt-20"
      >
        <div className="lg:col-span-6 space-y-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6D28D9]">
            <Users className="w-4 h-4" />
            {isAr
              ? `برنامج شركاء Swift Store · عمولة ${PARTNER_COMMISSION_PERCENT}%`
              : `Swift Store Partner Program · ${PARTNER_COMMISSION_PERCENT}% Commission`}
          </span>
          <h3 className="text-xl sm:text-2xl font-extrabold text-[#0B1120] tracking-[-0.02em]">
            {isAr
              ? 'ميديا باير، مصمم، أو وكالة تسويق؟ شارك رابطك واكسب مع كل براند.'
              : 'Media buyer, designer, or agency? Earn on every store you refer.'}
          </h3>
          <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
            {isAr
              ? 'سجّل اسمك وواتساب وخد كود إحالة خاص بيك فورًا. أي براند يشترك عن طريق رابطك في باقتي النمو أو التوسّع بتكسب منه عمولة 20%.'
              : 'Get your unique referral link in seconds and earn 20% recurring commission on every Growth or Scale subscription.'}
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#334155] font-semibold">
            {[
              isAr ? 'كود ورابط إحالة فوري' : 'Instant unique referral link',
              isAr ? 'عمولة 20% على النمو والتوسّع' : '20% on Growth & Scale',
              isAr ? 'متابعة النقرات والتسجيلات' : 'Click & signup tracking',
              isAr ? 'بدون شروط أو حد أدنى' : 'Zero minimums to join',
            ].map((b) => (
              <li key={b} className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-6">
          {createdPartner ? (
            <div className="rounded-2xl bg-[#F6F7FB] border border-[#CBD5E1] p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-extrabold text-[#0B1120]">
                  {isAr ? `أهلاً ${createdPartner.name}! رابط الإحالة جاهز` : `Welcome ${createdPartner.name}! Your link is ready`}
                </p>
                <span
                  dir="ltr"
                  className="px-2.5 py-1 rounded-lg bg-[#0B1120] text-[#93C5FD] text-xs font-mono font-bold"
                >
                  {createdPartner.code}
                </span>
              </div>
              <div dir="ltr" className="flex items-center gap-2 bg-white border border-[#CBD5E1] rounded-xl px-3 py-2">
                <span className="text-xs font-mono text-[#334155] truncate flex-1">{shareUrl}</span>
                <button
                  type="button"
                  onClick={handleCopyShareUrl}
                  className="px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold inline-flex items-center gap-1 shrink-0"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedLink ? (isAr ? 'تم' : 'Copied') : (isAr ? 'نسخ' : 'Copy')}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    isAr
                      ? `لو عندك صفحة على إنستجرام أو فيسبوك وتريد متجر إلكتروني جاهز بـ 0% عمولة ودومين بالجنيه، جرّب Swift Store من رابطي:\n${shareUrl}`
                      : `Turn your Instagram or Facebook page into a ready online store with 0% commission:\n${shareUrl}`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  {isAr ? 'شارك رابطك على واتساب' : 'Share on WhatsApp'}
                </a>
                <button
                  type="button"
                  onClick={() => setCreatedPartner(null)}
                  className="px-3 py-2 text-xs font-semibold text-[#64748B] hover:text-[#0B1120]"
                >
                  {isAr ? 'تسجيل كود جديد' : 'Register another'}
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handlePartnerSubmit}
              className="rounded-2xl bg-[#F6F7FB] border border-[#E2E8F0] p-5 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-[11px] font-bold text-[#334155]">
                    {isAr ? 'الاسم أو اسم الوكالة *' : 'Your Name / Agency *'}
                  </span>
                  <input
                    required
                    value={partnerName}
                    onChange={(e) => setPartnerName(e.target.value)}
                    placeholder={isAr ? 'مثال: أحمد ميديا' : 'e.g. Ahmed Media'}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#6D28D9]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] font-bold text-[#334155]">
                    {isAr ? 'رقم واتساب *' : 'WhatsApp Number *'}
                  </span>
                  <input
                    required
                    dir="ltr"
                    value={partnerPhone}
                    onChange={(e) => setPartnerPhone(e.target.value)}
                    placeholder="01012345678"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-xl text-start focus:outline-none focus:border-[#6D28D9]"
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-[11px] font-bold text-[#334155]">
                  {isAr ? 'رابط صفحتك أو موقعك (اختياري)' : 'Your Page or Website (optional)'}
                </span>
                <input
                  dir="ltr"
                  value={partnerPage}
                  onChange={(e) => setPartnerPage(e.target.value)}
                  placeholder="https://instagram.com/youragency"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-xl text-start focus:outline-none focus:border-[#6D28D9]"
                />
              </label>
              {partnerError && (
                <p className="text-xs font-semibold text-rose-600">{partnerError}</p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-[#0B1120] hover:bg-[#1E293B] disabled:opacity-60 text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Share2 className="w-4 h-4" />
                {submitting
                  ? isAr ? 'جاري إنشاء الرابط...' : 'Creating link...'
                  : isAr ? 'انضم وخد رابط الإحالة فورًا' : 'Get My Referral Link'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
