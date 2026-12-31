import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Download,
  Gauge,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import type { AppLanguage, AppRoute } from '../types/store';
import { computeStoreReadinessScore, generateQuickProductCopy } from '../utils/storeReadiness';
import {
  buildReadinessShareText,
  buildReadinessWhatsAppHref,
  renderReadinessStoryCardPng,
} from '../utils/marketingGrowth';

interface FreeToolsSectionProps {
  lang: AppLanguage;
  onNavigate: (route: AppRoute) => void;
}

export function FreeToolsSection({ lang, onNavigate }: FreeToolsSectionProps) {
  const isAr = lang === 'ar';
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  // Tool 1: Store Readiness Score & Instagram Analyzer
  const [handle, setHandle] = useState('@yourbrand');
  const [productCount, setProductCount] = useState('15');
  const [hasPhotos, setHasPhotos] = useState(true);
  const [hasClearPrices, setHasClearPrices] = useState(false);
  const [shipsAcrossEgypt, setShipsAcrossEgypt] = useState(true);
  const [repliesOnDm, setRepliesOnDm] = useState(true);

  const readiness = useMemo(
    () =>
      computeStoreReadinessScore({
        handle,
        productCount: Math.max(0, Number(productCount) || 0),
        repliesOnDm,
        hasClearPrices,
        hasPhotos,
        shipsAcrossEgypt,
      }),
    [handle, productCount, repliesOnDm, hasClearPrices, hasPhotos, shipsAcrossEgypt]
  );

  // Tool 2: Free AI Product Description Generator (instant client-side preview)
  const [prodName, setProdName] = useState(isAr ? 'قميص كتان صيفي' : 'Summer Linen Shirt');
  const [prodCat, setProdCat] = useState(isAr ? 'ملابس رجالي' : 'Menswear');
  const [prodBenefit, setProdBenefit] = useState(
    isAr ? 'خامة طبيعية باردة وتصميم عملي' : 'breathable natural weave and relaxed tailoring'
  );
  const [copied, setCopied] = useState(false);
  const [copiedScore, setCopiedScore] = useState(false);

  const readinessShareText = useMemo(
    () =>
      buildReadinessShareText({
        handle,
        score: readiness.score,
        levelAr: readiness.levelAr,
        levelEn: readiness.levelEn,
        lang,
        origin: typeof window !== 'undefined' ? window.location.origin : undefined,
      }),
    [handle, readiness, lang]
  );

  const handleDownloadStoryCard = () => {
    const canvas = document.createElement('canvas');
    renderReadinessStoryCardPng(canvas, {
      handle,
      score: readiness.score,
      levelAr: readiness.levelAr,
      levelEn: readiness.levelEn,
      summaryAr: readiness.summaryAr,
      summaryEn: readiness.summaryEn,
      tipsAr: readiness.tipsAr,
      tipsEn: readiness.tipsEn,
      lang,
    });
    const safeSlug = handle.replace(/[^a-zA-Z0-9_-]/g, '').toLowerCase() || 'brand';
    const link = document.createElement('a');
    link.download = `swift-store-readiness-${safeSlug}.png`;
    link.href = canvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleCopyScoreText = () => {
    navigator.clipboard?.writeText(readinessShareText).catch(() => {});
    setCopiedScore(true);
    window.setTimeout(() => setCopiedScore(false), 1800);
  };

  const copyResult = useMemo(
    () =>
      generateQuickProductCopy({
        name: prodName,
        category: prodCat,
        benefit: prodBenefit,
        lang,
      }),
    [prodName, prodCat, prodBenefit, lang]
  );

  const handleCopyText = () => {
    const full = `${copyResult.title}\n${copyResult.description}\n${copyResult.bullets.map((b) => `- ${b}`).join('\n')}`;
    navigator.clipboard?.writeText(full).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const ringRadius = 30;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc - (readiness.score / 100) * ringCirc;

  return (
    <section id="free-tools" className="max-w-7xl mx-auto px-4 sm:px-6 py-20 lg:py-24 scroll-mt-20">
      <div className="max-w-2xl mb-10 space-y-2">
        <p className="text-xs font-bold text-[#2563EB]">
          {isAr ? 'أدوات مجانية قبل الاشتراك' : 'Free Growth Tools'}
        </p>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0B1120] tracking-[-0.02em]">
          {isAr
            ? 'اختبر جاهزية صفحتك واكتب وصف منتجاتك مجانًا'
            : 'Check your store readiness & draft product copy free'}
        </h2>
        <p className="text-sm sm:text-[15px] text-[#475569] leading-relaxed">
          {isAr
            ? 'جرب أدوات Swift Store المجانية فورًا: اعرف درجة جاهزية حسابك على Instagram للبيع الإلكتروني وجهّز وصف SEO احترافي لمنتجاتك.'
            : 'Run a quick Instagram Store Readiness check and generate crisp product descriptions before launching.'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1: Instagram Store Readiness Score */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB]">
                  <Gauge className="w-4 h-4" />
                  {isAr ? 'Store Readiness Score' : 'Store Readiness Score'}
                </span>
                <h3 className="text-lg font-extrabold text-[#0B1120]">
                  {isAr ? 'محلل جاهزية حساب Instagram' : 'Instagram Store Analyzer'}
                </h3>
              </div>

              <div className="relative w-20 h-20 shrink-0">
                <svg className="w-20 h-20 -rotate-90" viewBox="0 0 76 76">
                  <circle cx="38" cy="38" r={ringRadius} fill="none" stroke="#E2E8F0" strokeWidth="7" />
                  <circle
                    cx="38"
                    cy="38"
                    r={ringRadius}
                    fill="none"
                    stroke={readiness.score >= 80 ? '#10B981' : '#2563EB'}
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringOffset}
                    className="transition-all duration-300"
                  />
                </svg>
                <div dir="ltr" className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-lg font-extrabold text-[#0B1120] font-mono leading-none">
                    {readiness.score}
                  </span>
                  <span className="text-[10px] font-bold text-[#64748B]">/100</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-bold text-[#334155]">
                  {isAr ? 'حساب Instagram' : 'Instagram Handle'}
                </span>
                <input
                  dir="ltr"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-xl text-start focus:outline-none focus:border-[#2563EB]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-bold text-[#334155]">
                  {isAr ? 'عدد المنتجات المتاحة' : 'Products Available'}
                </span>
                <input
                  type="number"
                  min={0}
                  max={5000}
                  value={productCount}
                  onChange={(e) => setProductCount(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#2563EB]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {[
                {
                  label: isAr ? 'عندي صور منتجات واضحة' : 'Clear product photos',
                  checked: hasPhotos,
                  toggle: () => setHasPhotos((v) => !v),
                },
                {
                  label: isAr ? 'الأسعار ظاهرة للعملاء' : 'Prices clearly shown',
                  checked: hasClearPrices,
                  toggle: () => setHasClearPrices((v) => !v),
                },
                {
                  label: isAr ? 'بشحن لجميع المحافظات' : 'Nationwide shipping',
                  checked: shipsAcrossEgypt,
                  toggle: () => setShipsAcrossEgypt((v) => !v),
                },
                {
                  label: isAr ? 'بستقبل الطلبات في الرسائل' : 'Selling via DMs right now',
                  checked: repliesOnDm,
                  toggle: () => setRepliesOnDm((v) => !v),
                },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.toggle}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-start font-semibold transition-colors ${
                    item.checked
                      ? 'bg-[#EEF2FF] border-[#2563EB]/40 text-[#0B1120]'
                      : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#64748B]'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                      item.checked ? 'bg-[#2563EB] text-white' : 'border border-[#CBD5E1] bg-white'
                    }`}
                  >
                    {item.checked && <Check className="w-3 h-3" />}
                  </span>
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-[#F6F7FB] border border-[#E2E8F0] space-y-2">
              <p className="text-xs font-extrabold text-[#0B1120]">
                {isAr ? `النتيجة: ${readiness.levelAr}` : `Result: ${readiness.levelEn}`}
              </p>
              <p className="text-xs text-[#475569] leading-relaxed">
                {isAr ? readiness.summaryAr : readiness.summaryEn}
              </p>
              <ul className="space-y-1 text-xs text-[#334155]">
                {(isAr ? readiness.tipsAr : readiness.tipsEn).slice(0, 2).map((tip) => (
                  <li key={tip} className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-[#2563EB] shrink-0 mt-0.5" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleDownloadStoryCard}
                className="px-3 py-2 rounded-xl bg-[#EEF2FF] hover:bg-[#E0E7FF] border border-[#C7D2FE] text-[#1D4ED8] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                {isAr ? 'تحميل كارت ستوري' : 'Story Card PNG'}
              </button>
              <a
                href={buildReadinessWhatsAppHref(readinessShareText)}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                {isAr ? 'مشاركة واتساب' : 'WhatsApp'}
              </a>
              <button
                type="button"
                onClick={handleCopyScoreText}
                className="px-3 py-2 rounded-xl bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#CBD5E1] text-[#334155] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                {copiedScore ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedScore ? (isAr ? 'تم النسخ' : 'Copied') : (isAr ? 'نسخ النتيجة' : 'Copy Score')}
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                onNavigate({
                  page: 'create-store',
                  prefillPlatform: 'instagram',
                  prefillUrl: handle.trim().startsWith('@')
                    ? `https://instagram.com/${handle.trim().slice(1)}`
                    : undefined,
                })
              }
              className="w-full py-3 rounded-xl text-sm font-bold text-white bg-[#0B1120] hover:bg-[#1E293B] inline-flex items-center justify-center gap-2 transition-colors"
            >
              {isAr ? 'أنشئ معاينة مجانية لحسابك الآن' : 'Generate Free Store Preview'}
              <ArrowIcon className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Card 2: Free AI Product Description Generator */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6D28D9]">
                <Sparkles className="w-4 h-4" />
                {isAr ? 'Product Description Generator' : 'Product Description Generator'}
              </span>
              <h3 className="text-lg font-extrabold text-[#0B1120]">
                {isAr ? 'مولّد وصف المنتجات وعنوان SEO مجانًا' : 'Free Product Copy & SEO Generator'}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-bold text-[#334155]">
                  {isAr ? 'اسم المنتج' : 'Product Name'}
                </span>
                <input
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#6D28D9]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-bold text-[#334155]">
                  {isAr ? 'القسم / التصنيف' : 'Category'}
                </span>
                <input
                  value={prodCat}
                  onChange={(e) => setProdCat(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#6D28D9]"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-bold text-[#334155]">
                {isAr ? 'أهم ميزة في المنتج' : 'Key Benefit'}
              </span>
              <input
                value={prodBenefit}
                onChange={(e) => setProdBenefit(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#6D28D9]"
              />
            </label>

            <div className="p-4 rounded-xl bg-[#0B1120] text-white space-y-2.5 text-xs">
              <p className="text-[11px] font-bold text-[#93C5FD]">
                {isAr ? 'عنوان SEO المقترح:' : 'Suggested SEO Title:'} {copyResult.seoTitle}
              </p>
              <p className="text-sm text-white leading-relaxed">{copyResult.description}</p>
              <ul className="space-y-1 text-[#CBD5E1]">
                {copyResult.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopyText}
            className="w-full py-3 rounded-xl text-sm font-bold text-white bg-gradient-to-l from-[#2563EB] to-[#6D28D9] hover:opacity-95 inline-flex items-center justify-center gap-2 transition-opacity"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied
              ? isAr ? 'تم نسخ الوصف جاهز للاستخدام!' : 'Copied to clipboard!'
              : isAr ? 'نسخ وصف المنتج جاهز للمتجر' : 'Copy Product Description'}
          </button>
        </div>
      </div>
    </section>
  );
}
