import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Calculator,
  CalendarDays,
  Check,
  CheckCircle2,
  Circle,
  Copy,
  Download,
  Flame,
  QrCode,
  Sparkles,
} from 'lucide-react';
import type { AppLanguage, CouponCode, StoreProject } from '../types/store';
import { getEffectiveCommerceConfig } from '../utils/commerce';
import {
  buildSevenDayLaunchPlan,
  computeProductProfitability,
  EGYPT_SEASONAL_CALENDAR,
  type EgyptianSeasonSpec,
} from '../utils/growthPlaybook';

interface LaunchToolkitPanelProps {
  project: StoreProject;
  lang: AppLanguage;
  subdomainUrl: string;
  onUpdateProject: (updated: StoreProject) => void;
  onToast?: (msg: string) => void;
}

export function LaunchToolkitPanel({
  project,
  lang,
  subdomainUrl,
  onUpdateProject,
  onToast,
}: LaunchToolkitPanelProps) {
  const isAr = lang === 'ar';
  const storageKey = `swift_launch_done_${project.id}`;
  const commerce = getEffectiveCommerceConfig(project);

  // 7-day launch checklist state (persisted per store in localStorage)
  const [doneIds, setDoneIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });
  const [copiedDayId, setCopiedDayId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      setDoneIds(Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : []);
    } catch {
      setDoneIds([]);
    }
  }, [storageKey]);

  const toggleDay = (id: string) => {
    setDoneIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const launchDays = useMemo(
    () =>
      buildSevenDayLaunchPlan({
        brandName: project.analysis.brandName,
        storeUrl: subdomainUrl,
        couponCode: commerce.coupons.find((c) => c.active)?.code || 'FIRST10',
      }),
    [project.analysis.brandName, subdomainUrl, commerce.coupons]
  );

  const completedCount = launchDays.filter((d) => doneIds.includes(d.id)).length;
  const progressPercent = Math.round((completedCount / launchDays.length) * 100);

  const copyLaunchText = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedDayId(id);
    onToast?.(isAr ? 'تم نسخ نص المنشور' : 'Post copy copied');
    window.setTimeout(() => setCopiedDayId((cur) => (cur === id ? null : cur)), 1600);
  };

  // Net Profit & Break-Even Calculator
  const [productCost, setProductCost] = useState<number>(220);
  const [packagingCost, setPackagingCost] = useState<number>(25);
  const [shippingCost, setShippingCost] = useState<number>(55);
  const [adCostPerOrder, setAdCostPerOrder] = useState<number>(65);
  const [returnRatePercent, setReturnRatePercent] = useState<number>(12);
  const [sellingPrice, setSellingPrice] = useState<number>(550);

  const profitability = useMemo(
    () =>
      computeProductProfitability({
        productCost,
        packagingCost,
        shippingCost,
        adCostPerOrder,
        returnRatePercent,
        sellingPrice,
      }),
    [productCost, packagingCost, shippingCost, adCostPerOrder, returnRatePercent, sellingPrice]
  );

  // Seasonal Calendar 1-click activation
  const [activatingSeasonId, setActivatingSeasonId] = useState<string | null>(null);
  const activeSeasonId = commerce.seasonalPack || 'none';

  const handleActivateSeason = async (season: EgyptianSeasonSpec) => {
    setActivatingSeasonId(season.id);
    try {
      const announcementText = isAr ? season.announcementAr : season.announcementEn;

      // 1) Update store announcement bar in pages
      const pagesRes = await fetch(`/api/projects/${project.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pages: {
            ...project.pages,
            announcementText,
          },
        }),
      });
      if (!pagesRes.ok) {
        onToast?.(isAr ? 'تعذّر تحديث شريط الإعلان' : 'Could not update announcement bar');
        return;
      }

      // 2) Add seasonal coupon if missing + persist seasonalPack
      const existingCoupons = commerce.coupons || [];
      const hasCoupon = existingCoupons.some(
        (c) => c.code.toUpperCase() === season.couponCode.toUpperCase()
      );
      const nextCoupons: CouponCode[] = hasCoupon
        ? existingCoupons.map((c) =>
            c.code.toUpperCase() === season.couponCode.toUpperCase()
              ? { ...c, active: true, type: 'percent', value: season.discountPercent }
              : c
          )
        : [
            {
              code: season.couponCode,
              type: 'percent',
              value: season.discountPercent,
              active: true,
            },
            ...existingCoupons,
          ];

      const commerceRes = await fetch(`/api/projects/${project.id}/commerce`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          seasonalPack: season.id,
          coupons: nextCoupons,
        }),
      });

      const commerceData = await commerceRes.json();
      if (!commerceRes.ok) {
        onToast?.(isAr ? 'تعذّر تفعيل الموسم' : 'Could not activate seasonal pack');
        return;
      }

      const updatedProject = (commerceData.project || project) as StoreProject;
      onUpdateProject({
        ...updatedProject,
        pages: {
          ...(updatedProject.pages || project.pages),
          announcementText,
        },
      });
      onToast?.(
        isAr
          ? `تم تفعيل ${season.nameAr} وكوبون ${season.couponCode} على متجرك!`
          : `Activated ${season.nameEn} with coupon ${season.couponCode}!`
      );
    } catch {
      onToast?.(isAr ? 'حدث خطأ في الاتصال' : 'Connection error');
    } finally {
      setActivatingSeasonId(null);
    }
  };

  // Printable Store / Wholesale QR Code PNG
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedStoreUrl, setCopiedStoreUrl] = useState(false);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(subdomainUrl, {
      width: 640,
      margin: 2,
      color: {
        dark: '#0B1120',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [subdomainUrl]);

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `${project.preview.slug || 'store'}-qr.png`;
    link.click();
    onToast?.(isAr ? 'تم تحميل كود QR للطباعة' : 'QR code PNG downloaded');
  };

  const handleCopyStoreUrl = () => {
    navigator.clipboard?.writeText(subdomainUrl).catch(() => {});
    setCopiedStoreUrl(true);
    onToast?.(isAr ? 'تم نسخ رابط المتجر' : 'Store link copied');
    window.setTimeout(() => setCopiedStoreUrl(false), 1600);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0B1120] inline-flex items-center gap-2">
            <Flame className="w-6 h-6 text-[#6D28D9]" />
            {isAr ? 'خطة الإطلاق وحاسبة الربح' : 'Launch & Profit Toolkit'}
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            {isAr
              ? 'كل اللي تحتاجه عشان تبيع أول 10 أوردرات، تسعّر صح من غير خسارة، وتفعّل عروض المواسم المصرية بضغطة.'
              : 'Everything you need for your first 10 orders, profitable pricing, Egyptian seasonal promos, and printable QR codes.'}
          </p>
        </div>
        <span className="px-3 py-1.5 rounded-xl bg-violet-50 border border-violet-200 text-xs font-extrabold text-[#6D28D9] tabular-nums">
          {isAr ? `أنجزت ${completedCount} من ${launchDays.length} أيام` : `${completedCount}/${launchDays.length} days done`}
        </span>
      </div>

      {/* 1. 7-Day Launch Checklist */}
      <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#0B1120]">
              {isAr ? 'خطة 7 أيام لأول 10 أوردرات' : '7-Day First 10 Orders Plan'}
            </h2>
            <p className="text-xs text-[#64748B]">
              {isAr
                ? 'علّم على كل خطوة تخلّصها وانسخ النص الجاهز للستوري أو الريل أو الواتساب.'
                : 'Check off each step and copy the ready-to-post caption or WhatsApp broadcast.'}
            </p>
          </div>
          <span className="text-sm font-black text-[#2563EB] tabular-nums">{progressPercent}%</span>
        </div>

        <div className="h-2 w-full bg-[#EEF2F7] rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-l from-[#2563EB] to-[#6D28D9] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {launchDays.map((day, idx) => {
            const done = doneIds.includes(day.id);
            const copyText = isAr ? day.copyTextAr : day.copyTextEn;
            const copied = copiedDayId === day.id;
            const isLastOdd = idx === launchDays.length - 1 && launchDays.length % 2 === 1;

            return (
              <div
                key={day.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                  isLastOdd ? 'md:col-span-2' : ''
                } ${
                  done
                    ? 'bg-emerald-50/50 border-emerald-200'
                    : 'bg-[#F8FAFC] border-[#E2E8F0]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => toggleDay(day.id)}
                      className="flex items-start gap-2.5 text-start flex-1"
                    >
                      {done ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-5 h-5 text-[#94A3B8] shrink-0 mt-0.5" />
                      )}
                      <div className="space-y-0.5">
                        <p className="text-[11px] font-bold text-[#6D28D9]">
                          {isAr ? `اليوم ${day.day}` : `Day ${day.day}`}
                        </p>
                        <h3
                          className={`text-sm font-extrabold ${
                            done ? 'text-emerald-900 line-through' : 'text-[#0B1120]'
                          }`}
                        >
                          {isAr ? day.titleAr : day.titleEn}
                        </h3>
                        <p className="text-xs text-[#475569] leading-relaxed">
                          {isAr ? day.actionAr : day.actionEn}
                        </p>
                      </div>
                    </button>
                  </div>

                  <div className="rounded-xl bg-white border border-[#E2E8F0] p-3 text-xs text-[#334155] whitespace-pre-line leading-relaxed">
                    {copyText}
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => copyLaunchText(day.id, copyText)}
                    className="px-3 py-1.5 rounded-lg bg-[#0B1120] hover:bg-[#1E293B] text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? (isAr ? 'تم النسخ' : 'Copied') : (isAr ? 'نسخ البوست / الرسالة' : 'Copy Post / Message')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Profitability & Break-Even Calculator + QR Code */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-8 bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-lg font-extrabold text-[#0B1120] inline-flex items-center gap-2">
              <Calculator className="w-5 h-5 text-[#2563EB]" />
              {isAr ? 'حاسبة صافي الربح ونقطة التعادل للقطعة' : 'Net Profit & Break-Even Calculator'}
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              {isAr
                ? 'احسب ربحك الحقيقي بعد الإعلانات والشحن والتغليف ونسبة المرتجعات قبل ما تطلق الحملة.'
                : 'Calculate real profit per order after ads, shipping, packaging, and return rate.'}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              { labelAr: 'تكلفة المنتج (ج.م)', labelEn: 'Product Cost', val: productCost, set: setProductCost },
              { labelAr: 'التغليف (ج.م)', labelEn: 'Packaging', val: packagingCost, set: setPackagingCost },
              { labelAr: 'الشحن (ج.م)', labelEn: 'Shipping', val: shippingCost, set: setShippingCost },
              { labelAr: 'تكلفة الإعلان / أوردر', labelEn: 'Ad CPA', val: adCostPerOrder, set: setAdCostPerOrder },
              { labelAr: 'نسبة المرتجعات (%)', labelEn: 'Return Rate (%)', val: returnRatePercent, set: setReturnRatePercent },
              { labelAr: 'سعر البيع للعميل (ج.م)', labelEn: 'Selling Price', val: sellingPrice, set: setSellingPrice },
            ].map((field) => (
              <label key={field.labelEn} className="block space-y-1">
                <span className="text-[11px] font-bold text-[#334155]">
                  {isAr ? field.labelAr : field.labelEn}
                </span>
                <input
                  type="number"
                  min={0}
                  value={field.val}
                  onChange={(e) => field.set(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 text-sm font-bold border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#2563EB] tabular-nums"
                />
              </label>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div
              className={`rounded-2xl border p-3.5 ${
                profitability.isProfitable
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              <p className="text-[11px] font-bold opacity-80">
                {isAr ? 'صافي الربح / أوردر' : 'Net Profit / Order'}
              </p>
              <p className="text-xl font-black tabular-nums mt-0.5">
                {profitability.netProfitPerOrder} {isAr ? 'ج.م' : 'EGP'}
              </p>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <p className="text-[11px] font-bold text-[#64748B]">
                {isAr ? 'هامش الربح' : 'Profit Margin'}
              </p>
              <p className="text-xl font-black text-[#0B1120] tabular-nums mt-0.5">
                {profitability.profitMarginPercent}%
              </p>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <p className="text-[11px] font-bold text-[#64748B]">
                {isAr ? 'سعر التعادل (بلا خسارة)' : 'Break-Even Price'}
              </p>
              <p className="text-xl font-black text-[#0B1120] tabular-nums mt-0.5">
                {profitability.breakEvenPrice} {isAr ? 'ج.م' : 'EGP'}
              </p>
            </div>

            <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-3.5">
              <p className="text-[11px] font-bold text-indigo-800">
                {isAr ? 'سعر مقترح (ربح 30%)' : 'Suggested (30% Margin)'}
              </p>
              <p className="text-xl font-black text-[#2563EB] tabular-nums mt-0.5">
                {profitability.suggestedPrice30Margin} {isAr ? 'ج.م' : 'EGP'}
              </p>
            </div>
          </div>

          <p className="text-xs text-[#64748B] tabular-nums">
            {isAr
              ? `إجمالي التكلفة المباشرة: ${profitability.totalDirectCost} ج.م · متوسط خسارة المرتجع للأوردر: ${profitability.returnLossPerOrder} ج.م`
              : `Direct cost: ${profitability.totalDirectCost} EGP · Return allowance/order: ${profitability.returnLossPerOrder} EGP`}
          </p>
        </section>

        {/* Printable Store / Wholesale QR Code PNG */}
        <section className="lg:col-span-4 bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-extrabold text-[#0B1120] inline-flex items-center gap-2">
              <QrCode className="w-5 h-5 text-[#6D28D9]" />
              {isAr ? 'كود QR للطباعة والجملة' : 'Printable Store QR Code'}
            </h2>
            <p className="text-xs text-[#64748B]">
              {isAr
                ? 'اطبعه على الأكياس والكروت والبروشور أو ابعته لتجار الجملة عشان يفتحوا متجرك فورًا.'
                : 'Print on bags, flyers, or wholesale catalogs for instant storefront access.'}
            </p>
          </div>

          <div className="flex flex-col items-center justify-center rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 gap-2">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR code for ${project.analysis.brandName}`}
                className="w-44 h-44 rounded-xl bg-white p-2 border border-[#E2E8F0]"
              />
            ) : (
              <div className="w-44 h-44 rounded-xl bg-[#EEF2F7] animate-pulse" />
            )}
            <span dir="ltr" className="text-[11px] font-mono text-[#475569] truncate max-w-full">
              {subdomainUrl.replace(/^https?:\/\//, '')}
            </span>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={handleDownloadQr}
              disabled={!qrDataUrl}
              className="w-full py-2.5 rounded-xl bg-[#0B1120] hover:bg-[#1E293B] disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              {isAr ? 'تحميل كود QR للطباعة (PNG)' : 'Download QR Code (PNG)'}
            </button>
            <button
              type="button"
              onClick={handleCopyStoreUrl}
              className="w-full py-2 rounded-xl border border-[#CBD5E1] hover:border-[#2563EB] text-xs font-bold text-[#0B1120] inline-flex items-center justify-center gap-1.5"
            >
              {copiedStoreUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedStoreUrl ? (isAr ? 'تم النسخ' : 'Copied') : (isAr ? 'نسخ رابط المتجر' : 'Copy Store Link')}
            </button>
          </div>
        </section>
      </div>

      {/* 3. Egyptian Seasonal Calendar (1-click activation) */}
      <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-lg font-extrabold text-[#0B1120] inline-flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-[#2563EB]" />
            {isAr ? 'تقويم المواسم المصرية (تفعيل بضغطة واحدة)' : 'Egyptian Seasonal Calendar (1-Click)'}
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            {isAr
              ? 'اضغط تفعيل على أي موسم عشان يتحدث شريط الإعلان أعلى متجرك ويتنشأ كود الخصم تلقائيًا.'
              : 'Activate any season to automatically update your announcement bar and create its discount coupon.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {EGYPT_SEASONAL_CALENDAR.map((season) => {
            const isActive = activeSeasonId === season.id;
            const busy = activatingSeasonId === season.id;

            return (
              <div
                key={season.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                  isActive ? 'border-[#2563EB] bg-blue-50/40' : 'border-[#E2E8F0] bg-[#F8FAFC]'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-lg border text-[11px] font-bold ${season.badgeColor}`}
                      dir="ltr"
                    >
                      {season.couponCode} · -{season.discountPercent}%
                    </span>
                    {isActive && (
                      <span className="text-[11px] font-extrabold text-[#2563EB]">
                        {isAr ? 'مفعّل' : 'Active'}
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-extrabold text-[#0B1120]">
                    {isAr ? season.nameAr : season.nameEn}
                  </h3>
                  <p className="text-[11px] text-[#64748B] font-semibold">
                    {isAr ? season.timingAr : season.timingEn}
                  </p>
                  <p className="text-[11px] text-[#334155] leading-relaxed">
                    {isAr ? season.announcementAr : season.announcementEn}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleActivateSeason(season)}
                  className={`w-full py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60 ${
                    isActive
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#0B1120] hover:bg-[#1E293B] text-white'
                  }`}
                >
                  {isActive ? <Check className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
                  {busy
                    ? isAr ? 'جاري التفعيل...' : 'Activating...'
                    : isActive
                      ? isAr ? 'مفعّل على متجرك' : 'Active on Store'
                      : isAr ? 'تفعيل الموسم على متجري' : 'Activate Season'}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
