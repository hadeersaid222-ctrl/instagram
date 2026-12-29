import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Pencil, Plus, Search, Sparkles, Trash2, Upload, X } from 'lucide-react';
import type { AppLanguage, Product, ProductAvailability, StoreProject } from '../types/store';
import { AVAILABILITY_AR, formatCurrencyPriceLocalized } from '../utils/arabicLocale';
import { SafeImage } from './SafeImage';

interface ProductsManagerProps {
  lang?: AppLanguage;
  project: StoreProject;
  onUpdateProject: (updated: StoreProject) => void;
}

const EMPTY_FORM = {
  id: '',
  name: '',
  description: '',
  price: '',
  category: '',
  sku: '',
  availability: 'in_stock' as ProductAvailability,
  variationsText: '',
  images: [] as string[],
};

function readImageAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('Could not read file'));
    r.readAsDataURL(file);
  });
}

export function ProductsManager({ lang = 'ar', project, onUpdateProject }: ProductsManagerProps) {
  const isAr = lang === 'ar';
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [aiLoading, setAiLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const categories = ['All', ...Array.from(new Set(project.products.map((p) => p.category)))];

  const filtered = project.products.filter((p) => {
    const matchCat = categoryFilter === 'All' || p.category === categoryFilter;
    const matchText =
      !search.trim() ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchText;
  });

  const openAdd = () => {
    setError('');
    setForm({
      ...EMPTY_FORM,
      category: project.analysis.productCategories[0] || (isAr ? 'مميز' : 'Featured'),
      sku: `SKU-${project.products.length + 101}`,
    });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setError('');
    setForm({
      id: p.id,
      name: p.name,
      description: p.description,
      price: p.price === null ? '' : String(p.price),
      category: p.category,
      sku: p.sku,
      availability: p.availability,
      variationsText: p.variations.join(', '),
      images: p.images,
    });
    setModalOpen(true);
  };

  const handleImageAdd = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2_500_000) {
      setError(isAr ? 'لازم الصورة تكون أقل من 2.5 ميجا.' : 'Image must be under 2.5 MB.');
      return;
    }
    const url = await readImageAsDataUrl(file);
    setForm((prev) => ({ ...prev, images: [...prev.images, url].slice(0, 4) }));
    e.target.value = '';
  };

  const handleAiDescription = async () => {
    if (!form.name.trim()) {
      setError(isAr ? 'اكتب اسم المنتج الأول عشان نكتبلك وصف بالذكاء الاصطناعي.' : 'Enter a product name first to generate an AI description.');
      return;
    }
    setAiLoading(true);
    setError('');
    try {
      const res = await fetch('/api/ai/generate-product-description', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: project.id,
          productName: form.name,
          brandName: project.analysis.brandName,
          brandTone: project.analysis.brandTone,
          category: form.category,
          notes: form.variationsText,
          language: project.language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || (isAr ? 'ما قدرناش نولّد الوصف دلوقتي.' : 'Could not generate AI description.'));
        return;
      }
      setForm((prev) => ({
        ...prev,
        description: data.description,
        category: data.suggestedCategory || prev.category,
      }));
    } catch {
      setError(isAr ? 'مشكلة في الشبكة أثناء توليد الوصف.' : 'Network error while generating product description.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError(isAr ? 'اسم المنتج أو الخدمة مطلوب.' : 'Product name is required.');
      return;
    }
    setSaving(true);
    setError('');
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      price: form.price.trim() === '' ? null : Number(form.price),
      category: form.category.trim() || (isAr ? 'مميز' : 'Featured'),
      sku: form.sku.trim() || 'SKU-NEW',
      availability: form.availability,
      variations: form.variationsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      images: form.images,
    };

    try {
      const url = form.id
        ? `/api/projects/${project.id}/products/${form.id}`
        : `/api/projects/${project.id}/products`;
      const method = form.id ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || (isAr ? 'ما قدرناش نحفظ العنصر.' : 'Could not save product.'));
        return;
      }
      onUpdateProject(data.project);
      setModalOpen(false);
    } catch {
      setError(isAr ? 'مشكلة في الشبكة وقت الحفظ.' : 'Network error while saving product.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (productId: string) => {
    const res = await fetch(`/api/projects/${project.id}/products/${productId}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      const data = await res.json();
      onUpdateProject(data.project);
    }
  };

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#6B5F78]">
            {project.analysis.brandName} · <span className="tabular-nums">{project.products.length}</span>{' '}
            {isAr ? 'عنصر' : 'products'} · <span dir="ltr" className="inline-block font-mono">{project.currency}</span>
          </p>
          <h2 className="text-2xl font-bold text-[#1B1023] mt-1">
            {isAr ? 'المنتجات والأعمال' : 'Products'}
          </h2>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="px-4 py-2.5 text-sm font-semibold text-white bg-[#1B1023] hover:bg-[#6D28D9] rounded-lg inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4" />
          {isAr ? 'أضف منتج أو خدمة' : 'Add Product'}
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="tablist"
          aria-label={isAr ? 'تصفية حسب التصنيف' : 'Filter products by category'}
        >
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={categoryFilter === cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-[#6D28D9] text-white'
                  : 'bg-white border border-[#E6DFF0] text-[#4A3F55] hover:text-[#1B1023]'
              }`}
            >
              {cat === 'All' && isAr ? 'الكل' : cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-[#9A8AAC] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="product-search" className="sr-only">
            {isAr ? 'ابحث في المنتجات' : 'Search products'}
          </label>
          <input
            id="product-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isAr ? 'دوّر بالاسم أو الكود...' : 'Search name or SKU...'}
            className="w-full ps-9 pe-3 py-2 text-sm bg-white border border-[#E6DFF0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
          />
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E6DFF0] rounded-2xl p-12 text-center">
          <p className="text-sm font-semibold text-[#1B1023]">
            {isAr ? 'مفيش منتجات مطابقة للبحث ده' : 'No products match this view'}
          </p>
          <p className="text-xs text-[#6B5F78] mt-1">
            {isAr
              ? 'أضف أول منتج أو خدمة مع صور وسعر واضح ووصف بالذكاء الاصطناعي.'
              : 'Add a product with photos, verified pricing, and AI descriptions.'}
          </p>
          <button
            type="button"
            onClick={openAdd}
            className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg"
          >
            {isAr ? 'أضف أول عنصر' : 'Add First Product'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((p) => (
            <article key={p.id} className="bg-white border border-[#E6DFF0] rounded-2xl overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-[#F1ECF8] overflow-hidden">
                <SafeImage
                  src={p.images[0]}
                  alt={p.name}
                  className="w-full h-full object-cover"
                  fallbackTitle={p.name}
                />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <p className="text-xs text-[#6B5F78]">
                    {p.category} · <span dir="ltr" className="font-mono inline-block">{p.sku}</span> ·{' '}
                    {isAr ? AVAILABILITY_AR[p.availability] || p.availability : p.availability.replace('_', ' ')}
                  </p>
                  <h3 className="text-base font-semibold text-[#1B1023] mt-1">{p.name}</h3>
                  <p className="text-xs text-[#4A3F55] mt-1.5 line-clamp-2 leading-relaxed">
                    {p.description}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#EFEAF6]">
                  <span className="text-sm font-semibold font-mono tabular-nums text-[#1B1023]">
                    {formatCurrencyPriceLocalized(p.price, p.currency, isAr)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      aria-label={isAr ? `تعديل ${p.name}` : `Edit ${p.name}`}
                      className="p-2 text-[#6B5F78] hover:text-[#1B1023] hover:bg-[#F1ECF8] rounded-lg transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id)}
                      aria-label={isAr ? `حذف ${p.name}` : `Delete ${p.name}`}
                      className="p-2 text-[#6B5F78] hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#150C1D]/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="prod-modal-title"
        >
          <div className="bg-white w-full max-w-lg rounded-2xl border border-[#E6DFF0] shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-[#EFEAF6] flex items-center justify-between sticky top-0 bg-white">
              <h3 id="prod-modal-title" className="text-base font-bold text-[#1B1023]">
                {isAr ? (form.id ? 'تعديل العنصر' : 'أضف منتج أو خدمة') : form.id ? 'Edit Product' : 'Add Product'}
              </h3>
              <button
                type="button"
                aria-label={isAr ? 'اقفل النافذة' : 'Close product modal'}
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-[#6B5F78] hover:text-[#1B1023]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
              )}

              <div>
                <label htmlFor="pm-name" className="block text-xs font-medium text-[#4A3F55] mb-1">
                  {isAr ? 'اسم المنتج أو الخدمة *' : 'Product Name *'}
                </label>
                <input
                  id="pm-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#DCD2EA] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="pm-desc" className="text-xs font-medium text-[#4A3F55]">
                    {isAr ? 'الوصف' : 'Description'}
                  </label>
                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={handleAiDescription}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#6D28D9] hover:text-[#5B21B6] disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {isAr
                      ? aiLoading
                        ? 'جاري الكتابة...'
                        : 'اكتب الوصف بالذكاء الاصطناعي'
                      : aiLoading
                        ? 'Generating...'
                        : 'Generate with AI'}
                  </button>
                </div>
                <textarea
                  id="pm-desc"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#DCD2EA] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D28D9] resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="pm-price" className="block text-xs font-medium text-[#4A3F55] mb-1">
                    {isAr ? `السعر (${project.currency} - اختياري)` : `Price (${project.currency}, optional)`}
                  </label>
                  <input
                    id="pm-price"
                    type="number"
                    dir="ltr"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    placeholder={isAr ? 'سيبه فاضي لو عند الطلب' : 'Leave blank if unverified'}
                    className="w-full px-3 py-2 text-sm border border-[#DCD2EA] rounded-lg font-mono tabular-nums text-start"
                  />
                </div>
                <div>
                  <label htmlFor="pm-sku" className="block text-xs font-medium text-[#4A3F55] mb-1">
                    {isAr ? 'كود المنتج (SKU)' : 'SKU'}
                  </label>
                  <input
                    id="pm-sku"
                    type="text"
                    dir="ltr"
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DCD2EA] rounded-lg font-mono text-start"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="pm-cat" className="block text-xs font-medium text-[#4A3F55] mb-1">
                    {isAr ? 'التصنيف' : 'Category'}
                  </label>
                  <input
                    id="pm-cat"
                    type="text"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#DCD2EA] rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="pm-avail" className="block text-xs font-medium text-[#4A3F55] mb-1">
                    {isAr ? 'الحالة' : 'Availability'}
                  </label>
                  <select
                    id="pm-avail"
                    value={form.availability}
                    onChange={(e) => setForm({ ...form, availability: e.target.value as ProductAvailability })}
                    className="w-full px-3 py-2 text-sm border border-[#DCD2EA] rounded-lg bg-white"
                  >
                    <option value="in_stock">{isAr ? AVAILABILITY_AR.in_stock : 'In Stock'}</option>
                    <option value="low_stock">{isAr ? AVAILABILITY_AR.low_stock : 'Low Stock'}</option>
                    <option value="preorder">{isAr ? AVAILABILITY_AR.preorder : 'Preorder'}</option>
                    <option value="out_of_stock">{isAr ? AVAILABILITY_AR.out_of_stock : 'Out of Stock'}</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="pm-vars" className="block text-xs font-medium text-[#4A3F55] mb-1">
                  {isAr ? 'المقاسات أو الخيارات (مفصولة بفاصلة، مثلاً S, M, L)' : 'Variations (comma-separated, e.g. S, M, L)'}
                </label>
                <input
                  id="pm-vars"
                  type="text"
                  value={form.variationsText}
                  onChange={(e) => setForm({ ...form, variationsText: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#DCD2EA] rounded-lg"
                />
              </div>

              <div>
                <p className="text-xs font-medium text-[#4A3F55] mb-2">
                  {isAr ? `الصور (${form.images.length}/4)` : `Product Images (${form.images.length}/4)`}
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  {form.images.map((img, i) => (
                    <div key={i} className="relative w-16 h-16 rounded-lg overflow-hidden border border-[#E6DFF0]">
                      <img src={img} alt="Product" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        aria-label={isAr ? 'امسح الصورة' : 'Remove product image'}
                        onClick={() => setForm((prev) => ({ ...prev, images: prev.images.filter((_, idx) => idx !== i) }))}
                        className="absolute top-0.5 end-0.5 p-0.5 bg-[#1B1023]/80 text-white rounded-full"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  {form.images.length < 4 && (
                    <>
                      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageAdd} />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="w-16 h-16 border border-dashed border-[#DCD2EA] rounded-lg flex flex-col items-center justify-center text-[#6B5F78] hover:bg-[#F8F6FB]"
                      >
                        <Upload className="w-4 h-4" />
                        <span className="text-[10px] mt-0.5">{isAr ? 'ارفع' : 'Upload'}</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-[#4A3F55] hover:text-[#1B1023]"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-semibold text-white bg-[#1B1023] hover:bg-[#6D28D9] disabled:opacity-60 rounded-lg transition-colors"
                >
                  {isAr ? (saving ? 'جاري الحفظ...' : 'حفظ') : saving ? 'Saving...' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
