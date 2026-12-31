import { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  Code2,
  ExternalLink,
  MessageCircle,
  Monitor,
  Palette,
  Smartphone,
} from 'lucide-react';
import type { AppLanguage, StoreDesignConfig, StoreProject } from '../types/store';
import {
  BADGE_STYLE_OPTIONS,
  BODY_FONT_OPTIONS,
  BOTTOM_NAV_OPTIONS,
  BUTTON_SHAPE_OPTIONS,
  CARD_STYLE_OPTIONS,
  COVER_STYLE_OPTIONS,
  deriveBrandColorTokens,
  FOOTER_LAYOUT_OPTIONS,
  getEffectiveStoreDesign,
  getRadiusPx,
  HEADER_LAYOUT_OPTIONS,
  HEADING_FONT_OPTIONS,
  IMAGE_RATIO_OPTIONS,
  LOGO_MODE_OPTIONS,
  NICHE_PALETTES,
  PAGE_BG_OPTIONS,
  PRODUCT_PAGE_OPTIONS,
  QUICK_COLOR_SWATCHES,
  RADIUS_OPTIONS,
  sanitizeCustomCss,
  SECTION_HEADING_OPTIONS,
  STORE_MOOD_OPTIONS,
  TONE_OPTIONS,
} from '../utils/storeDesign';
import {
  BadgeWireframe,
  BottomNavWireframe,
  ButtonShapeWireframe,
  CardWireframe,
  CoverWireframe,
  FooterWireframe,
  HeaderWireframe,
  ImageRatioWireframe,
  LogoModeWireframe,
  RadiusWireframe,
  SectionHeadingWireframe,
  ToneWireframe,
} from './DesignWireframes';
import { StoreDesignLivePreview } from './StoreDesignLivePreview';

interface StoreDesignStudioProps {
  project: StoreProject;
  lang: AppLanguage;
  onUpdateProject: (next: StoreProject) => void;
  onNotify: (msg: string) => void;
  onOpenLiveStore: () => void;
}

