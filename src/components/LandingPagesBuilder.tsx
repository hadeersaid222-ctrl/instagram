import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Eye,
  LayoutTemplate,
  Monitor,
  MousePointerClick,
  Palette,
  Plus,
  Save,
  Smartphone,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  AppRoute,
  LandingPageDesign,
  LandingPageThemeStyle,
  Product,
  StoreProject,
} from '../types/store';
import { getEffectiveCommerceConfig } from '../utils/commerce';
import {
  buildLandingPageShareUrl,
  cleanSocialCaptionTitle,
  createDefaultLandingPage,
  LANDING_THEME_PRESETS,
  sanitizeLandingSlug,
} from '../utils/landingPages';
import { SafeImage } from './SafeImage';
import { SingleProductLandingView } from './SingleProductLandingView';

interface LandingPagesBuilderProps {
  project: StoreProject;
  lang: AppLanguage;
  onUpdateProject: (updated: StoreProject) => void;
  onNavigate: (route: AppRoute) => void;
  onToast?: (msg: string) => void;
}

type EditorTab = 'content' | 'offers' | 'design' | 'social';

export function LandingPagesBuilder({
  project,
  lang,
  onUpdateProject,
  onNavigate,
  onToast,
}: LandingPagesBuilderProps) {
  const isAr = lang === 'ar';
  const commerce = getEffectiveCommerceConfig(project);
  const savedPages = commerce.landingPages || [];

  const [editingPage, setEditingPage] = useState<LandingPageDesign | null>(null);
  const [editorTab, setEditorTab] = useState<EditorTab>('content');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string>(project.products[0]?.id || '');
  const [selectedTheme, setSelectedTheme] = useState<LandingPageThemeStyle>('light');
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const editingProduct = useMemo(
    () =>
      editingPage
        ? project.products.find((p) => p.id === editingPage.productId) || project.products[0]
        : undefined,
    [editingPage, project.products]
  );

  const persistPages = async (nextPages: LandingPageDesign[], toastMessage?: string) => {
    setSaving(true);
    try {
      const resp = await fetch(`/api/projects/${project.id}/commerce`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ landingPages: nextPages }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        onToast?.(data.error || (isAr ? 'تعذّر حفظ صفحة الهبوط' : 'Failed to save landing page'));
        return false;
      }
      if (data.project) {
        onUpdateProject(data.project as StoreProject);
      }
      if (toastMessage) onToast?.(toastMessage);
      return true;
    } catch {
      onToast?.(isAr ? 'خطأ في الاتصال بالخادم' : 'Network error');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleOpenPicker = () => {
    if (project.products.length === 0) {
      onToast?.(
        isAr
          ? 'أضف منتج واحد على الأقل من تبويب المنتجات أولاً.'
          : 'Add at least one product first.'
      );
      return;
    }
    setSelectedProductId(project.products[0]?.id || '');
    setSelectedTheme('light');
    setPickerOpen(true);
  };

  const handleCreatePage = () => {
    const product = project.products.find((p) => p.id === selectedProductId) || project.products[0];
    if (!product) return;
    const created = createDefaultLandingPage(
      project,
      product,
      savedPages.map((p) => p.slug),
      selectedTheme
    );
    setPickerOpen(false);
    setEditorTab('content');
    setEditingPage(created);
  };

  const handleSaveEditingPage = async () => {
    if (!editingPage) return;
    const normalized: LandingPageDesign = {
      ...editingPage,
      slug: sanitizeLandingSlug(editingPage.slug) || `offer-${Date.now().toString().slice(-4)}`,
      headline: editingPage.headline.trim() || project.analysis.brandName,
      updatedAt: new Date().toISOString(),
    };
    const exists = savedPages.some((p) => p.id === normalized.id);
    const nextPages = exists
      ? savedPages.map((p) => (p.id === normalized.id ? normalized : p))
      : [normalized, ...savedPages];
    const ok = await persistPages(
      nextPages,
      isAr ? 'تم حفظ صفحة الهبوط ونشر التعديلات!' : 'Landing page saved!'
    );
    if (ok) setEditingPage(normalized);
  };

  const handleDeletePage = async (id: string) => {
    const nextPages = savedPages.filter((p) => p.id !== id);
    await persistPages(nextPages, isAr ? 'تم حذف صفحة الهبوط' : 'Landing page deleted');
    if (editingPage?.id === id) setEditingPage(null);
  };

  const handleCopyUrl = (page: LandingPageDesign) => {
    const url = buildLandingPageShareUrl(project.preview.slug, page.slug);
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedId(page.id);
    onToast?.(isAr ? 'تم نسخ رابط صفحة الهبوط للإعلان!' : 'Landing page ad link copied!');
    window.setTimeout(() => setCopiedId((cur) => (cur === page.id ? null : cur)), 1700);
  };

  const updateDraft = (patch: Partial<LandingPageDesign>) => {
    setEditingPage((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  // === FULL VISUAL SPLIT-SCREEN EDITOR ===
  if (editingPage) {
    const isSaved = savedPages.some((p) => p.id === editingPage.id);
    const productPhotos = editingProduct?.images?.filter(Boolean) || [];

    return (
      <div className="space-y-4">
        {/* Editor Header Bar */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setEditingPage(null)}
              className="px-3 py-2 rounded-xl border border-[#CBD5E1] hover:bg-[#F8FAFC] text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
            >
              <ArrowRight className={`w-3.5 h-3.5 ${isAr ? '' : 'rotate-180'}`} />
              {isAr ? 'كل الصفحات' : 'All Pages'}
            </button>
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-[#0B1120] truncate">
                {editingPage.headline || (isAr ? 'صفحة هبوط جديدة' : 'New Landing Page')}
              </p>
              <p dir="ltr" className="text-[11px] font-mono text-[#64748B] truncate text-start">
                ?preview={project.preview.slug}&amp;lp={editingPage.slug}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F1F5F9]">
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 ${
                  previewDevice === 'desktop' ? 'bg-white text-[#0B1120] shadow-xs' : 'text-[#64748B]'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                {isAr ? 'كمبيوتر' : 'Desktop'}
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 ${
                  previewDevice === 'mobile' ? 'bg-white text-[#0B1120] shadow-xs' : 'text-[#64748B]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                {isAr ? 'موبايل' : 'Mobile'}
              </button>
            </div>

            {isSaved && (
              <>
                <button
                  type="button"
                  onClick={() => handleCopyUrl(editingPage)}
                  className="px-3 py-2 rounded-xl border border-[#CBD5E1] hover:border-[#2563EB] text-xs font-bold inline-flex items-center gap-1.5"
                >
                  {copiedId === editingPage.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {isAr ? 'نسخ الرابط' : 'Copy Link'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate({
                      page: 'preview',
                      slug: project.preview.slug,
                      landingSlug: editingPage.slug,
                    })
                  }
                  className="px-3 py-2 rounded-xl border border-[#CBD5E1] hover:border-[#2563EB] text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {isAr ? 'فتح الصفحة الحية' : 'Open Live'}
                </button>
              </>
            )}

            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveEditingPage()}
              className="px-4 py-2 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#6D28D9] hover:opacity-95 disabled:opacity-60 text-white text-xs font-extrabold inline-flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? (isAr ? 'جاري الحفظ...' : 'Saving...') : isAr ? 'حفظ الصفحة' : 'Save Page'}
            </button>
          </div>
        </div>

        {/* Split-Screen Editor + Live Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Controls Panel */}
          <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
            <div className="grid grid-cols-4 border-b border-[#E2E8F0] bg-[#F8FAFC] p-1 gap-1">
              {[
                { id: 'content', label: isAr ? 'المحتوى' : 'Content' },
                { id: 'offers', label: isAr ? 'الباقات' : 'Offers' },
                { id: 'design', label: isAr ? 'الشكل' : 'Design' },
                { id: 'social', label: isAr ? 'ثقة وأسئلة' : 'Trust & FAQ' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setEditorTab(t.id as EditorTab)}
                  className={`py-2 px-1 rounded-xl text-[11px] font-bold whitespace-nowrap transition-colors ${
                    editorTab === t.id
                      ? 'bg-[#0B1120] text-white'
                      : 'text-[#475569] hover:text-[#0B1120]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="p-4 space-y-4 max-h-[70vh] overflow-y-auto">
              {editorTab === 'content' && (
                <>
                  <label className="block space-y-1">
                    <span className="text-xs font-bold text-[#334155]">
                      {isAr ? 'العنوان الرئيسي للصفحة' : 'Main Headline'}
                    </span>
                    <input
                      value={editingPage.headline}
                      onChange={(e) => updateDraft({ headline: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-sm font-bold focus:outline-none focus:border-[#2563EB]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-xs font-bold text-[#334155]">
                      {isAr ? 'الوصف المختصر المقنع' : 'Subheadline'}
                    </span>
                    <textarea
                      rows={3}
                      value={editingPage.subheadline}
                      onChange={(e) => updateDraft({ subheadline: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs leading-relaxed focus:outline-none focus:border-[#2563EB]"
                    />
                  </label>

                  <div className="grid grid-cols-1 gap-3">
                    <label className="block space-y-1">
                      <span className="text-xs font-bold text-[#334155]">
                        {isAr ? 'شارة أعلى العنوان' : 'Hero Badge'}
                      </span>
                      <input
                        value={editingPage.heroBadge}
                        onChange={(e) => updateDraft({ heroBadge: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs focus:outline-none focus:border-[#2563EB]"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-bold text-[#334155]">
                        {isAr ? 'نص زر الطلب' : 'CTA Button Text'}
                      </span>
                      <input
                        value={editingPage.ctaText}
                        onChange={(e) => updateDraft({ ctaText: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs focus:outline-none focus:border-[#2563EB]"
                      />
                    </label>
                  </div>

                  <label className="block space-y-1">
                    <span className="text-xs font-bold text-[#334155]">
                      {isAr ? 'شريط الاستعجال أعلى الصفحة' : 'Top Urgency Strip'}
                    </span>
                    <input
                      value={editingPage.urgencyText}
                      onChange={(e) => updateDraft({ urgencyText: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs focus:outline-none focus:border-[#2563EB]"
                    />
                  </label>

                  {productPhotos.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-xs font-bold text-[#334155]">
                        {isAr ? 'اختر الصورة الرئيسية من المنتج' : 'Hero Product Photo'}
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {productPhotos.map((img, i) => (
                          <button
                            key={`${img}-${i}`}
                            type="button"
                            onClick={() => updateDraft({ heroImage: img })}
                            className={`w-14 h-14 rounded-xl overflow-hidden border-2 ${
                              editingPage.heroImage === img ? 'border-[#2563EB]' : 'border-transparent'
                            }`}
                          >
                            <SafeImage src={img} alt="" className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Benefits */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#334155]">
                        {isAr ? 'نقاط المميزات (لماذا يشتري الآن؟)' : 'Key Benefits'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft({ benefits: [...editingPage.benefits, isAr ? 'ميزة جديدة' : 'New benefit'] })
                        }
                        className="text-xs font-bold text-[#2563EB] inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        {isAr ? 'إضافة ميزة' : 'Add'}
                      </button>
                    </div>
                    {editingPage.benefits.map((b, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          value={b}
                          onChange={(e) => {
                            const next = [...editingPage.benefits];
                            next[idx] = e.target.value;
                            updateDraft({ benefits: next });
                          }}
                          className="flex-1 px-3 py-1.5 rounded-xl border border-[#CBD5E1] text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft({ benefits: editingPage.benefits.filter((_, i) => i !== idx) })
                          }
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {editorTab === 'offers' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-[#334155]">
                      {isAr ? 'عروض الكميات داخل فورم الطلب' : 'Tiered Quantity Offers'}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft({
                          offers: [
                            ...editingPage.offers,
                            {
                              id: `off-${Date.now()}`,
                              qty: editingPage.offers.length + 1,
                              label: isAr ? 'عرض جديد' : 'New Offer',
                              price: editingProduct?.price || 500,
                            },
                          ],
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-[#EEF2FF] text-[#2563EB] text-xs font-bold inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {isAr ? 'إضافة عرض' : 'Add Offer'}
                    </button>
                  </div>

                  {editingPage.offers.map((offer, idx) => (
                    <div key={offer.id} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-extrabold text-[#6D28D9]">
                          {isAr ? `العرض #${idx + 1}` : `Offer #${idx + 1}`}
                        </span>
                        {editingPage.offers.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft({
                                offers: editingPage.offers.filter((o) => o.id !== offer.id),
                              })
                            }
                            className="text-rose-600 text-xs font-bold inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            {isAr ? 'حذف' : 'Remove'}
                          </button>
                        )}
                      </div>
                      <input
                        value={offer.label}
                        onChange={(e) => {
                          const next = [...editingPage.offers];
                          next[idx] = { ...offer, label: e.target.value };
                          updateDraft({ offers: next });
                        }}
                        placeholder={isAr ? 'اسم العرض (مثال: قطعتين ووفر 15%)' : 'Offer label'}
                        className="w-full px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-xs font-bold"
                      />
                      <div className="grid grid-cols-3 gap-2">
                        <label className="block space-y-0.5">
                          <span className="text-[10px] font-bold text-[#64748B]">{isAr ? 'العدد' : 'Qty'}</span>
                          <input
                            type="number"
                            min={1}
                            value={offer.qty}
                            onChange={(e) => {
                              const next = [...editingPage.offers];
                              next[idx] = { ...offer, qty: Math.max(1, Number(e.target.value) || 1) };
                              updateDraft({ offers: next });
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-xs tabular-nums"
                          />
                        </label>
                        <label className="block space-y-0.5">
                          <span className="text-[10px] font-bold text-[#64748B]">{isAr ? 'السعر (ج.م)' : 'Price'}</span>
                          <input
                            type="number"
                            min={0}
                            value={offer.price}
                            onChange={(e) => {
                              const next = [...editingPage.offers];
                              next[idx] = { ...offer, price: Math.max(0, Number(e.target.value) || 0) };
                              updateDraft({ offers: next });
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-xs tabular-nums"
                          />
                        </label>
                        <label className="block space-y-0.5">
                          <span className="text-[10px] font-bold text-[#64748B]">{isAr ? 'قبل الخصم' : 'Compare'}</span>
                          <input
                            type="number"
                            min={0}
                            value={offer.compareAtPrice || ''}
                            onChange={(e) => {
                              const next = [...editingPage.offers];
                              const val = Number(e.target.value);
                              next[idx] = { ...offer, compareAtPrice: val > 0 ? val : undefined };
                              updateDraft({ offers: next });
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-xs tabular-nums"
                          />
                        </label>
                      </div>
                      <input
                        value={offer.badge || ''}
                        onChange={(e) => {
                          const next = [...editingPage.offers];
                          next[idx] = { ...offer, badge: e.target.value };
                          updateDraft({ offers: next });
                        }}
                        placeholder={isAr ? 'شارة مميزة (مثال: الأكثر طلبًا)' : 'Badge (optional)'}
                        className="w-full px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-xs"
                      />
                    </div>
                  ))}
                </div>
              )}

              {editorTab === 'design' && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-[#334155] inline-flex items-center gap-1.5">
                      <Palette className="w-3.5 h-3.5" />
                      {isAr ? 'ستايل الصفحة' : 'Theme Style'}
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {LANDING_THEME_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => updateDraft({ themeStyle: preset.id })}
                          className={`p-3 rounded-xl border text-start space-y-1 transition-colors ${
                            editingPage.themeStyle === preset.id
                              ? 'border-[#2563EB] bg-blue-50/50'
                              : 'border-[#E2E8F0] hover:border-[#94A3B8]'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full inline-block"
                            style={{ backgroundColor: preset.swatch }}
                          />
                          <p className="text-xs font-extrabold text-[#0B1120]">
                            {isAr ? preset.labelAr : preset.labelEn}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="block space-y-1">
                      <span className="text-xs font-bold text-[#334155]">
                        {isAr ? 'اللون الأساسي' : 'Accent Color'}
                      </span>
                      <div className="flex items-center gap-2 border border-[#CBD5E1] rounded-xl px-2.5 py-1.5">
                        <input
                          type="color"
                          value={editingPage.primaryColor}
                          onChange={(e) => updateDraft({ primaryColor: e.target.value })}
                          className="w-7 h-7 rounded cursor-pointer border-0"
                        />
                        <span dir="ltr" className="text-xs font-mono">{editingPage.primaryColor}</span>
                      </div>
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-bold text-[#334155]">
                        {isAr ? 'حالة النشر' : 'Status'}
                      </span>
                      <select
                        value={editingPage.status}
                        onChange={(e) =>
                          updateDraft({ status: e.target.value === 'draft' ? 'draft' : 'published' })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs font-bold bg-white"
                      >
                        <option value="published">{isAr ? 'منشورة وجاهزة للإعلان' : 'Published'}</option>
                        <option value="draft">{isAr ? 'مسودة' : 'Draft'}</option>
                      </select>
                    </label>
                  </div>

                  <label className="block space-y-1">
                    <span className="text-xs font-bold text-[#334155]">
                      {isAr ? 'رابط الصفحة (Slug بالإنجليزي)' : 'Page Slug'}
                    </span>
                    <input
                      dir="ltr"
                      value={editingPage.slug}
                      onChange={(e) => updateDraft({ slug: sanitizeLandingSlug(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs font-mono text-start"
                    />
                  </label>

                  <div className="space-y-2 pt-1">
                    {[
                      { key: 'showCountdown', label: isAr ? 'إظهار عداد الوقت التنازلي للعرض' : 'Show countdown timer' },
                      { key: 'showReviews', label: isAr ? 'إظهار قسم آراء العملاء' : 'Show customer reviews' },
                      { key: 'showGuarantee', label: isAr ? 'إظهار ضمان الاستبدال والثقة' : 'Show guarantee box' },
                      { key: 'showStickyMobileCta', label: isAr ? 'إظهار زر طلب ثابت أسفل الموبايل' : 'Sticky mobile order bar' },
                    ].map((opt) => (
                      <label key={opt.key} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] cursor-pointer">
                        <span className="text-xs font-bold text-[#334155]">{opt.label}</span>
                        <input
                          type="checkbox"
                          checked={Boolean(editingPage[opt.key as keyof LandingPageDesign])}
                          onChange={(e) => updateDraft({ [opt.key]: e.target.checked } as Partial<LandingPageDesign>)}
                          className="accent-[#2563EB] w-4 h-4"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {editorTab === 'social' && (
                <div className="space-y-4">
                  <label className="block space-y-1">
                    <span className="text-xs font-bold text-[#334155]">
                      {isAr ? 'نص ضمان الاستبدال والاسترجاع' : 'Guarantee Text'}
                    </span>
                    <textarea
                      rows={2}
                      value={editingPage.guaranteeText}
                      onChange={(e) => updateDraft({ guaranteeText: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs"
                    />
                  </label>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#334155]">
                        {isAr ? 'آراء العملاء' : 'Customer Reviews'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft({
                            reviews: [
                              ...editingPage.reviews,
                              { id: `rev-${Date.now()}`, author: isAr ? 'عميل جديد' : 'Customer', rating: 5, comment: isAr ? 'تجربة ممتازة وجودة عالية.' : 'Great quality!' },
                            ],
                          })
                        }
                        className="text-xs font-bold text-[#2563EB] inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        {isAr ? 'إضافة رأي' : 'Add'}
                      </button>
                    </div>
                    {editingPage.reviews.map((rev, idx) => (
                      <div key={rev.id} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2">
                        <div className="flex gap-2">
                          <input
                            value={rev.author}
                            onChange={(e) => {
                              const next = [...editingPage.reviews];
                              next[idx] = { ...rev, author: e.target.value };
                              updateDraft({ reviews: next });
                            }}
                            className="flex-1 px-2.5 py-1 rounded-lg border border-[#CBD5E1] bg-white text-xs font-bold"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft({ reviews: editingPage.reviews.filter((r) => r.id !== rev.id) })
                            }
                            className="p-1 text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          value={rev.comment}
                          onChange={(e) => {
                            const next = [...editingPage.reviews];
                            next[idx] = { ...rev, comment: e.target.value };
                            updateDraft({ reviews: next });
                          }}
                          className="w-full px-2.5 py-1 rounded-lg border border-[#CBD5E1] bg-white text-xs"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#334155]">
                        {isAr ? 'الأسئلة الشائعة' : 'FAQs'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft({
                            faqs: [
                              ...editingPage.faqs,
                              { id: `faq-${Date.now()}`, q: isAr ? 'سؤال جديد؟' : 'New question?', a: isAr ? 'اكتب الإجابة الواضحة هنا.' : 'Clear answer.' },
                            ],
                          })
                        }
                        className="text-xs font-bold text-[#2563EB] inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        {isAr ? 'إضافة سؤال' : 'Add'}
                      </button>
                    </div>
                    {editingPage.faqs.map((faq, idx) => (
                      <div key={faq.id} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2">
                        <div className="flex gap-2">
                          <input
                            value={faq.q}
                            onChange={(e) => {
                              const next = [...editingPage.faqs];
                              next[idx] = { ...faq, q: e.target.value };
                              updateDraft({ faqs: next });
                            }}
                            className="flex-1 px-2.5 py-1 rounded-lg border border-[#CBD5E1] bg-white text-xs font-bold"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft({ faqs: editingPage.faqs.filter((f) => f.id !== faq.id) })
                            }
                            className="p-1 text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          value={faq.a}
                          onChange={(e) => {
                            const next = [...editingPage.faqs];
                            next[idx] = { ...faq, a: e.target.value };
                            updateDraft({ faqs: next });
                          }}
                          className="w-full px-2.5 py-1 rounded-lg border border-[#CBD5E1] bg-white text-xs"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Live Real-Time Preview Panel */}
          <div className="lg:col-span-7 bg-[#E2E8F0]/60 border border-[#CBD5E1] rounded-2xl p-3 sm:p-4">
            <div className="flex items-center justify-between gap-2 pb-2.5 px-1">
              <span className="text-[11px] font-bold text-[#334155] inline-flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-[#2563EB]" />
                {isAr ? 'معاينة حية لصفحة الإعلان' : 'Live Ad Page Preview'}
              </span>
              <span dir="ltr" className="text-[11px] font-mono text-[#64748B]">
                {project.preview.slug} / {editingPage.slug}
              </span>
            </div>
            <div
              className={`mx-auto rounded-2xl overflow-hidden border border-[#CBD5E1] shadow-sm bg-white max-h-[70vh] overflow-y-auto transition-all ${
                previewDevice === 'mobile' ? 'max-w-[390px]' : 'w-full'
              }`}
            >
              <SingleProductLandingView
                project={project}
                page={editingPage}
                product={editingProduct}
                lang={lang}
                embedded
                previewDevice={previewDevice}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // === MAIN LANDING PAGES LIST / EMPTY STATE ===
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#0B1120]">
            {isAr ? 'صفحات الهبوط' : 'Landing Pages'}
          </h1>
          <p className="text-sm text-[#475569] mt-0.5">
            {isAr
              ? 'صفحة لمنتج واحد، تضع رابطها في إعلانك ليطلب العميل منها مباشرة.'
              : 'Dedicated single-product ad pages designed to convert fast.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenPicker}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#6D28D9] hover:opacity-95 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          {isAr ? 'صفحة جديدة' : 'New Page'}
        </button>
      </div>

      {savedPages.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E2E8F0] px-6 py-16 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#EEF2FF] text-[#2563EB] flex items-center justify-center mx-auto">
            <MousePointerClick className="w-7 h-7" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-xl font-black text-[#0B1120]">
              {isAr ? 'لا توجد صفحات هبوط بعد' : 'No landing pages yet'}
            </h2>
            <p className="text-sm text-[#475569] leading-relaxed">
              {isAr
                ? 'اختر منتجًا، ونجهّز لك صفحة كاملة بصوره وسعره وعروضه. ضع رابطها في إعلانك ليطلب العميل منها مباشرة.'
                : 'Pick a product and we will build a complete ad-ready page with photos, bundle offers, and one-page checkout.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenPicker}
            className="px-6 py-3 rounded-2xl bg-gradient-to-l from-[#2563EB] to-[#6D28D9] hover:opacity-95 text-white text-sm font-extrabold inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            {isAr ? 'صفحة جديدة' : 'New Page'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {savedPages.map((page) => {
            const product = project.products.find((p) => p.id === page.productId);
            const cover = page.heroImage || product?.images?.[0] || '';
            const copied = copiedId === page.id;

            return (
              <article
                key={page.id}
                className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden flex flex-col justify-between hover:border-[#94A3B8] transition-colors"
              >
                <div>
                  <div className="h-40 bg-[#F1F5F9] relative overflow-hidden">
                    {cover ? (
                      <SafeImage src={cover} alt={page.headline} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#94A3B8]">
                        <LayoutTemplate className="w-10 h-10" />
                      </div>
                    )}
                    <span
                      className={`absolute top-2.5 start-2.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        page.status === 'published'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-700 text-white'
                      }`}
                    >
                      {page.status === 'published' ? (isAr ? 'منشورة' : 'Live') : (isAr ? 'مسودة' : 'Draft')}
                    </span>
                  </div>

                  <div className="p-4 space-y-1.5">
                    <h3 className="text-base font-extrabold text-[#0B1120] line-clamp-1">
                      {page.headline}
                    </h3>
                    <p dir="ltr" className="text-[11px] font-mono text-[#64748B] truncate text-start">
                      /{page.slug}
                    </p>
                    <p className="text-xs font-semibold text-[#475569]">
                      {isAr ? `${page.offers.length} عروض جاهزة للطلب` : `${page.offers.length} bundle offers`}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-4 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditorTab('content');
                        setEditingPage(page);
                      }}
                      className="py-2 rounded-xl bg-[#0B1120] hover:bg-[#1E293B] text-white text-xs font-extrabold"
                    >
                      {isAr ? 'تصميم وتعديل' : 'Edit Design'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate({
                          page: 'preview',
                          slug: project.preview.slug,
                          landingSlug: page.slug,
                        })
                      }
                      className="py-2 rounded-xl border border-[#CBD5E1] hover:border-[#2563EB] text-[#0B1120] text-xs font-bold inline-flex items-center justify-center gap-1"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      {isAr ? 'معاينة حية' : 'Preview'}
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(page)}
                      className="flex-1 py-1.5 rounded-xl bg-[#EEF2FF] text-[#2563EB] text-xs font-bold inline-flex items-center justify-center gap-1.5"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? (isAr ? 'تم النسخ' : 'Copied') : (isAr ? 'نسخ رابط الإعلان' : 'Copy Ad Link')}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeletePage(page.id)}
                      className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200"
                      aria-label={isAr ? 'حذف صفحة الهبوط' : 'Delete landing page'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create New Landing Page Picker Modal */}
      {pickerOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#E2E8F0] w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-5 border-b border-[#E2E8F0] flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-black text-[#0B1120] inline-flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#6D28D9]" />
                  {isAr ? 'إنشاء صفحة هبوط جديدة' : 'Create Landing Page'}
                </h2>
                <p className="text-xs text-[#64748B]">
                  {isAr
                    ? 'اختر المنتج وستايل البداية وهنجهّزلك الصفحة كاملة فورًا.'
                    : 'Choose a product and theme to generate a ready landing page.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="p-2 rounded-xl hover:bg-[#F1F5F9]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5 overflow-y-auto">
              <div className="space-y-2">
                <p className="text-xs font-extrabold text-[#334155]">
                  {isAr ? '1. اختر المنتج' : '1. Choose Product'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {project.products.map((prod: Product) => {
                    const active = selectedProductId === prod.id;
                    return (
                      <button
                        key={prod.id}
                        type="button"
                        onClick={() => setSelectedProductId(prod.id)}
                        className={`p-2.5 rounded-2xl border-2 text-start flex items-center gap-3 transition-colors ${
                          active
                            ? 'border-[#2563EB] bg-blue-50/50'
                            : 'border-[#E2E8F0] hover:border-[#94A3B8]'
                        }`}
                      >
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#F1F5F9] shrink-0">
                          {prod.images?.[0] ? (
                            <SafeImage src={prod.images[0]} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <LayoutTemplate className="w-5 h-5 m-3.5 text-[#94A3B8]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#0B1120] line-clamp-1">
                            {cleanSocialCaptionTitle(prod.name, isAr ? 'منتج من المتجر' : 'Store product')}
                          </p>
                          <p className="text-[11px] font-bold text-[#2563EB] tabular-nums">
                            {prod.price !== null ? `${prod.price.toLocaleString('en-US')} ج.م` : (isAr ? 'سعر عند الطلب' : 'On request')}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-extrabold text-[#334155]">
                  {isAr ? '2. اختر ستايل الصفحة' : '2. Pick Starting Theme'}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {LANDING_THEME_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setSelectedTheme(preset.id)}
                      className={`p-3 rounded-xl border-2 text-start space-y-1 transition-colors ${
                        selectedTheme === preset.id
                          ? 'border-[#2563EB] bg-blue-50/50'
                          : 'border-[#E2E8F0] hover:border-[#94A3B8]'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full inline-block"
                        style={{ backgroundColor: preset.swatch }}
                      />
                      <p className="text-xs font-extrabold text-[#0B1120]">
                        {isAr ? preset.labelAr : preset.labelEn}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#CBD5E1] text-xs font-bold text-[#475569]"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleCreatePage}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-white text-xs font-extrabold inline-flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {isAr ? 'جهّز الصفحة وافتح المصمم' : 'Build & Customize'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
