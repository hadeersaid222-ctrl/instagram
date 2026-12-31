import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  ImagePlus,
  MoreHorizontal,
  Palette,
  Pencil,
  Plus,
  Save,
  Search,
  Star,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { AppLanguage, BrandItem, StoreProject } from '../types/store';
import {
  countProductsInBrand,
  createUniqueBrandSlug,
  getBrandMonogram,
  sanitizeBrandLogoUrl,
  sanitizeBrandSlug,
} from '../utils/brandsManager';
import { SafeImage } from './SafeImage';

interface BrandsManagerProps {
  project: StoreProject;
  subdomainUrl: string;
  lang: AppLanguage;
  onUpdateProject: (updated: StoreProject) => void;
  onOpenDesignStudio: () => void;
  onNotify?: (message: string) => void;
}

export function BrandsManager({
  project,
  subdomainUrl,
  lang,
  onUpdateProject,
  onOpenDesignStudio,
  onNotify,
}: BrandsManagerProps) {
  const isAr = lang === 'ar';
  const brandColor =
    project.commerce?.storeDesign?.primaryColor ||
    project.analysis?.colors?.primary ||
    '#0F3D34';

  const savedBrands = useMemo(
    () => (Array.isArray(project.commerce?.brands) ? project.commerce.brands : []),
    [project.commerce?.brands]
  );

  const [brands, setBrands] = useState<BrandItem[]>(savedBrands);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [query, setQuery] = useState('');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Add/Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formSlug, setFormSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [formLogoUrl, setFormLogoUrl] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formVisible, setFormVisible] = useState(true);
  const [formFeatured, setFormFeatured] = useState(true);
  const [formError, setFormError] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setBrands(savedBrands);
  }, [savedBrands]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    if (openMenuId) document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [openMenuId]);

  const filteredBrands = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return brands;
    return brands.filter(
      (b) => b.name.toLowerCase().includes(q) || b.slug.toLowerCase().includes(q)
    );
  }, [brands, query]);

  const storeImages = useMemo(
    () =>
      Array.from(
        new Set(
          [
            project.pages?.heroImage,
            ...(project.products || []).flatMap((p) => p.images || []),
          ].filter(Boolean) as string[]
        )
      ).slice(0, 8),
    [project.pages?.heroImage, project.products]
  );

  const persistBrands = async (next: BrandItem[], msg?: string) => {
    setSaving(true);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}/commerce`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brands: next }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || (isAr ? 'تعذر حفظ الماركات.' : 'Could not save brands.'));
      }
      if (data.project) onUpdateProject(data.project);
      setBrands(data.commerce?.brands || next);
      onNotify?.(msg || (isAr ? 'تم حفظ الماركات' : 'Brands saved'));
      return true;
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : isAr ? 'حدث خطأ أثناء الحفظ.' : 'Error saving.'
      );
      return false;
    } finally {
      setSaving(false);
    }
  };

  const openAddModal = () => {
    setEditingId(null);
    setFormName('');
    setFormSlug('');
    setSlugTouched(false);
    setFormLogoUrl('');
    setFormDesc('');
    setFormVisible(true);
    setFormFeatured(true);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (brand: BrandItem) => {
    setOpenMenuId(null);
    setEditingId(brand.id);
    setFormName(brand.name);
    setFormSlug(brand.slug);
    setSlugTouched(true);
    setFormLogoUrl(brand.logoUrl || '');
    setFormDesc(brand.description || '');
    setFormVisible(brand.visible);
    setFormFeatured(brand.featuredOnHome !== false);
    setFormError('');
    setModalOpen(true);
  };

  const handleUploadLogo = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError(isAr ? 'من فضلك اختر صورة (PNG أو JPG أو WebP).' : 'Please select an image file.');
      return;
    }
    if (file.size > 250 * 1024) {
      setFormError(
        isAr ? 'حجم الشعار كبير — يفضّل أن يكون أقل من 250 كيلوبايت.' : 'Logo must be under 250 KB.'
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const clean = sanitizeBrandLogoUrl(result);
      if (!clean) {
        setFormError(isAr ? 'صيغة الصورة غير مدعومة.' : 'Unsupported image format.');
        return;
      }
      setFormLogoUrl(clean);
      setFormError('');
    };
    reader.readAsDataURL(file);
  };

  const handleSaveModal = async () => {
    const cleanName = formName.trim().slice(0, 60);
    if (!cleanName) {
      setFormError(isAr ? 'اكتب اسم الماركة الأول.' : 'Enter a brand name.');
      return;
    }
    const duplicate = brands.some(
      (b) => b.id !== editingId && b.name.toLowerCase() === cleanName.toLowerCase()
    );
    if (duplicate) {
      setFormError(isAr ? 'فيه ماركة بنفس الاسم بالفعل.' : 'A brand with this name already exists.');
      return;
    }

    const finalSlug = createUniqueBrandSlug(
      formSlug.trim() || cleanName,
      brands,
      editingId || undefined
    );
    const cleanLogo = sanitizeBrandLogoUrl(formLogoUrl);

    const item: BrandItem = {
      id: editingId || `brand-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      slug: finalSlug,
      ...(cleanLogo ? { logoUrl: cleanLogo } : {}),
      ...(formDesc.trim() ? { description: formDesc.trim().slice(0, 220) } : {}),
      visible: formVisible,
      featuredOnHome: formFeatured,
      updatedAt: new Date().toISOString(),
    };

    const next = editingId
      ? brands.map((b) => (b.id === editingId ? item : b))
      : [item, ...brands];

    const ok = await persistBrands(
      next,
      editingId
        ? isAr
          ? `تم تحديث ماركة «${cleanName}»`
          : `Updated "${cleanName}"`
        : isAr
          ? `تم إضافة ماركة «${cleanName}»`
          : `Added "${cleanName}"`
    );
    if (ok) setModalOpen(false);
  };

  const handleToggleVisible = async (brand: BrandItem) => {
    const next = brands.map((b) =>
      b.id === brand.id ? { ...b, visible: !b.visible, updatedAt: new Date().toISOString() } : b
    );
    await persistBrands(next);
  };

  const handleDelete = async (brand: BrandItem) => {
    setOpenMenuId(null);
    await persistBrands(
      brands.filter((b) => b.id !== brand.id),
      isAr ? `تم حذف ماركة «${brand.name}»` : `Deleted "${brand.name}"`
    );
  };

  const handleCopyBrandLink = async (brand: BrandItem) => {
    setOpenMenuId(null);
    const link = `${subdomainUrl.replace(/\/$/, '')}/?brand=${encodeURIComponent(brand.slug)}`;
    try {
      await navigator.clipboard.writeText(link);
      onNotify?.(isAr ? 'تم نسخ رابط الماركة' : 'Brand link copied');
    } catch {
      onNotify?.(link);
    }
  };

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="max-w-4xl min-w-0 space-y-5 pb-16">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#64748B]">
        <span>{isAr ? 'تنظيم المنتجات' : 'Catalog Setup'}</span>
        <span>‹</span>
        <span className="text-[#0B1120] font-bold">{isAr ? 'الماركات' : 'Brands'}</span>
      </div>

      {/* Header matching reference screenshot */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="text-[28px] sm:text-[32px] font-black text-[#0F2D27] leading-tight">
            {isAr ? 'الماركات' : 'Brands'}
          </h1>
          <p className="text-sm text-[#475569] leading-relaxed">
            {isAr ? (
              <>
                أضف شعار كل ماركة، واعرض الماركات في الصفحة الرئيسية من{' '}
                <button
                  type="button"
                  onClick={onOpenDesignStudio}
                  className="font-extrabold text-[#0F5144] hover:underline inline-flex items-center gap-1"
                >
                  <span>تصميم المتجر</span>
                </button>
                .
              </>
            ) : (
              'Add each brand logo and showcase brands on your storefront home page.'
            )}
          </p>
        </div>

        {brands.length > 0 && (
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F59E0B] hover:bg-[#D97706] text-[#0B1120] text-sm font-extrabold shadow-sm transition-colors shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>{isAr ? 'إضافة ماركة' : 'Add Brand'}</span>
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* === EMPTY STATE MATCHING REFERENCE SCREENSHOT === */}
      {brands.length === 0 ? (
        <section className="bg-white rounded-[24px] border border-[#E2E8F0] shadow-xs px-6 py-16 flex flex-col items-center justify-center text-center space-y-4">
          {/* Custom soft mint circle + dark teal tag + amber star illustration */}
          <div className="relative w-24 h-24 rounded-full bg-[#EAF4F1] flex items-center justify-center">
            <Tag className="w-12 h-12 text-[#0F3D34] fill-[#0F3D34] -rotate-12" />
            <span className="absolute bottom-5 end-4 w-7 h-7 rounded-full bg-[#F59E0B] border-2 border-[#EAF4F1] flex items-center justify-center shadow-xs">
              <Star className="w-3.5 h-3.5 text-white fill-white" />
            </span>
            <span className="absolute top-4 end-3 text-[#4EA892] text-sm font-black leading-none">
              ✦
            </span>
          </div>

          <div className="space-y-1">
            <h2 className="text-lg font-black text-[#0F2D27]">
              {isAr ? 'لا توجد ماركات بعد' : 'No brands yet'}
            </h2>
            <p className="text-xs sm:text-sm text-[#475569]">
              {isAr
                ? 'أضف الماركات التي تبيعها ليصل عملاؤك إلى منتجاتها.'
                : 'Add the brands you carry so shoppers can browse by brand.'}
            </p>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-[#F59E0B] hover:bg-[#D97706] text-[#0B1120] text-sm font-extrabold shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>{isAr ? 'إضافة ماركة' : 'Add Brand'}</span>
          </button>
        </section>
      ) : (
        /* === BRANDS LIST === */
        <section className="bg-white rounded-[22px] border border-[#E2E8F0] shadow-xs overflow-visible">
          <div className="px-6 py-4 border-b border-[#F1F5F9] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-[#0F2D27]">
                {isAr ? `الماركات المضافة (${brands.length})` : `Brands (${brands.length})`}
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                {isAr
                  ? 'كل ماركة تقدر تربطها بمنتجاتك وتشارك رابطها المباشر.'
                  : 'Link brands to products and share direct brand filter URLs.'}
              </p>
            </div>

            {brands.length >= 3 && (
              <div className="relative w-full sm:w-56">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute start-3 top-1/2 -translate-y-1/2" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={isAr ? 'ابحث باسم الماركة...' : 'Search brands...'}
                  className="w-full ps-8 pe-3 py-1.5 text-xs border border-[#CBD5E1] rounded-full focus:outline-none focus:border-[#0F5144]"
                />
              </div>
            )}
          </div>

          <div className="divide-y divide-[#F1F5F9]">
            {filteredBrands.map((brand) => {
              const prodCount = countProductsInBrand(brand, project.products || []);
              return (
                <div
                  key={brand.id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAFDFC] transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    {brand.logoUrl ? (
                      <div className="w-12 h-12 rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden shrink-0 flex items-center justify-center p-1">
                        <SafeImage
                          src={brand.logoUrl}
                          alt={brand.name}
                          className="w-full h-full object-contain"
                        />
                      </div>
                    ) : (
                      <div
                        className="w-12 h-12 rounded-2xl text-white text-sm font-black shrink-0 flex items-center justify-center"
                        style={{ backgroundColor: brandColor }}
                      >
                        {getBrandMonogram(brand.name)}
                      </div>
                    )}

                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p dir="auto" className="text-[15px] font-extrabold text-[#0B1120]">
                          {brand.name}
                        </p>
                        {brand.featuredOnHome && brand.visible && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[10px] font-bold">
                            {isAr ? 'مميزة في الرئيسية' : 'Featured'}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#64748B]">
                        <span dir="ltr" className="font-mono text-[11px]">
                          /brand/{brand.slug}
                        </span>
                        <span className={prodCount > 0 ? 'text-[#0F766E] font-bold' : ''}>
                          {prodCount === 0
                            ? isAr
                              ? 'غير مرتبطة بأي منتج'
                              : 'No linked products'
                            : isAr
                              ? prodCount === 1
                                ? 'مرتبطة بمنتج واحد'
                                : prodCount === 2
                                  ? 'مرتبطة بمنتجين'
                                  : `مرتبطة بـ ${prodCount} منتجات`
                              : `${prodCount} product${prodCount === 1 ? '' : 's'}`}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleToggleVisible(brand)}
                      className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-[#334155]"
                    >
                      <span>{brand.visible ? (isAr ? 'ظاهرة' : 'Visible') : isAr ? 'مخفية' : 'Hidden'}</span>
                      <span
                        className={`w-10 h-5 rounded-full p-0.5 transition-colors flex items-center ${
                          brand.visible ? 'bg-[#0F5144] justify-start' : 'bg-[#CBD5E1] justify-end'
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full bg-white shadow-xs block" />
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditModal(brand)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#CBD5E1] hover:border-[#0F5144] hover:text-[#0F5144] text-xs font-extrabold text-[#0B1120] transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>{isAr ? 'تعديل' : 'Edit'}</span>
                    </button>

                    <div className="relative" ref={openMenuId === brand.id ? menuRef : undefined}>
                      <button
                        type="button"
                        onClick={() =>
                          setOpenMenuId((prev) => (prev === brand.id ? null : brand.id))
                        }
                        className="w-8 h-8 rounded-full hover:bg-[#F1F5F9] text-[#475569] flex items-center justify-center"
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </button>
                      {openMenuId === brand.id && (
                        <div className="absolute end-0 top-full mt-1.5 w-40 rounded-xl bg-white border border-[#E2E8F0] shadow-lg z-30 py-1">
                          <button
                            type="button"
                            onClick={() => handleCopyBrandLink(brand)}
                            className="w-full px-3.5 py-2 text-xs font-bold text-[#0B1120] hover:bg-[#F8FAFC] flex items-center gap-2 text-start"
                          >
                            <Copy className="w-3.5 h-3.5 text-[#64748B]" />
                            <span>{isAr ? 'نسخ الرابط' : 'Copy link'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(brand)}
                            className="w-full px-3.5 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-2 text-start"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{isAr ? 'حذف الماركة' : 'Delete'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Subtle shortcut to Design Studio */}
      {brands.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#64748B]">
          <span>
            {isAr
              ? 'المنتجات المرتبطة بكل ماركة بتظهر تلقائيًا في كروت المتجر عند تفعيل عرض الماركة.'
              : 'Linked brands show automatically on product cards when enabled in Store Design.'}
          </span>
          <button
            type="button"
            onClick={onOpenDesignStudio}
            className="inline-flex items-center gap-1 font-extrabold text-[#0F5144] hover:underline"
          >
            <Palette className="w-3.5 h-3.5" />
            <span>{isAr ? 'تصميم المتجر' : 'Store Design'}</span>
          </button>
        </div>
      )}

      {/* === MODAL: ADD / EDIT BRAND === */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0B1120]/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#E2E8F0] shadow-2xl w-full max-w-lg max-h-[90vh] overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-[#F1F5F9] flex items-center justify-between gap-3">
              <h3 className="text-base font-extrabold text-[#0B1120]">
                {editingId
                  ? isAr
                    ? `تعديل ماركة «${formName || '...'}»`
                    : `Edit "${formName}"`
                  : isAr
                    ? 'إضافة ماركة جديدة'
                    : 'Add Brand'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-full hover:bg-[#F1F5F9] text-[#475569]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
                  {formError}
                </div>
              )}

              {/* Live Brand Tile Preview */}
              <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center gap-3.5">
                {formLogoUrl ? (
                  <div className="w-14 h-14 rounded-2xl bg-white border border-[#E2E8F0] p-1.5 flex items-center justify-center shrink-0">
                    <SafeImage
                      src={formLogoUrl}
                      alt={formName || 'Brand'}
                      className="w-full h-full object-contain"
                    />
                  </div>
                ) : (
                  <div
                    className="w-14 h-14 rounded-2xl text-white text-base font-black flex items-center justify-center shrink-0"
                    style={{ backgroundColor: brandColor }}
                  >
                    {getBrandMonogram(formName || 'M')}
                  </div>
                )}
                <div className="min-w-0">
                  <p dir="auto" className="text-sm font-extrabold text-[#0B1120] truncate">
                    {formName || (isAr ? 'اسم الماركة' : 'Brand Name')}
                  </p>
                  <p dir="ltr" className="text-[11px] font-mono text-[#64748B] truncate text-start">
                    /brand/{sanitizeBrandSlug(formSlug || formName || 'brand')}
                  </p>
                </div>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-extrabold text-[#0B1120]">
                  {isAr ? 'اسم الماركة' : 'Brand Name'}
                </span>
                <input
                  type="text"
                  maxLength={60}
                  dir={formName ? 'auto' : isAr ? 'rtl' : 'ltr'}
                  value={formName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFormName(val);
                    if (!slugTouched) setFormSlug(sanitizeBrandSlug(val));
                    setFormError('');
                  }}
                  placeholder={isAr ? 'مثال: Zara أو قطونيل أو سويفت' : 'e.g. Nike, Zara'}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#0F5144]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-extrabold text-[#0B1120]">
                  {isAr ? 'رابط الماركة (Slug)' : 'URL Slug'}
                </span>
                <input
                  type="text"
                  dir="ltr"
                  maxLength={60}
                  value={formSlug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setFormSlug(e.target.value);
                  }}
                  placeholder="nike"
                  className="w-full px-3.5 py-2 text-xs font-mono border border-[#CBD5E1] rounded-xl text-start focus:outline-none focus:border-[#0F5144]"
                />
              </label>

              {/* Logo Picker (Upload OR URL OR Store Images) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#0B1120]">
                    {isAr ? 'شعار الماركة (اختياري)' : 'Brand Logo (optional)'}
                  </span>
                  {formLogoUrl && (
                    <button
                      type="button"
                      onClick={() => setFormLogoUrl('')}
                      className="text-[11px] font-bold text-rose-600 hover:underline"
                    >
                      {isAr ? 'إزالة الشعار' : 'Remove logo'}
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    className="hidden"
                    onChange={(e) => handleUploadLogo(e.target.files?.[0])}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-extrabold text-[#0F5144] hover:bg-[#D1FAE5]"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isAr ? 'رفع شعار من جهازك' : 'Upload Logo'}</span>
                  </button>
                  <div className="flex-1 min-w-[160px] relative">
                    <ImagePlus className="w-3.5 h-3.5 text-[#64748B] absolute start-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="url"
                      dir="ltr"
                      value={formLogoUrl.startsWith('data:') ? '' : formLogoUrl}
                      onChange={(e) => setFormLogoUrl(e.target.value)}
                      placeholder="https://.../logo.png"
                      className="w-full ps-8 pe-3 py-2 text-xs border border-[#CBD5E1] rounded-xl text-start"
                    />
                  </div>
                </div>

                {storeImages.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[10.5px] font-bold text-[#64748B] me-1">
                      {isAr ? 'أو من صور متجرك:' : 'Or store images:'}
                    </span>
                    {storeImages.slice(0, 6).map((img) => (
                      <button
                        key={img}
                        type="button"
                        onClick={() => setFormLogoUrl(img)}
                        className={`w-9 h-9 rounded-lg overflow-hidden border-2 ${
                          formLogoUrl === img ? 'border-[#0F5144]' : 'border-transparent'
                        }`}
                      >
                        <img src={img} alt="" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-extrabold text-[#0B1120]">
                  {isAr ? 'نبذة مختصرة عن الماركة (اختياري)' : 'Short Description (optional)'}
                </span>
                <textarea
                  rows={2}
                  maxLength={220}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder={isAr ? 'مثال: منتجات قطن مصري 100% أصلية' : 'e.g. Authentic Egyptian cotton'}
                  className="w-full px-3.5 py-2 text-xs border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#0F5144]"
                />
              </label>

              <div className="space-y-2 pt-1">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span className="text-xs font-bold text-[#334155]">
                    {isAr ? 'ظاهرة في المتجر' : 'Visible in store'}
                  </span>
                  <input
                    type="checkbox"
                    checked={formVisible}
                    onChange={(e) => setFormVisible(e.target.checked)}
                    className="w-4 h-4 accent-[#0F5144]"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span className="text-xs font-bold text-[#334155]">
                    {isAr ? 'إبراز الماركة في الصفحة الرئيسية' : 'Feature on homepage'}
                  </span>
                  <input
                    type="checkbox"
                    checked={formFeatured}
                    onChange={(e) => setFormFeatured(e.target.checked)}
                    className="w-4 h-4 accent-[#0F5144]"
                  />
                </label>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[#F1F5F9] bg-[#F8FAFC] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-full border border-[#CBD5E1] bg-white text-xs font-bold text-[#334155]"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveModal}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#F59E0B] hover:bg-[#D97706] text-[#0B1120] text-xs font-extrabold disabled:opacity-60"
              >
                {saving ? <Save className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                <span>{saving ? (isAr ? 'جاري الحفظ...' : 'Saving...') : isAr ? 'حفظ الماركة' : 'Save Brand'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
