import { useEffect, useState } from 'react';
import { ArrowRight, RefreshCw, Save } from 'lucide-react';
import type { AppLanguage, AppRoute, BrandAnalysis, StoreProject, TemplateId } from '../types/store';
import { TEMPLATE_META } from '../utils/storeLogic';
import { TEMPLATE_META_AR } from '../utils/arabicLocale';

interface BrandAnalysisPanelProps {
  lang?: AppLanguage;
  project: StoreProject;
  onUpdateProject: (updated: StoreProject) => void;
  onNavigate: (route: AppRoute) => void;
}

const COLOR_LABELS_AR: Record<'primary' | 'secondary' | 'accent' | 'surface' | 'text', string> = {
  primary: 'اللون الأساسي',
  secondary: 'اللون الثانوي',
  accent: 'لون التمييز',
  surface: 'لون الخلفية',
  text: 'لون النصوص',
};

export function BrandAnalysisPanel({
  lang = 'ar',
  project,
  onUpdateProject,
  onNavigate,
}: BrandAnalysisPanelProps) {
  const isAr = lang === 'ar';
  const [draft, setDraft] = useState<BrandAnalysis>(project.analysis);
  const [categoriesText, setCategoriesText] = useState(project.analysis.productCategories.join(', '));
  const [saving, setSaving] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setDraft(project.analysis);
    setCategoriesText(project.analysis.productCategories.join(', '));
    setFeedback('');
    setError('');
  }, [project.id, project.analysis]);

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setFeedback('');
    const categories = categoriesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const updatedAnalysis: BrandAnalysis = {
      ...draft,
      productCategories: categories.length > 0 ? categories : [isAr ? 'مميز' : 'Featured'],
    };
    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          analysis: updatedAnalysis,
          templateId: updatedAnalysis.recommendedTemplate,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || (isAr ? 'ما قدرناش نحفظ تحليل البراند.' : 'Could not save brand analysis.'));
        return;
      }
      onUpdateProject(data.project);
      setFeedback(isAr ? 'تم حفظ تحليل البراند بنجاح.' : 'Brand analysis saved.');
    } catch {
      setError(isAr ? 'مشكلة في الشبكة وقت الحفظ.' : 'Network error while saving brand analysis.');
    } finally {
      setSaving(false);
    }
  };

  const handleRegenerate = async () => {
    setRegenerating(true);
    setError('');
    setFeedback('');
    try {
      const res = await fetch('/api/ai/analyze-brand', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brandName: draft.brandName,
          businessCategory: draft.businessCategory,
          description: draft.description,
          handle: project.pages.instagramHandle,
          platform: project.platform,
          country: project.country,
          language: project.language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || (isAr ? 'فشل تحديث التحليل بالذكاء الاصطناعي.' : 'AI analysis failed.'));
        return;
      }
      setDraft({ ...data.analysis, logoUrl: draft.logoUrl });
      setCategoriesText(data.analysis.productCategories.join(', '));
      setFeedback(
        isAr
          ? 'اتعمل تحليل جديد بالذكاء الاصطناعي. دوس «حفظ التعديلات» عشان يتثبت.'
          : 'Updated with fresh Gemini AI analysis. Click Save Changes to persist.'
      );
    } catch {
      setError(isAr ? 'مشكلة في الشبكة أثناء التواصل مع الذكاء الاصطناعي.' : 'Network error contacting AI engine.');
    } finally {
      setRegenerating(false);
    }
  };

  const sourceLabel = isAr
    ? draft.sourceMode === 'ai_live'
      ? 'الذكاء الاصطناعي'
      : draft.sourceMode === 'public_import'
        ? 'استيراد من السوشيال'
        : draft.sourceMode === 'manual'
          ? 'إدخال يدوي'
          : 'نموذج تجريبي'
    : draft.sourceMode === 'ai_live'
      ? 'Gemini AI'
      : draft.sourceMode === 'public_import'
        ? 'Public Social Import'
        : draft.sourceMode === 'manual'
          ? 'Manual Entry'
          : 'Sample Showcase';

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#64748B]">
            {isAr ? `المصدر: ${sourceLabel} · آخر تحديث ` : `Source: ${sourceLabel} · Last updated `}
            {new Date(draft.analyzedAt).toLocaleDateString(isAr ? 'ar-EG' : 'en-US')}
          </p>
          <h2 className="text-2xl font-bold text-[#0B1120] mt-1">
            {isAr ? 'تحليل البراند والهوية' : 'Brand Analysis'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={regenerating}
            onClick={handleRegenerate}
            className="px-4 py-2 text-sm font-medium text-[#0B1120] bg-white border border-[#CBD5E1] hover:bg-[#F6F7FB] disabled:opacity-60 rounded-lg inline-flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${regenerating ? 'animate-spin' : ''}`} />
            {isAr
              ? regenerating
                ? 'جاري التحليل...'
                : 'إعادة التحليل بالذكاء الاصطناعي'
              : regenerating
                ? 'Analyzing...'
                : 'Regenerate with AI'}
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
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>
      )}
      {feedback && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">{feedback}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ba-name" className="block text-xs font-medium text-[#334155] mb-1">
                {isAr ? 'اسم البراند' : 'Brand Name'}
              </label>
              <input
                id="ba-name"
                type="text"
                value={draft.brandName}
                onChange={(e) => setDraft({ ...draft, brandName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
              />
            </div>
            <div>
              <label htmlFor="ba-category" className="block text-xs font-medium text-[#334155] mb-1">
                {isAr ? 'مجال الشغل' : 'Business Category'}
              </label>
              <input
                id="ba-category"
                type="text"
                value={draft.businessCategory}
                onChange={(e) => setDraft({ ...draft, businessCategory: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ba-description" className="block text-xs font-medium text-[#334155] mb-1">
              {isAr ? 'وصف البراند' : 'Brand Description'}
            </label>
            <textarea
              id="ba-description"
              rows={3}
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4F46E5] resize-none"
            />
          </div>

          <div>
            <label htmlFor="ba-visual" className="block text-xs font-medium text-[#334155] mb-1">
              {isAr ? 'اتجاه الهوية البصرية' : 'Visual Identity Direction'}
            </label>
            <textarea
              id="ba-visual"
              rows={2}
              value={draft.visualIdentity}
              onChange={(e) => setDraft({ ...draft, visualIdentity: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4F46E5] resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ba-audience" className="block text-xs font-medium text-[#334155] mb-1">
                {isAr ? 'الجمهور المستهدف' : 'Target Audience'}
              </label>
              <textarea
                id="ba-audience"
                rows={2}
                value={draft.targetAudience}
                onChange={(e) => setDraft({ ...draft, targetAudience: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4F46E5] resize-none"
              />
            </div>
            <div>
              <label htmlFor="ba-tone" className="block text-xs font-medium text-[#334155] mb-1">
                {isAr ? 'أسلوب الكلام (Tone)' : 'Brand Tone'}
              </label>
              <textarea
                id="ba-tone"
                rows={2}
                value={draft.brandTone}
                onChange={(e) => setDraft({ ...draft, brandTone: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4F46E5] resize-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ba-categories" className="block text-xs font-medium text-[#334155] mb-1">
              {isAr ? 'تصنيفات المنتجات أو الخدمات (مفصولة بفاصلة)' : 'Product Categories (comma-separated)'}
            </label>
            <input
              id="ba-categories"
              type="text"
              value={categoriesText}
              onChange={(e) => setCategoriesText(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
            />
          </div>
        </div>

        <div className="space-y-5">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-semibold text-[#0B1120]">
              {isAr ? 'ألوان البراند' : 'Brand Palette'}
            </h3>
            {(['primary', 'secondary', 'accent', 'surface', 'text'] as const).map((key) => (
              <div key={key} className="flex items-center justify-between gap-3">
                <label htmlFor={`color-${key}`} className="text-xs font-medium text-[#334155]">
                  {isAr ? COLOR_LABELS_AR[key] : `${key} Color`}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id={`color-${key}`}
                    type="color"
                    value={draft.colors[key]}
                    onChange={(e) =>
                      setDraft({ ...draft, colors: { ...draft.colors, [key]: e.target.value } })
                    }
                    className="w-8 h-8 rounded border border-[#E2E8F0] cursor-pointer bg-transparent"
                  />
                  <span dir="ltr" className="font-mono text-xs text-[#64748B] w-16 tabular-nums">
                    {draft.colors[key]}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-4">
            <div>
              <label htmlFor="ba-typography" className="block text-xs font-medium text-[#334155] mb-1">
                {isAr ? 'ستايل الخطوط' : 'Typography Style'}
              </label>
              <select
                id="ba-typography"
                value={draft.typography}
                onChange={(e) =>
                  setDraft({ ...draft, typography: e.target.value as BrandAnalysis['typography'] })
                }
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
              >
                <option value="modern_sans">{isAr ? 'خط عصري واضح (IBM Plex Arabic)' : 'Modern Sans (Plus Jakarta / DM Sans)'}</option>
                <option value="luxury_serif">{isAr ? 'خط كلاسيكي فخم' : 'Luxury Serif (Playfair Display)'}</option>
                <option value="editorial_clean">{isAr ? 'خط تحريري بسيط' : 'Editorial Clean (Minimalist)'}</option>
              </select>
            </div>

            <div>
              <label htmlFor="ba-logo-text" className="block text-xs font-medium text-[#334155] mb-1">
                {isAr ? 'اسم اللوجو النصي' : 'Logo Wordmark'}
              </label>
              <input
                id="ba-logo-text"
                type="text"
                value={draft.logoText}
                onChange={(e) => setDraft({ ...draft, logoText: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg font-semibold"
              />
            </div>

            <div>
              <label htmlFor="ba-template" className="block text-xs font-medium text-[#334155] mb-1">
                {isAr ? 'القالب المقترح' : 'Recommended Template'}
              </label>
              <select
                id="ba-template"
                value={draft.recommendedTemplate}
                onChange={(e) =>
                  setDraft({ ...draft, recommendedTemplate: e.target.value as TemplateId })
                }
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
              >
                {(Object.keys(TEMPLATE_META) as TemplateId[]).map((id) => (
                  <option key={id} value={id}>
                    {(isAr && TEMPLATE_META_AR[id]?.name) || TEMPLATE_META[id].name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate({ page: 'products', projectId: project.id })}
            className="w-full px-4 py-3 text-sm font-semibold text-[#4F46E5] bg-[#EEF2FF] hover:bg-[#E0E7FF] border border-[#CBD5E1] rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
          >
            {isAr ? 'كمّل على المنتجات والأعمال' : 'Continue to Products'}
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </button>
        </div>
      </div>
    </div>
  );
}
