import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  FolderOpen,
  Globe,
  Grid3X3,
  ImagePlus,
  Layers,
  List,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { AppLanguage, CategoryItem, StoreProject } from '../types/store';
import {
  CATEGORY_STARTER_PACKS,
  computeCategoryStats,
  createUniqueCategorySlug,
  getCategoryMonogram,
  mergeCategoriesWithCatalog,
  sanitizeCategoryImageUrl,
  sanitizeCategorySlug,
} from '../utils/categoriesManager';
import { formatCurrencyPriceLocalized } from '../utils/arabicLocale';

interface CategoriesHubProps {
  project: StoreProject;
  subdomainUrl: string;
  lang: AppLanguage;
  onUpdateProject: (updated: StoreProject) => void;
  onNavigateProducts: () => void;
  onNotify?: (message: string) => void;
}

type CategoryFilter = 'all' | 'visible' | 'featured' | 'hidden' | 'empty';

interface DraftState {
  id?: string;
  name: string;
  slug: string;
  imageUrl: string;
  description: string;
  visible: boolean;
  featuredOnHome: boolean;
}

export function CategoriesHub({
  project,
  subdomainUrl,
  lang,
  onUpdateProject,
  onNavigateProducts,
  onNotify,
}: CategoriesHubProps) {
  const isAr = lang === 'ar';

  const savedCategories = useMemo(
    () => (Array.isArray(project.commerce?.categories) ? project.commerce.categories : []),
    [project.commerce?.categories]
  );

  const { merged: categories, inferredNames } = useMemo(
    () => mergeCategoriesWithCatalog(savedCategories, project.products),
    [savedCategories, project.products]
  );

  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [modalOpen, setModalOpen] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [draft, setDraft] = useState<DraftState>({
    name: '',
    slug: '',
    imageUrl: '',
    description: '',
    visible: true,
    featuredOnHome: true,
  });
  const [deleteTarget, setDeleteTarget] = useState<CategoryItem | null>(null);

  const persistCategories = async (next: CategoryItem[], successMsg: string) => {
    setSaving(true);
    try {
      const normalized = next.map((c, idx) => ({ ...c, order: idx }));
      const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}/commerce`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categories: normalized }),
      });
      if (!res.ok) throw new Error('Failed to save categories');
      const data = await res.json();
      const updatedProject: StoreProject = {
        ...project,
        commerce: {
          ...project.commerce,
          ...(data.commerce || {}),
          categories: data.commerce?.categories || normalized,
        },
      };
      onUpdateProject(updatedProject);
      onNotify?.(successMsg);
    } catch {
      onNotify?.(isAr ? 'تعذر حفظ الأقسام، حاول مرة أخرى.' : 'Could not save categories.');
    } finally {
      setSaving(false);
    }
  };

  const categoryRows = useMemo(
    () =>
      categories.map((cat) => ({
        category: cat,
        stats: computeCategoryStats(cat, project.products),
        isInferred: inferredNames.some((n) => n.toLowerCase() === cat.name.toLowerCase()),
      })),
    [categories, project.products, inferredNames]
  );

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categoryRows.filter(({ category, stats }) => {
      if (q) {
        const hay = `${category.name} ${category.slug} ${category.description || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filter === 'visible') return category.visible;
      if (filter === 'featured') return Boolean(category.featuredOnHome);
      if (filter === 'hidden') return !category.visible;
      if (filter === 'empty') return stats.count === 0;
      return true;
    });
  }, [categoryRows, search, filter]);

  const uncategorizedCount = useMemo(
    () => project.products.filter((p) => !String(p.category || '').trim()).length,
    [project.products]
  );

  const classifiedCount = project.products.length - uncategorizedCount;
  const visibleCount = categoryRows.filter((r) => r.category.visible).length;
  const featuredCount = categoryRows.filter(
    (r) => r.category.visible && r.category.featuredOnHome
  ).length;
  const storefrontPreviewRows = categoryRows.filter((r) => r.category.visible).slice(0, 8);

  const openCreateModal = () => {
    setSlugTouched(false);
    setDraft({
      name: '',
      slug: '',
      imageUrl: '',
      description: '',
      visible: true,
      featuredOnHome: true,
    });
    setModalOpen(true);
  };

  const openEditModal = (cat: CategoryItem) => {
    setSlugTouched(true);
    setDraft({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      imageUrl: cat.imageUrl || '',
      description: cat.description || '',
      visible: cat.visible,
      featuredOnHome: cat.featuredOnHome !== false,
    });
    setModalOpen(true);
  };

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 240 * 1024) {
      onNotify?.(
        isAr
          ? 'حجم الصورة كبير، اختر صورة أقل من 240KB.'
          : 'Image too large — please pick a file under 240KB.'
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (result) setDraft((prev) => ({ ...prev, imageUrl: result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = draft.name.trim();
    if (!name) return;

    const cleanSlug = draft.id
      ? createUniqueCategorySlug(draft.slug || name, categories, draft.id)
      : createUniqueCategorySlug(draft.slug || name, categories);
    const cleanImg = sanitizeCategoryImageUrl(draft.imageUrl);
    const now = new Date().toISOString();

    let next: CategoryItem[];
    if (draft.id) {
      next = categories.map((c) =>
        c.id === draft.id
          ? {
              ...c,
              name,
              slug: cleanSlug,
              ...(cleanImg ? { imageUrl: cleanImg } : { imageUrl: undefined }),
              ...(draft.description.trim()
                ? { description: draft.description.trim().slice(0, 220) }
                : { description: undefined }),
              visible: draft.visible,
              featuredOnHome: draft.featuredOnHome,
              updatedAt: now,
            }
          : c
      );
    } else {
      const newItem: CategoryItem = {
        id: `cat-${Date.now()}`,
        name,
        slug: cleanSlug,
        ...(cleanImg ? { imageUrl: cleanImg } : {}),
        ...(draft.description.trim()
          ? { description: draft.description.trim().slice(0, 220) }
          : {}),
        visible: draft.visible,
        featuredOnHome: draft.featuredOnHome,
        order: categories.length,
        updatedAt: now,
      };
      next = [...categories, newItem];
    }

    setModalOpen(false);
    await persistCategories(
      next,
      draft.id
        ? isAr
          ? 'تم تحديث القسم بنجاح'
          : 'Category updated'
        : isAr
          ? 'تمت إضافة القسم بنجاح'
          : 'Category added'
    );
  };

  const handleMove = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= categories.length) return;
    const next = [...categories];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    await persistCategories(next, isAr ? 'تم تحديث ترتيب الأقسام' : 'Order updated');
  };

  const handleToggleVisible = async (cat: CategoryItem) => {
    const next = categories.map((c) =>
      c.id === cat.id ? { ...c, visible: !c.visible, updatedAt: new Date().toISOString() } : c
    );
    await persistCategories(
      next,
      !cat.visible
        ? isAr
          ? `تم إظهار «${cat.name}»`
          : `Showing ${cat.name}`
        : isAr
          ? `تم إخفاء «${cat.name}»`
          : `Hidden ${cat.name}`
    );
  };

  const handleToggleFeatured = async (cat: CategoryItem) => {
    const current = cat.featuredOnHome !== false;
    const next = categories.map((c) =>
      c.id === cat.id ? { ...c, featuredOnHome: !current, updatedAt: new Date().toISOString() } : c
    );
    await persistCategories(
      next,
      !current
        ? isAr
          ? `تم تمييز «${cat.name}» في الرئيسية`
          : `Featured ${cat.name}`
        : isAr
          ? `تمت إزالة «${cat.name}» من الرئيسية`
          : `Removed from featured`
    );
  };

  const handleSyncCatalog = async () => {
    await persistCategories(
      categories,
      isAr ? 'تم حفظ ومزامنة جميع أقسام المنتجات' : 'Synced catalog categories'
    );
  };

  const handleApplyStarterPack = async (packId: string) => {
    const pack = CATEGORY_STARTER_PACKS.find((p) => p.id === packId);
    if (!pack) return;
    const names = isAr ? pack.namesAr : pack.namesEn;
    const next = [...categories];
    const now = new Date().toISOString();
    for (const rawName of names) {
      if (next.some((c) => c.name.trim().toLowerCase() === rawName.toLowerCase())) continue;
      next.push({
        id: `cat-${Date.now()}-${next.length}`,
        name: rawName,
        slug: createUniqueCategorySlug(rawName, next),
        visible: true,
        featuredOnHome: true,
        order: next.length,
        updatedAt: now,
      });
    }
    await persistCategories(
      next,
      isAr ? `تمت إضافة باقة «${pack.labelAr}»` : `Added ${pack.labelEn} pack`
    );
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const next = categories.filter((c) => c.id !== deleteTarget.id);
    const removedName = deleteTarget.name;
    setDeleteTarget(null);
    await persistCategories(
      next,
      isAr ? `تم حذف قسم «${removedName}»` : `Deleted ${removedName}`
    );
  };

  const cleanHost = subdomainUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="max-w-6xl min-w-0 space-y-5 pb-16">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6B809C]">
        <span>{isAr ? 'تنظيم المنتجات' : 'Catalog'}</span>
        <span>‹</span>
        <span className="text-[#0A1628] font-bold">{isAr ? 'الأقسام' : 'Categories'}</span>
      </div>

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1
            className="text-[28px] sm:text-[32px] font-extrabold text-[#0A1628] leading-tight tracking-tight"
            style={{ fontFamily: "'Readex Pro', 'IBM Plex Sans Arabic', sans-serif" }}
          >
            {isAr ? 'الأقسام' : 'Categories'}
          </h1>
          <p className="text-sm text-[#4F6480]">
            {isAr
              ? 'رتّب منتجاتك في أقسام واضحة بصورها وروابطها لتسهّل التصفح وتزيد المبيعات.'
              : 'Organize products into visual, SEO-ready collections customers love to browse.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {inferredNames.length > 0 && (
            <button
              type="button"
              disabled={saving}
              onClick={handleSyncCatalog}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white hover:bg-[#EBF2FF] border border-[#CFE0F8] text-[#1D4ED8] text-xs font-bold transition-colors disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${saving ? 'animate-spin' : ''}`} />
              <span>
                {isAr
                  ? `حفظ أقسام الكتالوج (${inferredNames.length})`
                  : `Save Catalog Categories (${inferredNames.length})`}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-extrabold shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'إضافة قسم' : 'Add Category'}</span>
          </button>
        </div>
      </div>

      {/* Empty State — Clean Official Swift Card + 1-Click Starter Packs */}
      {categories.length === 0 ? (
        <section className="rounded-[24px] bg-white border border-[#DDE5F0] px-6 py-14 sm:py-16 flex flex-col items-center text-center shadow-xs space-y-6">
          <div className="relative w-24 h-24 rounded-full bg-[#EBF2FF] flex items-center justify-center">
            <div className="w-14 h-12 rounded-2xl bg-[#1D4ED8] text-white flex items-center justify-center shadow-sm">
              <FolderOpen className="w-7 h-7" />
            </div>
            <span className="absolute top-3 end-3 w-5 h-5 rounded-full bg-[#0A1628] text-white flex items-center justify-center">
              <Sparkles className="w-3 h-3" />
            </span>
          </div>

          <div className="space-y-1.5 max-w-md">
            <h2 className="text-xl font-extrabold text-[#0A1628]">
              {isAr ? 'لا توجد أقسام بعد' : 'No categories yet'}
            </h2>
            <p className="text-sm text-[#6B809C] leading-relaxed">
              {isAr
                ? 'قسّم منتجاتك (مثل: ملابس، أحذية، عطور) ليجدها عملاؤك بسرعة ويطلبوا بثقة.'
                : 'Group products into clean collections so shoppers find what they want fast.'}
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-6 py-3 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-extrabold shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'إضافة قسم' : 'Add Category'}</span>
          </button>

          <div className="w-full max-w-2xl pt-6 border-t border-[#EBF0F7] space-y-3">
            <p className="text-xs font-bold text-[#4F6480]">
              {isAr
                ? 'أو ابدأ فورًا بباقة أقسام جاهزة حسب مجال متجرك:'
                : 'Or start immediately with a ready-made starter pack:'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {CATEGORY_STARTER_PACKS.map((pack) => (
                <button
                  key={pack.id}
                  type="button"
                  disabled={saving}
                  onClick={() => handleApplyStarterPack(pack.id)}
                  className="px-4 py-2 rounded-full bg-[#F4F7FB] hover:bg-[#EBF2FF] border border-[#DDE5F0] hover:border-[#2563EB] text-xs font-bold text-[#0A1628] transition-colors disabled:opacity-60"
                >
                  {isAr ? pack.labelAr : pack.labelEn}
                </button>
              ))}
            </div>
          </div>
        </section>
      ) : (
        <>
          {/* Architectural 3-Column KPI Ledger */}
          <section className="bg-white rounded-[20px] border border-[#DDE5F0] grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-[#EBF0F7]">
            <div className="p-5 space-y-1">
              <p className="text-xs font-semibold text-[#6B809C]">
                {isAr ? 'إجمالي الأقسام' : 'Total Categories'}
              </p>
              <p
                className="text-2xl font-extrabold text-[#0A1628] tabular-nums"
                style={{ fontFamily: "'Readex Pro', 'IBM Plex Sans Arabic', sans-serif" }}
              >
                <span dir="ltr" className="inline-block">
                  {categories.length}
                </span>
              </p>
              <p className="text-[11.5px] text-[#4F6480]">
                {isAr
                  ? `${visibleCount} ظاهر للمتسوقين`
                  : `${visibleCount} visible to shoppers`}
              </p>
            </div>

            <div className="p-5 space-y-1">
              <p className="text-xs font-semibold text-[#6B809C]">
                {isAr ? 'المنتجات المصنّفة' : 'Categorized Products'}
              </p>
              <p
                className="text-2xl font-extrabold text-[#0A1628] tabular-nums"
                style={{ fontFamily: "'Readex Pro', 'IBM Plex Sans Arabic', sans-serif" }}
              >
                <span dir="ltr" className="inline-block">
                  {classifiedCount} / {project.products.length}
                </span>
              </p>
              <p className="text-[11.5px] text-[#4F6480]">
                {uncategorizedCount > 0
                  ? isAr
                    ? `${uncategorizedCount} منتج بدون قسم`
                    : `${uncategorizedCount} uncategorized`
                  : isAr
                    ? 'كل منتجاتك مصنّفة بالكامل'
                    : '100% of catalog organized'}
              </p>
            </div>

            <div className="p-5 space-y-1">
              <p className="text-xs font-semibold text-[#6B809C]">
                {isAr ? 'مميزة في الرئيسية' : 'Featured on Home'}
              </p>
              <p
                className="text-2xl font-extrabold text-[#0A1628] tabular-nums"
                style={{ fontFamily: "'Readex Pro', 'IBM Plex Sans Arabic', sans-serif" }}
              >
                <span dir="ltr" className="inline-block">
                  {featuredCount}
                </span>
              </p>
              <p className="text-[11.5px] text-[#4F6480]">
                {isAr
                  ? 'تظهر في شريط التصفح السريع'
                  : 'Shown in storefront quick-nav'}
              </p>
            </div>
          </section>

          {/* Live Storefront Strip Preview */}
          {storefrontPreviewRows.length > 0 && (
            <section className="rounded-[20px] bg-white border border-[#DDE5F0] p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-[#EBF2FF] text-[#1D4ED8] flex items-center justify-center">
                    <Layers className="w-4 h-4" />
                  </span>
                  <div>
                    <h2 className="text-xs font-extrabold text-[#0A1628]">
                      {isAr ? 'معاينة شريط الأقسام للعميل' : 'Shopper Strip Preview'}
                    </h2>
                    <p className="text-[11px] text-[#6B809C]">
                      {isAr
                        ? 'هكذا يظهر ترتيب أقسامك الظاهرة على واجهة المتجر مباشرة.'
                        : 'Live order of visible categories on your storefront.'}
                    </p>
                  </div>
                </div>
                {uncategorizedCount > 0 && (
                  <button
                    type="button"
                    onClick={onNavigateProducts}
                    className="text-[11.5px] font-bold text-[#1D4ED8] hover:underline"
                  >
                    {isAr ? 'تصنيف المنتجات المتبقية ←' : 'Classify remaining products →'}
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {storefrontPreviewRows.map(({ category, stats }) => (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => openEditModal(category)}
                    className="group shrink-0 flex flex-col items-center gap-1.5 w-[82px]"
                  >
                    <div
                      className={`w-14 h-14 rounded-2xl overflow-hidden flex items-center justify-center border transition-all ${
                        category.featuredOnHome
                          ? 'border-[#1D4ED8] ring-2 ring-[#EBF2FF]'
                          : 'border-[#DDE5F0] group-hover:border-[#2563EB]'
                      } bg-[#F4F7FB]`}
                    >
                      {stats.coverImageUrl ? (
                        <img
                          src={stats.coverImageUrl}
                          alt={category.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-xs font-extrabold text-[#1D4ED8]">
                          {getCategoryMonogram(category.name)}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-bold text-[#0A1628] truncate w-full text-center">
                      {category.name}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Toolbar: Search + Filters + View Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search className="w-4 h-4 text-[#6B809C] absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={isAr ? 'ابحث باسم القسم...' : 'Search categories...'}
                  className="w-full ps-9 pe-3 py-2 rounded-xl bg-white border border-[#DDE5F0] text-xs font-semibold text-[#0A1628] placeholder:text-[#8BA3C4] focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-white border border-[#DDE5F0] overflow-x-auto">
                {(
                  [
                    { id: 'all', label: isAr ? 'الكل' : 'All' },
                    { id: 'visible', label: isAr ? 'ظاهر' : 'Visible' },
                    { id: 'featured', label: isAr ? 'مميز' : 'Featured' },
                    { id: 'hidden', label: isAr ? 'مخفي' : 'Hidden' },
                    { id: 'empty', label: isAr ? 'فارغ' : 'Empty' },
                  ] as Array<{ id: CategoryFilter; label: string }>
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFilter(item.id)}
                    className={`px-3 py-1.5 rounded-lg text-[11.5px] font-bold whitespace-nowrap transition-colors ${
                      filter === item.id
                        ? 'bg-[#0A1628] text-white'
                        : 'text-[#4F6480] hover:bg-[#F4F7FB]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-white border border-[#DDE5F0]">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === 'grid' ? 'bg-[#EBF2FF] text-[#1D4ED8]' : 'text-[#6B809C]'
                }`}
                aria-label="Grid view"
              >
                <Grid3X3 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === 'list' ? 'bg-[#EBF2FF] text-[#1D4ED8]' : 'text-[#6B809C]'
                }`}
                aria-label="List view"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Filtered Empty Notice */}
          {filteredRows.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#DDE5F0] p-10 text-center space-y-2">
              <p className="text-sm font-bold text-[#0A1628]">
                {isAr ? 'لا توجد أقسام مطابقة للبحث أو الفلتر' : 'No matching categories'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setFilter('all');
                }}
                className="text-xs font-bold text-[#1D4ED8] hover:underline"
              >
                {isAr ? 'إعادة ضبط الفلاتر' : 'Reset filters'}
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredRows.map(({ category, stats, isInferred }) => {
                const idx = categories.findIndex((c) => c.id === category.id);
                return (
                  <article
                    key={category.id}
                    className={`bg-white rounded-[20px] border transition-colors overflow-hidden flex flex-col ${
                      category.visible
                        ? 'border-[#DDE5F0] hover:border-[#BFD3EE]'
                        : 'border-[#E2E8F0] opacity-75'
                    }`}
                  >
                    {/* Cover Thumbnail */}
                    <div className="relative aspect-[16/9] bg-[#F4F7FB] overflow-hidden border-b border-[#EBF0F7]">
                      {stats.coverImageUrl ? (
                        <img
                          src={stats.coverImageUrl}
                          alt={category.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-[radial-gradient(circle_at_35%_30%,#EBF2FF,#F4F7FB)]">
                          <span className="w-12 h-12 rounded-2xl bg-white border border-[#DDE5F0] text-[#1D4ED8] font-extrabold text-sm flex items-center justify-center shadow-2xs">
                            {getCategoryMonogram(category.name)}
                          </span>
                        </div>
                      )}

                      <div className="absolute top-2.5 start-2.5 flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-full bg-[#0A1628]/85 text-white text-[10.5px] font-bold backdrop-blur-xs tabular-nums">
                          #{idx + 1}
                        </span>
                        {isInferred && (
                          <span className="px-2 py-0.5 rounded-full bg-white/95 text-[#1D4ED8] border border-[#CFE0F8] text-[10px] font-bold">
                            {isAr ? 'من المنتجات' : 'From Catalog'}
                          </span>
                        )}
                      </div>

                      <div className="absolute top-2.5 end-2.5 flex items-center gap-1">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleToggleFeatured(category)}
                          title={isAr ? 'تمييز في الرئيسية' : 'Feature on home'}
                          className={`w-7 h-7 rounded-full flex items-center justify-center border backdrop-blur-xs transition-colors ${
                            category.featuredOnHome !== false
                              ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                              : 'bg-white/90 border-[#DDE5F0] text-[#6B809C] hover:text-[#1D4ED8]'
                          }`}
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${
                              category.featuredOnHome !== false ? 'fill-current' : ''
                            }`}
                          />
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleToggleVisible(category)}
                          title={category.visible ? (isAr ? 'إخفاء القسم' : 'Hide') : isAr ? 'إظهار القسم' : 'Show'}
                          className="w-7 h-7 rounded-full bg-white/90 border border-[#DDE5F0] text-[#3B5270] hover:text-[#0A1628] flex items-center justify-center backdrop-blur-xs"
                        >
                          {category.visible ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Content */}
                    <div className="p-4 flex-1 flex flex-col gap-3">
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-[15px] font-extrabold text-[#0A1628] truncate">
                            {category.name}
                          </h3>
                          <span
                            className={`shrink-0 px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                              stats.count === 0
                                ? 'bg-[#F0F5FB] text-[#6B809C]'
                                : stats.outOfStockCount === stats.count
                                  ? 'bg-rose-50 text-rose-700'
                                  : stats.lowStockCount > 0
                                    ? 'bg-[#EBF2FF] text-[#1E40AF]'
                                    : 'bg-[#EBF2FF] text-[#1D4ED8]'
                            }`}
                          >
                            {stats.count === 0
                              ? isAr
                                ? 'قسم فارغ'
                                : 'Empty'
                              : stats.outOfStockCount === stats.count
                                ? isAr
                                  ? 'نفذ المخزون'
                                  : 'Out of stock'
                                : stats.lowStockCount > 0
                                  ? isAr
                                    ? 'مخزون محدود'
                                    : 'Low stock'
                                  : isAr
                                    ? 'متوفر'
                                    : 'In stock'}
                          </span>
                        </div>
                        <p
                          dir="ltr"
                          className="text-[11px] text-[#6B809C] truncate text-start"
                          style={{ fontFamily: "'IBM Plex Mono', monospace" }}
                        >
                          /{category.slug}
                        </p>
                        {category.description && (
                          <p className="text-xs text-[#4F6480] line-clamp-2 leading-relaxed pt-0.5">
                            {category.description}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between text-xs pt-2 border-t border-[#EBF0F7] text-[#3B5270]">
                        <span className="font-bold tabular-nums">
                          {isAr
                            ? `${stats.count} ${stats.count >= 3 && stats.count <= 10 ? 'منتجات' : 'منتج'}`
                            : `${stats.count} products`}
                        </span>
                        <span className="font-semibold text-[#6B809C] tabular-nums">
                          {formatCurrencyPriceLocalized(
                            stats.inventoryValue,
                            project.currency,
                            isAr
                          )}
                        </span>
                      </div>

                      {/* Footer Actions */}
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={saving || idx === 0}
                            onClick={() => handleMove(idx, -1)}
                            className="p-1.5 rounded-lg border border-[#DDE5F0] text-[#4F6480] hover:bg-[#F4F7FB] disabled:opacity-35"
                            aria-label="Move up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={saving || idx === categories.length - 1}
                            onClick={() => handleMove(idx, 1)}
                            className="p-1.5 rounded-lg border border-[#DDE5F0] text-[#4F6480] hover:bg-[#F4F7FB] disabled:opacity-35"
                            aria-label="Move down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(category)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F4F7FB] hover:bg-[#EBF2FF] text-[#0A1628] hover:text-[#1D4ED8] text-[11.5px] font-bold transition-colors"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>{isAr ? 'تعديل' : 'Edit'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(category)}
                            className="p-1.5 rounded-lg text-[#6B809C] hover:bg-rose-50 hover:text-rose-600 transition-colors"
                            aria-label="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            /* List View */
            <div className="bg-white rounded-[20px] border border-[#DDE5F0] overflow-hidden divide-y divide-[#EBF0F7]">
              {filteredRows.map(({ category, stats }) => {
                const idx = categories.findIndex((c) => c.id === category.id);
                return (
                  <div
                    key={category.id}
                    className={`p-4 flex flex-wrap items-center justify-between gap-3 transition-colors hover:bg-[#F8FBFF] ${
                      category.visible ? '' : 'opacity-70'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span className="text-xs font-bold text-[#6B809C] tabular-nums w-6">
                        #{idx + 1}
                      </span>
                      <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#F4F7FB] border border-[#DDE5F0] flex items-center justify-center shrink-0">
                        {stats.coverImageUrl ? (
                          <img
                            src={stats.coverImageUrl}
                            alt={category.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-xs font-extrabold text-[#1D4ED8]">
                            {getCategoryMonogram(category.name)}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-[#0A1628] truncate">
                          {category.name}
                        </p>
                        <p
                          dir="ltr"
                          className="text-[11px] text-[#6B809C] truncate text-start"
                          style={{ fontFamily: "'IBM Plex Mono', monospace" }}
                        >
                          /{category.slug}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <span className="px-2.5 py-1 rounded-full bg-[#F0F5FB] text-[#0A1628] text-xs font-bold tabular-nums">
                        {stats.count} {isAr ? 'منتج' : 'items'}
                      </span>
                      <span className="text-xs font-semibold text-[#4F6480] tabular-nums min-w-[78px] text-end">
                        {formatCurrencyPriceLocalized(
                          stats.inventoryValue,
                          project.currency,
                          isAr
                        )}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={saving || idx === 0}
                          onClick={() => handleMove(idx, -1)}
                          className="p-1.5 rounded-lg border border-[#DDE5F0] text-[#4F6480] disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={saving || idx === categories.length - 1}
                          onClick={() => handleMove(idx, 1)}
                          className="p-1.5 rounded-lg border border-[#DDE5F0] text-[#4F6480] disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleFeatured(category)}
                          className={`p-1.5 rounded-lg border ${
                            category.featuredOnHome !== false
                              ? 'bg-[#EBF2FF] border-[#CFE0F8] text-[#1D4ED8]'
                              : 'border-[#DDE5F0] text-[#6B809C]'
                          }`}
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${
                              category.featuredOnHome !== false ? 'fill-current' : ''
                            }`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleVisible(category)}
                          className="p-1.5 rounded-lg border border-[#DDE5F0] text-[#4F6480]"
                        >
                          {category.visible ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(category)}
                          className="p-1.5 rounded-lg border border-[#DDE5F0] text-[#1D4ED8] hover:bg-[#EBF2FF]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(category)}
                          className="p-1.5 rounded-lg border border-[#DDE5F0] text-[#6B809C] hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Subtle Starter Pack Strip */}
          <div className="rounded-2xl bg-[#F4F8FE] border border-[#DDE8F8] p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-bold text-[#284874]">
              {isAr
                ? 'عايز تضيف أقسام بسرعة؟ جرّب باقة جاهزة:'
                : 'Need more collections fast? Add a starter pack:'}
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORY_STARTER_PACKS.map((pack) => (
                <button
                  key={pack.id}
                  type="button"
                  disabled={saving}
                  onClick={() => handleApplyStarterPack(pack.id)}
                  className="px-3 py-1.5 rounded-full bg-white hover:bg-[#EBF2FF] border border-[#CFE0F8] text-[11px] font-bold text-[#1D4ED8] transition-colors disabled:opacity-60"
                >
                  + {isAr ? pack.labelAr : pack.labelEn}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0A1628]/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSubmitDraft}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-[24px] bg-white border border-[#DDE5F0] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          >
            <div className="px-6 py-4 border-b border-[#EBF0F7] flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#0A1628]">
                {draft.id
                  ? isAr
                    ? 'تعديل القسم'
                    : 'Edit Category'
                  : isAr
                    ? 'إضافة قسم جديد'
                    : 'Add New Category'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-[#6B809C] hover:bg-[#F4F7FB]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-[#0A1628]">
                  {isAr ? 'اسم القسم' : 'Category Name'} *
                </span>
                <input
                  type="text"
                  required
                  value={draft.name}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setDraft((prev) => ({
                      ...prev,
                      name: nextName,
                      slug: slugTouched ? prev.slug : sanitizeCategorySlug(nextName),
                    }));
                  }}
                  placeholder={isAr ? 'مثال: عطور صيفية' : 'e.g. Summer Fragrances'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFDCED] text-sm font-semibold text-[#0A1628] focus:outline-none focus:border-[#1D4ED8]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-[#0A1628]">
                  {isAr ? 'رابط القسم (Slug)' : 'URL Slug'}
                </span>
                <div dir="ltr" className="flex items-center rounded-xl border border-[#CFDCED] overflow-hidden focus-within:border-[#1D4ED8]">
                  <span
                    className="px-3 py-2.5 bg-[#F4F7FB] text-[11.5px] text-[#6B809C] border-r border-[#DDE5F0] shrink-0"
                    style={{ fontFamily: "'IBM Plex Mono', monospace" }}
                  >
                    /c/
                  </span>
                  <input
                    type="text"
                    value={draft.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setDraft((prev) => ({ ...prev, slug: e.target.value }));
                    }}
                    placeholder="summer-collection"
                    className="w-full px-3 py-2.5 text-xs font-semibold text-[#0A1628] text-left focus:outline-none"
                    style={{ fontFamily: "'IBM Plex Mono', monospace" }}
                  />
                </div>
              </label>

              <div className="space-y-1.5">
                <span className="text-xs font-bold text-[#0A1628]">
                  {isAr ? 'صورة غلاف القسم (اختياري)' : 'Cover Image (Optional)'}
                </span>
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-2xl bg-[#F4F7FB] border border-[#DDE5F0] overflow-hidden flex items-center justify-center shrink-0">
                    {draft.imageUrl ? (
                      <img
                        src={draft.imageUrl}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImagePlus className="w-5 h-5 text-[#8BA3C4]" />
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <input
                      type="text"
                      dir="ltr"
                      value={draft.imageUrl}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, imageUrl: e.target.value }))
                      }
                      placeholder="https://..."
                      className="w-full px-3 py-2 rounded-xl border border-[#CFDCED] text-xs text-[#0A1628] focus:outline-none focus:border-[#1D4ED8]"
                    />
                    <div className="flex items-center gap-2">
                      <label className="cursor-pointer px-3 py-1 rounded-lg bg-[#EBF2FF] hover:bg-[#DCE9FE] text-[#1D4ED8] text-[11px] font-bold">
                        {isAr ? 'رفع صورة من جهازك' : 'Upload Image'}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageFile}
                          className="hidden"
                        />
                      </label>
                      {draft.imageUrl && (
                        <button
                          type="button"
                          onClick={() => setDraft((prev) => ({ ...prev, imageUrl: '' }))}
                          className="text-[11px] font-bold text-rose-600 hover:underline"
                        >
                          {isAr ? 'إزالة' : 'Remove'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-[#0A1628]">
                  {isAr ? 'وصف مختصر (يساعد في جوجل)' : 'Short Description (SEO)'}
                </span>
                <textarea
                  rows={2}
                  value={draft.description}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, description: e.target.value }))
                  }
                  placeholder={
                    isAr
                      ? 'اكتب جملة قصيرة توضح للعميل ماذا يجد داخل هذا القسم.'
                      : 'Brief intro describing products in this category.'
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-[#CFDCED] text-xs text-[#0A1628] focus:outline-none focus:border-[#1D4ED8]"
                />
              </label>

              {/* Live Google Search Snippet Preview */}
              <div className="rounded-xl bg-[#F4F7FB] border border-[#DDE5F0] p-3 space-y-1">
                <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-[#4F6480]">
                  <Globe className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  <span>{isAr ? 'معاينة الظهور في جوجل' : 'Google Preview'}</span>
                </div>
                <p className="text-[13px] font-bold text-[#1D4ED8] truncate">
                  {draft.name || (isAr ? 'اسم القسم' : 'Category Name')} | {project.analysis.brandName}
                </p>
                <p
                  dir="ltr"
                  className="text-[11px] text-[#3B5270] truncate text-start"
                  style={{ fontFamily: "'IBM Plex Mono', monospace" }}
                >
                  {cleanHost}/c/{sanitizeCategorySlug(draft.slug || draft.name || 'category')}
                </p>
                <p className="text-[11.5px] text-[#4F6480] line-clamp-2">
                  {draft.description ||
                    (isAr
                      ? `تصفح أفضل منتجات ${draft.name || 'القسم'} من ${project.analysis.brandName}.`
                      : `Shop curated ${draft.name || 'category'} picks at ${project.analysis.brandName}.`)}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, visible: !prev.visible }))
                  }
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-colors ${
                    draft.visible
                      ? 'bg-[#EBF2FF] border-[#CFE0F8] text-[#1D4ED8]'
                      : 'bg-white border-[#DDE5F0] text-[#4F6480]'
                  }`}
                >
                  <span>{isAr ? 'ظاهر في المتجر' : 'Visible in Store'}</span>
                  {draft.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, featuredOnHome: !prev.featuredOnHome }))
                  }
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-colors ${
                    draft.featuredOnHome
                      ? 'bg-[#EBF2FF] border-[#CFE0F8] text-[#1D4ED8]'
                      : 'bg-white border-[#DDE5F0] text-[#4F6480]'
                  }`}
                >
                  <span>{isAr ? 'مميز في الرئيسية' : 'Featured on Home'}</span>
                  <Star
                    className={`w-4 h-4 ${draft.featuredOnHome ? 'fill-current' : ''}`}
                  />
                </button>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[#EBF0F7] bg-[#F8FBFF] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-full border border-[#CFDCED] bg-white text-xs font-bold text-[#0A1628]"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={saving || !draft.name.trim()}
                className="px-5 py-2 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-extrabold disabled:opacity-60"
              >
                {draft.id ? (isAr ? 'حفظ التعديلات' : 'Save Changes') : isAr ? 'إضافة القسم' : 'Create Category'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-[#0A1628]/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[22px] bg-white border border-[#DDE5F0] shadow-2xl p-6 space-y-4"
          >
            <h3 className="text-base font-extrabold text-[#0A1628]">
              {isAr ? `حذف قسم «${deleteTarget.name}»؟` : `Delete "${deleteTarget.name}"?`}
            </h3>
            <p className="text-xs text-[#4F6480] leading-relaxed">
              {isAr
                ? 'لن يتم حذف المنتجات المرتبطة بهذا القسم، وسيختفي القسم فقط من شريط الأقسام.'
                : 'Products in this category will remain safe in your catalog.'}
            </p>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-full border border-[#CFDCED] text-xs font-bold text-[#0A1628]"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold"
              >
                {isAr ? 'حذف القسم' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
