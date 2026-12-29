import { useEffect, useState } from 'react';
import { ExternalLink, RefreshCw, Save } from 'lucide-react';
import type { AppLanguage, AppRoute, StoreProject, TemplateId } from '../types/store';
import { TEMPLATE_META, resolveProjectSiteType } from '../utils/storeLogic';
import { TEMPLATE_META_AR, formatCurrencyPriceLocalized } from '../utils/arabicLocale';
import { SafeImage } from './SafeImage';

interface WebsiteBuilderProps {
  lang?: AppLanguage;
  project: StoreProject;
  onUpdateProject: (updated: StoreProject) => void;
  onNavigate: (route: AppRoute) => void;
}

const COLOR_LABELS_AR: Record<'primary' | 'accent' | 'surface' | 'text', string> = {
  primary: 'اللون الأساسي',
  accent: 'لون التمييز',
  surface: 'لون الخلفية',
  text: 'لون النصوص',
};

export function WebsiteBuilder({
  lang = 'ar',
  project,
  onUpdateProject,
  onNavigate,
}: WebsiteBuilderProps) {
  const isAr = lang === 'ar';
  const [draft, setDraft] = useState<StoreProject>(project);
  const [activeSection, setActiveSection] = useState<'design' | 'content' | 'seo'>('design');
  const [saving, setSaving] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setDraft(project);
    setFeedback('');
    setError('');
  }, [project.id]);

  const isWebsite = resolveProjectSiteType(draft) === 'business_website';
  const isSiteAr = draft.language === 'ar' || isAr;

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setFeedback('');
    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          templateId: draft.templateId,
          analysis: draft.analysis,
          pages: draft.pages,
          seo: draft.seo,
          preview: draft.preview,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || (isAr ? 'ما قدرناش نحفظ إعدادات الموقع.' : 'Could not save website settings.'));
        return;
      }
      onUpdateProject(data.project);
      setDraft(data.project);
      setFeedback(isAr ? 'تم تحديث الموقع وحفظ التعديلات بنجاح.' : 'Storefront updated and saved.');
    } catch {
      setError(isAr ? 'مشكلة في الشبكة وقت الحفظ.' : 'Network error while saving website.');
    } finally {
      setSaving(false);
    }
  };

  const handleRegenerateCopy = async () => {
    setRegenerating(true);
    setError('');
    setFeedback('');
    try {
      const res = await fetch('/api/ai/generate-website', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: project.id,
          brandName: draft.analysis.brandName,
          category: draft.analysis.businessCategory,
          description: draft.analysis.description,
          tone: draft.analysis.brandTone,
          location: draft.pages.location,
          language: draft.language,
          products: draft.products,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || (isAr ? 'فشل تحديث النصوص بالذكاء الاصطناعي.' : 'AI generation failed.'));
        return;
      }
      setDraft((prev) => ({
        ...prev,
        pages: {
          ...prev.pages,
          heroHeadline: data.content.heroHeadline,
          heroSubheadline: data.content.heroSubheadline,
          heroCtaText: data.content.heroCtaText,
          announcementText: data.content.announcementText,
          aboutTitle: data.content.aboutTitle,
          aboutStory: data.content.aboutStory,
          faq: data.content.faq.length > 0 ? data.content.faq : prev.pages.faq,
        },
        seo: data.content.seo,
      }));
      setFeedback(
        isAr
          ? 'كتبنا نصوص وإعدادات SEO جديدة. دوس «حفظ التعديلات» عشان تتثبت.'
          : 'Generated fresh page copy and SEO metadata. Click Save to apply.'
      );
    } catch {
      setError(isAr ? 'مشكلة في الشبكة أثناء توليد المحتوى.' : 'Network error while generating content.');
    } finally {
      setRegenerating(false);
    }
  };

  const tabLabels: Record<'design' | 'content' | 'seo', string> = isAr
    ? { design: 'التصميم', content: 'المحتوى', seo: 'SEO واللينك' }
    : { design: 'Design', content: 'Content', seo: 'SEO & Link' };

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#64748B]">
            <span dir="ltr" className="font-mono inline-block">/preview/{draft.preview.slug}</span> ·{' '}
            {(isAr && TEMPLATE_META_AR[draft.templateId]?.name) || TEMPLATE_META[draft.templateId].name}
          </p>
          <h2 className="text-2xl font-bold text-[#0B1120] mt-1">
            {isAr ? 'محرر الموقع' : 'Website Builder'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={regenerating}
            onClick={handleRegenerateCopy}
            className="px-4 py-2 text-sm font-medium text-[#0B1120] bg-white border border-[#CBD5E1] hover:bg-[#F6F7FB] disabled:opacity-60 rounded-lg inline-flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${regenerating ? 'animate-spin' : ''}`} />
            {isAr
              ? regenerating
                ? 'جاري الكتابة...'
                : 'إعادة كتابة النصوص'
              : regenerating
                ? 'Generating...'
                : 'Regenerate Copy'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="px-4 py-2 text-sm font-semibold text-white bg-[#0B1120] hover:bg-[#4F46E5] disabled:opacity-60 rounded-lg inline-flex items-center gap-2 transition-colors"
          >
            <Save className="w-4 h-4" />
            {isAr ? (saving ? 'جاري الحفظ...' : 'حفظ التعديلات') : saving ? 'Saving...' : 'Save Changes'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'preview', slug: draft.preview.slug })}
            className="px-4 py-2 text-sm font-semibold text-[#4F46E5] bg-[#EEF2FF] border border-[#CBD5E1] hover:bg-[#E0E7FF] rounded-lg inline-flex items-center gap-1.5"
          >
            <ExternalLink className="w-4 h-4" />
            {isAr ? 'افتح المعاينة الكاملة' : 'Open Full Preview'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>
      )}
      {feedback && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">{feedback}</div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Editor Panel */}
        <div className="xl:col-span-5 bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
          <div className="flex border-b border-[#E2E8F0] p-1.5 gap-1 bg-[#F6F7FB]" role="tablist">
            {(['design', 'content', 'seo'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={activeSection === tab}
                onClick={() => setActiveSection(tab)}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors ${
                  activeSection === tab
                    ? 'bg-white text-[#0B1120] shadow-xs border border-[#E2E8F0]'
                    : 'text-[#64748B] hover:text-[#0B1120]'
                }`}
              >
                {tabLabels[tab]}
              </button>
            ))}
          </div>

          <div className="p-5 space-y-5 max-h-[680px] overflow-y-auto">
            {activeSection === 'design' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-[#0B1120] mb-2">
                    {isAr ? 'قالب التصميم' : 'Store Template'}
                  </label>
                  <div className="space-y-2">
                    {(Object.keys(TEMPLATE_META) as TemplateId[]).map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setDraft({ ...draft, templateId: id })}
                        className={`w-full text-start px-3.5 py-2.5 rounded-lg border text-xs transition-colors ${
                          draft.templateId === id
                            ? 'border-[#4F46E5] bg-[#F4F5FF] text-[#0B1120] font-semibold'
                            : 'border-[#E2E8F0] hover:border-[#4F46E5]/40 text-[#334155]'
                        }`}
                      >
                        <p>{(isAr && TEMPLATE_META_AR[id]?.name) || TEMPLATE_META[id].name}</p>
                        <p className="text-[11px] font-normal text-[#64748B] mt-0.5">
                          {(isAr && TEMPLATE_META_AR[id]?.idealFor) || TEMPLATE_META[id].idealFor}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3 pt-4 border-t border-[#E2E8F0]">
                  <p className="text-xs font-semibold text-[#0B1120]">
                    {isAr ? 'ألوان الموقع' : 'Theme Colors'}
                  </p>
                  {(['primary', 'accent', 'surface', 'text'] as const).map((key) => (
                    <div key={key} className="flex items-center justify-between">
                      <label htmlFor={`wb-color-${key}`} className="text-xs text-[#334155]">
                        {isAr ? COLOR_LABELS_AR[key] : key}
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          id={`wb-color-${key}`}
                          type="color"
                          value={draft.analysis.colors[key]}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              analysis: {
                                ...draft.analysis,
                                colors: { ...draft.analysis.colors, [key]: e.target.value },
                              },
                            })
                          }
                          className="w-7 h-7 rounded border border-[#E2E8F0] cursor-pointer"
                        />
                        <span dir="ltr" className="font-mono text-xs text-[#64748B] w-16">
                          {draft.analysis.colors[key]}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {activeSection === 'content' && (
              <div className="space-y-4">
                <div>
                  <label htmlFor="wb-ann" className="block text-xs font-medium text-[#334155] mb-1">
                    {isAr ? 'الشريط العلوي (اختياري)' : 'Announcement Bar'}
                  </label>
                  <input
                    id="wb-ann"
                    type="text"
                    value={draft.pages.announcementText}
                    onChange={(e) => setDraft({ ...draft, pages: { ...draft.pages, announcementText: e.target.value } })}
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="wb-hero" className="block text-xs font-medium text-[#334155] mb-1">
                    {isAr ? 'العنوان الرئيسي' : 'Hero Headline'}
                  </label>
                  <input
                    id="wb-hero"
                    type="text"
                    value={draft.pages.heroHeadline}
                    onChange={(e) => setDraft({ ...draft, pages: { ...draft.pages, heroHeadline: e.target.value } })}
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="wb-sub" className="block text-xs font-medium text-[#334155] mb-1">
                    {isAr ? 'النص التعريفي تحت العنوان' : 'Hero Subheadline'}
                  </label>
                  <textarea
                    id="wb-sub"
                    rows={2}
                    value={draft.pages.heroSubheadline}
                    onChange={(e) => setDraft({ ...draft, pages: { ...draft.pages, heroSubheadline: e.target.value } })}
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg resize-none"
                  />
                </div>
                <div>
                  <label htmlFor="wb-cta" className="block text-xs font-medium text-[#334155] mb-1">
                    {isAr ? 'نص الزرار الرئيسي' : 'Hero Button Label'}
                  </label>
                  <input
                    id="wb-cta"
                    type="text"
                    value={draft.pages.heroCtaText}
                    onChange={(e) => setDraft({ ...draft, pages: { ...draft.pages, heroCtaText: e.target.value } })}
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="wb-about-t" className="block text-xs font-medium text-[#334155] mb-1">
                    {isAr ? 'عنوان قسم «من نحن»' : 'About Us Heading'}
                  </label>
                  <input
                    id="wb-about-t"
                    type="text"
                    value={draft.pages.aboutTitle}
                    onChange={(e) => setDraft({ ...draft, pages: { ...draft.pages, aboutTitle: e.target.value } })}
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="wb-about-s" className="block text-xs font-medium text-[#334155] mb-1">
                    {isAr ? 'قصة البراند' : 'About Us Story'}
                  </label>
                  <textarea
                    id="wb-about-s"
                    rows={3}
                    value={draft.pages.aboutStory}
                    onChange={(e) => setDraft({ ...draft, pages: { ...draft.pages, aboutStory: e.target.value } })}
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg resize-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="wb-wa" className="block text-xs font-medium text-[#334155] mb-1">
                      {isAr ? 'واتساب' : 'WhatsApp'}
                    </label>
                    <input
                      id="wb-wa"
                      type="text"
                      dir="ltr"
                      value={draft.pages.whatsappNumber}
                      onChange={(e) => setDraft({ ...draft, pages: { ...draft.pages, whatsappNumber: e.target.value } })}
                      className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg text-start"
                    />
                  </div>
                  <div>
                    <label htmlFor="wb-ig" className="block text-xs font-medium text-[#334155] mb-1">
                      {isAr ? 'حساب إنستجرام' : 'Instagram Handle'}
                    </label>
                    <input
                      id="wb-ig"
                      type="text"
                      dir="ltr"
                      value={draft.pages.instagramHandle}
                      onChange={(e) => setDraft({ ...draft, pages: { ...draft.pages, instagramHandle: e.target.value } })}
                      className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg text-start"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'seo' && (
              <div className="space-y-4">
                <div>
                  <label htmlFor="wb-slug" className="block text-xs font-medium text-[#334155] mb-1">
                    {isAr ? 'رابط المعاينة' : 'Preview Link Slug'}
                  </label>
                  <div dir="ltr" className="flex items-center border border-[#CBD5E1] rounded-lg overflow-hidden">
                    <span className="px-2.5 py-2 text-xs bg-[#F6F7FB] text-[#64748B] border-r border-[#E2E8F0] font-mono">
                      /preview/
                    </span>
                    <input
                      id="wb-slug"
                      type="text"
                      value={draft.preview.slug}
                      onChange={(e) =>
                        setDraft({ ...draft, preview: { ...draft.preview, slug: e.target.value } })
                      }
                      className="flex-1 min-w-0 px-2.5 py-2 text-xs font-mono focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="wb-seo-t" className="block text-xs font-medium text-[#334155] mb-1">
                    {isAr ? 'عنوان SEO في جوجل' : 'SEO Title'}
                  </label>
                  <input
                    id="wb-seo-t"
                    type="text"
                    value={draft.seo.title}
                    onChange={(e) => setDraft({ ...draft, seo: { ...draft.seo, title: e.target.value } })}
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="wb-seo-d" className="block text-xs font-medium text-[#334155] mb-1">
                    {isAr ? 'الوصف في نتائج البحث (Meta Description)' : 'Meta Description'}
                  </label>
                  <textarea
                    id="wb-seo-d"
                    rows={3}
                    value={draft.seo.metaDescription}
                    onChange={(e) => setDraft({ ...draft, seo: { ...draft.seo, metaDescription: e.target.value } })}
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg resize-none"
                  />
                </div>
                <div>
                  <label htmlFor="wb-seo-kw" className="block text-xs font-medium text-[#334155] mb-1">
                    {isAr ? 'الكلمات المفتاحية (مفصولة بفاصلة)' : 'Keywords (comma-separated)'}
                  </label>
                  <input
                    id="wb-seo-kw"
                    type="text"
                    value={draft.seo.keywords.join(', ')}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        seo: {
                          ...draft.seo,
                          keywords: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                        },
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Live Mini Storefront Preview */}
        <div className="xl:col-span-7 border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-xs bg-white">
          <div className="px-4 py-2.5 bg-[#F6F7FB] border-b border-[#E2E8F0] flex items-center justify-between text-xs text-[#64748B]">
            <span dir="ltr" className="font-mono truncate inline-block">
              preview.swiftmynd.com/{draft.preview.slug}
            </span>
            <span>{isAr ? 'معاينة فورية للمحرر' : 'Live editor preview'}</span>
          </div>

          <div
            dir={isSiteAr ? 'rtl' : 'ltr'}
            style={{
              backgroundColor: draft.analysis.colors.surface,
              color: draft.analysis.colors.text,
              fontFamily: isSiteAr ? '"IBM Plex Sans Arabic", "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif' : undefined,
            }}
            className="min-h-[540px]"
          >
            {draft.pages.announcementText && (
              <div
                style={{ backgroundColor: draft.analysis.colors.primary }}
                className="text-white text-[11px] text-center py-2 px-4"
              >
                {draft.pages.announcementText}
              </div>
            )}
            <div className="px-6 py-4 border-b border-black/10 flex items-center justify-between">
              <span className={`text-sm font-bold ${isSiteAr ? '' : 'tracking-wider uppercase'}`}>
                {draft.analysis.logoText}
              </span>
              <div className="flex items-center gap-4 text-xs opacity-75">
                <span>{isSiteAr ? 'الرئيسية' : 'Home'}</span>
                <span>{isSiteAr ? (isWebsite ? 'الخدمات' : 'المتجر') : isWebsite ? 'Services' : 'Shop'}</span>
                <span>{isSiteAr ? 'من نحن' : 'About'}</span>
                <span>{isSiteAr ? 'تواصل' : 'Contact'}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 items-center">
              <div className="space-y-3">
                <h3
                  className={`text-2xl font-bold leading-tight ${
                    isSiteAr
                      ? 'font-sans'
                      : draft.analysis.typography === 'luxury_serif'
                        ? 'font-serif'
                        : 'font-display'
                  }`}
                >
                  {draft.pages.heroHeadline}
                </h3>
                <p className="text-xs opacity-75 leading-relaxed">{draft.pages.heroSubheadline}</p>
                <span
                  style={{ backgroundColor: draft.analysis.colors.primary }}
                  className="inline-block px-4 py-2 text-xs font-semibold text-white rounded-md"
                >
                  {draft.pages.heroCtaText}
                </span>
              </div>
              <div className="aspect-[4/3] rounded-lg overflow-hidden bg-slate-100">
                <SafeImage
                  src={draft.pages.heroImage}
                  alt={draft.analysis.brandName}
                  className="w-full h-full object-cover"
                  fallbackTitle={draft.analysis.brandName}
                />
              </div>
            </div>

            <div className="px-6 pb-6">
              <p className="text-xs font-semibold mb-3 opacity-80">
                {isSiteAr ? (isWebsite ? 'أبرز الأعمال والخدمات' : 'المنتجات المميزة') : 'Featured Products'}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {draft.products.slice(0, 3).map((p) => (
                  <div key={p.id} className="space-y-1.5">
                    <div className="aspect-[4/3] rounded-md overflow-hidden bg-slate-100">
                      <SafeImage
                        src={p.images[0]}
                        alt={p.name}
                        className="w-full h-full object-cover"
                        fallbackTitle={p.name}
                      />
                    </div>
                    <p className="text-xs font-semibold truncate">{p.name}</p>
                    {!isWebsite && (
                      <p className="text-[11px] font-mono tabular-nums opacity-75">
                        {formatCurrencyPriceLocalized(p.price, p.currency, isSiteAr)}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
