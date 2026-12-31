import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronsUpDown,
  Clock,
  Code2,
  Copy,
  ExternalLink,
  Eye,
  FileText,
  Flame,
  Globe,
  Headphones,
  Home,
  ImagePlus,
  Info,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  Link2,
  Megaphone,
  Menu,
  MessageCircle,
  Palette,
  Package,
  Percent,
  PlayCircle,
  Plus,
  Rocket,
  Save,
  Search,
  Settings,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  Target,
  Trash2,
  TrendingUp,
  Upload,
  Users,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  AppRoute,
  CouponCode,
  Product,
  StoreOrder,
  StoreProject,
} from '../types/store';
import { formatCurrencyPriceLocalized } from '../utils/arabicLocale';
import { getEffectiveCommerceConfig, ORDER_STATUS_META } from '../utils/commerce';
import { STYLE_PRESETS } from '../utils/growthToolkit';
import {
  buildMerchantAdminUrl,
  buildStoreSubdomainUrl,
  computeProductReadiness,
  extractRootDomain,
  sanitizeSubdomainSlug,
  summarizeCatalogTaxonomy,
} from '../utils/merchantPortal';
import {
  buildOrderStatusWhatsAppHref,
  buildOrderStatusWhatsAppMessage,
} from '../utils/growthPlaybook';
import { DataImportPanel } from './DataImportPanel';
import { LandingPagesBuilder } from './LandingPagesBuilder';
import { LaunchToolkitPanel } from './LaunchToolkitPanel';
import { getEffectiveVariantOptions } from '../utils/variantOptions';
import { SalesGuidePanel } from './SalesGuidePanel';
import { SafeImage } from './SafeImage';
import { SeoSettingsPanel } from './SeoSettingsPanel';
import { StoreAddonsTab } from './StoreAddonsTab';
import { StoreDesignStudio } from './StoreDesignStudio';
import { StorePagesManager } from './StorePagesManager';
import { ThemeCodeEditor } from './ThemeCodeEditor';
import { ThemeMarketplacePanel } from './ThemeMarketplacePanel';
import { VariantOptionsManager } from './VariantOptionsManager';

export type MerchantAdminTab =
  | 'overview'
  | 'orders'
  | 'products'
  | 'products_new'
  | 'customers'
  | 'analytics'
  | 'guide'
  | 'landing'
  | 'offers'
  | 'coupons'
  | 'pixels'
  | 'seo'
  | 'storefront'
  | 'design'
  | 'theme_editor'
  | 'theme_marketplace'
  | 'app_marketplace'
  | 'pages'
  | 'categories'
  | 'brands'
  | 'variants'
  | 'addons'
  | 'settings'
  | 'data_import'
  | 'launch_toolkit';

interface MerchantAdminPortalProps {
  project: StoreProject;
  projects?: StoreProject[];
  previewDomain: string;
  lang: AppLanguage;
  initialTab?: string;
  welcome?: boolean;
  onUpdateProject: (updated: StoreProject) => void;
  onSelectProject?: (projectId: string) => void;
  onNavigate: (route: AppRoute) => void;
}

const VALID_TABS: Set<string> = new Set([
  'overview',
  'orders',
  'products',
  'products_new',
  'customers',
  'analytics',
  'guide',
  'landing',
  'offers',
  'coupons',
  'pixels',
  'seo',
  'storefront',
  'design',
  'theme_editor',
  'theme_marketplace',
  'app_marketplace',
  'pages',
  'categories',
  'brands',
  'variants',
  'addons',
  'settings',
  'data_import',
  'launch_toolkit',
]);

