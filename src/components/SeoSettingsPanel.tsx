import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  Globe,
  HelpCircle,
  ImagePlus,
  Lightbulb,
  Monitor,
  Plus,
  Search,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import type { AppLanguage, CategorySeoEntry, Product, StoreProject, WebsiteSeo } from '../types/store';
import {
  buildFullSeoMetaHtml,
  buildStoreStructuredDataJsonLd,
  computeSeoAudit,
  extractGoogleVerificationToken,
  suggestProductSeo,
  suggestStoreKeywords,
  suggestStoreSeoDescription,
  suggestStoreSeoTitle,
} from '../utils/seoToolkit';

interface SeoSettingsPanelProps {
  project: StoreProject;
  subdomainUrl: string;
  lang: AppLanguage;
  onUpdateProject: (next: StoreProject) => void;
  onNotify: (msg: string) => void;
}

type PreviewMode = 'google_desktop' | 'google_mobile' | 'whatsapp';

export function SeoSettingsPanel({
  project,
  subdomainUrl,
  lang,
  onUpdateProject,
  onNotify,
}: SeoSettingsPanelProps) {
  const isAr = lang === 'ar';
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const sectionRefs = {
    serp: useRef<HTMLElement | null>(null),
    social: useRef<HTMLElement | null>(null),
    verify: useRef<HTMLElement | null>(null),
    items: useRef<HTMLElement | null>(null),
    schema: useRef<HTMLElement | null>(null),
    content: useRef<HTMLElement | null>(null),
  };

  const buildInitialSeo = (p: StoreProject): WebsiteSeo => ({
    title: p.seo?.title || '',
    metaDescription: p.seo?.metaDescription || '',
    keywords: Array.isArray(p.seo?.keywords) ? p.seo.keywords : [],
    heroAltText: p.seo?.heroAltText || '',
    ogImage: p.seo?.ogImage || '',
    googleVerificationCode: p.seo?.googleVerificationCode || '',
    enableItemSeoFields: Boolean(p.seo?.enableItemSeoFields),
    allowIndexing: p.seo?.allowIndexing !== false,
    includeProductSchema: p.seo?.includeProductSchema !== false,
    includeFaqSchema: p.seo?.includeFaqSchema !== false,
    categorySeo: p.seo?.categorySeo ? { ...p.seo.categorySeo } : {},
  });

  const [seoDraft, setSeoDraft] = useState<WebsiteSeo>(() => buildInitialSeo(project));
  const [rawVerifyInput, setRawVerifyInput] = useState(
    () => project.seo?.googleVerificationCode || ''
  );
  const [productDrafts, setProductDrafts] = useState<
    Record<string, { seoTitle: string; seoDescription: string; imageAlt: string }>
  >(() =>
    Object.fromEntries(
      project.products.map((prod) => [
        prod.id,
        {
          seoTitle: prod.seoTitle || '',
          seoDescription: prod.seoDescription || '',
          imageAlt: prod.imageAlt || '',
        },
      ])
    )
  );

  const [keywordInput, setKeywordInput] = useState('');
  const [ogUrlInput, setOgUrlInput] = useState('');
  const [showOgUrlInput, setShowOgUrlInput] = useState(false);
  const [previewMode, setPreviewMode] = useState<PreviewMode>('google_desktop');
  const [verifyHelpOpen, setVerifyHelpOpen] = useState(false);
  const [itemSeoSubTab, setItemSeoSubTab] = useState<'products' | 'categories'>('products');
  const [devCodeOpen, setDevCodeOpen] = useState(false);
  const [devCodeMode, setDevCodeMode] = useState<'meta' | 'jsonld'>('meta');
  const [tipsOpen, setTipsOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');

  useEffect(() => {
    setSeoDraft(buildInitialSeo(project));
    setRawVerifyInput(project.seo?.googleVerificationCode || '');
    setProductDrafts(
      Object.fromEntries(
        project.products.map((prod) => [
          prod.id,
          {
            seoTitle: prod.seoTitle || '',
            seoDescription: prod.seoDescription || '',
            imageAlt: prod.imageAlt || '',
          },
        ])
      )
    );
    setDirty(false);
  }, [project.id]);

  const updateSeo = (patch: Partial<WebsiteSeo>) => {
    setSeoDraft((prev) => ({ ...prev, ...patch }));
    setDirty(true);
  };

  const updateProductDraft = (
    productId: string,
    patch: Partial<{ seoTitle: string; seoDescription: string; imageAlt: string }>
  ) => {
    setProductDrafts((prev) => ({
      ...prev,
      [productId]: {
        seoTitle: prev[productId]?.seoTitle || '',
        seoDescription: prev[productId]?.seoDescription || '',
        imageAlt: prev[productId]?.imageAlt || '',
        ...patch,
      },
    }));
    setDirty(true);
  };

  const updateCategorySeo = (catName: string, patch: Partial<CategorySeoEntry>) => {
    setSeoDraft((prev) => ({
      ...prev,
      categorySeo: {
        ...(prev.categorySeo || {}),
        [catName]: {
          title: prev.categorySeo?.[catName]?.title || '',
          description: prev.categorySeo?.[catName]?.description || '',
          ...patch,
        },
      },
    }));
    setDirty(true);
  };

  const categoriesList = useMemo(() => {
    const set = new Set<string>();
    for (const c of project.analysis.productCategories || []) {
      if (c.trim()) set.add(c.trim());
    }
    for (const p of project.products) {
      if (p.category?.trim()) set.add(p.category.trim());
    }
    return Array.from(set);
  }, [project.analysis.productCategories, project.products]);

  const previewProject = useMemo<StoreProject>(
    () => ({
      ...project,
      seo: seoDraft,
      products: project.products.map((p) => ({
        ...p,
        seoTitle: productDrafts[p.id]?.seoTitle ?? p.seoTitle,
        seoDescription: productDrafts[p.id]?.seoDescription ?? p.seoDescription,
        imageAlt: productDrafts[p.id]?.imageAlt ?? p.imageAlt,
      })),
    }),
    [project, seoDraft, productDrafts]
  );

  const audit = useMemo(() => computeSeoAudit(previewProject, seoDraft), [previewProject, seoDraft]);

  const brandName = project.analysis.brandName || 'Swift Store';
  const effectiveTitle = seoDraft.title.trim() || brandName;
  const effectiveDescription =
    seoDraft.metaDescription.trim() ||
    project.pages.heroSubheadline?.trim() ||
    (isAr
      ? `تسوّق منتجات ${brandName} واكتشف التفاصيل والأسعار مع توصيل سريع لجميع المحافظات.`
      : `Shop ${brandName} products online and discover details, prices, and fast delivery.`);
  const effectiveOgImage =
    seoDraft.ogImage || project.pages.heroImage || project.products[0]?.images[0] || '';
  const displayUrl = subdomainUrl.replace(/\/+$/, '') + '/';

  const extractedToken = extractGoogleVerificationToken(rawVerifyInput);
  const metaHtml = useMemo(
    () => buildFullSeoMetaHtml(previewProject, subdomainUrl, seoDraft),
    [previewProject, subdomainUrl, seoDraft]
  );
  const jsonLd = useMemo(
    () => JSON.stringify(buildStoreStructuredDataJsonLd(previewProject, subdomainUrl, seoDraft), null, 2),
    [previewProject, subdomainUrl, seoDraft]
  );

  const liveOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'https://swiftstore.site';
  const sitemapEndpointUrl = `${liveOrigin}/api/seo/${encodeURIComponent(project.preview.slug)}/sitemap.xml`;
  const robotsEndpointUrl = `${liveOrigin}/api/seo/${encodeURIComponent(project.preview.slug)}/robots.txt`;

  const copyWithFeedback = (key: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    onNotify(isAr ? 'تم النسخ!' : 'Copied!');
    window.setTimeout(() => setCopiedKey(''), 1800);
  };

  const scrollToSection = (key: keyof typeof sectionRefs) => {
    sectionRefs[key]?.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleAddKeyword = () => {
    const parts = keywordInput
      .split(/[,،]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    const merged = Array.from(new Set([...(seoDraft.keywords || []), ...parts])).slice(0, 20);
    updateSeo({ keywords: merged });
    setKeywordInput('');
  };

  const handleOgFileChange = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify(isAr ? 'من فضلك اختار ملف صورة صالح.' : 'Please choose a valid image file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateSeo({ ogImage: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAutoFillAllProducts = () => {
    const nextDrafts = { ...productDrafts };
    let updatedCount = 0;
    for (const p of project.products) {
      const current = nextDrafts[p.id] || { seoTitle: '', seoDescription: '', imageAlt: '' };
      if (!current.seoTitle.trim() || !current.seoDescription.trim() || !current.imageAlt.trim()) {
        const s = suggestProductSeo(p, brandName, project.currency, isAr);
        nextDrafts[p.id] = {
          seoTitle: current.seoTitle.trim() || s.seoTitle,
          seoDescription: current.seoDescription.trim() || s.seoDescription,
          imageAlt: current.imageAlt.trim() || s.imageAlt,
        };
        updatedCount += 1;
      }
    }
    setProductDrafts(nextDrafts);
    if (updatedCount > 0) {
      setDirty(true);
      onNotify(
        isAr
          ? `تم توليد بيانات السيو لـ ${updatedCount} منتج تلقائيًا! اضغط حفظ التغييرات.`
          : `Auto-filled SEO metadata for ${updatedCount} products. Click Save Changes.`
      );
    } else {
      onNotify(isAr ? 'كل المنتجات فيها بيانات سيو بالفعل.' : 'All products already have SEO data.');
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updatedProducts: Product[] = project.products.map((p) => ({
        ...p,
        seoTitle: (productDrafts[p.id]?.seoTitle ?? p.seoTitle ?? '').trim().slice(0, 70),
        seoDescription: (productDrafts[p.id]?.seoDescription ?? p.seoDescription ?? '')
          .trim()
          .slice(0, 170),
        imageAlt: (productDrafts[p.id]?.imageAlt ?? p.imageAlt ?? '').trim().slice(0, 130),
      }));

      const nextSeo: WebsiteSeo = {
        ...seoDraft,
        googleVerificationCode: extractGoogleVerificationToken(rawVerifyInput),
      };

      const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          seo: nextSeo,
          products: updatedProducts,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || (isAr ? 'تعذر حفظ إعدادات السيو.' : 'Could not save SEO settings.'));
        return;
      }
      if (data.project) {
        onUpdateProject(data.project);
        setSeoDraft(buildInitialSeo(data.project));
        setRawVerifyInput(data.project.seo?.googleVerificationCode || '');
      }
      setDirty(false);
      onNotify(isAr ? 'تم حفظ إعدادات الظهور في جوجل بنجاح!' : 'Google SEO settings saved!');
    } catch {
      onNotify(isAr ? 'تعذر الاتصال بالسيرفر.' : 'Network error while saving.');
    } finally {
      setSaving(false);
    }
  };

  const titleCount = seoDraft.title.length;
  const descCount = seoDraft.metaDescription.length;
  const titleCountTone =
    titleCount === 0
      ? 'text-[#64748B]'
      : titleCount >= 25 && titleCount <= 60
        ? 'text-emerald-700'
        : 'text-amber-600';
  const descCountTone =
    descCount === 0
      ? 'text-[#64748B]'
      : descCount >= 70 && descCount <= 160
        ? 'text-emerald-700'
        : 'text-amber-600';

  const scoreTone =
    audit.grade === 'excellent'
      ? { bar: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', labelAr: 'جاهزية ممتازة', labelEn: 'Excellent' }
      : audit.grade === 'good'
        ? { bar: 'bg-[#2563EB]', badge: 'bg-[#EEF2FF] text-[#2563EB] border-[#BFDBFE]', labelAr: 'جيد — قابل للتحسين', labelEn: 'Good' }
        : { bar: 'bg-amber-500', badge: 'bg-amber-50 text-amber-700 border-amber-200', labelAr: 'يحتاج تحسين', labelEn: 'Needs Work' };

  return (
    <div className="max-w-4xl space-y-5 pb-24 min-w-0">
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1120] tracking-tight">
            {isAr ? 'الظهور في جوجل' : 'Google Visibility & SEO'}
          </h1>
          <p className="text-sm text-[#64748B]">
            {isAr
              ? 'كيف يظهر متجرك في نتائج بحث جوجل وعند مشاركة رابطه، وإثبات ملكيته في Search Console.'
              : 'Control how your store appears in Google Search, link previews, and Search Console.'}
          </p>
        </div>
        <div className={`px-3.5 py-2 rounded-2xl border inline-flex items-center gap-2 shrink-0 ${scoreTone.badge}`}>
          <Search className="w-4 h-4" />
          <span className="text-sm font-extrabold">{audit.score}/100</span>
          <span className="text-xs font-bold">{isAr ? scoreTone.labelAr : scoreTone.labelEn}</span>
        </div>
      </div>

      {/* SEO Health Scorecard */}
      <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-[#0B1120]">
              {isAr ? 'فحص صحة السيو لمتجرك' : 'Store SEO Health Check'}
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              {isAr
                ? `حققت ${audit.passedCount} من ${audit.totalCount} خطوات تساعد متجرك يتصدر نتائج جوجل.`
                : `${audit.passedCount} of ${audit.totalCount} SEO essentials completed.`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const title = seoDraft.title.trim() || suggestStoreSeoTitle(project, isAr);
              const metaDescription =
                seoDraft.metaDescription.trim() || suggestStoreSeoDescription(project, isAr);
              const keywords =
                (seoDraft.keywords || []).length >= 3
                  ? seoDraft.keywords
                  : suggestStoreKeywords(project);
              const heroAltText =
                seoDraft.heroAltText.trim() ||
                (isAr ? `${brandName} — ${project.analysis.businessCategory}` : `${brandName} store`);
              updateSeo({ title, metaDescription, keywords, heroAltText });
              onNotify(isAr ? 'تم ملء الأساسيات تلقائيًا — راجعها واضغط حفظ.' : 'Basics auto-filled — review and save.');
            }}
            className="px-3.5 py-2 rounded-xl bg-[#EEF2FF] hover:bg-[#E0E7FF] text-[#2563EB] text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {isAr ? 'تحسين تلقائي للأساسيات' : 'Auto-Fill SEO Basics'}
          </button>
        </div>

        <div className="w-full h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${scoreTone.bar}`}
            style={{ width: `${Math.max(4, audit.score)}%` }}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {audit.checks.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollToSection(item.targetSection)}
              className={`p-2.5 rounded-xl border text-start flex items-start gap-2 transition-colors ${
                item.passed
                  ? 'bg-emerald-50/50 border-emerald-200/80 text-emerald-900'
                  : 'bg-[#F8FAFC] border-[#E2E8F0] hover:border-[#2563EB] text-[#334155]'
              }`}
              title={isAr ? item.tipAr : item.tipEn}
            >
              {item.passed ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              )}
              <span className="text-[11px] font-bold leading-snug">
                {isAr ? item.labelAr : item.labelEn}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Card 1: نتيجة متجرك في جوجل */}
      <section ref={sectionRefs.serp} className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="text-base font-extrabold text-[#0B1120]">
            {isAr ? 'نتيجة متجرك في جوجل' : 'Google Search Appearance'}
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            {isAr
              ? 'العنوان والوصف اللذان يظهران تحت رابط متجرك في نتائج البحث.'
              : 'The title and description displayed under your store link in search results.'}
          </p>
        </div>

        {/* Title */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="seo-title-input" className="text-xs font-extrabold text-[#0B1120]">
              {isAr ? 'العنوان في جوجل' : 'Google Title'}{' '}
              <span className="font-normal text-[#64748B]">({isAr ? 'اختياري' : 'optional'})</span>
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => updateSeo({ title: suggestStoreSeoTitle(project, isAr) })}
                className="text-[11px] font-bold text-[#2563EB] hover:underline inline-flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3" />
                {isAr ? 'اقتراح ذكي' : 'Smart Suggest'}
              </button>
              <span className={`text-[11px] font-bold ${titleCountTone}`}>
                {titleCount} {isAr ? 'من 60' : 'of 60'}
              </span>
            </div>
          </div>
          <input
            id="seo-title-input"
            type="text"
            dir="auto"
            maxLength={80}
            value={seoDraft.title}
            onChange={(e) => updateSeo({ title: e.target.value })}
            placeholder={brandName}
            className="w-full min-w-0 px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#2563EB] bg-white"
          />
          <p className="text-[11px] text-[#64748B]">
            {isAr
              ? 'يظهر كاملاً حتى 60 حرفًا تقريبًا. إن تركته فارغًا يظهر اسم متجرك.'
              : 'Displays cleanly up to ~60 characters. Falls back to your store name if empty.'}
          </p>
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="seo-desc-input" className="text-xs font-extrabold text-[#0B1120]">
              {isAr ? 'الوصف في جوجل' : 'Google Description'}{' '}
              <span className="font-normal text-[#64748B]">({isAr ? 'اختياري' : 'optional'})</span>
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => updateSeo({ metaDescription: suggestStoreSeoDescription(project, isAr) })}
                className="text-[11px] font-bold text-[#2563EB] hover:underline inline-flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3" />
                {isAr ? 'اقتراح ذكي' : 'Smart Suggest'}
              </button>
              <span className={`text-[11px] font-bold ${descCountTone}`}>
                {descCount} {isAr ? 'من 160' : 'of 160'}
              </span>
            </div>
          </div>
          <textarea
            id="seo-desc-input"
            dir="auto"
            rows={3}
            maxLength={200}
            value={seoDraft.metaDescription}
            onChange={(e) => updateSeo({ metaDescription: e.target.value })}
            placeholder={
              isAr
                ? `مثال: تسوّق ${project.analysis.businessCategory || 'منتجاتنا'} من ${brandName} بأفضل الأسعار مع شحن لكل المحافظات ودفع عند الاستلام.`
                : `e.g. Shop ${project.analysis.businessCategory || 'our collection'} from ${brandName} with fast nationwide delivery.`
            }
            className="w-full min-w-0 px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#2563EB] bg-white resize-y"
          />
          <p className="text-[11px] text-[#64748B]">
            {isAr
              ? 'الأفضل من 70 إلى 160 حرفًا. إن تركته فارغًا تظهر جملتك التعريفية.'
              : 'Best between 70 and 160 characters. Falls back to your hero subtitle if left blank.'}
          </p>
        </div>

        {/* Focus Keywords */}
        <div className="space-y-2 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-[#0B1120] inline-flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-[#2563EB]" />
              {isAr ? 'الكلمات المفتاحية (Focus Keywords)' : 'Focus Keywords'}
            </span>
            <button
              type="button"
              onClick={() => {
                const suggested = suggestStoreKeywords(project);
                const merged = Array.from(new Set([...(seoDraft.keywords || []), ...suggested])).slice(0, 20);
                updateSeo({ keywords: merged });
              }}
              className="text-[11px] font-bold text-[#2563EB] hover:underline inline-flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3" />
              {isAr ? 'اقترح كلمات لمتجرك' : 'Suggest Keywords'}
            </button>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddKeyword();
                }
              }}
              placeholder={
                isAr ? 'أضف كلمة واضغط Enter (مثال: شنط جلد، القاهرة)' : 'Add keyword and press Enter'
              }
              className="flex-1 px-3.5 py-2 text-xs border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#2563EB]"
            />
            <button
              type="button"
              onClick={handleAddKeyword}
              className="px-3.5 py-2 rounded-xl bg-[#F8FAFC] hover:bg-[#EEF2FF] border border-[#CBD5E1] text-xs font-bold text-[#0B1120] inline-flex items-center gap-1 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              {isAr ? 'إضافة' : 'Add'}
            </button>
          </div>
          {(seoDraft.keywords || []).length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {seoDraft.keywords.map((kw) => (
                <span
                  key={kw}
                  className="px-2.5 py-1 rounded-full bg-[#F1F5F9] border border-[#E2E8F0] text-[11px] font-bold text-[#334155] inline-flex items-center gap-1.5"
                >
                  {kw}
                  <button
                    type="button"
                    onClick={() =>
                      updateSeo({ keywords: seoDraft.keywords.filter((item) => item !== kw) })
                    }
                    className="text-[#64748B] hover:text-rose-600"
                    aria-label={`${isAr ? 'حذف' : 'Remove'} ${kw}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Live Preview (Google Desktop / Google Mobile / WhatsApp & Facebook) */}
        <div className="space-y-2.5 pt-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#334155]">
              {isAr ? 'معاينة في نتائج جوجل والسوشيال' : 'Live Search & Share Preview'}
            </span>
            <div className="inline-flex rounded-xl bg-[#F1F5F9] p-1 gap-0.5">
              {(
                [
                  { id: 'google_desktop', labelAr: 'كمبيوتر', labelEn: 'Desktop', icon: Monitor },
                  { id: 'google_mobile', labelAr: 'موبايل', labelEn: 'Mobile', icon: Smartphone },
                  { id: 'whatsapp', labelAr: 'واتساب', labelEn: 'WhatsApp', icon: Share2 },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPreviewMode(m.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
                    previewMode === m.id
                      ? 'bg-white text-[#0B1120] shadow-sm'
                      : 'text-[#64748B] hover:text-[#0B1120]'
                  }`}
                >
                  <m.icon className="w-3 h-3" />
                  {isAr ? m.labelAr : m.labelEn}
                </button>
              ))}
            </div>
          </div>

          {previewMode === 'whatsapp' ? (
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#EFEAE2] p-4 flex justify-center">
              <div className="w-full max-w-[360px] rounded-xl overflow-hidden bg-white shadow-sm border border-[#E2E8F0]">
                {effectiveOgImage ? (
                  <img
                    src={effectiveOgImage}
                    alt={seoDraft.heroAltText || brandName}
                    className="w-full aspect-[1.91/1] object-cover"
                  />
                ) : (
                  <div className="w-full aspect-[1.91/1] bg-[#F1F5F9] flex items-center justify-center text-xs text-[#64748B] font-semibold">
                    {isAr ? 'اختر صورة مشاركة بالأسفل (1200×630)' : 'Select a share image below (1200×630)'}
                  </div>
                )}
                <div className="p-3 bg-[#F8FAFC] space-y-1">
                  <p dir="ltr" className="text-[11px] text-[#64748B] truncate text-start">
                    {subdomainUrl.replace(/^https?:\/\//, '').replace(/\/+$/, '')}
                  </p>
                  <p dir="auto" className="text-sm font-extrabold text-[#0B1120] line-clamp-1">{effectiveTitle}</p>
                  <p dir="auto" className="text-xs text-[#475569] line-clamp-2 leading-relaxed">{effectiveDescription}</p>
                </div>
              </div>
            </div>
          ) : (
            <div
              className={`rounded-2xl border border-[#E2E8F0] bg-[#FAFAFA] p-4 sm:p-5 ${
                previewMode === 'google_mobile' ? 'max-w-[390px] mx-auto shadow-sm' : ''
              }`}
            >
              <div className="flex items-center gap-2.5 mb-2">
                <div className="w-7 h-7 rounded-full bg-white border border-[#E2E8F0] flex items-center justify-center shrink-0">
                  <Globe className="w-3.5 h-3.5 text-[#64748B]" />
                </div>
                <div className="min-w-0">
                  <p dir="auto" className="text-xs font-bold text-[#202124] truncate">{brandName}</p>
                  <p dir="ltr" className="text-[11px] text-[#4D5156] truncate text-start">
                    {displayUrl}
                  </p>
                </div>
              </div>
              <p dir="auto" className="text-[17px] leading-snug font-bold text-[#1A0DAB] hover:underline cursor-default line-clamp-1">
                {effectiveTitle}
              </p>
              <p dir="auto" className="text-xs text-[#4D5156] mt-1 leading-relaxed line-clamp-2">
                {effectiveDescription}
              </p>
              {seoDraft.includeFaqSchema !== false && (project.pages.faq || []).length > 0 && (
                <div className="mt-2.5 pt-2 border-t border-[#E5E7EB] space-y-1">
                  {project.pages.faq.slice(0, 2).map((f) => (
                    <div key={f.id} className="flex items-center justify-between gap-2 text-[11px] text-[#3C4043]">
                      <span className="truncate">{f.question}</span>
                      <ChevronDown className="w-3 h-3 text-[#70757A] shrink-0" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Card 2: مشاركة رابط المتجر */}
      <section ref={sectionRefs.social} className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-base font-extrabold text-[#0B1120]">
            {isAr ? 'مشاركة رابط المتجر' : 'Social Link Share Image'}
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            {isAr
              ? 'الصورة التي تظهر عند مشاركة رابط متجرك على واتساب وفيسبوك.'
              : 'The preview image displayed when shoppers share your store on WhatsApp and Facebook.'}
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => handleOgFileChange(e.target.files)}
        />

        <div className="flex flex-col sm:flex-row items-start gap-4">
          <div className="w-full sm:w-52 shrink-0 aspect-[1.91/1] rounded-2xl border-2 border-dashed border-[#CBD5E1] bg-[#F8FAFC] overflow-hidden flex items-center justify-center relative">
            {seoDraft.ogImage ? (
              <>
                <img
                  src={seoDraft.ogImage}
                  alt={seoDraft.heroAltText || brandName}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => updateSeo({ ogImage: '' })}
                  className="absolute top-2 end-2 w-7 h-7 rounded-full bg-[#0B1120]/80 hover:bg-rose-600 text-white flex items-center justify-center transition-colors"
                  aria-label={isAr ? 'إزالة صورة المشاركة' : 'Remove share image'}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <ImagePlus className="w-7 h-7 text-[#94A3B8]" />
            )}
          </div>

          <div className="flex-1 space-y-2.5">
            <p className="text-xs font-extrabold text-[#0B1120]">
              {isAr ? 'صورة مشاركة الرابط' : 'Link Preview Image'}
            </p>
            <p className="text-xs text-[#64748B] leading-relaxed">
              {isAr
                ? 'يفضّل مقاس 1200×630 بكسل، المناسب لواتساب وفيسبوك. تظهر مع رابط الصفحة الرئيسية والصفحات التي ليس لها صورة. إن تركتها فارغة نختار صورة من صفحتك الرئيسية.'
                : 'Recommended 1200×630 px for WhatsApp & Facebook. Falls back to your hero photo if empty.'}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 rounded-xl bg-white hover:bg-[#F8FAFC] border border-[#CBD5E1] text-xs font-extrabold text-[#0B1120] inline-flex items-center gap-1.5"
              >
                <ImagePlus className="w-4 h-4 text-[#2563EB]" />
                {isAr ? 'اختيار صورة' : 'Choose Image'}
              </button>
              {project.pages.heroImage && (
                <button
                  type="button"
                  onClick={() => updateSeo({ ogImage: project.pages.heroImage })}
                  className="px-3.5 py-2 rounded-xl bg-[#EEF2FF] hover:bg-[#E0E7FF] text-xs font-bold text-[#2563EB]"
                >
                  {isAr ? 'استخدام صورة الواجهة' : 'Use Hero Image'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowOgUrlInput((v) => !v)}
                className="px-3 py-2 rounded-xl text-xs font-bold text-[#475569] hover:text-[#0B1120]"
              >
                {isAr ? 'رابط مباشر' : 'Direct URL'}
              </button>
            </div>
            {showOgUrlInput && (
              <div className="flex gap-2 pt-1">
                <input
                  type="url"
                  dir="ltr"
                  value={ogUrlInput}
                  onChange={(e) => setOgUrlInput(e.target.value)}
                  placeholder="https://example.com/share-banner.jpg"
                  className="flex-1 px-3 py-2 text-xs border border-[#CBD5E1] rounded-xl text-start"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (ogUrlInput.trim()) {
                      updateSeo({ ogImage: ogUrlInput.trim() });
                      setOgUrlInput('');
                      setShowOgUrlInput(false);
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#0B1120] text-white text-xs font-bold shrink-0"
                >
                  {isAr ? 'تطبيق' : 'Apply'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Alt Text for Google Images */}
        <div className="pt-3 border-t border-[#F1F5F9] space-y-1.5">
          <label htmlFor="seo-alt-input" className="text-xs font-extrabold text-[#0B1120]">
            {isAr ? 'وصف الصورة الرئيسية (Alt Text لبحث صور جوجل)' : 'Hero Image Alt Text (Google Images)'}
          </label>
          <input
            id="seo-alt-input"
            type="text"
            maxLength={140}
            value={seoDraft.heroAltText}
            onChange={(e) => updateSeo({ heroAltText: e.target.value })}
            placeholder={
              isAr
                ? `مثال: تشكيلة ${project.analysis.businessCategory || 'منتجات'} من ${brandName}`
                : `e.g. ${brandName} ${project.analysis.businessCategory || 'collection'}`
            }
            className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#2563EB]"
          />
        </div>
      </section>

      {/* Card 3: إثبات ملكية المتجر في جوجل (Search Console) */}
      <section ref={sectionRefs.verify} className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-base font-extrabold text-[#0B1120]">
            {isAr ? 'إثبات ملكية المتجر في جوجل (Search Console)' : 'Google Search Console Verification'}
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            {isAr
              ? 'يثبت لجوجل أن المتجر لك، فتتابع ظهوره وكلمات البحث التي تجلب عملاء من Search Console.'
              : 'Verify ownership with Google to track clicks, impressions, and top queries.'}
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="seo-verify-input" className="text-xs font-extrabold text-[#0B1120]">
              {isAr ? 'كود التحقق' : 'Verification Code'}{' '}
              <span className="font-normal text-[#64748B]">({isAr ? 'اختياري' : 'optional'})</span>
            </label>
            <button
              type="button"
              onClick={() => setVerifyHelpOpen((v) => !v)}
              className="text-[11px] font-bold text-[#2563EB] hover:underline inline-flex items-center gap-1"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              {isAr ? 'أين أجد الكود؟' : 'Where do I find it?'}
            </button>
          </div>
          <input
            id="seo-verify-input"
            type="text"
            dir="ltr"
            value={rawVerifyInput}
            onChange={(e) => {
              setRawVerifyInput(e.target.value);
              updateSeo({ googleVerificationCode: extractGoogleVerificationToken(e.target.value) });
            }}
            placeholder='<meta name="google-site-verification" content="...">'
            className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#2563EB] text-start font-mono"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-[#64748B]">
              {isAr
                ? 'ألصق علامة HTML كاملة، أو الكود الذي بداخل content فقط.'
                : 'Paste the full meta tag or just the value inside content="...".'}
            </p>
            {extractedToken && (
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold inline-flex items-center gap-1">
                <Check className="w-3 h-3" />
                {isAr ? `كود جاهز: ${extractedToken.slice(0, 14)}${extractedToken.length > 14 ? '…' : ''}` : 'Valid token ready'}
              </span>
            )}
          </div>
        </div>

        {verifyHelpOpen && (
          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-2 text-xs text-[#334155]">
            <p className="font-extrabold text-[#0B1120]">
              {isAr ? '3 خطوات سهلة لربط متجرك بجوجل:' : '3 quick steps:'}
            </p>
            <ol className="list-decimal list-inside space-y-1.5 leading-relaxed">
              <li>
                {isAr
                  ? 'افتح Google Search Console واختر «بادئة عنوان URL» ثم أدخل رابط متجرك.'
                  : 'Open Google Search Console, choose URL prefix, and enter your store URL.'}
              </li>
              <li>
                {isAr
                  ? 'اختر طريقة «علامة HTML» وانسخ السطر الذي يبدأ بـ <meta name="google-site-verification".'
                  : 'Select HTML tag verification and copy the meta tag.'}
              </li>
              <li>
                {isAr
                  ? 'ألصق الكود في الخانة بالأعلى واضغط «حفظ التغييرات» ثم اضغط تحقق في جوجل.'
                  : 'Paste it above, click Save Changes, then click Verify in Google.'}
              </li>
            </ol>
          </div>
        )}

        {/* Indexing control */}
        <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#0B1120]">
              {isAr ? 'السماح لجوجل بفهرسة المتجر' : 'Allow Search Engine Indexing'}
            </p>
            <p className="text-[11px] text-[#64748B] mt-0.5">
              {isAr
                ? 'أوقفه مؤقتًا فقط إذا كنت لا تزال تجهّز المنتجات ولا تريد ظهور المتجر الآن.'
                : 'Turn off temporarily while your store is still under construction.'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={seoDraft.allowIndexing !== false}
            onClick={() => updateSeo({ allowIndexing: seoDraft.allowIndexing === false })}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border shrink-0 transition-colors ${
              seoDraft.allowIndexing !== false
                ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                : 'bg-[#F1F5F9] border-[#CBD5E1] text-[#475569]'
            }`}
          >
            {seoDraft.allowIndexing !== false
              ? isAr ? 'مفعّل' : 'On'
              : isAr ? 'موقوف' : 'Off'}
          </button>
        </div>
      </section>

      {/* Card 4: حقول جوجل في المنتجات والأقسام */}
      <section ref={sectionRefs.items} className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-extrabold text-[#0B1120]">
              {isAr ? 'حقول جوجل في المنتجات والأقسام' : 'Product & Category Google Fields'}
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              {isAr
                ? 'عنوان ووصف لكل منتج وقسم، لمن يريد التحكم فيهما بنفسه.'
                : 'Customize Google title and description per product and category.'}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 pt-1">
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#0B1120]">
              {isAr ? 'إظهار حقول جوجل في المنتجات والأقسام' : 'Show Google SEO fields on products & categories'}
            </p>
            <p className="text-[11px] text-[#64748B] mt-0.5">
              {isAr
                ? 'يضيف «الظهور في جوجل» إلى صفحة المنتج وقسم الأقسام. إيقافه يخفي الحقول فقط ولا يحذف ما كتبته.'
                : 'Adds Google SEO inputs to products and categories. Turning off hides fields without deleting saved values.'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={Boolean(seoDraft.enableItemSeoFields)}
            onClick={() => updateSeo({ enableItemSeoFields: !seoDraft.enableItemSeoFields })}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold border shrink-0 transition-colors ${
              seoDraft.enableItemSeoFields
                ? 'bg-[#EEF2FF] border-[#2563EB] text-[#2563EB]'
                : 'bg-[#F1F5F9] border-[#CBD5E1] text-[#475569]'
            }`}
          >
            {seoDraft.enableItemSeoFields
              ? isAr ? 'مفعّل' : 'On'
              : isAr ? 'موقوف' : 'Off'}
          </button>
        </div>

        {seoDraft.enableItemSeoFields && (
          <div className="pt-4 border-t border-[#E2E8F0] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-xl bg-[#F1F5F9] p-1 gap-1">
                <button
                  type="button"
                  onClick={() => setItemSeoSubTab('products')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    itemSeoSubTab === 'products' ? 'bg-white text-[#0B1120] shadow-sm' : 'text-[#64748B]'
                  }`}
                >
                  {isAr ? `المنتجات (${project.products.length})` : `Products (${project.products.length})`}
                </button>
                <button
                  type="button"
                  onClick={() => setItemSeoSubTab('categories')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    itemSeoSubTab === 'categories' ? 'bg-white text-[#0B1120] shadow-sm' : 'text-[#64748B]'
                  }`}
                >
                  {isAr ? `الأقسام (${categoriesList.length})` : `Categories (${categoriesList.length})`}
                </button>
              </div>
              {itemSeoSubTab === 'products' && project.products.length > 0 && (
                <button
                  type="button"
                  onClick={handleAutoFillAllProducts}
                  className="px-3.5 py-2 rounded-xl bg-[#EEF2FF] hover:bg-[#E0E7FF] text-[#2563EB] text-xs font-extrabold inline-flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {isAr ? 'توليد تلقائي للمنتجات الناقصة' : 'Auto-Fill Missing Products'}
                </button>
              )}
            </div>

            {itemSeoSubTab === 'products' ? (
              project.products.length === 0 ? (
                <p className="text-xs text-[#64748B] py-4 text-center bg-[#F8FAFC] rounded-xl">
                  {isAr ? 'أضف منتجات أولاً لتخصيص ظهور كل منتج في جوجل.' : 'Add products first to customize per-product SEO.'}
                </p>
              ) : (
                <div className="space-y-3 max-h-[420px] overflow-y-auto pe-1">
                  {project.products.map((prod) => {
                    const draft = productDrafts[prod.id] || { seoTitle: '', seoDescription: '', imageAlt: '' };
                    return (
                      <div key={prod.id} className="rounded-xl border border-[#E2E8F0] p-4 bg-[#FAFAFA] space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {prod.images[0] && (
                              <img src={prod.images[0]} alt="" className="w-9 h-9 rounded-lg object-cover border border-[#E2E8F0] shrink-0" />
                            )}
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold text-[#0B1120] truncate">{prod.name}</p>
                              <p className="text-[11px] text-[#64748B] truncate">{prod.category}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const s = suggestProductSeo(prod, brandName, project.currency, isAr);
                              updateProductDraft(prod.id, s);
                            }}
                            className="text-[11px] font-bold text-[#2563EB] hover:underline shrink-0 inline-flex items-center gap-1"
                          >
                            <Sparkles className="w-3 h-3" />
                            {isAr ? 'اقتراح' : 'Suggest'}
                          </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            maxLength={70}
                            value={draft.seoTitle}
                            onChange={(e) => updateProductDraft(prod.id, { seoTitle: e.target.value })}
                            placeholder={isAr ? 'عنوان المنتج في جوجل (اختياري)' : 'Product Google title'}
                            className="w-full px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-lg"
                          />
                          <input
                            type="text"
                            maxLength={130}
                            value={draft.imageAlt}
                            onChange={(e) => updateProductDraft(prod.id, { imageAlt: e.target.value })}
                            placeholder={isAr ? 'وصف صورة المنتج Alt Text' : 'Image alt text'}
                            className="w-full px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-lg"
                          />
                        </div>
                        <textarea
                          rows={2}
                          maxLength={170}
                          value={draft.seoDescription}
                          onChange={(e) => updateProductDraft(prod.id, { seoDescription: e.target.value })}
                          placeholder={isAr ? 'وصف المنتج في نتائج البحث (70–160 حرف)' : 'Product meta description'}
                          className="w-full px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-lg"
                        />
                      </div>
                    );
                  })}
                </div>
              )
            ) : categoriesList.length === 0 ? (
              <p className="text-xs text-[#64748B] py-4 text-center bg-[#F8FAFC] rounded-xl">
                {isAr ? 'لا توجد أقسام بعد.' : 'No categories yet.'}
              </p>
            ) : (
              <div className="space-y-3">
                {categoriesList.map((cat) => {
                  const entry = seoDraft.categorySeo?.[cat] || { title: '', description: '' };
                  return (
                    <div key={cat} className="rounded-xl border border-[#E2E8F0] p-4 bg-[#FAFAFA] space-y-2.5">
                      <p className="text-xs font-extrabold text-[#0B1120]">{cat}</p>
                      <input
                        type="text"
                        maxLength={70}
                        value={entry.title || ''}
                        onChange={(e) => updateCategorySeo(cat, { title: e.target.value })}
                        placeholder={isAr ? `مثال: ${cat} — تسوق أونلاين من ${brandName}` : `${cat} | ${brandName}`}
                        className="w-full px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-lg"
                      />
                      <textarea
                        rows={2}
                        maxLength={170}
                        value={entry.description || ''}
                        onChange={(e) => updateCategorySeo(cat, { description: e.target.value })}
                        placeholder={isAr ? `وصف قسم ${cat} في جوجل...` : `Google description for ${cat}`}
                        className="w-full px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-lg"
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Card 5: أفكار وأدوات سيو متقدمة (Sitemap, Robots, Schema.org, Egypt Tips) */}
      <section ref={sectionRefs.schema} className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="text-base font-extrabold text-[#0B1120]">
            {isAr ? 'أدوات سيو متقدمة لرفع ترتيب متجرك' : 'Advanced SEO Tools'}
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            {isAr
              ? 'ملفات جاهزة لمحركات البحث وبيانات منظّمة تظهر الأسعار والأسئلة الشائعة مباشرة في جوجل.'
              : 'Live sitemap, robots.txt, and Schema.org rich snippets generated automatically.'}
          </p>
        </div>

        {/* Live Sitemap & Robots.txt */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#0B1120] inline-flex items-center gap-1.5">
                <FileCode2 className="w-4 h-4 text-[#2563EB]" />
                {isAr ? 'خريطة الموقع (Sitemap.xml)' : 'Sitemap.xml'}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                {isAr ? 'تلقائية' : 'Live'}
              </span>
            </div>
            <p className="text-[11px] text-[#64748B] leading-relaxed">
              {isAr
                ? 'تشمل متجرك، كل المنتجات، وصفحات الهبوط المنشورة. أضف رابطها في Search Console لتسريع الأرشفة.'
                : 'Lists your storefront, products, and published landing pages for faster indexing.'}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => copyWithFeedback('sitemap', sitemapEndpointUrl)}
                className="px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1] text-[11px] font-bold text-[#0B1120] inline-flex items-center gap-1"
              >
                <Copy className="w-3 h-3" />
                {copiedKey === 'sitemap' ? (isAr ? 'تم النسخ' : 'Copied') : (isAr ? 'نسخ الرابط' : 'Copy URL')}
              </button>
              <a
                href={sitemapEndpointUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-[#EEF2FF] text-[11px] font-bold text-[#2563EB] inline-flex items-center gap-1"
              >
                <ExternalLink className="w-3 h-3" />
                {isAr ? 'فتح' : 'Open'}
              </a>
              <a
                href={sitemapEndpointUrl}
                download={`${project.preview.slug}-sitemap.xml`}
                className="px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1] text-[11px] font-bold text-[#475569] inline-flex items-center gap-1"
              >
                <Download className="w-3 h-3" />
                XML
              </a>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#0B1120] inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#6D28D9]" />
                {isAr ? 'ملف robots.txt' : 'Robots.txt'}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#EEF2FF] text-[#2563EB] text-[10px] font-bold">
                {seoDraft.allowIndexing !== false ? (isAr ? 'مسموح' : 'Allow') : (isAr ? 'محجوب' : 'Disallow')}
              </span>
            </div>
            <p className="text-[11px] text-[#64748B] leading-relaxed">
              {isAr
                ? 'يوجه عناكب جوجل لصفحات المتجر ويحجب لوحة الإدارة تلقائيًا لحماية خصوصيتك.'
                : 'Guides Googlebot to your store pages while keeping your admin routes private.'}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => copyWithFeedback('robots', robotsEndpointUrl)}
                className="px-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1] text-[11px] font-bold text-[#0B1120] inline-flex items-center gap-1"
              >
                <Copy className="w-3 h-3" />
                {copiedKey === 'robots' ? (isAr ? 'تم النسخ' : 'Copied') : (isAr ? 'نسخ الرابط' : 'Copy URL')}
              </button>
              <a
                href={robotsEndpointUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-[#EEF2FF] text-[11px] font-bold text-[#2563EB] inline-flex items-center gap-1"
              >
                <ExternalLink className="w-3 h-3" />
                {isAr ? 'فتح' : 'Open'}
              </a>
            </div>
          </div>
        </div>

        {/* Rich Snippets Schema.org Toggles */}
        <div className="space-y-2.5 pt-2 border-t border-[#F1F5F9]">
          <p className="text-xs font-extrabold text-[#0B1120]">
            {isAr ? 'النتائج المميزة في جوجل (Rich Snippets / Schema.org)' : 'Google Rich Snippets (Schema.org)'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="p-3.5 rounded-xl border border-[#E2E8F0] flex items-start justify-between gap-3 cursor-pointer hover:border-[#2563EB] transition-colors">
              <div>
                <p className="text-xs font-bold text-[#0B1120]">
                  {isAr ? 'بيانات المنتجات والأسعار' : 'Product Price & Stock Schema'}
                </p>
                <p className="text-[11px] text-[#64748B] mt-0.5">
                  {isAr ? 'تظهر السعر والتوفر بالجنيه تحت رابط متجرك في جوجل.' : 'Shows price & availability directly in search results.'}
                </p>
              </div>
              <input
                type="checkbox"
                checked={seoDraft.includeProductSchema !== false}
                onChange={(e) => updateSeo({ includeProductSchema: e.target.checked })}
                className="mt-0.5 w-4 h-4 accent-[#2563EB] shrink-0"
              />
            </label>
            <label className="p-3.5 rounded-xl border border-[#E2E8F0] flex items-start justify-between gap-3 cursor-pointer hover:border-[#2563EB] transition-colors">
              <div>
                <p className="text-xs font-bold text-[#0B1120]">
                  {isAr ? 'الأسئلة الشائعة (FAQ Schema)' : 'FAQ Accordion Rich Result'}
                </p>
                <p className="text-[11px] text-[#64748B] mt-0.5">
                  {isAr ? 'تعرض أسئلتك الشائعة كقائمة منسدلة داخل نتائج بحث جوجل.' : 'Displays store FAQs expandable right under Google results.'}
                </p>
              </div>
              <input
                type="checkbox"
                checked={seoDraft.includeFaqSchema !== false}
                onChange={(e) => updateSeo({ includeFaqSchema: e.target.checked })}
                className="mt-0.5 w-4 h-4 accent-[#2563EB] shrink-0"
              />
            </label>
          </div>
        </div>

        {/* Egypt E-commerce SEO Quick Ideas (Collapsible) */}
        <div className="rounded-xl border border-[#E2E8F0] overflow-hidden">
          <button
            type="button"
            onClick={() => setTipsOpen((v) => !v)}
            className="w-full px-4 py-3 bg-[#F8FAFC] hover:bg-[#F1F5F9] flex items-center justify-between gap-2 text-start"
          >
            <span className="text-xs font-extrabold text-[#0B1120] inline-flex items-center gap-1.5">
              <Lightbulb className="w-4 h-4 text-amber-500" />
              {isAr ? 'أفكار سيو عملية ترفع مبيعات متجرك في مصر' : 'Practical SEO Tips for Egypt Stores'}
            </span>
            <ChevronDown className={`w-4 h-4 text-[#64748B] transition-transform ${tipsOpen ? 'rotate-180' : ''}`} />
          </button>
          {tipsOpen && (
            <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-[#334155] leading-relaxed bg-white border-t border-[#E2E8F0]">
              <div className="p-3 rounded-xl bg-[#F8FAFC] space-y-1">
                <p className="font-extrabold text-[#0B1120]">{isAr ? '1. استهدف اسم المدينة والدفع' : '1. Local & Payment Terms'}</p>
                <p>{isAr ? 'العميل المصري بيبحث بـ «القاهرة» أو «الإسكندرية» أو «دفع عند الاستلام». اذكرها طبيعيًا في العنوان والوصف.' : 'Add your city and payment perks like Cash on Delivery.'}</p>
              </div>
              <div className="p-3 rounded-xl bg-[#F8FAFC] space-y-1">
                <p className="font-extrabold text-[#0B1120]">{isAr ? '2. حوّل أسئلة واتساب لـ FAQ' : '2. Turn WhatsApp Qs into FAQ'}</p>
                <p>{isAr ? 'أكثر أسئلة تتكرر في الرسايل (المقاسات، مدة الشحن، الاستبدال) أضفها في الأسئلة الشائعة عشان تظهر في جوجل.' : 'Add common WhatsApp questions to your store FAQ for rich results.'}</p>
              </div>
              <div className="p-3 rounded-xl bg-[#F8FAFC] space-y-1">
                <p className="font-extrabold text-[#0B1120]">{isAr ? '3. لا تترك وصف المنتج فاضي' : '3. Clean Product Descriptions'}</p>
                <p>{isAr ? 'جوجل لا يقرأ كابشن إنستجرام المليء بالإيموجي جيدًا — استخدم زر التوليد التلقائي بالأسفل لكتابة عنوان ووصف واضح.' : 'Replace raw emoji captions with clear product titles and descriptions.'}</p>
              </div>
            </div>
          )}
        </div>

        {/* Collapsible Technical Code Drawer */}
        <div className="rounded-xl border border-[#E2E8F0] overflow-hidden">
          <button
            type="button"
            onClick={() => setDevCodeOpen((v) => !v)}
            className="w-full px-4 py-3 bg-[#F8FAFC] hover:bg-[#F1F5F9] flex items-center justify-between gap-2 text-start"
          >
            <span className="text-xs font-extrabold text-[#0B1120] inline-flex items-center gap-1.5">
              <Code2 className="w-4 h-4 text-[#2563EB]" />
              {isAr ? 'أكواد الميتا و Schema الجاهزة (للمطورين)' : 'Generated Meta & JSON-LD Code'}
            </span>
            <ChevronDown className={`w-4 h-4 text-[#64748B] transition-transform ${devCodeOpen ? 'rotate-180' : ''}`} />
          </button>
          {devCodeOpen && (
            <div className="p-4 space-y-3 bg-white border-t border-[#E2E8F0]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-lg bg-[#F1F5F9] p-0.5 gap-0.5">
                  <button
                    type="button"
                    onClick={() => setDevCodeMode('meta')}
                    className={`px-3 py-1 rounded-md text-[11px] font-bold ${
                      devCodeMode === 'meta' ? 'bg-white text-[#0B1120] shadow-sm' : 'text-[#64748B]'
                    }`}
                  >
                    HTML Meta Tags
                  </button>
                  <button
                    type="button"
                    onClick={() => setDevCodeMode('jsonld')}
                    className={`px-3 py-1 rounded-md text-[11px] font-bold ${
                      devCodeMode === 'jsonld' ? 'bg-white text-[#0B1120] shadow-sm' : 'text-[#64748B]'
                    }`}
                  >
                    Schema JSON-LD
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    copyWithFeedback('code', devCodeMode === 'meta' ? metaHtml : jsonLd)
                  }
                  className="px-3 py-1.5 rounded-lg bg-[#EEF2FF] text-[#2563EB] text-[11px] font-bold inline-flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" />
                  {copiedKey === 'code' ? (isAr ? 'تم النسخ' : 'Copied') : (isAr ? 'نسخ الكود' : 'Copy Code')}
                </button>
              </div>
              <pre dir="ltr" className="text-[11px] bg-[#0B1120] text-[#E2E8F0] p-4 rounded-xl overflow-x-auto max-h-64 text-start leading-relaxed">
                {devCodeMode === 'meta' ? metaHtml : jsonLd}
              </pre>
            </div>
          )}
        </div>
      </section>

      {/* Bottom Save Status Bar (matches user screenshot) */}
      <div className="sticky bottom-3 z-20 rounded-2xl bg-white/95 backdrop-blur border border-[#E2E8F0] shadow-lg px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-bold">
          <span
            className={`w-2.5 h-2.5 rounded-full ${dirty ? 'bg-amber-500' : 'bg-emerald-500'}`}
          />
          <span className={dirty ? 'text-amber-700' : 'text-[#475569]'}>
            {dirty
              ? isAr
                ? 'لديك تغييرات غير محفوظة'
                : 'You have unsaved changes'
              : isAr
                ? 'كل التغييرات محفوظة'
                : 'All changes saved'}
          </span>
        </div>
        <button
          type="button"
          disabled={saving || !dirty}
          onClick={() => void handleSave()}
          className={`px-6 py-2.5 rounded-xl text-xs font-extrabold transition-all inline-flex items-center gap-1.5 ${
            dirty && !saving
              ? 'bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-white shadow-sm hover:opacity-95'
              : 'bg-[#E2E8F0] text-[#64748B] cursor-not-allowed'
          }`}
        >
          {saving
            ? isAr
              ? 'جاري الحفظ...'
              : 'Saving...'
            : isAr
              ? 'حفظ التغييرات'
              : 'Save Changes'}
        </button>
      </div>
    </div>
  );
}
