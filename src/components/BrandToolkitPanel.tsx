import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Clock,
  Copy,
  Download,
  FileText,
  Palette,
  Printer,
  QrCode as QrIcon,
  Save,
  Search,
  Share2,
  X,
} from 'lucide-react';
import type { AppLanguage, StoreProject } from '../types/store';
import { getEffectiveCommerceConfig } from '../utils/commerce';
import { formatCurrencyPriceLocalized } from '../utils/arabicLocale';
import {
  buildSeoMetaForStore,
  computeFlashDropRemaining,
  generateStorePolicies,
  STYLE_PRESETS,
  type StylePreset,
} from '../utils/growthToolkit';
import { SafeImage } from './SafeImage';

interface BrandToolkitPanelProps {
  project: StoreProject;
  lang: AppLanguage;
  onUpdateProject: (updated: StoreProject) => void;
}

function downloadBlobUrl(url: string, filename: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function exportBrandKitCanvas(
  kind: 'cover' | 'story' | 'highlight',
  brandName: string,
  tagline: string,
  primary: string,
  accent: string
) {
  const canvas = document.createElement('canvas');
  const dims =
    kind === 'cover'
      ? { w: 1640, h: 624 }
      : kind === 'story'
        ? { w: 1080, h: 1920 }
        : { w: 512, h: 512 };
  canvas.width = dims.w;
  canvas.height = dims.h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const grad = ctx.createLinearGradient(0, 0, dims.w, dims.h);
  grad.addColorStop(0, primary);
  grad.addColorStop(1, accent);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, dims.w, dims.h);

  // Subtle decorative translucent rings
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.beginPath();
  ctx.arc(dims.w * 0.85, dims.h * 0.2, Math.min(dims.w, dims.h) * 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(dims.w * 0.12, dims.h * 0.88, Math.min(dims.w, dims.h) * 0.28, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';

  if (kind === 'highlight') {
    const initial = (brandName.trim()[0] || 'S').toUpperCase();
    ctx.font = 'bold 210px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(initial, dims.w / 2, dims.h / 2 + 8);
  } else if (kind === 'cover') {
    ctx.font = 'bold 92px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(brandName.slice(0, 28), dims.w / 2, dims.h / 2 - 28);
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = '500 34px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(tagline.slice(0, 62), dims.w / 2, dims.h / 2 + 56);
  } else {
    ctx.font = 'bold 96px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(brandName.slice(0, 22), dims.w / 2, dims.h * 0.44);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = '500 42px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(tagline.slice(0, 42), dims.w / 2, dims.h * 0.51);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(dims.w / 2 - 240, dims.h * 0.62, 480, 96);
    ctx.fillStyle = primary;
    ctx.font = 'bold 38px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText('اطلب الآن من المتجر', dims.w / 2, dims.h * 0.62 + 50);
  }

  downloadBlobUrl(canvas.toDataURL('image/png'), `${brandName.toLowerCase().replace(/\s+/g, '-')}-${kind}.png`);
}

export function BrandToolkitPanel({ project, lang, onUpdateProject }: BrandToolkitPanelProps) {
  const isAr = lang === 'ar';
  const commerce = useMemo(() => getEffectiveCommerceConfig(project), [project]);
  const storeUrl = `${window.location.origin}/?preview=${encodeURIComponent(project.preview.slug)}`;

  const [presetId, setPresetId] = useState(commerce.stylePresetId || 'swift');
  const [beforeAfterEnabled, setBeforeAfterEnabled] = useState(commerce.beforeAfterEnabled !== false);
  const [beforeLabelAr, setBeforeLabelAr] = useState(commerce.beforeLabelAr || 'قبل الاستخدام');
  const [afterLabelAr, setAfterLabelAr] = useState(commerce.afterLabelAr || 'بعد النتيجة');
  const [sizeFinderEnabled, setSizeFinderEnabled] = useState(commerce.sizeFinderEnabled !== false);
  const [wishlistCompareEnabled, setWishlistCompareEnabled] = useState(commerce.wishlistCompareEnabled !== false);
  const [bookingEnabled, setBookingEnabled] = useState(commerce.bookingEnabled !== false);
  const [flashDropEnabled, setFlashDropEnabled] = useState(Boolean(commerce.flashDropEnabled));
  const [flashDropTitle, setFlashDropTitle] = useState(commerce.flashDropTitle || 'عرض الساعات الذهبية');
  const [flashDropDiscountPercent, setFlashDropDiscountPercent] = useState(commerce.flashDropDiscountPercent ?? 20);
  const [flashDropEndsAt, setFlashDropEndsAt] = useState<string | null>(commerce.flashDropEndsAt || null);
  const [returnPolicyDays, setReturnPolicyDays] = useState(commerce.returnPolicyDays ?? 14);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [nowTick, setNowTick] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(storeUrl, {
      width: 420,
      margin: 2,
      color: { dark: '#0B1120', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [storeUrl]);

  const flashInfo = computeFlashDropRemaining(flashDropEndsAt, nowTick);
  const policies = useMemo(
    () =>
      generateStorePolicies({
        brandName: project.analysis.brandName,
        phone: project.pages.whatsappNumber || project.pages.contactPhone,
        email: project.pages.contactEmail,
        location: project.pages.location,
        returnDays: returnPolicyDays,
      }),
    [project, returnPolicyDays]
  );
  const seo = useMemo(() => buildSeoMetaForStore(project, window.location.origin), [project]);

  const primaryColor = project.analysis.colors.primary || '#2563EB';
  const accentColor = project.analysis.colors.accent || '#6D28D9';

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(''), 1600);
  };

  const applyPreset = async (preset: StylePreset) => {
    setPresetId(preset.id);
    setSaving(true);
    setMsg('');
    try {
      const projRes = await fetch(`/api/projects/${encodeURIComponent(project.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          analysis: {
            ...project.analysis,
            colors: {
              ...project.analysis.colors,
              primary: preset.primary,
              accent: preset.accent,
              surface: preset.surface,
            },
          },
        }),
      });
      const comRes = await fetch(`/api/projects/${encodeURIComponent(project.id)}/commerce`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stylePresetId: preset.id,
          cardRadius: preset.cardRadius,
          diyFontFamily: preset.fontFamily,
          diyHeaderStyle: preset.headerStyle,
        }),
      });
      if (comRes.ok) {
        const comData = await comRes.json();
        const latestProj = projRes.ok ? (await projRes.json()).project : project;
        const nextProject = comData.project
          ? {
              ...comData.project,
              analysis: latestProj.analysis,
            }
          : latestProj;
        onUpdateProject(nextProject);
        setMsg(isAr ? `تم تطبيق ستايل «${preset.nameAr}» فوراً على الموقع.` : `Applied "${preset.nameEn}".`);
      }
    } catch {
      setMsg(isAr ? 'حصل خطأ أثناء الحفظ.' : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const saveToolkit = async (overrideEndsAt?: string | null, overrideEnabled?: boolean) => {
    setSaving(true);
    setMsg('');
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}/commerce`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          beforeAfterEnabled,
          beforeLabelAr,
          afterLabelAr,
          sizeFinderEnabled,
          wishlistCompareEnabled,
          bookingEnabled,
          flashDropEnabled: overrideEnabled ?? flashDropEnabled,
          flashDropTitle,
          flashDropDiscountPercent,
          flashDropEndsAt: overrideEndsAt !== undefined ? overrideEndsAt : flashDropEndsAt,
          returnPolicyDays,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        onUpdateProject(data.project);
        setMsg(isAr ? 'تم حفظ إعدادات الاستوديو بنجاح.' : 'Toolkit settings saved.');
      }
    } catch {
      setMsg(isAr ? 'تعذّر الحفظ الآن.' : 'Failed to save.');
    } finally {
      setSaving(false);
    }
  };

  const startFlashDrop = (hours: number) => {
    const endsIso = new Date(Date.now() + hours * 3_600_000).toISOString();
    setFlashDropEnabled(true);
    setFlashDropEndsAt(endsIso);
    void saveToolkit(endsIso, true);
  };

  const stopFlashDrop = () => {
    setFlashDropEnabled(false);
    setFlashDropEndsAt(null);
    void saveToolkit(null, false);
  };

  const downloadHtmlCatalog = () => {
    const cards = project.products
      .map(
        (p) => `<div style="border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;background:#fff">
          ${p.images[0] ? `<img src="${p.images[0]}" style="width:100%;height:190px;object-fit:cover"/>` : ''}
          <div style="padding:14px">
            <h3 style="margin:0 0 6px;font-size:15px">${p.name.replace(/</g, '&lt;')}</h3>
            <p style="margin:0 0 8px;color:#475569;font-size:12px">${p.description.slice(0, 120).replace(/</g, '&lt;')}</p>
            <strong style="color:${primaryColor}">${formatCurrencyPriceLocalized(p.price, project.currency, true)}</strong>
          </div>
        </div>`
      )
      .join('');
    const html = `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>كتالوج ${project.analysis.brandName}</title></head><body style="font-family:'IBM Plex Sans Arabic',sans-serif;background:#f6f7fb;padding:32px;color:#0b1120"><h1 style="margin-bottom:4px">${project.analysis.brandName}</h1><p style="color:#64748b;margin-top:0">${project.pages.location || ''} · ${project.pages.whatsappNumber || ''}</p><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:16px;margin-top:24px">${cards}</div></body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    downloadBlobUrl(url, `${project.preview.slug}-catalog.html`);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-6">
      {msg && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-bold text-emerald-900">
          {msg}
        </div>
      )}

      {/* 1. One-Click Style Presets ("غيّر الروح كلها") */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold text-[#0B1120] inline-flex items-center gap-2">
              <Palette className="w-4 h-4 text-[#4F46E5]" />
              {isAr ? '«غيّر الروح كلها» بضغطة واحدة' : '1-Click Full Style Presets'}
            </h3>
            <p className="text-xs text-[#64748B]">
              {isAr
                ? 'يبدّل الألوان، الخط العربي، الهيدر، واستدارة الكروت في لحظة ويحفظهم على الموقع الحي.'
                : 'Switches colors, font, header style & card radius instantly.'}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {STYLE_PRESETS.map((preset) => {
            const active = presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={saving}
                onClick={() => void applyPreset(preset)}
                className={`rounded-2xl border p-3.5 text-start space-y-2.5 transition-all ${
                  active
                    ? 'border-[#4F46E5] bg-[#EEF2FF]/70 ring-2 ring-[#4F46E5]/15'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#4F46E5]/60'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full border border-black/10" style={{ backgroundColor: preset.primary }} />
                  <span className="w-5 h-5 rounded-full border border-black/10" style={{ backgroundColor: preset.accent }} />
                  <span className="w-5 h-5 rounded-full border border-black/15" style={{ backgroundColor: preset.surface }} />
                </div>
                <div>
                  <p className="text-xs font-extrabold text-[#0B1120]">{isAr ? preset.nameAr : preset.nameEn}</p>
                  <p className="text-[10.5px] text-[#64748B] leading-snug">{isAr ? preset.descAr : preset.descEn}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Brand Kit PNG Downloads + Printable QR + PDF Catalog */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Brand Kit */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3">
          <h3 className="text-sm font-extrabold text-[#0B1120] inline-flex items-center gap-2">
            <Share2 className="w-4 h-4 text-[#6D28D9]" />
            {isAr ? 'طقم هوية السوشيال (Brand Kit)' : 'Social Brand Kit Downloads'}
          </h3>
          <p className="text-xs text-[#64748B]">
            {isAr ? 'صور PNG جاهزة للنشر بنفس ألوان واسم موقعك.' : 'Download PNG social assets in your brand palette.'}
          </p>
          <div className="space-y-2 pt-1">
            {[
              { id: 'cover' as const, label: isAr ? 'كوفر فيسبوك (1640×624)' : 'Facebook Cover (1640×624)' },
              { id: 'story' as const, label: isAr ? 'ستوري إنستجرام جاهزة (1080×1920)' : 'Instagram Story (1080×1920)' },
              { id: 'highlight' as const, label: isAr ? 'أيقونة هايلايت إنستجرام (512×512)' : 'Highlight Icon (512×512)' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  exportBrandKitCanvas(
                    item.id,
                    project.analysis.brandName,
                    project.pages.heroHeadline || project.analysis.businessCategory,
                    primaryColor,
                    accentColor
                  )
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7FB] hover:bg-[#EEF2FF] border border-[#E2E8F0] text-xs font-bold text-[#0B1120] flex items-center justify-between"
              >
                <span>{item.label}</span>
                <Download className="w-3.5 h-3.5 text-[#4F46E5]" />
              </button>
            ))}
          </div>
        </div>

        {/* Printable QR Code */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 flex flex-col items-center justify-between text-center gap-3">
          <div className="space-y-1">
            <h3 className="text-sm font-extrabold text-[#0B1120] inline-flex items-center gap-1.5">
              <QrIcon className="w-4 h-4 text-[#2563EB]" />
              {isAr ? 'QR Code جاهز للطباعة' : 'Printable Store QR Code'}
            </h3>
            <p className="text-[11px] text-[#64748B]">
              {isAr ? 'اطبعه على شنط الأوردر أو كارت المحل.' : 'Print on bags, menus & business cards.'}
            </p>
          </div>
          {qrDataUrl && (
            <img src={qrDataUrl} alt="Store QR Code" className="w-32 h-32 rounded-xl border border-[#E2E8F0] p-1 bg-white" />
          )}
          <button
            type="button"
            disabled={!qrDataUrl}
            onClick={() => qrDataUrl && downloadBlobUrl(qrDataUrl, `${project.preview.slug}-qr.png`)}
            className="w-full py-2 rounded-xl bg-[#0B1120] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            {isAr ? 'تنزيل QR للطباعة (PNG)' : 'Download QR PNG'}
          </button>
        </div>

        {/* Printable PDF Catalog */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 flex flex-col justify-between gap-3">
          <div className="space-y-2">
            <h3 className="text-sm font-extrabold text-[#0B1120] inline-flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-[#4F46E5]" />
              {isAr ? 'كتالوج PDF / بروشور للواتساب' : 'PDF Catalog / Brochure'}
            </h3>
            <p className="text-xs text-[#64748B] leading-relaxed">
              {isAr
                ? `حوّل ${project.products.length} منتج/خدمة لبروشور أنيق تطبعه كـ PDF أو تبعته لتجار الجملة والعملاء على واتساب.`
                : `Export ${project.products.length} items as a clean printable PDF catalog or HTML brochure.`}
            </p>
          </div>
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setCatalogOpen(true)}
              className="w-full py-2.5 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              {isAr ? 'معاينة وطباعة الكتالوج (PDF)' : 'Preview & Print PDF'}
            </button>
            <button
              type="button"
              onClick={downloadHtmlCatalog}
              className="w-full py-2 rounded-xl border border-[#CBD5E1] text-[#0B1120] text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              {isAr ? 'تحميل ملف كتالوج للواتساب' : 'Download HTML Brochure'}
            </button>
          </div>
        </div>
      </div>

      {/* 3. Flash Drop Countdown + Feature Switches */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Flash Drop */}
        <div className="lg:col-span-6 rounded-2xl bg-[#0B1120] text-white p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="space-y-0.5">
              <p className="text-[11px] font-bold text-[#93C5FD] inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {isAr ? 'عروض الساعات الذهبية (Flash Drop)' : 'Timed Flash Drop'}
              </p>
              <h3 className="text-base font-extrabold">{flashDropTitle}</h3>
            </div>
            <span
              dir="ltr"
              className={`px-3 py-1 rounded-full text-sm font-extrabold tabular-nums ${
                flashInfo.active ? 'bg-rose-500 text-white' : 'bg-white/10 text-[#94A3B8]'
              }`}
            >
              {flashInfo.active ? flashInfo.label : 'OFF'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              value={flashDropTitle}
              onChange={(e) => setFlashDropTitle(e.target.value)}
              placeholder={isAr ? 'اسم العرض' : 'Drop title'}
              className="px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-xs text-white placeholder:text-white/50"
            />
            <input
              type="number"
              min={5}
              max={60}
              value={flashDropDiscountPercent}
              onChange={(e) => setFlashDropDiscountPercent(Number(e.target.value) || 20)}
              className="px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-xs text-white"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {[2, 6, 24].map((h) => (
              <button
                key={h}
                type="button"
                disabled={saving}
                onClick={() => startFlashDrop(h)}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-xs font-bold"
              >
                {isAr ? `تشغيل لمدة ${h} س` : `Run ${h}h`}
              </button>
            ))}
            <button
              type="button"
              disabled={saving}
              onClick={stopFlashDrop}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold"
            >
              {isAr ? 'إيقاف العرض' : 'Stop Drop'}
            </button>
          </div>
        </div>

        {/* Storefront UX Feature Toggles */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-[#0B1120]">
              {isAr ? 'أدوات التحويل وتقليل المرتجعات' : 'Conversion & UX Modules'}
            </h3>
            <button
              type="button"
              disabled={saving}
              onClick={() => void saveToolkit()}
              className="px-3 py-1.5 rounded-xl bg-[#4F46E5] text-white text-xs font-bold inline-flex items-center gap-1"
            >
              <Save className="w-3.5 h-3.5" />
              {isAr ? 'حفظ' : 'Save'}
            </button>
          </div>
          {[
            { checked: beforeAfterEnabled, onChange: setBeforeAfterEnabled, label: isAr ? 'سلايدر مقارنة «قبل / بعد»' : 'Before & After Comparison Slider' },
            { checked: sizeFinderEnabled, onChange: setSizeFinderEnabled, label: isAr ? 'حاسبة المقاس الذكية (طول + وزن)' : 'Smart Size Finder Calculator' },
            { checked: wishlistCompareEnabled, onChange: setWishlistCompareEnabled, label: isAr ? 'المفضلة ومقارنة منتجين جنب بعض' : 'Wishlist & Side-by-Side Compare' },
            { checked: bookingEnabled, onChange: setBookingEnabled, label: isAr ? 'جدول حجز موعد أو استشارة' : 'Appointment / Consultation Slot Picker' },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              role="switch"
              aria-checked={item.checked}
              onClick={() => item.onChange(!item.checked)}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-xs font-bold text-start ${
                item.checked ? 'bg-[#EEF2FF]/65 border-[#C7D2FE] text-[#0B1120]' : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#475569]'
              }`}
            >
              <span>{item.label}</span>
              <span
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                  item.checked ? 'bg-gradient-to-l from-[#2563EB] to-[#6D28D9]' : 'bg-[#CBD5E1]'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform ${
                    item.checked ? (isAr ? '-translate-x-4.5' : 'translate-x-4.5') : (isAr ? '-translate-x-0.5' : 'translate-x-0.5')
                  }`}
                />
              </span>
            </button>
          ))}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <input
              type="text"
              value={beforeLabelAr}
              onChange={(e) => setBeforeLabelAr(e.target.value)}
              placeholder={isAr ? 'وصف قبل' : 'Before label'}
              className="px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-[11px]"
            />
            <input
              type="text"
              value={afterLabelAr}
              onChange={(e) => setAfterLabelAr(e.target.value)}
              placeholder={isAr ? 'وصف بعد' : 'After label'}
              className="px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] text-[11px]"
            />
          </div>
        </div>
      </div>

      {/* 4. Policy Generator + Auto SEO Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-[#0B1120]">
              {isAr ? 'مولّد صفحات السياسات الجاهزة' : 'Store Policy Generator'}
            </h3>
            <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#475569]">
              {isAr ? 'أيام الاسترجاع:' : 'Return days:'}
              <input
                type="number"
                min={1}
                max={60}
                value={returnPolicyDays}
                onChange={(e) => setReturnPolicyDays(Number(e.target.value) || 14)}
                className="w-14 px-2 py-1 border border-[#CBD5E1] rounded-lg text-center"
              />
            </label>
          </div>
          {[
            { id: 'ret', title: isAr ? 'سياسة الاستبدال والاسترجاع' : 'Return Policy', text: isAr ? policies.returnPolicyAr : policies.returnPolicyEn },
            { id: 'ship', title: isAr ? 'سياسة الشحن والتوصيل' : 'Shipping Policy', text: isAr ? policies.shippingPolicyAr : policies.shippingPolicyEn },
            { id: 'priv', title: isAr ? 'سياسة الخصوصية' : 'Privacy Policy', text: isAr ? policies.privacyPolicyAr : policies.privacyPolicyEn },
          ].map((p) => (
            <div key={p.id} className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#0B1120]">{p.title}</p>
                <button
                  type="button"
                  onClick={() => copyText(p.id, p.text)}
                  className="text-[11px] font-bold text-[#4F46E5] inline-flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" />
                  {copiedKey === p.id ? (isAr ? 'تم النسخ' : 'Copied') : (isAr ? 'نسخ' : 'Copy')}
                </button>
              </div>
              <p className="text-[11px] text-[#475569] leading-relaxed">{p.text}</p>
            </div>
          ))}
        </div>

        {/* Auto-SEO & Social Share Preview */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-[#0B1120] inline-flex items-center gap-1.5">
              <Search className="w-4 h-4 text-[#2563EB]" />
              {isAr ? 'معاينة SEO ومشاركة واتساب' : 'Auto-SEO & Share Preview'}
            </h3>
            <button
              type="button"
              onClick={() => copyText('seo', seo.htmlMetaTags)}
              className="px-2.5 py-1 rounded-lg bg-[#EEF2FF] text-[#4F46E5] text-[11px] font-bold inline-flex items-center gap-1"
            >
              <Copy className="w-3 h-3" />
              {copiedKey === 'seo' ? (isAr ? 'اتنسخ' : 'Copied') : (isAr ? 'نسخ Meta' : 'Copy Meta')}
            </button>
          </div>
          <div className="rounded-xl border border-[#CBD5E1] overflow-hidden bg-[#F8FAFC]">
            {seo.ogImage && (
              <SafeImage src={seo.ogImage} alt={seo.title} className="w-full h-36 object-cover" />
            )}
            <div className="p-3.5 space-y-1">
              <p dir="ltr" className="text-[10.5px] text-[#64748B] truncate">{seo.canonicalUrl}</p>
              <p dir="auto" className="text-sm font-extrabold text-[#1E3A8A]">{seo.title}</p>
              <p dir="auto" className="text-xs text-[#475569] line-clamp-2">{seo.description}</p>
            </div>
          </div>
          <pre
            dir="ltr"
            className="text-[10px] leading-relaxed bg-[#0B1120] text-[#CBD5E1] p-3 rounded-xl overflow-x-auto max-h-36"
          >
            {seo.htmlMetaTags}
          </pre>
        </div>
      </div>

      {/* Printable Catalog Modal */}
      {catalogOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 p-4 flex items-center justify-center print:bg-white print:p-0">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl print:shadow-none print:max-h-none">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4 print:hidden">
              <h3 className="text-base font-extrabold text-[#0B1120]">
                {isAr ? `كتالوج ${project.analysis.brandName}` : `${project.analysis.brandName} Catalog`}
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl bg-[#4F46E5] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  {isAr ? 'طباعة / حفظ كـ PDF' : 'Print / Save PDF'}
                </button>
                <button
                  type="button"
                  onClick={() => setCatalogOpen(false)}
                  className="p-2 rounded-xl border border-[#E2E8F0] text-[#475569]"
                  aria-label="Close catalog"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-extrabold text-[#0B1120]">{project.analysis.brandName}</h2>
                <p className="text-xs text-[#64748B]">{project.pages.heroSubheadline}</p>
              </div>
              {qrDataUrl && <img src={qrDataUrl} alt="QR" className="w-20 h-20 border rounded-lg p-1" />}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {project.products.map((p) => (
                <div key={p.id} className="rounded-xl border border-[#E2E8F0] overflow-hidden bg-white">
                  <SafeImage src={p.images[0] || project.pages.heroImage} alt={p.name} className="w-full h-36 object-cover" />
                  <div className="p-3 space-y-1">
                    <p dir="auto" className="text-xs font-extrabold text-[#0B1120] truncate">{p.name}</p>
                    <p dir="auto" className="text-[11px] text-[#64748B] line-clamp-2">{p.description}</p>
                    <p className="text-xs font-extrabold" style={{ color: primaryColor }}>
                      {formatCurrencyPriceLocalized(p.price, project.currency, isAr)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