export function MerchantAdminPortal({
  project,
  projects = [],
  previewDomain,
  lang,
  initialTab = 'products_new',
  welcome = false,
  onUpdateProject,
  onSelectProject,
  onNavigate,
}: MerchantAdminPortalProps) {
  const isAr = lang === 'ar';
  const commerce = useMemo(() => getEffectiveCommerceConfig(project), [project]);
  const rootDomain = extractRootDomain(previewDomain);

  const [tab, setTab] = useState<MerchantAdminTab>(
    VALID_TABS.has(initialTab) ? (initialTab as MerchantAdminTab) : 'products_new'
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [showWelcome, setShowWelcome] = useState(welcome);
  const [tutorialModalOpen, setTutorialModalOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');
  const [toast, setToast] = useState('');

  // Orders fetched live from backend
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  useEffect(() => {
    fetch(`/api/projects/${encodeURIComponent(project.id)}/orders`)
      .then((r) => r.json())
      .then((d) => setOrders(Array.isArray(d.orders) ? d.orders : []))
      .catch(() => setOrders([]));
  }, [project.id]);

  useEffect(() => {
    if (!switcherOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSwitcherOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [switcherOpen]);

  // Add Product form state (exact Matgarko-inspired clean flow)
  const [prodImages, setProdImages] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [prodName, setProdName] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodComparePrice, setProdComparePrice] = useState('');
  const [prodDescription, setProdDescription] = useState('');
  const [prodCategory, setProdCategory] = useState('');
  const [prodSku, setProdSku] = useState('');
  const [prodVariationInput, setProdVariationInput] = useState('');
  const [prodVariations, setProdVariations] = useState<string[]>([]);
  const [prodSeoTitle, setProdSeoTitle] = useState('');
  const [prodSeoDesc, setProdSeoDesc] = useState('');
  const [prodImageAlt, setProdImageAlt] = useState('');
  const [trackStock, setTrackStock] = useState(false);
  const [stockQty, setStockQty] = useState('25');
  const [visibleInStore, setVisibleInStore] = useState(true);
  const [moreDetailsOpen, setMoreDetailsOpen] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [productError, setProductError] = useState('');
  const [lastSavedProduct, setLastSavedProduct] = useState<Product | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Catalog search
  const [searchQuery, setSearchQuery] = useState('');

  // Settings / Subdomain / Pixels / Coupons / Pages editable state
  const [slugInput, setSlugInput] = useState(project.preview.slug);
  const [whatsappInput, setWhatsappInput] = useState(project.pages.whatsappNumber || '');
  const [announcementInput, setAnnouncementInput] = useState(project.pages.announcementText || '');
  const [heroHeadlineInput, setHeroHeadlineInput] = useState(project.pages.heroHeadline || '');
  const [heroSubInput, setHeroSubInput] = useState(project.pages.heroSubheadline || '');
  const [metaPixel, setMetaPixel] = useState(commerce.metaPixelId || '');
  const [tiktokPixel, setTiktokPixel] = useState(commerce.tiktokPixelId || '');
  const [gaId, setGaId] = useState(commerce.ga4MeasurementId || '');
  const [returnDays, setReturnDays] = useState(commerce.returnPolicyDays ?? 14);
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponPercent, setNewCouponPercent] = useState('15');
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    const c = getEffectiveCommerceConfig(project);
    setSlugInput(project.preview.slug);
    setWhatsappInput(project.pages.whatsappNumber || '');
    setAnnouncementInput(project.pages.announcementText || '');
    setHeroHeadlineInput(project.pages.heroHeadline || '');
    setHeroSubInput(project.pages.heroSubheadline || '');
    setMetaPixel(c.metaPixelId || '');
    setTiktokPixel(c.tiktokPixelId || '');
    setGaId(c.ga4MeasurementId || '');
    setReturnDays(c.returnPolicyDays ?? 14);
  }, [project.id]);

  const subdomainUrl = buildStoreSubdomainUrl(slugInput || project.preview.slug, previewDomain);
  const adminPortalUrl = buildMerchantAdminUrl(
    slugInput || project.preview.slug,
    previewDomain,
    '/admin/products/new?welcome=1'
  );

  const readiness = useMemo(
    () =>
      computeProductReadiness({
        images: prodImages,
        name: prodName,
        price: prodPrice,
        description: prodDescription,
        category: prodCategory,
      }),
    [prodImages, prodName, prodPrice, prodDescription, prodCategory]
  );

  const taxonomy = useMemo(() => summarizeCatalogTaxonomy(project.products), [project.products]);

  const uniqueCustomers = useMemo(() => {
    const map = new Map<string, { name: string; phone: string; gov: string; orders: number; total: number }>();
    for (const o of orders) {
      const key = o.customerPhone.replace(/[^\d]/g, '') || o.customerName;
      const prev = map.get(key);
      if (prev) {
        prev.orders += 1;
        prev.total += o.total;
      } else {
        map.set(key, {
          name: o.customerName,
          phone: o.customerPhone,
          gov: o.governorate,
          orders: 1,
          total: o.total,
        });
      }
    }
    return Array.from(map.values());
  }, [orders]);

  const flashToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3000);
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    flashToast(isAr ? 'تم النسخ!' : 'Copied!');
    window.setTimeout(() => setCopiedKey(''), 1800);
  };

  const goTab = (next: MerchantAdminTab) => {
    setTab(next);
    setSidebarOpen(false);
    const urlPath =
      next === 'products_new'
        ? `/admin/products/new${showWelcome ? '?welcome=1' : ''}`
        : `/admin/${next}`;
    try {
      window.history.replaceState({}, '', `${urlPath}${urlPath.includes('?') ? '&' : '?'}store=${encodeURIComponent(project.preview.slug)}`);
    } catch {
      // ignore in sandboxed iframe
    }
  };

  const handleFilesSelected = (files: FileList | null) => {
    if (!files) return;
    Array.from(files)
      .slice(0, 6)
      .forEach((file) => {
        if (!file.type.startsWith('image/')) return;
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = typeof reader.result === 'string' ? reader.result : '';
          if (dataUrl) {
            setProdImages((prev) => [...prev, dataUrl].slice(0, 8));
          }
        };
        reader.readAsDataURL(file);
      });
  };

  const handleAddImageUrl = () => {
    const clean = imageUrlInput.trim();
    if (!clean) return;
    setProdImages((prev) => [...prev, clean].slice(0, 8));
    setImageUrlInput('');
  };

  const handleAddVariation = () => {
    const clean = prodVariationInput.trim();
    if (!clean || prodVariations.includes(clean)) return;
    setProdVariations((prev) => [...prev, clean]);
    setProdVariationInput('');
  };

  const handleSaveProduct = async () => {
    setProductError('');
    if (!prodName.trim()) {
      setProductError(isAr ? 'اكتب اسم المنتج الأول.' : 'Please enter a product name.');
      return;
    }
    const priceNum = Number(prodPrice);
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setProductError(isAr ? 'اكتب سعر بيع صحيح أكبر من صفر.' : 'Please enter a valid selling price.');
      return;
    }

    setSavingProduct(true);
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: prodName.trim(),
          description: prodDescription.trim() || `${prodName.trim()} — متوفر للطلب الآن من ${project.analysis.brandName}.`,
          price: priceNum,
          currency: project.currency,
          category: prodCategory.trim() || project.analysis.productCategories[0] || 'عام',
          availability: visibleInStore
            ? trackStock && Number(stockQty) <= 0
              ? 'out_of_stock'
              : 'in_stock'
            : 'out_of_stock',
          sku: prodSku.trim() || undefined,
          images: prodImages,
          variations: prodVariations,
          seoTitle: prodSeoTitle.trim() || undefined,
          seoDescription: prodSeoDesc.trim() || undefined,
          imageAlt: prodImageAlt.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProductError(data.error || (isAr ? 'تعذر حفظ المنتج.' : 'Could not save product.'));
        return;
      }
      if (data.project) {
        onUpdateProject(data.project);
      }
      setLastSavedProduct(data.product || null);
      flashToast(isAr ? 'تم إضافة المنتج لمتجرك بنجاح!' : 'Product saved to your store!');
    } catch {
      setProductError(isAr ? 'تعذر الاتصال بالسيرفر.' : 'Network error.');
    } finally {
      setSavingProduct(false);
    }
  };

  const resetNewProductForm = () => {
    setProdImages([]);
    setProdName('');
    setProdPrice('');
    setProdComparePrice('');
    setProdDescription('');
    setProdCategory('');
    setProdSku('');
    setProdVariations([]);
    setProdSeoTitle('');
    setProdSeoDesc('');
    setProdImageAlt('');
    setTrackStock(false);
    setVisibleInStore(true);
    setLastSavedProduct(null);
    setProductError('');
  };

  const handleDeleteProduct = async (productId: string) => {
    const res = await fetch(
      `/api/projects/${encodeURIComponent(project.id)}/products/${encodeURIComponent(productId)}`,
      { method: 'DELETE' }
    );
    if (res.ok) {
      const data = await res.json();
      if (data.project) onUpdateProject(data.project);
      flashToast(isAr ? 'تم حذف المنتج.' : 'Product deleted.');
    }
  };

  const saveProjectAndCommerce = async (overrideCommerce: Record<string, unknown> = {}) => {
    setSavingSettings(true);
    try {
      const safeSlug = sanitizeSubdomainSlug(slugInput);
      const projRes = await fetch(`/api/projects/${encodeURIComponent(project.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          preview: { ...project.preview, slug: safeSlug },
          pages: {
            ...project.pages,
            whatsappNumber: whatsappInput.trim(),
            announcementText: announcementInput.trim(),
            heroHeadline: heroHeadlineInput.trim() || project.pages.heroHeadline,
            heroSubheadline: heroSubInput.trim() || project.pages.heroSubheadline,
          },
        }),
      });
      const projData = projRes.ok ? await projRes.json() : null;

      const comRes = await fetch(`/api/projects/${encodeURIComponent(project.id)}/commerce`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          metaPixelId: metaPixel.trim(),
          tiktokPixelId: tiktokPixel.trim(),
          ga4MeasurementId: gaId.trim(),
          returnPolicyDays: returnDays,
          ...overrideCommerce,
        }),
      });
      const comData = comRes.ok ? await comRes.json() : null;
      const merged = comData?.project || projData?.project;
      if (merged) {
        onUpdateProject(merged);
        setSlugInput(merged.preview.slug);
        flashToast(isAr ? 'تم حفظ الإعدادات بنجاح.' : 'Settings saved.');
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddCoupon = () => {
    const code = newCouponCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const value = Math.min(80, Math.max(5, Number(newCouponPercent) || 15));
    if (!code) return;
    const next: CouponCode[] = [
      ...(commerce.coupons || []).filter((c) => c.code !== code),
      { code, type: 'percent', value, active: true },
    ];
    setNewCouponCode('');
    void saveProjectAndCommerce({ coupons: next });
  };

  const handleUpdateOrderStatus = async (orderId: string, status: StoreOrder['status']) => {
    const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = await res.json();
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
      flashToast(isAr ? 'تم تحديث حالة الطلب.' : 'Order status updated.');
    }
  };

  const ringRadius = 22;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc - (readiness.percent / 100) * ringCirc;

  const scrollableNavGroups: Array<{
    title?: string;
    items: Array<{ id: MerchantAdminTab; label: string; icon: typeof Home; badge?: string }>;
  }> = [
    {
      items: [
        { id: 'overview', label: isAr ? 'الرئيسية' : 'Overview', icon: Home },
        { id: 'orders', label: isAr ? 'الطلبات' : 'Orders', icon: ShoppingBag, badge: orders.length ? String(orders.length) : undefined },
        { id: 'products', label: isAr ? 'المنتجات' : 'Products', icon: Package, badge: project.products.length ? String(project.products.length) : undefined },
        { id: 'customers', label: isAr ? 'العملاء' : 'Customers', icon: Users },
        { id: 'analytics', label: isAr ? 'الإحصائيات' : 'Analytics', icon: BarChart3 },
      ],
    },
    {
      title: isAr ? 'التسويق' : 'Marketing',
      items: [
        { id: 'launch_toolkit', label: isAr ? 'خطة الإطلاق والربح' : 'Launch & Profit', icon: Flame },
        { id: 'guide', label: isAr ? 'دليل البيع' : 'Sales Guide', icon: BookOpen },
        { id: 'landing', label: isAr ? 'صفحات الهبوط' : 'Landing Pages', icon: Rocket },
        { id: 'offers', label: isAr ? 'العروض' : 'Offers', icon: Megaphone },
        { id: 'coupons', label: isAr ? 'الكوبونات' : 'Coupons', icon: Percent },
        { id: 'pixels', label: isAr ? 'البيكسل والتحليلات' : 'Pixels & Tracking', icon: Target },
        { id: 'seo', label: isAr ? 'الظهور في جوجل' : 'Google SEO', icon: Search },
      ],
    },
    {
      title: isAr ? 'المتجر الإلكتروني' : 'Online Store',
      items: [
        { id: 'storefront', label: isAr ? 'واجهة المتجر' : 'Storefront', icon: LayoutDashboard },
        { id: 'design', label: isAr ? 'تصميم المتجر' : 'Store Design', icon: Palette },
        { id: 'theme_editor', label: isAr ? 'تعديل كود الثيم' : 'Edit Theme Code', icon: Code2 },
        { id: 'theme_marketplace', label: isAr ? 'متجر الثيمات' : 'Theme Market', icon: Store },
        { id: 'pages', label: isAr ? 'صفحات المتجر' : 'Store Pages', icon: FileText },
      ],
    },
    {
      title: isAr ? 'تنظيم المنتجات' : 'Catalog Setup',
      items: [
        { id: 'categories', label: isAr ? 'الأقسام' : 'Categories', icon: Layers },
        { id: 'brands', label: isAr ? 'الماركات' : 'Brands', icon: Tag },
        { id: 'variants', label: isAr ? 'المقاسات والألوان' : 'Sizes & Colors', icon: Sparkles },
      ],
    },
  ];

  const pinnedNavItems: Array<{ id: MerchantAdminTab; label: string; icon: typeof Home; badge?: string }> = [
    { id: 'addons', label: isAr ? 'الإضافات' : 'Add-ons', icon: LayoutGrid },
    { id: 'settings', label: isAr ? 'الإعدادات' : 'Settings', icon: Settings },
  ];

  const navGroups = [...scrollableNavGroups, { items: pinnedNavItems }];
  const allStores = projects.length > 0 ? projects : [project];

  const activeSupportWa = `https://wa.me/201097649856?text=${encodeURIComponent(
    `مرحباً، محتاج دعم بخصوص متجري ${project.analysis.brandName} (${project.preview.slug}.${rootDomain})`
  )}`;

  const totalRevenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((acc, o) => acc + (o.total || 0), 0);

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="min-h-screen bg-[#F6F7FB] text-[#0B1120] flex">
      {/* Mobile Drawer Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#0B1120]/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Merchant Sidebar (Clean RTL structure with pinned bottom utilities & full-pill active state) */}
      <aside
        className={`fixed lg:sticky top-0 z-50 h-screen w-[256px] shrink-0 bg-white border-e border-[#E2E8F0] flex flex-col transition-transform lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : isAr ? 'translate-x-full' : '-translate-x-full'
        }`}
      >
        {/* Top Store Badge */}
        <div className="px-4 py-2.5 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => goTab('overview')}
            className="flex items-center gap-2.5 min-w-0 text-start"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#6D28D9] text-white flex items-center justify-center shadow-sm shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[15px] font-extrabold text-[#0B1120] leading-tight truncate">
                {project.analysis.brandName}
              </p>
              <p dir="ltr" className="text-[11.5px] font-medium text-[#64748B] truncate text-start mt-0.5">
                {project.preview.slug}
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 text-slate-400 hover:text-slate-800"
            aria-label="Close menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Navigation Groups */}
        <nav className="flex-1 min-h-0 overflow-y-auto px-3 pb-2 space-y-1.5 [scrollbar-width:thin]">
          {scrollableNavGroups.map((group, gIdx) => (
            <div key={gIdx} className="space-y-[1px]">
              {group.title && (
                <p className="px-3 pt-1 pb-0.5 text-[10.5px] font-semibold text-[#94A3B8]">
                  {group.title}
                </p>
              )}
              {group.items.map(({ id, label, icon: Icon, badge }) => {
                const isActive = tab === id || (id === 'products' && tab === 'products_new');
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => goTab(id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-[4.5px] rounded-full text-[12.5px] font-semibold transition-all ${
                      isActive
                        ? 'bg-[#0B1120] text-white shadow-sm'
                        : 'text-[#334155] hover:bg-[#F1F5F9] hover:text-[#0B1120]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 truncate">
                      <Icon
                        strokeWidth={1.9}
                        className={`w-[16px] h-[16px] shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`}
                      />
                      <span className="truncate">{label}</span>
                    </span>
                    {badge && (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                          isActive ? 'bg-white/20 text-white' : 'bg-[#E2E8F0] text-[#334155]'
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Pinned Bottom Utility Block (Always visible without scrolling) */}
        <div className="shrink-0 border-t border-[#E2E8F0] px-3 py-2 space-y-0.5 bg-white">
          {pinnedNavItems.map(({ id, label, icon: Icon }) => {
            const isActive = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => goTab(id)}
                className={`w-full flex items-center gap-2.5 px-3.5 py-[6.5px] rounded-full text-[13px] font-bold transition-all ${
                  isActive
                    ? 'bg-[#0B1120] text-white shadow-sm'
                    : 'text-[#334155] hover:bg-[#F1F5F9] hover:text-[#0B1120]'
                }`}
              >
                <Icon
                  strokeWidth={1.9}
                  className={`w-[17px] h-[17px] shrink-0 ${isActive ? 'text-white' : 'text-[#64748B]'}`}
                />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setTutorialModalOpen(true)}
            className="w-full flex items-center gap-2.5 px-3.5 py-[6px] rounded-full text-[13px] font-semibold text-[#334155] hover:bg-[#F1F5F9] hover:text-[#0B1120] transition-colors"
          >
            <PlayCircle strokeWidth={1.9} className="w-[17px] h-[17px] shrink-0 text-[#64748B]" />
            <span className="truncate">{isAr ? 'فيديوهات الشرح' : 'Video Tutorials'}</span>
          </button>
          <a
            href={activeSupportWa}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center gap-2.5 px-3.5 py-[6px] rounded-full text-[13px] font-semibold text-[#334155] hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
          >
            <MessageCircle strokeWidth={1.9} className="w-[17px] h-[17px] shrink-0 text-[#16A34A]" />
            <span className="truncate">{isAr ? 'الدعم عبر واتساب' : 'WhatsApp Support'}</span>
          </a>
        </div>

        {/* Bottom User Account & Store Switcher */}
        <div className="relative shrink-0 border-t border-[#E2E8F0] p-2.5 bg-white">
          {switcherOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setSwitcherOpen(false)}
              />
              <div className="absolute bottom-full mb-2 inset-x-2.5 z-50 rounded-2xl bg-white border border-[#E2E8F0] shadow-xl p-2 space-y-1">
                <p className="px-2.5 pt-1 pb-1 text-[10.5px] font-bold text-[#94A3B8]">
                  {isAr ? 'متاجرك' : 'Your Stores'}
                </p>
                <div className="max-h-40 overflow-y-auto space-y-0.5">
                  {allStores.map((st) => {
                    const current = st.id === project.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          setSwitcherOpen(false);
                          if (!current && onSelectProject) onSelectProject(st.id);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-start text-xs font-semibold transition-colors ${
                          current ? 'bg-[#EEF2FF] text-[#2563EB]' : 'text-[#334155] hover:bg-[#F6F7FB]'
                        }`}
                      >
                        <span className="truncate">{st.analysis.brandName}</span>
                        {current && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
                <div className="border-t border-[#E2E8F0] pt-1 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSwitcherOpen(false);
                      onNavigate({ page: 'preview', slug: project.preview.slug });
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-semibold text-[#334155] hover:bg-[#F6F7FB]"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[#2563EB]" />
                    {isAr ? 'فتح المتجر الحي' : 'Open Live Store'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSwitcherOpen(false);
                      onNavigate({ page: 'dashboard' });
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-semibold text-[#334155] hover:bg-[#F6F7FB]"
                  >
                    <ArrowRight className={`w-3.5 h-3.5 text-[#64748B] ${isAr ? '' : 'rotate-180'}`} />
                    {isAr ? 'لوحة المشاريع' : 'Projects Dashboard'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSwitcherOpen(false);
                      onNavigate({ page: 'landing' });
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-semibold text-[#0B1120] hover:bg-[#F6F7FB]"
                  >
                    <Home className="w-3.5 h-3.5 text-[#2563EB]" />
                    {isAr ? 'العودة للمنصة' : 'Back to Platform'}
                  </button>
                </div>
              </div>
            </>
          )}

          <button
            type="button"
            onClick={() => setSwitcherOpen((v) => !v)}
            className="relative z-50 w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-xl hover:bg-[#F6F7FB] transition-colors text-start"
            aria-expanded={switcherOpen}
            aria-label={isAr ? 'تبديل المتجر أو الحساب' : 'Switch store or account'}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-[#EEF2FF] text-[#2563EB] font-extrabold text-sm flex items-center justify-center shrink-0">
                {(project.pages.instagramHandle?.replace(/^@/, '')[0] || project.analysis.brandName[0] || 'S').toLowerCase()}
              </div>
              <div className="min-w-0">
                <p className="text-[12.5px] font-bold text-[#0B1120] truncate">
                  {project.pages.instagramHandle?.replace(/^@/, '') || project.analysis.brandName}
                </p>
                <p dir="ltr" className="text-[11px] text-[#64748B] truncate text-start">
                  {project.preview.slug}
                </p>
              </div>
            </div>
            <ChevronsUpDown className="w-4 h-4 text-[#64748B] shrink-0" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Breadcrumb Bar */}
        <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur border-b border-[#E2E8F0] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-lg border border-[#E2E8F0] text-[#334155]"
              aria-label="Menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-1.5 text-xs text-[#64748B] truncate">
              <button
                type="button"
                onClick={() => goTab(tab === 'data_import' ? 'settings' : 'products')}
                className="hover:text-[#0B1120]"
              >
                {tab === 'products_new' || tab === 'products'
                  ? (isAr ? 'المنتجات' : 'Products')
                  : tab === 'data_import'
                    ? (isAr ? 'الإعدادات' : 'Settings')
                    : (isAr ? 'لوحة المتجر' : 'Store Admin')}
              </button>
              <ChevronLeft className={`w-3.5 h-3.5 shrink-0 ${isAr ? '' : 'rotate-180'}`} />
              <span className="font-bold text-[#0B1120] truncate">
                {tab === 'products_new'
                  ? (isAr ? 'إضافة منتج' : 'Add Product')
                  : tab === 'overview'
                    ? (isAr ? 'الرئيسية' : 'Overview')
                    : tab === 'settings'
                      ? (isAr ? 'الإعدادات والدومين الفرعي' : 'Settings & Subdomain')
                      : tab === 'data_import'
                        ? (isAr ? 'استيراد البيانات' : 'Data Import')
                        : navGroups.flatMap((g) => g.items).find((i) => i.id === tab)?.label || tab}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'landing' })}
              className="px-3 py-1.5 rounded-lg bg-white hover:bg-[#F1F5F9] border border-[#CBD5E1] text-[#0B1120] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Home className="w-3.5 h-3.5 shrink-0" />
              <span>{isAr ? 'العودة للمنصة' : 'Back to Platform'}</span>
            </button>
            <button
              type="button"
              onClick={() => copyText('top-sub', subdomainUrl)}
              dir="ltr"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EEF2FF] border border-[#C7D2FE] text-[11px] font-bold text-[#2563EB] hover:bg-[#E0E7FF]"
            >
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate max-w-[200px]">{project.preview.slug}.{rootDomain}</span>
              {copiedKey === 'top-sub' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'preview', slug: project.preview.slug })}
              className="px-3 py-1.5 rounded-lg bg-[#0B1120] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isAr ? 'معاينة' : 'Preview'}</span>
            </button>
          </div>
        </header>

        {toast && (
          <div className="fixed bottom-5 start-5 z-50 px-4 py-2.5 rounded-xl bg-[#0B1120] text-white text-xs font-bold shadow-xl inline-flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400" />
            {toast}
          </div>
        )}

        {/* Active View Body */}
        <main className={`flex-1 p-4 sm:p-6 ${tab === 'theme_editor' ? 'max-w-[1600px]' : 'lg:p-8 max-w-5xl'} w-full mx-auto space-y-5`}>
          {/* === TAB: ADD PRODUCT (welcome=1 Matgarko-inspired flow) === */}
          {tab === 'products_new' && (
            <>
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => goTab('products')}
                  className="text-xs font-semibold text-[#64748B] hover:text-[#0B1120] inline-flex items-center gap-1"
                >
                  <ArrowRight className={`w-3.5 h-3.5 ${isAr ? '' : 'rotate-180'}`} />
                  {isAr ? 'المنتجات' : 'Products'}
                </button>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1120]">
                      {isAr ? 'إضافة منتج' : 'Add Product'}
                    </h1>
                    <p className="text-xs sm:text-sm text-[#475569] mt-1">
                      {isAr
                        ? 'أضف صور المنتج واسمه وسعره، ثم اختر طريقة ظهوره في المتجر.'
                        : 'Add photos, name, and price, then choose how it appears in your store.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTutorialModalOpen(true)}
                    className="px-3 py-1.5 rounded-xl bg-white border border-[#E2E8F0] hover:border-[#2563EB]/40 text-xs font-bold text-[#2563EB] inline-flex items-center gap-1.5"
                  >
                    <PlayCircle className="w-4 h-4" />
                    {isAr ? 'شاهد الشرح في دقيقة' : 'Watch 1-min guide'}
                  </button>
                </div>
              </div>

              {/* Welcome Banner */}
              {showWelcome && (
                <div className="rounded-2xl bg-[#EEF2FF] border border-[#BFDBFE] px-4 py-3.5 flex items-start justify-between gap-3 text-xs sm:text-sm text-[#1E3A8A]">
                  <div className="flex items-start gap-2.5">
                    <Info className="w-4 h-4 mt-0.5 text-[#2563EB] shrink-0" />
                    <p className="font-semibold leading-relaxed">
                      {isAr
                        ? 'أهلاً بك في متجرك! ابدأ بأول منتج: تكفي صورة واسم وسعر، ويمكنك إكمال الباقي لاحقاً.'
                        : 'Welcome to your store! Start with your first product — just a photo, name, and price.'}
                    </p>
                  </div>
                  <button type="button" onClick={() => setShowWelcome(false)} className="text-[#2563EB]/70 hover:text-[#1E3A8A] p-0.5">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Product Readiness Card (0 من 5 SVG Ring) */}
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex items-center gap-3.5 shrink-0">
                  <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
                    <circle cx="28" cy="28" r={ringRadius} fill="none" stroke="#E2E8F0" strokeWidth="5" />
                    <circle
                      cx="28"
                      cy="28"
                      r={ringRadius}
                      fill="none"
                      stroke={readiness.score === 5 ? '#16A34A' : '#2563EB'}
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeDasharray={ringCirc}
                      strokeDashoffset={ringOffset}
                      className="transition-all duration-300"
                    />
                  </svg>
                  <div>
                    <p className="text-sm font-extrabold text-[#0B1120]">
                      {isAr ? 'جاهزية المنتج' : 'Product Readiness'}{' '}
                      <span className="text-[#475569] font-bold">
                        {readiness.score} {isAr ? 'من' : 'of'} {readiness.total} ({readiness.percent}%)
                      </span>
                    </p>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {readiness.missingAr.length > 0
                        ? isAr
                          ? `ينقصه: ${readiness.missingAr.join('، ')}`
                          : `Missing: ${readiness.missingEn.join(', ')}`
                        : isAr
                          ? 'ممتاز! المنتج جاهز 100% للنشر في متجرك.'
                          : 'Great! Your product is 100% ready to publish.'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 sm:ms-auto">
                  {readiness.checks.map((c) => (
                    <span
                      key={c.key}
                      className={`px-3 py-1 rounded-full text-xs font-bold border inline-flex items-center gap-1.5 transition-colors ${
                        c.done
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          : 'bg-amber-50 border-amber-200 text-amber-800'
                      }`}
                    >
                      {c.done ? (
                        <Check className="w-3 h-3" />
                      ) : (
                        <span className="w-2.5 h-2.5 rounded-full border border-amber-500/70" />
                      )}
                      {isAr ? c.labelAr : c.labelEn}
                    </span>
                  ))}
                </div>
              </div>

              {lastSavedProduct && (
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Check className="w-5 h-5 text-emerald-600" />
                    <p className="text-xs sm:text-sm font-bold text-emerald-900">
                      {isAr
                        ? `تم حفظ «${lastSavedProduct.name}» وظهوره في المتجر بنجاح!`
                        : `"${lastSavedProduct.name}" is live in your store!`}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={resetNewProductForm}
                      className="px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-xs font-bold text-emerald-800"
                    >
                      {isAr ? '+ منتج آخر' : '+ Another'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'preview', slug: project.preview.slug })}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                    >
                      {isAr ? 'معاينة في المتجر' : 'View in Store'}
                    </button>
                  </div>
                </div>
              )}

              {/* Card 1: صور المنتج */}
              <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
                <div>
                  <h2 className="text-base font-extrabold text-[#0B1120]">
                    {isAr ? 'صور المنتج' : 'Product Images'}
                  </h2>
                  <p className="text-xs font-bold text-[#334155] mt-1">
                    {isAr ? 'الصورة الرئيسية' : 'Main Photo'}
                  </p>
                  <p className="text-xs text-[#64748B]">
                    {isAr
                      ? 'تظهر على بطاقة المنتج في المتجر وفي نتائج البحث، وتُقص مربعة.'
                      : 'Shown on product cards and search results, cropped square.'}
                  </p>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  onChange={(e) => handleFilesSelected(e.target.files)}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-10 px-4 rounded-2xl border-2 border-dashed border-[#CBD5E1] hover:border-[#2563EB] bg-[#F8FAFC] hover:bg-[#EEF2FF]/40 transition-colors flex flex-col items-center justify-center gap-2"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#EEF2FF] text-[#2563EB] flex items-center justify-center">
                    <ImagePlus className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-extrabold text-[#0B1120]">
                    {isAr ? 'إضافة صور' : 'Add Photos'}
                  </p>
                  <p className="text-xs text-[#64748B]">
                    {isAr
                      ? 'من المعرض أو الكاميرا. أول صورة تصبح الرئيسية.'
                      : 'From gallery or camera. First image becomes main.'}
                  </p>
                </button>

                <div className="flex gap-2">
                  <input
                    type="url"
                    dir="ltr"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="https://... رابط صورة مباشر (اختياري)"
                    className="flex-1 px-3 py-2 text-xs border border-[#CBD5E1] rounded-xl text-start"
                  />
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="px-4 py-2 rounded-xl bg-[#EEF2FF] text-[#2563EB] text-xs font-bold shrink-0"
                  >
                    {isAr ? 'إضافة رابط' : 'Add URL'}
                  </button>
                </div>

                {prodImages.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                    {prodImages.map((src, idx) => (
                      <div key={`${src.slice(0, 24)}-${idx}`} className="relative group aspect-square rounded-xl overflow-hidden border border-[#E2E8F0]">
                        <img src={src} alt="" className="w-full h-full object-cover" />
                        {idx === 0 && (
                          <span className="absolute bottom-1.5 start-1.5 px-1.5 py-0.5 rounded bg-[#0B1120]/80 text-white text-[10px] font-bold">
                            {isAr ? 'رئيسية' : 'Main'}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => setProdImages((prev) => prev.filter((_, i) => i !== idx))}
                          className="absolute top-1 end-1 w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center shadow"
                          aria-label="Remove image"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Card 2: بيانات المنتج */}
              <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3">
                <h2 className="text-base font-extrabold text-[#0B1120]">
                  {isAr ? 'بيانات المنتج' : 'Product Details'}
                </h2>
                <label className="block space-y-1.5">
                  <span className="text-xs font-bold text-[#334155]">
                    {isAr ? 'اسم المنتج' : 'Product Name'} <span className="text-rose-500">*</span>
                  </span>
                  <input
                    type="text"
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                    placeholder={isAr ? 'مثال: قميص قطن' : 'e.g. Cotton Shirt'}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#2563EB]"
                  />
                </label>
              </section>

              {/* Card 3: السعر */}
              <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3">
                <h2 className="text-base font-extrabold text-[#0B1120]">
                  {isAr ? 'السعر' : 'Pricing'}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-bold text-[#334155]">
                      {isAr ? 'سعر البيع' : 'Selling Price'} <span className="text-rose-500">*</span>
                    </span>
                    <div className="flex items-center border border-[#CBD5E1] rounded-xl overflow-hidden focus-within:border-[#2563EB]">
                      <input
                        type="number"
                        min={1}
                        value={prodPrice}
                        onChange={(e) => setProdPrice(e.target.value)}
                        placeholder={isAr ? 'مثال: 350' : 'e.g. 350'}
                        className="flex-1 px-3.5 py-2.5 text-sm focus:outline-none"
                      />
                      <span className="px-3 py-2.5 bg-[#F8FAFC] border-s border-[#E2E8F0] text-xs font-bold text-[#475569]">
                        {project.currency === 'EGP' ? 'ج.م.' : project.currency}
                      </span>
                    </div>
                    <span className="block text-[11px] text-[#64748B]">
                      {isAr ? 'السعر الذي يدفعه العميل.' : 'The price shoppers pay.'}
                    </span>
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-bold text-[#334155]">
                      {isAr ? 'سعر قبل الخصم (اختياري)' : 'Compare-at Price (optional)'}
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={prodComparePrice}
                      onChange={(e) => setProdComparePrice(e.target.value)}
                      placeholder={isAr ? 'مثال: 450' : 'e.g. 450'}
                      className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#2563EB]"
                    />
                  </label>
                </div>
              </section>

              {/* Card 4: المخزون & الظهور */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-extrabold text-[#0B1120]">
                        {isAr ? 'المخزون' : 'Inventory'}
                      </h2>
                      <p className="text-xs font-bold text-[#334155] mt-1">
                        {isAr ? 'تتبّع المخزون' : 'Track stock'}
                      </p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">
                        {isAr ? 'حدّد الكمية المتاحة، ويتوقف الطلب عند نفادها.' : 'Set available quantity to stop orders at 0.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={trackStock}
                      onClick={() => setTrackStock((v) => !v)}
                      className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 border ${
                        trackStock
                          ? 'bg-[#EEF2FF] border-[#2563EB] text-[#2563EB]'
                          : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#475569]'
                      }`}
                    >
                      {trackStock ? (isAr ? 'مفعّل' : 'On') : (isAr ? 'موقوف' : 'Off')}
                    </button>
                  </div>
                  {trackStock && (
                    <input
                      type="number"
                      min={0}
                      value={stockQty}
                      onChange={(e) => setStockQty(e.target.value)}
                      placeholder="25"
                      className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-xl"
                    />
                  )}
                </section>

                <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-extrabold text-[#0B1120]">
                        {isAr ? 'الظهور في المتجر' : 'Store Visibility'}
                      </h2>
                      <p className="text-xs font-bold text-[#334155] mt-1">
                        {isAr ? 'ظاهر في المتجر' : 'Visible in store'}
                      </p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">
                        {isAr ? 'يراه عملاؤك بعد الحفظ.' : 'Customers see it right after saving.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={visibleInStore}
                      onClick={() => setVisibleInStore((v) => !v)}
                      className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 border ${
                        visibleInStore
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                          : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#475569]'
                      }`}
                    >
                      {visibleInStore ? (isAr ? 'ظاهر' : 'Visible') : (isAr ? 'مخفي' : 'Hidden')}
                    </button>
                  </div>
                </section>
              </div>

              {/* Card 5: تفاصيل أكثر (Collapsible) */}
              <section className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setMoreDetailsOpen((o) => !o)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-3 text-start hover:bg-[#F8FAFC]"
                >
                  <div>
                    <h2 className="text-sm font-extrabold text-[#0B1120]">
                      {isAr ? 'تفاصيل أكثر' : 'More Details'}
                    </h2>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {isAr
                        ? 'الوصف، والمقاسات والألوان، والأقسام، والعرض، والكود.'
                        : 'Description, sizes & colors, category, offer, and SKU code.'}
                    </p>
                  </div>
                  <ChevronDown className={`w-4 h-4 text-[#64748B] transition-transform ${moreDetailsOpen ? 'rotate-180' : ''}`} />
                </button>
                {moreDetailsOpen && (
                  <div className="px-5 pb-5 pt-2 border-t border-[#E2E8F0] space-y-4">
                    <label className="block space-y-1.5">
                      <span className="text-xs font-bold text-[#334155]">
                        {isAr ? 'وصف المنتج' : 'Description'}
                      </span>
                      <textarea
                        rows={3}
                        value={prodDescription}
                        onChange={(e) => setProdDescription(e.target.value)}
                        placeholder={isAr ? 'اكتب الخامة، المميزات، طريقة الاستخدام...' : 'Material, highlights, usage...'}
                        className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl"
                      />
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <label className="block space-y-1.5">
                        <span className="text-xs font-bold text-[#334155]">
                          {isAr ? 'القسم' : 'Category'}
                        </span>
                        <input
                          type="text"
                          list="swift-cats"
                          value={prodCategory}
                          onChange={(e) => setProdCategory(e.target.value)}
                          placeholder={isAr ? 'مثال: ملابس / عناية / إكسسوارات' : 'e.g. Fashion / Beauty'}
                          className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-xl"
                        />
                        <datalist id="swift-cats">
                          {project.analysis.productCategories.map((c) => (
                            <option key={c} value={c} />
                          ))}
                        </datalist>
                      </label>
                      <label className="block space-y-1.5">
                        <span className="text-xs font-bold text-[#334155]">
                          {isAr ? 'كود المنتج / SKU (اختياري)' : 'SKU / Code (optional)'}
                        </span>
                        <input
                          type="text"
                          dir="ltr"
                          value={prodSku}
                          onChange={(e) => setProdSku(e.target.value)}
                          placeholder="SW-101"
                          className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-xl text-start"
                        />
                      </label>
                    </div>
                    <div className="space-y-2">
                      <span className="block text-xs font-bold text-[#334155]">
                        {isAr ? 'المقاسات والألوان' : 'Sizes & Colors'}
                      </span>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={prodVariationInput}
                          onChange={(e) => setProdVariationInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddVariation();
                            }
                          }}
                          placeholder={isAr ? 'مثال: L / XL / أسود / 50ml' : 'e.g. L / Black / 50ml'}
                          className="flex-1 px-3 py-2 text-xs border border-[#CBD5E1] rounded-xl"
                        />
                        <button
                          type="button"
                          onClick={handleAddVariation}
                          className="px-3.5 py-2 rounded-xl bg-[#EEF2FF] text-[#2563EB] text-xs font-bold"
                        >
                          {isAr ? 'إضافة' : 'Add'}
                        </button>
                      </div>
                      {prodVariations.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {prodVariations.map((v) => (
                            <span
                              key={v}
                              className="px-2.5 py-1 rounded-full bg-[#EEF2FF] text-[#2563EB] text-xs font-bold inline-flex items-center gap-1"
                            >
                              {v}
                              <button type="button" onClick={() => setProdVariations((prev) => prev.filter((x) => x !== v))}>
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                      {getEffectiveVariantOptions(project).filter((opt) => opt.values.length > 0).length > 0 && (
                        <div className="pt-2 space-y-2 border-t border-[#F1F5F9]">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-[#64748B]">
                              {isAr ? 'اختيار سريع من قوائم متجرك:' : 'Quick pick from store options:'}
                            </span>
                            <button
                              type="button"
                              onClick={() => goTab('variants')}
                              className="text-[11px] font-bold text-[#0F5144] hover:underline"
                            >
                              {isAr ? 'تعديل الخيارات' : 'Manage options'}
                            </button>
                          </div>
                          <div className="space-y-1.5">
                            {getEffectiveVariantOptions(project)
                              .filter((opt) => opt.values.length > 0)
                              .map((opt) => (
                                <div key={opt.id} className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-[10.5px] font-extrabold text-[#475569] min-w-[50px]">
                                    {opt.name}:
                                  </span>
                                  {opt.values.map((val) => {
                                    const active = prodVariations.includes(val.label);
                                    return (
                                      <button
                                        key={val.id}
                                        type="button"
                                        onClick={() =>
                                          setProdVariations((prev) =>
                                            active
                                              ? prev.filter((x) => x !== val.label)
                                              : [...prev, val.label]
                                          )
                                        }
                                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-bold transition-colors ${
                                          active
                                            ? 'bg-[#0F5144] border-[#0F5144] text-white'
                                            : 'bg-white border-[#CBD5E1] text-[#334155] hover:border-[#0F5144]'
                                        }`}
                                      >
                                        {opt.displayType === 'color' && (
                                          <span
                                            className="w-2.5 h-2.5 rounded-full border border-black/20 shrink-0"
                                            style={{ backgroundColor: val.colorHex || '#262626' }}
                                          />
                                        )}
                                        <span>{val.label}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </section>

              {project.seo?.enableItemSeoFields && (
                <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3">
                  <div>
                    <h2 className="text-sm font-extrabold text-[#0B1120]">
                      {isAr ? 'الظهور في جوجل (SEO لهذا المنتج)' : 'Google SEO for this Product'}
                    </h2>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {isAr
                        ? 'اختياري — لو تركته فارغًا نستخدم اسم المنتج ووصفه تلقائيًا.'
                        : 'Optional — defaults to product name and description if empty.'}
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      maxLength={70}
                      value={prodSeoTitle}
                      onChange={(e) => setProdSeoTitle(e.target.value)}
                      placeholder={isAr ? 'عنوان المنتج في جوجل (حتى 60 حرف)' : 'Google title (max 60 chars)'}
                      className="w-full px-3.5 py-2.5 text-xs border border-[#CBD5E1] rounded-xl"
                    />
                    <input
                      type="text"
                      maxLength={130}
                      value={prodImageAlt}
                      onChange={(e) => setProdImageAlt(e.target.value)}
                      placeholder={isAr ? 'وصف الصورة البديل (Alt Text)' : 'Image alt text'}
                      className="w-full px-3.5 py-2.5 text-xs border border-[#CBD5E1] rounded-xl"
                    />
                  </div>
                  <textarea
                    rows={2}
                    maxLength={170}
                    value={prodSeoDesc}
                    onChange={(e) => setProdSeoDesc(e.target.value)}
                    placeholder={isAr ? 'وصف المنتج في نتائج بحث جوجل (70–160 حرف)' : 'Meta description (70–160 chars)'}
                    className="w-full px-3.5 py-2.5 text-xs border border-[#CBD5E1] rounded-xl"
                  />
                </section>
              )}

              {productError && (
                <p className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 px-4 py-2.5 rounded-xl">
                  {productError}
                </p>
              )}

              {/* Bottom Save Bar */}
              <div className="sticky bottom-3 z-20 bg-white/95 backdrop-blur border border-[#E2E8F0] rounded-2xl px-5 py-3.5 shadow-lg flex items-center justify-between gap-3">
                <span className="text-xs font-bold text-[#64748B]">
                  {savingProduct
                    ? (isAr ? 'جاري حفظ المنتج...' : 'Saving...')
                    : lastSavedProduct
                      ? (isAr ? 'تم الحفظ في متجرك' : 'Saved')
                      : (isAr ? 'لم يُحفظ بعد' : 'Not saved yet')}
                </span>
                <button
                  type="button"
                  disabled={savingProduct}
                  onClick={() => void handleSaveProduct()}
                  className="px-6 py-2.5 rounded-xl text-sm font-extrabold text-white bg-gradient-to-l from-[#2563EB] to-[#6D28D9] hover:opacity-95 disabled:opacity-60 inline-flex items-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  {isAr ? 'حفظ ونشر المنتج' : 'Save & Publish'}
                </button>
              </div>
            </>
          )}

          {/* === TAB: OVERVIEW === */}
          {tab === 'overview' && (
            <div className="space-y-5">
              <div className="rounded-2xl bg-[#0B1120] text-white p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#93C5FD]">
                      {isAr ? 'الدومين الفرعي الخاص بمتجرك' : 'Your Live Store Subdomain'}
                    </p>
                    <h2 dir="ltr" className="text-lg sm:text-2xl font-extrabold mt-1 text-start">
                      {subdomainUrl}
                    </h2>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => copyText('hero-sub', subdomainUrl)}
                      className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      {isAr ? 'نسخ رابط المتجر' : 'Copy Store URL'}
                    </button>
                    <button
                      type="button"
                      onClick={() => copyText('hero-admin', adminPortalUrl)}
                      className="px-3.5 py-2 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      {isAr ? 'نسخ رابط الإدارة' : 'Copy Admin URL'}
                    </button>
                  </div>
                </div>
                <p dir="ltr" className="text-xs text-[#CBD5E1] text-start">
                  Admin path: <span className="text-emerald-300 font-semibold">{adminPortalUrl}</span>
                </p>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: isAr ? 'المنتجات' : 'Products', value: project.products.length },
                  { label: isAr ? 'الطلبات' : 'Orders', value: orders.length },
                  { label: isAr ? 'المبيعات' : 'Revenue', value: formatCurrencyPriceLocalized(totalRevenue, project.currency, isAr) },
                  { label: isAr ? 'الأقسام' : 'Categories', value: taxonomy.categories.length },
                ].map((k) => (
                  <div key={k.label} className="bg-white rounded-2xl border border-[#E2E8F0] p-4">
                    <p className="text-xs text-[#64748B] font-semibold">{k.label}</p>
                    <p className="text-xl font-extrabold text-[#0B1120] mt-1">{k.value}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => goTab('products_new')}
                  className="bg-white hover:border-[#2563EB] rounded-2xl border border-[#E2E8F0] p-5 text-start space-y-1 transition-colors"
                >
                  <Plus className="w-5 h-5 text-[#2563EB]" />
                  <p className="text-sm font-extrabold text-[#0B1120]">{isAr ? 'إضافة منتج جديد' : 'Add New Product'}</p>
                  <p className="text-xs text-[#64748B]">{isAr ? 'ارفع صور المنتج وسعره وانشره فوراً.' : 'Upload photos, price & publish.'}</p>
                </button>
                <button
                  type="button"
                  onClick={() => goTab('settings')}
                  className="bg-white hover:border-[#2563EB] rounded-2xl border border-[#E2E8F0] p-5 text-start space-y-1 transition-colors"
                >
                  <Globe className="w-5 h-5 text-[#6D28D9]" />
                  <p className="text-sm font-extrabold text-[#0B1120]">{isAr ? 'تعديل الدومين الفرعي والإعدادات' : 'Edit Subdomain & DNS'}</p>
                  <p className="text-xs text-[#64748B]">{isAr ? 'غيّر اسم الصب دومين أو اربط دومينك الخاص.' : 'Update slug or configure custom wildcard DNS.'}</p>
                </button>
              </div>
            </div>
          )}

          {/* === TAB: PRODUCTS LIST === */}
          {tab === 'products' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-extrabold text-[#0B1120]">{isAr ? 'المنتجات' : 'Products'}</h1>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => goTab('data_import')}
                    className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#F8FAFC] border border-[#CBD5E1] text-[#0B1120] text-xs font-extrabold inline-flex items-center gap-1.5"
                  >
                    <Upload className="w-4 h-4 text-[#2563EB]" />
                    {isAr ? 'استيراد Excel / CSV' : 'Import Excel / CSV'}
                  </button>
                  <button
                    type="button"
                    onClick={() => goTab('products_new')}
                    className="px-4 py-2 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-white text-xs font-extrabold inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    {isAr ? 'إضافة منتج' : 'Add Product'}
                  </button>
                </div>
              </div>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isAr ? 'ابحث باسم المنتج أو القسم...' : 'Search products...'}
                className="w-full px-4 py-2.5 text-sm bg-white border border-[#E2E8F0] rounded-xl"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {project.products
                  .filter(
                    (p) =>
                      !searchQuery.trim() ||
                      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      p.category.toLowerCase().includes(searchQuery.toLowerCase())
                  )
                  .map((p) => (
                    <div key={p.id} className="bg-white rounded-2xl border border-[#E2E8F0] p-3.5 flex items-center gap-3">
                      <SafeImage src={p.images[0]} alt={p.name} className="w-16 h-16 rounded-xl object-cover shrink-0 bg-[#F1F5F9]" />
                      <div className="min-w-0 flex-1">
                        <p dir="auto" className="text-sm font-bold text-[#0B1120] truncate">{p.name}</p>
                        <p className="text-xs text-[#64748B]">{p.category}</p>
                        <p className="text-xs font-extrabold text-[#2563EB] mt-0.5">
                          {formatCurrencyPriceLocalized(p.price, p.currency, isAr)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeleteProduct(p.id)}
                        className="p-2 rounded-lg text-rose-600 hover:bg-rose-50"
                        aria-label="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* === TAB: ORDERS === */}
          {tab === 'orders' && (
            <div className="space-y-4">
              <h1 className="text-2xl font-extrabold text-[#0B1120]">{isAr ? 'الطلبات' : 'Orders'}</h1>
              {orders.length === 0 ? (
                <div className="bg-white rounded-2xl border border-dashed border-[#CBD5E1] p-10 text-center text-sm text-[#64748B]">
                  {isAr ? 'لسه مفيش طلبات واصلة. شارك رابط متجرك لاستقبال أول أوردر.' : 'No orders yet. Share your store link to start selling.'}
                </div>
              ) : (
                <div className="space-y-3">
                  {orders.map((o) => {
                    const totalFormatted = formatCurrencyPriceLocalized(o.total, o.currency, isAr);
                    const waHref = buildOrderStatusWhatsAppHref(
                      o.customerPhone,
                      buildOrderStatusWhatsAppMessage({
                        orderCode: o.orderCode,
                        customerName: o.customerName,
                        brandName: project.analysis.brandName,
                        status: o.status,
                        totalFormatted,
                        storeUrl: subdomainUrl,
                        lang,
                      })
                    );
                    return (
                      <div key={o.id} className="bg-white rounded-2xl border border-[#E2E8F0] p-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-0.5">
                          <p className="text-sm font-extrabold text-[#0B1120]">
                            #{o.orderCode} · {o.customerName}
                          </p>
                          <p className="text-xs text-[#64748B]">
                            <span dir="ltr">{o.customerPhone}</span> · {o.governorate}
                          </p>
                          <p className="text-xs font-bold text-[#2563EB]">
                            {totalFormatted}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={o.status}
                            onChange={(e) => void handleUpdateOrderStatus(o.id, e.target.value as StoreOrder['status'])}
                            className="px-3 py-1.5 text-xs font-bold border border-[#CBD5E1] rounded-xl bg-white"
                          >
                            {Object.entries(ORDER_STATUS_META).map(([k, v]) => (
                              <option key={k} value={k}>
                                {isAr ? v.ar : v.en}
                              </option>
                            ))}
                          </select>
                          {waHref && (
                            <a
                              href={waHref}
                              target="_blank"
                              rel="noreferrer"
                              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              {isAr ? 'واتساب العميل' : 'WhatsApp'}
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* === TAB: CUSTOMERS === */}
          {tab === 'customers' && (
            <div className="space-y-4">
              <h1 className="text-2xl font-extrabold text-[#0B1120]">{isAr ? 'العملاء' : 'Customers'}</h1>
              {uniqueCustomers.length === 0 ? (
                <div className="bg-white rounded-2xl border border-dashed border-[#CBD5E1] p-10 text-center text-sm text-[#64748B]">
                  {isAr ? 'بيانات العملاء هتتجمع تلقائياً مع كل طلب.' : 'Customers appear automatically as orders arrive.'}
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-[#E2E8F0] divide-y divide-[#E2E8F0]">
                  {uniqueCustomers.map((c) => (
                    <div key={c.phone} className="p-4 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-[#0B1120]">{c.name}</p>
                        <p dir="ltr" className="text-xs text-[#64748B] text-start">{c.phone} · {c.gov}</p>
                      </div>
                      <div className="text-end">
                        <p className="text-xs font-bold text-[#2563EB]">{formatCurrencyPriceLocalized(c.total, project.currency, isAr)}</p>
                        <p className="text-[11px] text-[#64748B]">{c.orders} {isAr ? 'طلب' : 'orders'}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* === TAB: ANALYTICS === */}
          {tab === 'analytics' && (
            <div className="space-y-4">
              <h1 className="text-2xl font-extrabold text-[#0B1120]">{isAr ? 'الإحصائيات' : 'Analytics'}</h1>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5">
                  <TrendingUp className="w-5 h-5 text-[#2563EB]" />
                  <p className="text-xs text-[#64748B] mt-2">{isAr ? 'إجمالي المبيعات' : 'Total Revenue'}</p>
                  <p className="text-xl font-extrabold mt-0.5">{formatCurrencyPriceLocalized(totalRevenue, project.currency, isAr)}</p>
                </div>
                <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5">
                  <Eye className="w-5 h-5 text-[#6D28D9]" />
                  <p className="text-xs text-[#64748B] mt-2">{isAr ? 'زيارات المعاينة' : 'Preview Views'}</p>
                  <p className="text-xl font-extrabold mt-0.5">{project.preview.viewsCount || 0}</p>
                </div>
                <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5">
                  <Users className="w-5 h-5 text-emerald-600" />
                  <p className="text-xs text-[#64748B] mt-2">{isAr ? 'عملاء مسجلين' : 'Customers'}</p>
                  <p className="text-xl font-extrabold mt-0.5">{uniqueCustomers.length}</p>
                </div>
              </div>
            </div>
          )}

          {/* === TAB: COUPONS & OFFERS === */}
          {(tab === 'coupons' || tab === 'offers') && (
            <div className="space-y-4">
              <h1 className="text-2xl font-extrabold text-[#0B1120]">
                {tab === 'offers' ? (isAr ? 'العروض' : 'Offers') : (isAr ? 'الكوبونات' : 'Coupons')}
              </h1>
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    dir="ltr"
                    value={newCouponCode}
                    onChange={(e) => setNewCouponCode(e.target.value)}
                    placeholder="SAVE15"
                    className="flex-1 min-w-[140px] px-3 py-2 text-sm border border-[#CBD5E1] rounded-xl text-start"
                  />
                  <input
                    type="number"
                    min={5}
                    max={80}
                    value={newCouponPercent}
                    onChange={(e) => setNewCouponPercent(e.target.value)}
                    className="w-24 px-3 py-2 text-sm border border-[#CBD5E1] rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={handleAddCoupon}
                    className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold"
                  >
                    {isAr ? 'إضافة كوبون' : 'Add Coupon'}
                  </button>
                </div>
                <div className="space-y-2">
                  {(commerce.coupons || []).map((c) => (
                    <div key={c.code} className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between text-xs">
                      <span dir="ltr" className="font-extrabold text-[#2563EB]">{c.code}</span>
                      <span className="font-bold text-[#0B1120]">{c.value}{c.type === 'percent' ? '%' : ` ${project.currency}`}</span>
                    </div>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'growth-suite', projectId: project.id })}
                className="px-4 py-2.5 rounded-xl bg-[#EEF2FF] text-[#2563EB] text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Clock className="w-4 h-4" />
                {isAr ? 'افتح أدوات العروض والـ Flash Drop الكاملة' : 'Open full Flash Drop & Growth Suite'}
              </button>
            </div>
          )}

          {/* === TAB: PIXELS === */}
          {tab === 'pixels' && (
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
              <h1 className="text-xl font-extrabold text-[#0B1120]">{isAr ? 'البيكسل والتحليلات' : 'Pixels & Analytics'}</h1>
              <div className="space-y-3">
                <label className="block space-y-1">
                  <span className="text-xs font-bold text-[#334155]">Meta / Facebook Pixel ID</span>
                  <input dir="ltr" value={metaPixel} onChange={(e) => setMetaPixel(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-xl text-start" />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-bold text-[#334155]">TikTok Pixel ID</span>
                  <input dir="ltr" value={tiktokPixel} onChange={(e) => setTiktokPixel(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-xl text-start" />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-bold text-[#334155]">Google Analytics 4 (G-XXXX)</span>
                  <input dir="ltr" value={gaId} onChange={(e) => setGaId(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-xl text-start" />
                </label>
                <button
                  type="button"
                  disabled={savingSettings}
                  onClick={() => void saveProjectAndCommerce()}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-white text-xs font-bold"
                >
                  {isAr ? 'حفظ أكواد التتبع' : 'Save Tracking IDs'}
                </button>
              </div>
            </div>
          )}

          {/* === TAB: SEO === */}
          {tab === 'seo' && (
            <SeoSettingsPanel
              project={project}
              subdomainUrl={subdomainUrl}
              lang={lang}
              onUpdateProject={onUpdateProject}
              onNotify={flashToast}
            />
          )}

          {/* === TAB: FULL VISUAL STORE DESIGN STUDIO === */}
          {tab === 'design' && (
            <StoreDesignStudio
              project={project}
              lang={lang}
              onUpdateProject={onUpdateProject}
              onNotify={flashToast}
              onOpenLiveStore={() => onNavigate({ page: 'preview', slug: project.preview.slug })}
            />
          )}

          {/* === TAB: STORE PAGES & FOOTER LINKS === */}
          {tab === 'pages' && (
            <StorePagesManager
              project={project}
              lang={lang}
              onUpdateProject={onUpdateProject}
              onNotify={flashToast}
              onOpenPagePreview={(pageSlug) =>
                onNavigate({ page: 'preview', slug: project.preview.slug, storePageSlug: pageSlug })
              }
            />
          )}

          {/* === TAB: STOREFRONT === */}
          {tab === 'storefront' && (
            <div className="space-y-4">
              <h1 className="text-2xl font-extrabold text-[#0B1120]">
                {isAr ? 'واجهة المتجر' : 'Storefront'}
              </h1>
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
                <p className="text-xs font-bold text-[#334155]">{isAr ? 'اختر روح التصميم بضغطة واحدة' : 'Quick Style Presets'}</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {STYLE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => void saveProjectAndCommerce({ stylePresetId: preset.id, cardRadius: preset.cardRadius, diyFontFamily: preset.fontFamily, diyHeaderStyle: preset.headerStyle })}
                      className="p-3 rounded-xl border border-[#E2E8F0] hover:border-[#2563EB] text-start space-y-1"
                    >
                      <div className="flex gap-1">
                        <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: preset.primary }} />
                        <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: preset.accent }} />
                      </div>
                      <p className="text-xs font-extrabold text-[#0B1120]">{isAr ? preset.nameAr : preset.nameEn}</p>
                    </button>
                  ))}
                </div>
                <div className="space-y-3 pt-2 border-t border-[#E2E8F0]">
                  <label className="block space-y-1">
                    <span className="text-xs font-bold text-[#334155]">{isAr ? 'شريط الإعلان العلوي' : 'Announcement Bar'}</span>
                    <input value={announcementInput} onChange={(e) => setAnnouncementInput(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-xl" />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-bold text-[#334155]">{isAr ? 'عنوان الواجهة الرئيسية' : 'Hero Headline'}</span>
                    <input dir="auto" value={heroHeadlineInput} onChange={(e) => setHeroHeadlineInput(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-xl" />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => void saveProjectAndCommerce()} className="px-4 py-2 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-white text-xs font-bold">
                      {isAr ? 'حفظ التغييرات' : 'Save Changes'}
                    </button>
                    <button type="button" onClick={() => goTab('theme_editor')} className="px-4 py-2 rounded-xl bg-[#0B1120] text-white text-xs font-bold inline-flex items-center gap-1.5">
                      <Code2 className="w-3.5 h-3.5 text-[#60A5FA]" />
                      {isAr ? 'تعديل كود الثيم (Edit Theme Code)' : 'Edit Theme Code'}
                    </button>
                    <button type="button" onClick={() => goTab('theme_marketplace')} className="px-4 py-2 rounded-xl bg-[#EEF2FF] text-[#2563EB] text-xs font-bold">
                      {isAr ? 'متجر الثيمات والتطبيقات' : 'Theme Marketplace'}
                    </button>
                    <button type="button" onClick={() => onNavigate({ page: 'diy-builder', projectId: project.id })} className="px-4 py-2 rounded-xl bg-white border border-[#CBD5E1] text-[#0B1120] text-xs font-bold">
                      {isAr ? 'المحرر المرئي الكامل' : 'Open DIY Builder'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* === TAB: THEME CODE EDITOR === */}
          {tab === 'theme_editor' && (
            <ThemeCodeEditor
              project={project}
              lang={lang}
              onBackToDesign={() => goTab('design')}
              onOpenMarketplace={() => goTab('theme_marketplace')}
            />
          )}

          {/* === TAB: THEME & APPS MARKETPLACE === */}
          {(tab === 'theme_marketplace' || tab === 'app_marketplace') && (
            <ThemeMarketplacePanel
              project={project}
              lang={lang}
              initialSubtab={tab === 'app_marketplace' ? 'apps' : 'themes'}
              onNavigate={onNavigate}
              onThemeInstalled={() => goTab('theme_editor')}
            />
          )}

          {/* === TAB: VARIANTS (SIZES & COLORS) === */}
          {tab === 'variants' && (
            <VariantOptionsManager
              project={project}
              lang={lang}
              onUpdateProject={onUpdateProject}
              onNotify={flashToast}
            />
          )}

          {/* === TAB: CATEGORIES / BRANDS === */}
          {(tab === 'categories' || tab === 'brands') && (
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
              <h1 className="text-xl font-extrabold text-[#0B1120]">
                {tab === 'categories'
                  ? (isAr ? 'الأقسام' : 'Categories')
                  : (isAr ? 'الماركات' : 'Brands')}
              </h1>
              {tab === 'brands' ? (
                <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between">
                  <div>
                    <p className="text-sm font-extrabold">{project.analysis.brandName}</p>
                    <p className="text-xs text-[#64748B]">{project.products.length} {isAr ? 'منتج' : 'products'}</p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">{isAr ? 'الماركة الأساسية' : 'Primary'}</span>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {taxonomy.categories.map((item) => (
                    <span key={item.name} className="px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-bold text-[#0B1120]">
                      {item.name} <span className="text-[#2563EB] ms-1">({item.count})</span>
                    </span>
                  ))}
                  {taxonomy.categories.length === 0 && (
                    <p className="text-xs text-[#64748B]">{isAr ? 'هتظهر تلقائياً أول ما تضيف منتجات.' : 'Will populate automatically as you add products.'}</p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* === TAB: ADDONS MARKETPLACE === */}
          {tab === 'addons' && (
            <StoreAddonsTab
              project={project}
              subdomainUrl={subdomainUrl}
              lang={lang}
              onUpdateProject={onUpdateProject}
              onNotify={flashToast}
            />
          )}

          {/* === TAB: LANDING PAGES BUILDER === */}
          {tab === 'landing' && (
            <LandingPagesBuilder
              project={project}
              lang={lang}
              onUpdateProject={onUpdateProject}
              onNavigate={onNavigate}
              onToast={flashToast}
            />
          )}

          {/* === TAB: SALES GUIDE === */}
          {tab === 'guide' && (
            <SalesGuidePanel
              project={project}
              orders={orders}
              subdomainUrl={subdomainUrl}
              lang={lang}
              supportWhatsAppHref={activeSupportWa}
              onNavigateTab={(nextTab) => goTab(nextTab as MerchantAdminTab)}
              onOpenGrowthSuite={() => onNavigate({ page: 'growth-suite', projectId: project.id })}
              onNotify={flashToast}
            />
          )}

          {/* === TAB: LAUNCH & PROFIT TOOLKIT === */}
          {tab === 'launch_toolkit' && (
            <LaunchToolkitPanel
              project={project}
              lang={lang}
              subdomainUrl={subdomainUrl}
              onUpdateProject={onUpdateProject}
              onToast={flashToast}
            />
          )}

          {/* === TAB: SETTINGS & SUBDOMAIN DNS / DATA IMPORT === */}
          {(tab === 'settings' || tab === 'data_import') && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-extrabold text-[#0B1120]">
                  {tab === 'data_import'
                    ? isAr ? 'الإعدادات ‹ استيراد البيانات' : 'Settings › Data Import'
                    : isAr ? 'الإعدادات والدومين الفرعي' : 'Settings & Subdomain'}
                </h1>

                <div className="inline-flex items-center gap-1 p-1 bg-white border border-[#E2E8F0] rounded-xl">
                  <button
                    type="button"
                    onClick={() => goTab('settings')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      tab === 'settings'
                        ? 'bg-[#0B1120] text-white'
                        : 'text-[#475569] hover:text-[#0B1120]'
                    }`}
                  >
                    {isAr ? 'الإعدادات والدومين' : 'General & Domain'}
                  </button>
                  <button
                    type="button"
                    onClick={() => goTab('data_import')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1.5 ${
                      tab === 'data_import'
                        ? 'bg-[#0B1120] text-white'
                        : 'text-[#475569] hover:text-[#0B1120]'
                    }`}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {isAr ? 'استيراد البيانات' : 'Data Import'}
                  </button>
                </div>
              </div>

              {tab === 'data_import' ? (
                <DataImportPanel
                  project={project}
                  lang={lang}
                  onUpdateProject={onUpdateProject}
                  onOpenProducts={() => goTab('products')}
                  onToast={flashToast}
                />
              ) : (
                <div className="space-y-4">
                  {/* Quick Migration Card */}
                  <div className="bg-[#EEF2FF] border border-[#C7D2FE] rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <p className="text-sm font-extrabold text-[#0B1120]">
                        {isAr ? 'عايز تنقل متجرك من منصة تانية؟' : 'Migrating from another platform?'}
                      </p>
                      <p className="text-xs text-[#334155]">
                        {isAr
                          ? 'انقل منتجاتك مباشرة من Shopify أو WooCommerce أو Easy Orders أو Wuilt أو ملف Excel / CSV.'
                          : 'Import directly from Shopify, WooCommerce, Easy Orders, Wuilt, or Excel/CSV.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => goTab('data_import')}
                      className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {isAr ? 'استيراد البيانات' : 'Open Data Import'}
                    </button>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
                    <label className="block space-y-1.5">
                      <span className="text-xs font-bold text-[#334155]">
                        {isAr ? 'الدومين الفرعي لمتجرك (Subdomain)' : 'Store Subdomain'}
                      </span>
                      <div dir="ltr" className="flex items-center border border-[#CBD5E1] rounded-xl overflow-hidden">
                        <input
                          value={slugInput}
                          onChange={(e) => setSlugInput(sanitizeSubdomainSlug(e.target.value))}
                          className="flex-1 px-3.5 py-2.5 text-sm font-bold text-start focus:outline-none"
                        />
                        <span className="px-3 py-2.5 bg-[#F8FAFC] border-s border-[#E2E8F0] text-xs font-bold text-[#475569]">
                          .{rootDomain}
                        </span>
                      </div>
                    </label>

                    <div className="p-4 rounded-xl bg-[#0B1120] text-white space-y-2 text-xs">
                      <p className="font-bold text-[#93C5FD]">
                        {isAr ? 'إعداد Wildcard Subdomain على Vercel / Cloudflare / Hostinger' : 'Wildcard Subdomain DNS Setup'}
                      </p>
                      <p dir="ltr" className="text-start font-mono text-emerald-300">
                        Type: CNAME | Name: * | Value: cname.vercel-dns.com
                      </p>
                      <p className="text-[#CBD5E1] leading-relaxed">
                        {isAr
                          ? `بعد ربط الـ Wildcard، أي متجر جديد هياخد رابط مستقل تلقائياً زي ${subdomainUrl} ولوحة إدارته الكاملة على ${adminPortalUrl}.`
                          : `Once wildcard DNS points to the app, every new store opens directly at ${subdomainUrl} with its admin panel at ${adminPortalUrl}.`}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <label className="block space-y-1">
                        <span className="text-xs font-bold text-[#334155]">{isAr ? 'رقم واتساب المتجر' : 'Store WhatsApp'}</span>
                        <input dir="ltr" value={whatsappInput} onChange={(e) => setWhatsappInput(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-xl text-start" />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-bold text-[#334155]">{isAr ? 'أيام الاسترجاع' : 'Return Days'}</span>
                        <input type="number" min={1} max={60} value={returnDays} onChange={(e) => setReturnDays(Number(e.target.value) || 14)} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-xl" />
                      </label>
                    </div>

                    <button
                      type="button"
                      disabled={savingSettings}
                      onClick={() => void saveProjectAndCommerce()}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Save className="w-4 h-4" />
                      {isAr ? 'حفظ الإعدادات والدومين' : 'Save Settings & Subdomain'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Quick 1-Minute Tutorial Modal (No window.open) */}
      {tutorialModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0B1120]/60 flex items-center justify-center p-4"
          onClick={() => setTutorialModalOpen(false)}
        >
          <div
            dir={isAr ? 'rtl' : 'ltr'}
            className="w-full max-w-md rounded-2xl bg-white p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#0B1120] inline-flex items-center gap-2">
                <Headphones className="w-4 h-4 text-[#2563EB]" />
                {isAr ? 'أضف أول منتج في أقل من دقيقة' : 'Add your first product in 1 minute'}
              </h3>
              <button type="button" onClick={() => setTutorialModalOpen(false)} className="p-1 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <ol className="space-y-2.5 text-xs sm:text-sm text-[#334155] leading-relaxed">
              <li>1. {isAr ? 'ارفع صورة أو أكتر للمنتج (أول صورة بتظهر على البطاقة).' : 'Upload 1+ product photos (first becomes main).'}</li>
              <li>2. {isAr ? 'اكتب اسم واضح للمنتج وسعر البيع للعميل.' : 'Enter a clear name and selling price.'}</li>
              <li>3. {isAr ? 'افتح «تفاصيل أكثر» لإضافة الوصف والمقاسات والأقسام.' : 'Open More Details for description, sizes & category.'}</li>
              <li>4. {isAr ? 'اضغط «حفظ ونشر المنتج» وهيظهر فوراً على الدومين الفرعي بتاعك!' : 'Tap Save & Publish to go live on your subdomain!'}</li>
            </ol>
            <button
              type="button"
              onClick={() => setTutorialModalOpen(false)}
              className="w-full py-2.5 rounded-xl bg-[#2563EB] text-white text-xs font-bold"
            >
              {isAr ? 'فهمت، يلا نبدأ' : 'Got it, let’s start'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