export function StoreDesignStudio({
  project,
  lang,
  onUpdateProject,
  onNotify,
  onOpenLiveStore,
}: StoreDesignStudioProps) {
  const isAr = lang === 'ar';
  const [design, setDesign] = useState<StoreDesignConfig>(() => getEffectiveStoreDesign(project));
  const [announcement, setAnnouncement] = useState(project.pages.announcementText || '');
  const [whatsapp, setWhatsapp] = useState(project.pages.whatsappNumber || '');
  const [instagram, setInstagram] = useState(project.pages.instagramHandle || '');
  const [viewport, setViewport] = useState<'mobile' | 'desktop'>('mobile');
  const [cssOpen, setCssOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setDesign(getEffectiveStoreDesign(project));
    setAnnouncement(project.pages.announcementText || '');
    setWhatsapp(project.pages.whatsappNumber || '');
    setInstagram(project.pages.instagramHandle || '');
    setDirty(false);
  }, [project.id]);

  const updateDesign = (patch: Partial<StoreDesignConfig>) => {
    setDesign((prev) => ({ ...prev, ...patch }));
    setDirty(true);
  };

  const tokens = useMemo(() => deriveBrandColorTokens(design.primaryColor), [design.primaryColor]);
  const radiusPx = getRadiusPx(design.radiusPreset);

  const handleSave = async () => {
    setSaving(true);
    try {
      const sanitizedDesign: StoreDesignConfig = {
        ...design,
        customCss: sanitizeCustomCss(design.customCss || ''),
      };

      const projRes = await fetch(`/api/projects/${encodeURIComponent(project.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          analysis: {
            ...project.analysis,
            colors: {
              ...project.analysis.colors,
              primary: tokens.primary,
              accent: tokens.darker,
              surface: sanitizedDesign.pageBg === 'brand_tint' ? tokens.tint : '#FFFFFF',
            },
          },
          pages: {
            ...project.pages,
            announcementText: announcement.trim(),
            whatsappNumber: whatsapp.trim(),
            instagramHandle: instagram.trim(),
          },
        }),
      });
      const projData = projRes.ok ? await projRes.json() : null;

      const comRes = await fetch(`/api/projects/${encodeURIComponent(project.id)}/commerce`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ storeDesign: sanitizedDesign }),
      });
      const comData = comRes.ok ? await comRes.json() : null;

      const merged = comData?.project || projData?.project;
      if (merged) {
        onUpdateProject(merged);
        setDesign(getEffectiveStoreDesign(merged));
        setDirty(false);
        onNotify(isAr ? 'تم حفظ تصميم متجرك وتطبيقه بنجاح!' : 'Store design saved!');
      } else {
        onNotify(isAr ? 'تعذر حفظ التصميم، حاول مرة أخرى.' : 'Could not save design.');
      }
    } catch {
      onNotify(isAr ? 'تعذر الاتصال بالسيرفر.' : 'Network error.');
    } finally {
      setSaving(false);
    }
  };

  const optionCardCls = (active: boolean) =>
    `p-2 rounded-xl border text-center transition-all flex flex-col gap-1.5 items-center justify-between ${
      active
        ? 'border-[#047857] bg-[#ECFDF5]/60 ring-2 ring-[#047857]/15 shadow-xs'
        : 'border-[#E2E8F0] bg-white hover:border-[#94A3B8]'
    }`;

  return (
    <div className="space-y-4 pb-24">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0B1120]">
            {isAr ? 'تصميم المتجر' : 'Store Design'}
          </h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            {isAr
              ? 'اختر الألوان، شكل الهيدر، كروت المنتجات، الروح، الخطوط، والفوتر — وشاهد التغيير مباشرة.'
              : 'Customize colors, header, product cards, mood, fonts, and footer with live preview.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenLiveStore}
          className="px-4 py-2 rounded-xl bg-white hover:bg-[#F8FAFC] border border-[#CBD5E1] text-xs font-extrabold text-[#0B1120] inline-flex items-center gap-1.5"
        >
          <ExternalLink className="w-3.5 h-3.5 text-[#2563EB]" />
          {isAr ? 'فتح المتجر الحي' : 'Open Live Store'}
        </button>
      </div>

      {/* Split Screen Layout: Controls + Sticky Live Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Controls Column */}
        <div className="xl:col-span-7 2xl:col-span-8 space-y-4 min-w-0">
          {/* 1. ألوان متجرك */}
          <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-[#0B1120]">
                  {isAr ? 'ألوان متجرك' : 'Store Colors'}
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {isAr
                    ? 'ألوان مختارة لكل نوع من المتاجر، أو اختر لون متجرك بنفسك.'
                    : 'Curated palettes per niche, or pick your own brand color.'}
                </p>
              </div>
              <Palette className="w-5 h-5 text-[#2563EB] shrink-0" />
            </div>

            {/* Niche Palettes */}
            <div className="flex flex-wrap gap-2">
              {NICHE_PALETTES.map((p) => {
                const active = design.paletteId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => updateDesign({ paletteId: p.id, primaryColor: p.hex })}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                      active
                        ? 'border-[#047857] bg-[#ECFDF5] text-[#065F46]'
                        : 'border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#94A3B8] text-[#334155]'
                    }`}
                  >
                    <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: p.hex }} />
                    {isAr ? p.labelAr : p.labelEn}
                  </button>
                );
              })}
            </div>

            {/* Quick Swatches */}
            <div className="flex flex-wrap gap-2">
              {QUICK_COLOR_SWATCHES.map((s) => {
                const active = design.primaryColor.toUpperCase() === s.hex.toUpperCase();
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => updateDesign({ primaryColor: s.hex, paletteId: s.id })}
                    className={`px-3 py-1.5 rounded-full border text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors ${
                      active
                        ? 'border-[#0B1120] bg-[#0B1120] text-white'
                        : 'border-[#E2E8F0] bg-white hover:border-[#94A3B8] text-[#334155]'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-white/60 shrink-0"
                      style={{ backgroundColor: s.hex }}
                    />
                    {isAr ? s.labelAr : s.labelEn}
                  </button>
                );
              })}
            </div>

            {/* Custom Color Input + Contrast Ratio */}
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={tokens.primary}
                  onChange={(e) => updateDesign({ primaryColor: e.target.value, paletteId: 'custom' })}
                  className="w-11 h-11 rounded-xl border border-[#CBD5E1] cursor-pointer p-0.5 bg-white"
                  aria-label={isAr ? 'لون متجرك' : 'Store Color'}
                />
                <div>
                  <p className="text-xs font-extrabold text-[#0B1120]">{isAr ? 'لون متجرك' : 'Brand Color'}</p>
                  <input
                    dir="ltr"
                    type="text"
                    value={design.primaryColor}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDesign((prev) => ({ ...prev, primaryColor: val, paletteId: 'custom' }));
                      setDirty(true);
                    }}
                    className="mt-1 w-24 px-2 py-1 text-xs font-mono border border-[#CBD5E1] rounded-lg bg-white text-start"
                  />
                </div>
              </div>

              <div className="space-y-1 text-start">
                <div className="flex items-center gap-2">
                  <span
                    className="px-2.5 py-1 rounded-lg text-[11px] font-extrabold"
                    style={{ backgroundColor: tokens.primary, color: tokens.buttonText }}
                  >
                    {isAr ? `وضوح الكتابة على الأزرار: ${tokens.contrastRatio}:1` : `Button Contrast: ${tokens.contrastRatio}:1`}
                  </span>
                  <span className="w-5 h-5 rounded-md border border-[#CBD5E1]" style={{ backgroundColor: tokens.darker }} title={isAr ? 'الدرجة الأغمق' : 'Darker'} />
                  <span className="w-5 h-5 rounded-md border border-[#CBD5E1]" style={{ backgroundColor: tokens.tint }} title={isAr ? 'الخلفية الفاتحة' : 'Light Tint'} />
                </div>
                <p className="text-[11px] text-[#64748B]">
                  {isAr
                    ? 'الدرجة الأغمق والخلفية الفاتحة ولون الكتابة على الأزرار تُحسب تلقائيًا من هذا اللون.'
                    : 'Darker shade, light tint, and button text color are computed automatically.'}
                </p>
              </div>
            </div>
          </section>

          {/* 2. أعلى المتجر */}
          <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-5">
            <div>
              <h2 className="text-base font-extrabold text-[#0B1120]">{isAr ? 'أعلى المتجر' : 'Store Header'}</h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                {isAr
                  ? 'أعلى كل صفحة: الشعار والبحث والسلة، والأقسام في زر القائمة ☰.'
                  : 'Shown at the top of every page with logo, search, cart, and menu.'}
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-extrabold text-[#334155]">{isAr ? 'شكل أعلى المتجر' : 'Header Layout'}</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {HEADER_LAYOUT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateDesign({ headerLayout: opt.id })}
                    className={optionCardCls(design.headerLayout === opt.id)}
                  >
                    <HeaderWireframe layout={opt.id} color={tokens.primary} />
                    <span className="text-[11px] font-bold text-[#0B1120] leading-tight">
                      {isAr ? opt.labelAr : opt.labelEn}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <p className="text-xs font-extrabold text-[#334155]">{isAr ? 'لون أعلى المتجر' : 'Header Tone'}</p>
                <div className="grid grid-cols-3 gap-2">
                  {TONE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateDesign({ headerTone: opt.id })}
                      className={optionCardCls(design.headerTone === opt.id)}
                    >
                      <ToneWireframe tone={opt.id} color={tokens.primary} />
                      <span className="text-[11px] font-bold text-[#0B1120]">{isAr ? opt.labelAr : opt.labelEn}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-extrabold text-[#334155]">{isAr ? 'الشعار والاسم' : 'Logo & Name'}</p>
                <div className="grid grid-cols-3 gap-2">
                  {LOGO_MODE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateDesign({ logoMode: opt.id })}
                      className={optionCardCls(design.logoMode === opt.id)}
                    >
                      <LogoModeWireframe mode={opt.id} color={tokens.primary} />
                      <span className="text-[10px] font-bold text-[#334155]">{isAr ? opt.labelAr : opt.labelEn}</span>
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-[#64748B]">{isAr ? 'بدون شعار يظهر اسم المتجر.' : 'Without a logo, the store name appears.'}</p>
              </div>
            </div>
          </section>

          {/* 3. كارت المنتج والصفحة */}
          <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-5">
            <div>
              <h2 className="text-base font-extrabold text-[#0B1120]">
                {isAr ? 'كارت المنتج والصفحة' : 'Product Card & Page'}
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                {isAr
                  ? 'شكل المنتج في كل القوائم، وشارة الخصم عليه، وخلفية الصفحات.'
                  : 'Customize product cards, discount badges, cover style, and store mood.'}
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-extrabold text-[#334155]">{isAr ? 'كارت المنتج' : 'Product Card'}</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {CARD_STYLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateDesign({ cardStyle: opt.id })}
                    className={optionCardCls(design.cardStyle === opt.id)}
                  >
                    <CardWireframe style={opt.id} color={tokens.primary} />
                    <span className="text-[11px] font-bold text-[#0B1120] leading-tight">
                      {isAr ? opt.labelAr : opt.labelEn}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <p className="text-xs font-extrabold text-[#334155]">{isAr ? 'شكل الشارات' : 'Badge Style'}</p>
                <div className="grid grid-cols-3 gap-2">
                  {BADGE_STYLE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateDesign({ badgeStyle: opt.id })}
                      className={optionCardCls(design.badgeStyle === opt.id)}
                    >
                      <BadgeWireframe style={opt.id} color={tokens.primary} />
                      <span className="text-[10px] font-bold text-[#0B1120]">{isAr ? opt.labelAr : opt.labelEn}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-extrabold text-[#334155]">{isAr ? 'خلفية الصفحة' : 'Page Background'}</p>
                <div className="grid grid-cols-2 gap-2">
                  {PAGE_BG_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateDesign({ pageBg: opt.id })}
                      className={optionCardCls(design.pageBg === opt.id)}
                    >
                      <span
                        className="w-full h-7 rounded-md border border-[#CBD5E1]"
                        style={{ backgroundColor: opt.id === 'white' ? '#FFFFFF' : tokens.tint }}
                      />
                      <span className="text-[10px] font-bold text-[#0B1120]">{isAr ? opt.labelAr : opt.labelEn}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-extrabold text-[#334155]">{isAr ? 'صفحة المنتج' : 'Product Page'}</p>
                <div className="grid grid-cols-2 gap-2">
                  {PRODUCT_PAGE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateDesign({ productPageStyle: opt.id })}
                      className={optionCardCls(design.productPageStyle === opt.id)}
                    >
                      <div className="w-full h-7 rounded-md bg-[#F1F5F9] border border-[#E2E8F0] p-1 flex gap-1">
                        <span className={`${opt.id === 'gallery' ? 'w-2/3' : 'w-1/2'} h-full rounded-sm bg-[#CBD5E1]`} />
                        <span className="flex-1 h-full rounded-sm bg-white border border-[#E2E8F0]" />
                      </div>
                      <span className="text-[10px] font-bold text-[#0B1120]">{isAr ? opt.labelAr : opt.labelEn}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <p className="text-xs font-extrabold text-[#334155]">{isAr ? 'شكل الغلاف' : 'Hero Cover Style'}</p>
                <div className="grid grid-cols-3 gap-2">
                  {COVER_STYLE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateDesign({ coverStyle: opt.id })}
                      className={optionCardCls(design.coverStyle === opt.id)}
                    >
                      <CoverWireframe style={opt.id} color={tokens.primary} />
                      <span className="text-[10px] font-bold text-[#0B1120] leading-tight">
                        {isAr ? opt.labelAr : opt.labelEn}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-extrabold text-[#334155]">
                  {isAr ? 'الشريط السفلي على الموبايل' : 'Mobile Bottom Navigation'}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {BOTTOM_NAV_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateDesign({ bottomNavStyle: opt.id })}
                      className={optionCardCls(design.bottomNavStyle === opt.id)}
                    >
                      <BottomNavWireframe style={opt.id} color={tokens.primary} />
                      <span className="text-[10px] font-bold text-[#0B1120]">{isAr ? opt.labelAr : opt.labelEn}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* روح المتجر (15 Moods) */}
            <div className="space-y-2 pt-2 border-t border-[#F1F5F9]">
              <p className="text-xs font-extrabold text-[#334155]">{isAr ? 'روح المتجر' : 'Store Mood'}</p>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {STORE_MOOD_OPTIONS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => updateDesign({ storeMood: m.id })}
                    className={`p-2 rounded-xl border text-center transition-all flex flex-col items-center gap-1.5 ${
                      design.storeMood === m.id
                        ? 'border-[#047857] bg-[#ECFDF5]/60 ring-2 ring-[#047857]/15'
                        : 'border-[#E2E8F0] bg-white hover:border-[#94A3B8]'
                    }`}
                  >
                    <div
                      className="w-full h-7 rounded-md border border-[#CBD5E1]/70 flex items-center justify-center gap-1"
                      style={{ backgroundColor: m.bgHint }}
                    >
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: m.accentHint || tokens.primary }}
                      />
                      <span
                        className="w-5 h-1.5 rounded-full"
                        style={{ backgroundColor: m.isDark ? '#E2E8F0' : '#334155' }}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-[#0B1120] whitespace-nowrap">
                      {isAr ? m.labelAr : m.labelEn}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* 4. أسفل المتجر */}
          <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
            <div>
              <h2 className="text-base font-extrabold text-[#0B1120]">{isAr ? 'أسفل المتجر' : 'Store Footer'}</h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                {isAr
                  ? 'آخر كل صفحة: اسم المتجر والروابط وواتساب.'
                  : 'Shown at the bottom of every page with brand name, links, and WhatsApp.'}
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-extrabold text-[#334155]">{isAr ? 'شكل أسفل المتجر' : 'Footer Layout'}</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {FOOTER_LAYOUT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateDesign({ footerLayout: opt.id })}
                    className={optionCardCls(design.footerLayout === opt.id)}
                  >
                    <FooterWireframe layout={opt.id} color={tokens.primary} />
                    <span className="text-[11px] font-bold text-[#0B1120]">{isAr ? opt.labelAr : opt.labelEn}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-extrabold text-[#334155]">{isAr ? 'لون أسفل المتجر' : 'Footer Tone'}</p>
              <div className="grid grid-cols-3 gap-2.5 max-w-sm">
                {TONE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateDesign({ footerTone: opt.id })}
                    className={optionCardCls(design.footerTone === opt.id)}
                  >
                    <ToneWireframe tone={opt.id} color={tokens.primary} />
                    <span className="text-[11px] font-bold text-[#0B1120]">{isAr ? opt.labelAr : opt.labelEn}</span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* 5. الخط والأشكال */}
          <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-5">
            <div>
              <h2 className="text-base font-extrabold text-[#0B1120]">{isAr ? 'الخط والأشكال' : 'Fonts & Shapes'}</h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                {isAr ? 'خط متجرك، وحواف البطاقات والأزرار.' : 'Choose store typography, card corners, and button shapes.'}
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-extrabold text-[#334155]">{isAr ? 'الخط' : 'Body Font'}</p>
              <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2">
                {BODY_FONT_OPTIONS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => updateDesign({ bodyFont: f.id })}
                    className={optionCardCls(design.bodyFont === f.id)}
                  >
                    <span className="text-base font-bold text-[#0B1120]" style={{ fontFamily: f.family }}>
                      أبجد
                    </span>
                    <span className="text-[9px] font-bold text-[#64748B] leading-tight whitespace-nowrap">
                      {f.labelAr}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-extrabold text-[#334155]">{isAr ? 'خط العناوين' : 'Heading Font'}</p>
              <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                {HEADING_FONT_OPTIONS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => updateDesign({ headingFont: f.id })}
                    className={optionCardCls(design.headingFont === f.id)}
                  >
                    <span className="text-base font-bold text-[#0B1120]" style={{ fontFamily: f.family }}>
                      متجر
                    </span>
                    <span className="text-[10px] font-bold text-[#64748B] whitespace-nowrap">{f.labelAr}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-extrabold text-[#334155]">{isAr ? 'شكل عناوين الأقسام' : 'Section Heading Style'}</p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {SECTION_HEADING_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateDesign({ sectionHeadingStyle: opt.id })}
                    className={optionCardCls(design.sectionHeadingStyle === opt.id)}
                  >
                    <SectionHeadingWireframe style={opt.id} color={tokens.primary} />
                    <span className="text-[10px] font-bold text-[#0B1120]">{isAr ? opt.labelAr : opt.labelEn}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <p className="text-xs font-extrabold text-[#334155]">{isAr ? 'الحواف' : 'Corner Radius'}</p>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {RADIUS_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateDesign({ radiusPreset: opt.id })}
                      className={optionCardCls(design.radiusPreset === opt.id)}
                    >
                      <RadiusWireframe px={opt.px} color={tokens.primary} />
                      <span className="text-[10px] font-bold text-[#0B1120]">{opt.labelAr}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-extrabold text-[#334155]">{isAr ? 'شكل الأزرار' : 'Button Shape'}</p>
                <div className="grid grid-cols-2 gap-2">
                  {BUTTON_SHAPE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateDesign({ buttonShape: opt.id })}
                      className={optionCardCls(design.buttonShape === opt.id)}
                    >
                      <ButtonShapeWireframe shape={opt.id} radiusPx={radiusPx} color={tokens.primary} />
                      <span className="text-[10px] font-bold text-[#0B1120]">{isAr ? opt.labelAr : opt.labelEn}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* 6. صور المنتجات */}
          <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3">
            <div>
              <h2 className="text-base font-extrabold text-[#0B1120]">{isAr ? 'صور المنتجات' : 'Product Images'}</h2>
              <p className="text-xs text-[#64748B] mt-0.5 leading-relaxed">
                {isAr
                  ? 'كل بطاقات المنتجات في متجرك تأخذ الشكل الذي تختاره. المربع يناسب أغلب المنتجات، والطولي 3:4 يناسب الملابس.'
                  : 'Square fits most products; portrait 3:4 is ideal for fashion.'}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 max-w-xs">
              {IMAGE_RATIO_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateDesign({ imageRatio: opt.id })}
                  className={optionCardCls(design.imageRatio === opt.id)}
                >
                  <ImageRatioWireframe ratio={opt.id} />
                  <span className="text-xs font-bold text-[#0B1120]">{isAr ? opt.labelAr : opt.labelEn}</span>
                </button>
              ))}
            </div>
          </section>

          {/* 7. رسالة أعلى المتجر */}
          <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-[#0B1120]">{isAr ? 'رسالة أعلى المتجر' : 'Top Announcement Bar'}</h2>
                <p className="text-xs text-[#64748B] mt-0.5">{isAr ? 'تظهر في كل صفحات المتجر.' : 'Shown across all store pages.'}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={design.showAnnouncement}
                onClick={() => updateDesign({ showAnnouncement: !design.showAnnouncement })}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
                  design.showAnnouncement
                    ? 'bg-[#ECFDF5] border-[#047857] text-[#065F46]'
                    : 'bg-[#F1F5F9] border-[#CBD5E1] text-[#475569]'
                }`}
              >
                {design.showAnnouncement ? (isAr ? 'ظاهرة' : 'On') : (isAr ? 'مخفية' : 'Off')}
              </button>
            </div>
            <input
              type="text"
              dir="auto"
              value={announcement}
              onChange={(e) => {
                setAnnouncement(e.target.value);
                setDirty(true);
              }}
              placeholder={isAr ? 'مثال: شحن مجاني للطلبات فوق 1000 جنيه!' : 'e.g. Free shipping over 1000 EGP!'}
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#047857]"
            />
          </section>

          {/* 8. بيانات التواصل وزر واتساب */}
          <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-emerald-600" />
                <div>
                  <h2 className="text-base font-extrabold text-[#0B1120]">
                    {isAr ? 'بيانات التواصل وزر واتساب' : 'Contact & WhatsApp Button'}
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    {isAr ? 'رقم واتساب وزر واتساب وروابط صفحاتك.' : 'WhatsApp number, floating button, and social links.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={design.showFloatingWhatsapp}
                onClick={() => updateDesign({ showFloatingWhatsapp: !design.showFloatingWhatsapp })}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
                  design.showFloatingWhatsapp
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                    : 'bg-[#F1F5F9] border-[#CBD5E1] text-[#475569]'
                }`}
              >
                {design.showFloatingWhatsapp ? (isAr ? 'زر عائم مفعّل' : 'On') : (isAr ? 'موقوف' : 'Off')}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-bold text-[#334155]">{isAr ? 'رقم واتساب' : 'WhatsApp Number'}</span>
                <input
                  type="text"
                  dir="ltr"
                  value={whatsapp}
                  onChange={(e) => {
                    setWhatsapp(e.target.value);
                    setDirty(true);
                  }}
                  placeholder="2010XXXXXXXX"
                  className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-xl text-start"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-bold text-[#334155]">{isAr ? 'حساب إنستجرام' : 'Instagram Handle'}</span>
                <input
                  type="text"
                  dir="ltr"
                  value={instagram}
                  onChange={(e) => {
                    setInstagram(e.target.value);
                    setDirty(true);
                  }}
                  placeholder="@yourstore"
                  className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-xl text-start"
                />
              </label>
            </div>
          </section>

          {/* 9. CSS خاص (متقدم) */}
          <section className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden">
            <button
              type="button"
              onClick={() => setCssOpen((v) => !v)}
              className="w-full px-5 py-4 flex items-center justify-between gap-3 text-start hover:bg-[#F8FAFC]"
            >
              <div className="flex items-center gap-2">
                <Code2 className="w-4 h-4 text-[#6D28D9]" />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-extrabold text-[#0B1120]">{isAr ? 'CSS خاص' : 'Custom CSS'}</h2>
                    <span className="px-2 py-0.5 rounded-full bg-[#EEF2FF] text-[#6D28D9] text-[10px] font-bold">
                      {isAr ? 'متقدم' : 'Advanced'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#64748B] mt-0.5">
                    {isAr
                      ? 'لمن يعرف CSS: تعديلات على شكل صفحات متجرك. لا يظهر في صفحة الدفع، ولا يقبل روابط لمواقع أخرى.'
                      : 'Safe styling overrides. Excluded from checkout and blocks external URLs.'}
                  </p>
                </div>
              </div>
              <ChevronDown className={`w-4 h-4 text-[#64748B] transition-transform ${cssOpen ? 'rotate-180' : ''}`} />
            </button>
            {cssOpen && (
              <div className="px-5 pb-5 pt-2 border-t border-[#E2E8F0]">
                <textarea
                  dir="ltr"
                  rows={5}
                  value={design.customCss || ''}
                  onChange={(e) => updateDesign({ customCss: e.target.value })}
                  placeholder="/* مثال: [data-preview-scope] h2 { letter-spacing: -0.02em; } */"
                  className="w-full p-3 rounded-xl bg-[#0B1120] text-[#E2E8F0] font-mono text-xs border border-[#334155] text-start focus:outline-none"
                />
              </div>
            )}
          </section>
        </div>

        {/* Sticky Live Preview Column */}
        <aside className="xl:col-span-5 2xl:col-span-4 xl:sticky xl:top-20 space-y-3">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-3.5 space-y-3 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-extrabold text-[#0B1120]">
                  {isAr ? 'معاينة مباشرة' : 'Live Preview'}
                </h2>
                <p className="text-[11px] text-[#64748B]">
                  {isAr ? 'متجرك بهذه الخيارات قبل حفظها' : 'See your changes before saving'}
                </p>
              </div>
              <div className="inline-flex rounded-xl bg-[#F1F5F9] p-1 gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setViewport('mobile')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
                    viewport === 'mobile' ? 'bg-[#047857] text-white shadow-sm' : 'text-[#475569]'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  {isAr ? 'الموبايل' : 'Mobile'}
                </button>
                <button
                  type="button"
                  onClick={() => setViewport('desktop')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
                    viewport === 'desktop' ? 'bg-[#047857] text-white shadow-sm' : 'text-[#475569]'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  {isAr ? 'الكمبيوتر' : 'Desktop'}
                </button>
              </div>
            </div>

            <div className="max-h-[68vh] overflow-y-auto px-1 py-2 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
              <StoreDesignLivePreview
                project={project}
                design={design}
                announcementText={announcement}
                viewport={viewport}
                lang={lang}
              />
            </div>
          </div>
        </aside>
      </div>

      {/* Bottom Sticky Save Bar */}
      <div className="sticky bottom-3 z-20 rounded-2xl bg-white/95 backdrop-blur border border-[#E2E8F0] shadow-lg px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-bold">
          <span className={`w-2.5 h-2.5 rounded-full ${dirty ? 'bg-amber-500' : 'bg-emerald-500'}`} />
          <span className={dirty ? 'text-amber-700' : 'text-[#475569]'}>
            {dirty
              ? isAr ? 'لديك تغييرات غير محفوظة' : 'Unsaved changes'
              : isAr ? 'كل التغييرات محفوظة' : 'All changes saved'}
          </span>
        </div>
        <button
          type="button"
          disabled={saving || !dirty}
          onClick={() => void handleSave()}
          className={`px-6 py-2.5 rounded-xl text-xs font-extrabold transition-all ${
            dirty && !saving
              ? 'bg-[#047857] hover:bg-[#065F46] text-white shadow-sm'
              : 'bg-[#E2E8F0] text-[#64748B] cursor-not-allowed'
          }`}
        >
          {saving ? (isAr ? 'جاري الحفظ...' : 'Saving...') : (isAr ? 'حفظ التغييرات' : 'Save Changes')}
        </button>
      </div>
    </div>
  );
}
