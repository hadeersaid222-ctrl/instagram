import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  Gift,
  HelpCircle,
  Layers,
  LayoutTemplate,
  Monitor,
  Palette,
  RotateCcw,
  Save,
  ShieldCheck,
  Smartphone,
  Star,
  UserCheck,
} from 'lucide-react';
import type {
  AppLanguage,
  AppRoute,
  DesignHeaderStyle,
  DiySectionConfig,
  StoreProject,
} from '../types/store';
import { getEffectiveCommerceConfig } from '../utils/commerce';
import { DEFAULT_DIY_SECTIONS, moveSectionOrder } from '../utils/platformSuite';
import {
  READY_TEMPLATES,
  getTemplateThemePreset,
  type ReadyTemplateIdea,
  type TemplateHeroLayout,
} from '../utils/templateCatalog';
import { STYLE_PRESETS } from '../utils/growthToolkit';
import { formatCurrencyPriceLocalized } from '../utils/arabicLocale';
import { SafeImage } from './SafeImage';

interface DiyBuilderPageProps {
  project: StoreProject;
  lang: AppLanguage;
  onUpdateProject: (updated: StoreProject) => void;
  onNavigate: (route: AppRoute) => void;
  onOpenDoneForYou: (brandName: string, projectId: string) => void;
}

type BuilderTab = 'sections' | 'style' | 'templates';

export function DiyBuilderPage({
  project,
  lang,
  onUpdateProject,
  onNavigate,
  onOpenDoneForYou,
}: DiyBuilderPageProps) {
  const isAr = lang === 'ar';
  const cfg = useMemo(() => getEffectiveCommerceConfig(project), [project]);

  const [tab, setTab] = useState<BuilderTab>('sections');
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  // Editable DIY state
  const [sections, setSections] = useState<DiySectionConfig[]>(
    cfg.diySections && cfg.diySections.length > 0 ? cfg.diySections : DEFAULT_DIY_SECTIONS
  );
  const [brandName, setBrandName] = useState(project.analysis.brandName);
  const [announcementText, setAnnouncementText] = useState(project.pages.announcementText || '');
  const [heroHeadline, setHeroHeadline] = useState(project.pages.heroHeadline);
  const [heroSubheadline, setHeroSubheadline] = useState(project.pages.heroSubheadline);
  const [heroCtaText, setHeroCtaText] = useState(project.pages.heroCtaText);
  const [primaryColor, setPrimaryColor] = useState(project.analysis.colors.primary);
  const [accentColor, setAccentColor] = useState(project.analysis.colors.accent);
  const [surfaceColor, setSurfaceColor] = useState(project.analysis.colors.surface);
  const [fontFamily, setFontFamily] = useState<'IBM Plex Sans Arabic' | 'Cairo' | 'Tajawal'>(
    cfg.diyFontFamily || 'IBM Plex Sans Arabic'
  );
  const [headerStyle, setHeaderStyle] = useState<DesignHeaderStyle>(cfg.diyHeaderStyle || 'light');
  const [stylePresetId, setStylePresetId] = useState<string>(cfg.stylePresetId || 'swift');
  const [cardRadius, setCardRadius] = useState<'8px' | '16px' | '24px'>(cfg.cardRadius || '16px');
  const [heroLayout, setHeroLayout] = useState<TemplateHeroLayout>('split');
  const [activeTemplateId, setActiveTemplateId] = useState<string>('');
  const [templateScope, setTemplateScope] = useState<'matching' | 'all'>('matching');
  const [templateNotice, setTemplateNotice] = useState('');

  useEffect(() => {
    const c = getEffectiveCommerceConfig(project);
    setSections(c.diySections && c.diySections.length > 0 ? c.diySections : DEFAULT_DIY_SECTIONS);
    setBrandName(project.analysis.brandName);
    setAnnouncementText(project.pages.announcementText || '');
    setHeroHeadline(project.pages.heroHeadline);
    setHeroSubheadline(project.pages.heroSubheadline);
    setHeroCtaText(project.pages.heroCtaText);
    setPrimaryColor(project.analysis.colors.primary);
    setAccentColor(project.analysis.colors.accent);
    setSurfaceColor(project.analysis.colors.surface);
    setFontFamily(c.diyFontFamily || 'IBM Plex Sans Arabic');
    setHeaderStyle(c.diyHeaderStyle || 'light');
    setStylePresetId(c.stylePresetId || 'swift');
    setCardRadius(c.cardRadius || '16px');
  }, [project.id]);

  const handleSaveAndPublish = async () => {
    setSaving(true);
    setSavedMsg('');
    try {
      const [projResp, commResp] = await Promise.all([
        fetch(`/api/projects/${encodeURIComponent(project.id)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            analysis: {
              ...project.analysis,
              brandName: brandName.trim() || project.analysis.brandName,
              colors: {
                ...project.analysis.colors,
                primary: primaryColor,
                accent: accentColor,
                surface: surfaceColor,
              },
            },
            pages: {
              ...project.pages,
              announcementText,
              heroHeadline,
              heroSubheadline,
              heroCtaText,
            },
            status: 'published',
          }),
        }),
        fetch(`/api/projects/${encodeURIComponent(project.id)}/commerce`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            diySections: sections,
            diyFontFamily: fontFamily,
            diyHeaderStyle: headerStyle,
            stylePresetId,
            cardRadius,
          }),
        }),
      ]);
      const commData = await commResp.json();
      const projData = await projResp.json();
      const merged = commData.project || projData.project;
      if (merged) {
        onUpdateProject(merged);
        setSavedMsg(isAr ? 'تم حفظ تصميمك ونشره بنجاح!' : 'Design saved & published!');
        setTimeout(() => setSavedMsg(''), 3000);
      }
    } finally {
      setSaving(false);
    }
  };

  const applyTemplateLook = (tpl: ReadyTemplateIdea) => {
    const preset = getTemplateThemePreset(tpl);
    setPrimaryColor(preset.primary);
    setAccentColor(preset.accent);
    setSurfaceColor(preset.surface);
    setHeaderStyle(preset.headerStyle);
    setFontFamily(preset.fontFamily);
    setCardRadius(preset.cardRadius);
    setHeroLayout(preset.heroLayout);
    setActiveTemplateId(tpl.id);
    setStylePresetId('');
    setTemplateNotice(
      isAr
        ? `تم تطبيق شكل «${tpl.nameAr}» على موقعك — اسم براندك ومنتجاتك وصورك محفوظين زي ما هما!`
        : `Applied "${tpl.nameEn}" visual theme — your brand name, photos & products stay intact.`
    );
  };

  const projectSiteType = project.siteType || project.analysis.siteType || 'ecommerce';
  const filteredTemplates = useMemo(() => {
    if (templateScope === 'all') return READY_TEMPLATES;
    return READY_TEMPLATES.filter((tpl) => tpl.siteType === projectSiteType);
  }, [templateScope, projectSiteType]);

  const isDarkSurface = useMemo(() => {
    const hex = (surfaceColor || '').replace('#', '');
    if (hex.length !== 6) return false;
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return false;
    return 0.299 * r + 0.587 * g + 0.114 * b < 110;
  }, [surfaceColor]);

  const surfaceText = isDarkSurface ? '#F8FAFC' : '#0B1120';
  const surfaceMuted = isDarkSurface ? '#CBD5E1' : '#475569';
  const surfaceCardBg = isDarkSurface ? '#151F33' : '#FFFFFF';
  const surfaceBorder = isDarkSurface ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.1)';

  const headerBg =
    headerStyle === 'dark'
      ? '#0B1120'
      : headerStyle === 'tinted'
        ? primaryColor
        : isDarkSurface
          ? '#0F172A'
          : '#FFFFFF';
  const headerText =
    headerStyle === 'dark' || headerStyle === 'tinted' || isDarkSurface ? '#FFFFFF' : '#0B1120';

  const visibleSections = sections.filter((s) => s.visible);

  return (
    <div className="space-y-5">
      {/* Studio Top Bar */}
      <div className="rounded-2xl bg-[#0B1120] text-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 border border-[#1E293B]">
        <div className="space-y-0.5">
          <p className="text-[11px] font-bold text-[#93C5FD]">
            {isAr ? 'منشئ المواقع الذاتي · ابني موقعك بنفسك' : 'DIY Visual Store Builder'}
          </p>
          <h2 className="text-lg sm:text-xl font-extrabold">
            {isAr
              ? `خصّص ترتيب أقسام وألوان «${brandName || project.analysis.brandName}» مباشرة`
              : `Customize sections & theme for ${brandName || project.analysis.brandName}`}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenDoneForYou(brandName || project.analysis.brandName, project.id)}
            className="px-3.5 py-2 text-xs font-bold rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 inline-flex items-center gap-1.5"
          >
            <UserCheck className="w-3.5 h-3.5" />
            {isAr ? 'كمّلولي الموقع أنتو' : 'Have Us Finish It'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'preview', slug: project.preview.slug })}
            className="px-3.5 py-2 text-xs font-bold rounded-xl bg-white text-[#0B1120] hover:bg-[#EEF2FF] inline-flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            {isAr ? 'فتح الموقع الحي' : 'Open Live Site'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSaveAndPublish()}
            className="px-4 py-2 text-xs font-bold rounded-xl text-white bg-gradient-to-l from-[#2563EB] to-[#6D28D9] hover:opacity-95 inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            {saving
              ? isAr ? 'جاري النشر...' : 'Publishing...'
              : isAr ? 'حفظ ونشر فوري' : 'Save & Publish'}
          </button>
        </div>
      </div>

      {savedMsg && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold inline-flex items-center gap-2">
          <Check className="w-4 h-4" />
          {savedMsg}
        </div>
      )}

      {/* Split Workspace: Controls Rail + Live Canvas */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Controls Sidebar */}
        <div className="xl:col-span-4 bg-white rounded-2xl border border-[#E2E8F0] p-4 space-y-4">
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#F6F7FB] border border-[#E2E8F0]">
            {[
              { id: 'sections' as const, label: isAr ? 'الأقسام' : 'Sections', icon: Layers },
              { id: 'style' as const, label: isAr ? 'الشكل والنص' : 'Style & Copy', icon: Palette },
              { id: 'templates' as const, label: isAr ? 'الثيمات' : 'Themes', icon: LayoutTemplate },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`py-2 px-1.5 rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap transition-all ${
                  tab === id
                    ? 'bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-white shadow-sm'
                    : 'text-[#475569] hover:text-[#0B1120]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>

          {/* Tab 1: Sections Builder */}
          {tab === 'sections' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-[#0B1120]">
                  {isAr ? 'رتّب وأظهر/اخفِ أقسام الصفحة' : 'Reorder & toggle page sections'}
                </p>
                <button
                  type="button"
                  onClick={() => setSections(DEFAULT_DIY_SECTIONS)}
                  className="text-[11px] font-semibold text-[#4F46E5] hover:underline inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  {isAr ? 'إعادة الضبط' : 'Reset'}
                </button>
              </div>
              <div className="space-y-2 max-h-[540px] overflow-y-auto pe-0.5">
                {sections.map((sec, idx) => (
                  <div
                    key={sec.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                      sec.visible
                        ? 'bg-[#F8FAFC] border-[#E2E8F0]'
                        : 'bg-slate-100 border-dashed border-slate-300 opacity-65'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0B1120] truncate">
                        {isAr ? sec.labelAr : sec.labelEn}
                      </p>
                      <p className="text-[10px] text-[#64748B]">
                        {sec.visible
                          ? isAr ? `ترتيب #${idx + 1} · ظاهر` : `Order #${idx + 1} · Visible`
                          : isAr ? 'مخفي' : 'Hidden'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => setSections((prev) => moveSectionOrder(prev, idx, 'up'))}
                        aria-label="Move up"
                        className="p-1.5 rounded-lg bg-white border border-[#CBD5E1] text-[#334155] hover:border-[#4F46E5] disabled:opacity-35"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === sections.length - 1}
                        onClick={() => setSections((prev) => moveSectionOrder(prev, idx, 'down'))}
                        aria-label="Move down"
                        className="p-1.5 rounded-lg bg-white border border-[#CBD5E1] text-[#334155] hover:border-[#4F46E5] disabled:opacity-35"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSections((prev) =>
                            prev.map((s) => (s.id === sec.id ? { ...s, visible: !s.visible } : s))
                          )
                        }
                        aria-label="Toggle visibility"
                        className={`p-1.5 rounded-lg border ${
                          sec.visible
                            ? 'bg-[#EEF2FF] border-[#C7D2FE] text-[#4F46E5]'
                            : 'bg-white border-[#CBD5E1] text-[#64748B]'
                        }`}
                      >
                        {sec.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tab 2: Style & Copy */}
          {tab === 'style' && (
            <div className="space-y-3 max-h-[560px] overflow-y-auto pe-0.5">
              <div className="space-y-1.5 pb-2 border-b border-[#E2E8F0]">
                <p className="text-[11px] font-bold text-[#0B1120]">
                  {isAr ? 'غيّر الروح كلها بضغطة واحدة' : 'One-Click Style Presets'}
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {STYLE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setPrimaryColor(preset.primary);
                        setAccentColor(preset.accent);
                        setSurfaceColor(preset.surface);
                        setFontFamily(preset.fontFamily);
                        setHeaderStyle(preset.headerStyle);
                        setStylePresetId(preset.id);
                        setCardRadius(preset.cardRadius);
                      }}
                      className={`p-2 rounded-xl border text-start transition-all ${
                        stylePresetId === preset.id
                          ? 'border-[#4F46E5] bg-[#EEF2FF]/70'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#4F46E5]/50'
                      }`}
                    >
                      <div className="flex items-center gap-1 mb-1">
                        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: preset.primary }} />
                        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: preset.accent }} />
                      </div>
                      <p className="text-[11px] font-extrabold text-[#0B1120] leading-tight">
                        {isAr ? preset.nameAr : preset.nameEn}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#334155] mb-1">
                  {isAr ? 'اسم البراند' : 'Brand Name'}
                </label>
                <input
                  type="text"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#334155] mb-1">
                  {isAr ? 'شريط الإعلان العلوي' : 'Announcement Bar'}
                </label>
                <input
                  type="text"
                  value={announcementText}
                  onChange={(e) => setAnnouncementText(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#334155] mb-1">
                  {isAr ? 'العنوان الرئيسي (Hero)' : 'Hero Headline'}
                </label>
                <input
                  type="text"
                  dir="auto"
                  value={heroHeadline}
                  onChange={(e) => setHeroHeadline(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#334155] mb-1">
                  {isAr ? 'الوصف الفرعي' : 'Hero Subheadline'}
                </label>
                <textarea
                  rows={2}
                  dir="auto"
                  value={heroSubheadline}
                  onChange={(e) => setHeroSubheadline(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#334155] mb-1">
                  {isAr ? 'نص الزر الأساسي' : 'Primary Button Text'}
                </label>
                <input
                  type="text"
                  value={heroCtaText}
                  onChange={(e) => setHeroCtaText(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                />
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <label className="space-y-1">
                  <span className="text-[10.5px] font-bold text-[#334155] block">
                    {isAr ? 'الأساسي' : 'Primary'}
                  </span>
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="w-full h-9 rounded-lg border border-[#CBD5E1] cursor-pointer"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[10.5px] font-bold text-[#334155] block">
                    {isAr ? 'المساعد' : 'Accent'}
                  </span>
                  <input
                    type="color"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="w-full h-9 rounded-lg border border-[#CBD5E1] cursor-pointer"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[10.5px] font-bold text-[#334155] block">
                    {isAr ? 'الخلفية' : 'Surface'}
                  </span>
                  <input
                    type="color"
                    value={surfaceColor}
                    onChange={(e) => setSurfaceColor(e.target.value)}
                    className="w-full h-9 rounded-lg border border-[#CBD5E1] cursor-pointer"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-[#334155] mb-1">
                    {isAr ? 'الخط العربي' : 'Font'}
                  </label>
                  <select
                    value={fontFamily}
                    onChange={(e) => setFontFamily(e.target.value as 'IBM Plex Sans Arabic' | 'Cairo' | 'Tajawal')}
                    className="w-full px-2.5 py-2 text-xs border border-[#CBD5E1] rounded-lg bg-white"
                  >
                    <option value="IBM Plex Sans Arabic">IBM Plex Arabic</option>
                    <option value="Cairo">Cairo</option>
                    <option value="Tajawal">Tajawal</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#334155] mb-1">
                    {isAr ? 'شكل الهيدر' : 'Header'}
                  </label>
                  <select
                    value={headerStyle}
                    onChange={(e) => setHeaderStyle(e.target.value as DesignHeaderStyle)}
                    className="w-full px-2.5 py-2 text-xs border border-[#CBD5E1] rounded-lg bg-white"
                  >
                    <option value="light">{isAr ? 'فاتح' : 'Light'}</option>
                    <option value="tinted">{isAr ? 'بنفسجي هادئ' : 'Tinted'}</option>
                    <option value="dark">{isAr ? 'داكن فاخر' : 'Dark'}</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Tab 3: Distinct Visual Themes (keeps brand & products intact) */}
          {tab === 'templates' && (
            <div className="space-y-3">
              <div className="p-2.5 rounded-xl bg-[#EEF2FF] border border-[#C7D2FE] text-[11px] text-[#3730A3] leading-relaxed">
                {isAr
                  ? 'القالب بيغيّر شكل الموقع بس (الألوان، الخلفية، الهيدر، الخط، وترتيب الواجهة) — اسم براندك ومنتجاتك وصورك بتفضل زي ما هي.'
                  : 'Switching a theme changes only the visual design (colors, surface, header, font & hero layout) — your brand and products stay intact.'}
              </div>

              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F6F7FB] border border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setTemplateScope('matching')}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition-colors ${
                    templateScope === 'matching'
                      ? 'bg-white text-[#0B1120] shadow-xs'
                      : 'text-[#64748B] hover:text-[#0B1120]'
                  }`}
                >
                  {isAr
                    ? projectSiteType === 'business_website'
                      ? 'المناسبة لموقعك'
                      : 'المناسبة لمتجرك'
                    : 'Best for you'}
                </button>
                <button
                  type="button"
                  onClick={() => setTemplateScope('all')}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition-colors ${
                    templateScope === 'all'
                      ? 'bg-white text-[#0B1120] shadow-xs'
                      : 'text-[#64748B] hover:text-[#0B1120]'
                  }`}
                >
                  {isAr ? `الكل (${READY_TEMPLATES.length})` : `All (${READY_TEMPLATES.length})`}
                </button>
              </div>

              {templateNotice && (
                <p className="px-2.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-800 leading-relaxed">
                  {templateNotice}
                </p>
              )}

              <div className="space-y-2 max-h-[470px] overflow-y-auto pe-0.5">
                {filteredTemplates.map((tpl) => {
                  const preset = getTemplateThemePreset(tpl);
                  const isActive = activeTemplateId === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => applyTemplateLook(tpl)}
                      className={`w-full p-2.5 rounded-xl border flex items-center justify-between gap-2 text-start transition-all ${
                        isActive
                          ? 'border-[#4F46E5] bg-[#EEF2FF]/75 ring-1 ring-[#4F46E5]/25'
                          : 'border-[#E2E8F0] hover:border-[#4F46E5] bg-[#F8FAFC]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-11 h-11 rounded-lg border shrink-0 flex flex-col overflow-hidden"
                          style={{
                            borderColor: 'rgba(15,23,42,0.12)',
                            backgroundColor: preset.surface,
                          }}
                          aria-hidden="true"
                        >
                          <span
                            className="h-3 w-full"
                            style={{
                              backgroundColor:
                                preset.headerStyle === 'dark'
                                  ? '#0B1120'
                                  : preset.headerStyle === 'tinted'
                                    ? preset.primary
                                    : '#FFFFFF',
                            }}
                          />
                          <span className="flex-1 flex items-center justify-center gap-1 px-1">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: preset.primary }} />
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: preset.accent }} />
                          </span>
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#0B1120] truncate flex items-center gap-1.5">
                            {isAr ? tpl.nameAr : tpl.nameEn}
                            {isActive && (
                              <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-[#4F46E5] text-white shrink-0">
                                {isAr ? 'مطبّق' : 'Active'}
                              </span>
                            )}
                          </p>
                          <p className="text-[10.5px] text-[#64748B] truncate">
                            {isAr ? preset.styleLabelAr : preset.styleLabelEn}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {[preset.primary, preset.accent, preset.surface].map((hex, i) => (
                          <span
                            key={`${tpl.id}-${hex}-${i}`}
                            className="w-3.5 h-3.5 rounded-full border border-black/20"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Live Visual Preview Canvas */}
        <div className="xl:col-span-8 space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-[#334155]">
              {isAr
                ? `معاينة حية (${visibleSections.length} أقسام ظاهرة)`
                : `Live Canvas (${visibleSections.length} visible sections)`}
            </span>
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white border border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setViewport('desktop')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 ${
                  viewport === 'desktop' ? 'bg-[#0B1120] text-white' : 'text-[#64748B]'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                {isAr ? 'كمبيوتر' : 'Desktop'}
              </button>
              <button
                type="button"
                onClick={() => setViewport('mobile')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 ${
                  viewport === 'mobile' ? 'bg-[#0B1120] text-white' : 'text-[#64748B]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                {isAr ? 'موبايل' : 'Mobile'}
              </button>
            </div>
          </div>

          <div
            className={`mx-auto rounded-2xl border border-[#CBD5E1] shadow-xl overflow-hidden transition-all ${
              viewport === 'mobile' ? 'max-w-[390px]' : 'w-full'
            }`}
            style={{ backgroundColor: surfaceColor, fontFamily: `"${fontFamily}", sans-serif` }}
          >
            {/* Browser chrome */}
            <div className="h-8 bg-[#0B1120] px-3 flex items-center justify-between text-[10px] text-[#94A3B8]">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              </div>
              <span dir="ltr" className="truncate">{project.preview.slug}.swiftstore.site</span>
              <span />
            </div>

            {announcementText && (
              <div
                dir="auto"
                className="text-center text-[11px] font-bold py-1.5 px-3 text-white"
                style={{ background: `linear-gradient(270deg, ${primaryColor}, ${accentColor})` }}
              >
                {announcementText}
              </div>
            )}

            {/* Live Header */}
            <div
              className="px-5 py-3 flex items-center justify-between border-b border-black/10"
              style={{ backgroundColor: headerBg, color: headerText }}
            >
              <span className="font-extrabold text-sm">{brandName || project.analysis.brandName}</span>
              <div className="hidden sm:flex items-center gap-4 text-[11px] font-semibold opacity-80">
                <span>{isAr ? 'الرئيسية' : 'Home'}</span>
                <span>{isAr ? 'المتجر' : 'Shop'}</span>
                <span>{isAr ? 'تتبع طلبك' : 'Track'}</span>
              </div>
              <span
                className="px-3 py-1 rounded-lg text-[10px] font-bold text-white"
                style={{ backgroundColor: primaryColor }}
              >
                {isAr ? 'السلة (0)' : 'Bag (0)'}
              </span>
            </div>

            {/* Rendered Ordered Sections */}
            <div className="divide-y divide-black/5">
              {visibleSections.map((sec) => {
                if (sec.type === 'hero') {
                  if (heroLayout === 'centered') {
                    return (
                      <div key={sec.id} className="p-6 text-center space-y-4">
                        <div className="max-w-lg mx-auto space-y-2.5">
                          <h3 dir="auto" className="text-2xl font-extrabold leading-snug" style={{ color: surfaceText }}>
                            {heroHeadline}
                          </h3>
                          <p dir="auto" className="text-xs leading-relaxed" style={{ color: surfaceMuted }}>
                            {heroSubheadline}
                          </p>
                          <span
                            className="inline-block px-5 py-2.5 text-xs font-bold text-white"
                            style={{
                              background: `linear-gradient(270deg, ${primaryColor}, ${accentColor})`,
                              borderRadius: cardRadius,
                            }}
                          >
                            {heroCtaText}
                          </span>
                        </div>
                        <div className="max-w-xl mx-auto">
                          <SafeImage
                            src={project.pages.heroImage}
                            alt={brandName}
                            className="w-full h-52 object-cover border"
                            style={{ borderRadius: cardRadius, borderColor: surfaceBorder }}
                          />
                        </div>
                      </div>
                    );
                  }

                  if (heroLayout === 'banner') {
                    return (
                      <div
                        key={sec.id}
                        className="relative overflow-hidden min-h-[250px] flex items-end p-6"
                        style={{ backgroundColor: primaryColor }}
                      >
                        <SafeImage
                          src={project.pages.heroImage}
                          alt={brandName}
                          className="absolute inset-0 w-full h-full object-cover opacity-35"
                        />
                        <div
                          className="absolute inset-0"
                          style={{
                            background: `linear-gradient(to top, ${primaryColor}ee, ${primaryColor}66 55%, transparent)`,
                          }}
                        />
                        <div className="relative z-10 max-w-lg space-y-2.5 text-white">
                          <h3 dir="auto" className="text-2xl font-extrabold leading-snug">
                            {heroHeadline}
                          </h3>
                          <p dir="auto" className="text-xs text-white/90 leading-relaxed">
                            {heroSubheadline}
                          </p>
                          <span
                            className="inline-block px-5 py-2 text-xs font-bold"
                            style={{
                              backgroundColor: '#FFFFFF',
                              color: '#0B1120',
                              borderRadius: cardRadius,
                            }}
                          >
                            {heroCtaText}
                          </span>
                        </div>
                      </div>
                    );
                  }

                  if (heroLayout === 'gallery') {
                    return (
                      <div key={sec.id} className="p-6 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                        <div className="md:col-span-6 space-y-2.5">
                          <h3 dir="auto" className="text-xl font-extrabold leading-snug" style={{ color: surfaceText }}>
                            {heroHeadline}
                          </h3>
                          <p dir="auto" className="text-xs leading-relaxed" style={{ color: surfaceMuted }}>
                            {heroSubheadline}
                          </p>
                          <span
                            className="inline-block px-4 py-2 text-xs font-bold text-white"
                            style={{
                              background: `linear-gradient(270deg, ${primaryColor}, ${accentColor})`,
                              borderRadius: cardRadius,
                            }}
                          >
                            {heroCtaText}
                          </span>
                        </div>
                        <div className="md:col-span-6 grid grid-cols-2 gap-2.5">
                          <SafeImage
                            src={project.pages.heroImage}
                            alt={brandName}
                            className="w-full h-40 object-cover border col-span-2"
                            style={{ borderRadius: cardRadius, borderColor: surfaceBorder }}
                          />
                          {project.products.slice(0, 2).map((p) => (
                            <SafeImage
                              key={p.id}
                              src={p.images[0] || project.pages.heroImage}
                              alt={p.name}
                              className="w-full h-24 object-cover border"
                              style={{ borderRadius: cardRadius, borderColor: surfaceBorder }}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={sec.id} className="p-6 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                      <div className="md:col-span-7 space-y-2.5">
                        <h3 dir="auto" className="text-xl font-extrabold leading-snug" style={{ color: surfaceText }}>
                          {heroHeadline}
                        </h3>
                        <p dir="auto" className="text-xs leading-relaxed" style={{ color: surfaceMuted }}>
                          {heroSubheadline}
                        </p>
                        <span
                          className="inline-block px-4 py-2 text-xs font-bold text-white"
                          style={{
                            background: `linear-gradient(270deg, ${primaryColor}, ${accentColor})`,
                            borderRadius: cardRadius,
                          }}
                        >
                          {heroCtaText}
                        </span>
                      </div>
                      <div className="md:col-span-5">
                        <SafeImage
                          src={project.pages.heroImage}
                          alt={brandName}
                          className="w-full aspect-[4/3] object-cover border"
                          style={{ borderRadius: cardRadius, borderColor: surfaceBorder }}
                        />
                      </div>
                    </div>
                  );
                }

                if (sec.type === 'trust_bar') {
                  return (
                    <div
                      key={sec.id}
                      className="px-6 py-3 flex flex-wrap justify-around gap-3 text-[11px] font-bold"
                      style={{
                        backgroundColor: isDarkSurface ? '#0F172A' : 'rgba(255,255,255,0.85)',
                        color: surfaceText,
                      }}
                    >
                      <span className="inline-flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> {isAr ? 'معاينة قبل الاستلام' : 'Inspect on delivery'}</span>
                      <span className="inline-flex items-center gap-1"><Gift className="w-3.5 h-3.5" style={{ color: accentColor }} /> {isAr ? 'هدية مجانية مع الطلب' : 'Free gift unlock'}</span>
                      <span className="inline-flex items-center gap-1"><Check className="w-3.5 h-3.5" style={{ color: primaryColor }} /> {isAr ? 'شحن لجميع المحافظات' : 'Nationwide delivery'}</span>
                    </div>
                  );
                }

                if (sec.type === 'products') {
                  return (
                    <div key={sec.id} className="p-6 space-y-3">
                      <p className="text-sm font-extrabold" style={{ color: surfaceText }}>
                        {isAr ? 'المنتجات المميزة' : 'Featured Products'}
                      </p>
                      <div className={`grid gap-3 ${viewport === 'mobile' ? 'grid-cols-2' : 'grid-cols-3'}`}>
                        {project.products.slice(0, 3).map((p) => (
                          <div
                            key={p.id}
                            className="border overflow-hidden"
                            style={{
                              backgroundColor: surfaceCardBg,
                              borderColor: surfaceBorder,
                              borderRadius: cardRadius,
                            }}
                          >
                            <SafeImage src={p.images[0] || project.pages.heroImage} alt={p.name} className="w-full h-24 object-cover" />
                            <div className="p-2.5 space-y-1">
                              <p dir="auto" className="text-[11px] font-bold truncate" style={{ color: surfaceText }}>{p.name}</p>
                              <p className="text-[11px] font-extrabold" style={{ color: primaryColor }}>
                                {formatCurrencyPriceLocalized(p.price, project.currency, isAr)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }

                if (sec.type === 'finder_quiz') {
                  return (
                    <div key={sec.id} className="p-5 bg-[#EEF2FF]/70 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <HelpCircle className="w-5 h-5 text-[#4F46E5]" />
                        <div>
                          <p className="text-xs font-bold text-[#0B1120]">
                            {isAr ? 'اختبار سريع: إيه أنسب منتج ليك؟' : 'Quick Product Finder Quiz'}
                          </p>
                          <p className="text-[10.5px] text-[#475569]">
                            {isAr ? 'سؤالين بس ونرشّحلك أفضل قطعة' : '2 quick taps to find your best match'}
                          </p>
                        </div>
                      </div>
                      <span className="px-3 py-1.5 rounded-lg bg-[#4F46E5] text-white text-[10.5px] font-bold">
                        {isAr ? 'ابدأ الاختبار' : 'Start Quiz'}
                      </span>
                    </div>
                  );
                }

                if (sec.type === 'byob_box') {
                  return (
                    <div key={sec.id} className="p-5 bg-[#F5F3FF] flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold text-[#4C1D95]">
                          {isAr ? 'اصنع بوكسك بنفسك — خصم حتى 20%' : 'Build Your Own Box — Save 20%'}
                        </p>
                        <p className="text-[10.5px] text-[#6D28D9]">
                          {isAr ? 'اختار 3 قطع على ذوقك في بوكس واحد' : 'Pick any 3 products for an instant bundle'}
                        </p>
                      </div>
                      <span className="px-3 py-1.5 rounded-lg bg-[#6D28D9] text-white text-[10.5px] font-bold">
                        {isAr ? 'ابدأ البوكس' : 'Build Box'}
                      </span>
                    </div>
                  );
                }

                if (sec.type === 'outfit_builder') {
                  return (
                    <div key={sec.id} className="p-5 bg-[#0B1120] text-white flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold">{isAr ? 'نسّق اللوك الكامل بضغطة واحدة' : 'Complete the Look'}</p>
                        <p className="text-[10.5px] text-[#93C5FD]">{isAr ? 'خصم تلقائي عند إضافة المجموعة كاملة' : 'Automatic bundle discount'}</p>
                      </div>
                      <span className="px-3 py-1.5 rounded-lg bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-[10.5px] font-bold">
                        {isAr ? 'أضف اللوك كامل' : 'Add Full Look'}
                      </span>
                    </div>
                  );
                }

                if (sec.type === 'gift_cards') {
                  return (
                    <div key={sec.id} className="p-5 bg-white flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold text-[#0B1120]">{isAr ? 'كروت الهدايا الرقمية الفورية' : 'Instant Digital Gift Cards'}</p>
                        <p className="text-[10.5px] text-[#64748B]">{isAr ? 'رصيد 250 / 500 / 1000 ج.م بكود فوري' : 'Ready-to-gift store credit codes'}</p>
                      </div>
                      <span className="px-3 py-1.5 rounded-lg border border-[#4F46E5] text-[#4F46E5] text-[10.5px] font-bold">
                        {isAr ? 'اشترِ كارت هدية' : 'Send Gift Card'}
                      </span>
                    </div>
                  );
                }

                if (sec.type === 'story') {
                  return (
                    <div key={sec.id} className="p-5 bg-white/60 space-y-1">
                      <p className="text-xs font-bold text-[#0B1120]">{isAr ? 'حكاية البراند' : 'Our Story'}</p>
                      <p dir="auto" className="text-[11px] text-[#475569] line-clamp-2">{project.pages.aboutStory}</p>
                    </div>
                  );
                }

                return (
                  <div key={sec.id} className="p-5 bg-white flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-amber-500">
                      <Star className="w-4 h-4 fill-amber-500" />
                      <span className="text-xs font-bold text-[#0B1120]">
                        {isAr ? 'آراء العملاء والتقييمات' : 'Customer Reviews'}
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-[#64748B]">
                      {cfg.reviews?.length || 0} {isAr ? 'تقييم' : 'reviews'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
