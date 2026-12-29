import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import {
  Check,
  Copy,
  FileSpreadsheet,
  Gift,
  MessageCircle,
  Package,
  Plus,
  Printer,
  Save,
  Settings2,
  ShieldAlert,
  Tag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  CouponCode,
  EgyptShippingZone,
  OrderStatus,
  StoreOrder,
  StoreProject,
} from '../types/store';
import {
  DEFAULT_COMMERCE_CONFIG,
  getEffectiveCommerceConfig,
  ORDER_STATUS_META,
  parseProductsCsv,
  PAYMENT_METHOD_LABELS,
  sanitizePixelId,
  SHIPPING_ZONE_META,
} from '../utils/commerce';
import { formatCurrencyPriceLocalized } from '../utils/arabicLocale';
import { buildWaybillText } from '../utils/growthSuite';
import { normalizeWhatsAppDigits } from '../utils/outreach';

interface StoreOrdersPanelProps {
  project: StoreProject | null;
  lang?: AppLanguage;
  onClose: () => void;
  onProjectUpdated?: (updated: StoreProject) => void;
}

type PanelTab = 'orders' | 'shipping' | 'coupons' | 'pixels' | 'csv';

const CSV_TEMPLATE = [
  'الاسم,السعر,القسم,المقاسات,الوصف',
  '"هودي أوفرسايز أسود",750,ملابس,"M|L|XL","خامة قطن مبطنة تقيلة شتوي"',
  '"بنطلون كارجو بيج",680,ملابس,"30|32|34|36","تصميم مريح بجيب جانبي"',
].join('\n');

export function StoreOrdersPanel({
  project,
  lang = 'ar',
  onClose,
  onProjectUpdated,
}: StoreOrdersPanelProps) {
  const isAr = lang === 'ar';
  const [tab, setTab] = useState<PanelTab>('orders');
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const initialCfg = useMemo(() => getEffectiveCommerceConfig(project), [project]);
  const [shippingRates, setShippingRates] = useState<Record<EgyptShippingZone, number>>(
    initialCfg.shippingRates
  );
  const [freeThreshold, setFreeThreshold] = useState<number>(initialCfg.freeShippingThreshold);
  const [coupons, setCoupons] = useState<CouponCode[]>(initialCfg.coupons);
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponType, setNewCouponType] = useState<'percent' | 'fixed'>('percent');
  const [newCouponVal, setNewCouponVal] = useState('10');
  const [newCouponMin, setNewCouponMin] = useState('');
  const [metaPixelId, setMetaPixelId] = useState(initialCfg.metaPixelId || '');
  const [tiktokPixelId, setTiktokPixelId] = useState(initialCfg.tiktokPixelId || '');
  const [customDomain, setCustomDomain] = useState(initialCfg.customDomain || '');
  const [removeBranding, setRemoveBranding] = useState(Boolean(initialCfg.removeBranding));
  const [saveBusy, setSaveBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [refCopied, setRefCopied] = useState(false);

  // CSV Bulk Import state
  const [csvText, setCsvText] = useState(CSV_TEMPLATE);
  const [csvBusy, setCsvBusy] = useState(false);
  const [csvFeedback, setCsvFeedback] = useState('');

  useEffect(() => {
    if (!project) return;
    const cfg = getEffectiveCommerceConfig(project);
    setShippingRates(cfg.shippingRates);
    setFreeThreshold(cfg.freeShippingThreshold);
    setCoupons(cfg.coupons);
    setMetaPixelId(cfg.metaPixelId || '');
    setTiktokPixelId(cfg.tiktokPixelId || '');
    setCustomDomain(cfg.customDomain || '');
    setRemoveBranding(Boolean(cfg.removeBranding));
    setFeedback('');
    setCsvFeedback('');
    setTab('orders');

    setOrdersLoading(true);
    fetch(`/api/projects/${encodeURIComponent(project.id)}/orders`)
      .then((r) => r.json())
      .then((data) => setOrders(Array.isArray(data.orders) ? data.orders : []))
      .catch(() => setOrders([]))
      .finally(() => setOrdersLoading(false));
  }, [project]);

  const parsedCsv = useMemo(() => {
    if (!project) return { products: [], errors: [] };
    return parseProductsCsv(csvText, project.currency, project.pages.heroImage);
  }, [csvText, project]);

  if (!project) return null;

  const referralUrl = `${window.location.origin}/?ref=${encodeURIComponent(initialCfg.referralCode || 'SWIFT-REF')}`;
  const totalSales = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.total, 0);
  const pendingCount = orders.filter((o) => o.status === 'new' || o.status === 'confirmed').length;
  const deliveredCount = orders.filter((o) => o.status === 'delivered').length;

  const handleStatusChange = async (orderId: string, status: OrderStatus) => {
    const prev = orders;
    setOrders((curr) => curr.map((o) => (o.id === orderId ? { ...o, status } : o)));
    try {
      const resp = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!resp.ok) setOrders(prev);
    } catch {
      setOrders(prev);
    }
  };

  const handleToggleWhatsappConfirmed = async (order: StoreOrder) => {
    const nextVal = !order.whatsappConfirmed;
    setOrders((curr) =>
      curr.map((o) =>
        o.id === order.id
          ? { ...o, whatsappConfirmed: nextVal, status: nextVal && o.status === 'new' ? 'confirmed' : o.status }
          : o
      )
    );
    try {
      await fetch(`/api/orders/${encodeURIComponent(order.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ whatsappConfirmed: nextVal }),
      });
    } catch {
      // ignore transient error
    }
  };

  const handlePrintOrderWaybill = (order: StoreOrder) => {
    const text = buildWaybillText(order, project.analysis.brandName);
    const win = window.open('', '_blank', 'width=520,height=640');
    if (!win) return;
    win.document.write(
      `<html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>Waybill ${order.orderCode}</title><style>body{font-family:sans-serif;padding:24px;color:#0f172a}pre{white-space:pre-wrap;font-size:15px;line-height:1.8;border:2px dashed #4f46e5;padding:20px;border-radius:12px}</style></head><body><h2>${project.analysis.brandName}</h2><pre>${text}</pre><script>window.print();</script></body></html>`
    );
    win.document.close();
  };

  const handleSaveCommerce = async (overrideCoupons?: CouponCode[]) => {
    setSaveBusy(true);
    setFeedback('');
    try {
      const resp = await fetch(`/api/projects/${encodeURIComponent(project.id)}/commerce`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shippingRates,
          freeShippingThreshold: freeThreshold,
          coupons: overrideCoupons ?? coupons,
          metaPixelId: sanitizePixelId(metaPixelId),
          tiktokPixelId: sanitizePixelId(tiktokPixelId),
          customDomain,
          removeBranding,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setFeedback(data.error || (isAr ? 'حصل خطأ أثناء الحفظ.' : 'Could not save settings.'));
        return;
      }
      if (data.project && onProjectUpdated) {
        onProjectUpdated(data.project);
      }
      setFeedback(isAr ? 'تم حفظ إعدادات البيع بنجاح.' : 'Store settings saved.');
    } catch {
      setFeedback(isAr ? 'تعذر الاتصال بالسيرفر.' : 'Network error saving settings.');
    } finally {
      setSaveBusy(false);
    }
  };

  const handleAddCoupon = () => {
    const code = newCouponCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const val = Number(newCouponVal);
    if (!code || !Number.isFinite(val) || val <= 0) return;
    if (coupons.some((c) => c.code === code)) return;
    const min = Number(newCouponMin);
    const next: CouponCode[] = [
      ...coupons,
      {
        code,
        type: newCouponType,
        value: newCouponType === 'percent' ? Math.min(90, val) : val,
        active: true,
        minOrder: Number.isFinite(min) && min > 0 ? Math.round(min) : undefined,
      },
    ];
    setCoupons(next);
    setNewCouponCode('');
    setNewCouponMin('');
    void handleSaveCommerce(next);
  };

  const handleCsvFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setCsvText(reader.result);
    };
    reader.readAsText(file);
  };

  const handleBulkImport = async () => {
    if (parsedCsv.products.length === 0) return;
    setCsvBusy(true);
    setCsvFeedback('');
    try {
      const resp = await fetch(`/api/projects/${encodeURIComponent(project.id)}/products/bulk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ products: parsedCsv.products }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setCsvFeedback(data.error || (isAr ? 'فشل استيراد المنتجات.' : 'Import failed.'));
        return;
      }
      if (data.project && onProjectUpdated) {
        onProjectUpdated(data.project);
      }
      setCsvFeedback(
        isAr
          ? `تم إضافة ${data.addedCount} منتج لمتجرك بنجاح!`
          : `Successfully imported ${data.addedCount} products!`
      );
    } catch {
      setCsvFeedback(isAr ? 'تعذر الاتصال بالسيرفر.' : 'Network error importing CSV.');
    } finally {
      setCsvBusy(false);
    }
  };

  const copyReferral = async () => {
    try {
      await navigator.clipboard.writeText(referralUrl);
      setRefCopied(true);
      setTimeout(() => setRefCopied(false), 2000);
    } catch {
      setRefCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#070B14]/65 backdrop-blur-xs p-3 sm:p-6 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? 'لوحة الطلبات وإعدادات البيع' : 'Orders & Commerce Settings'}
    >
      <div
        dir={isAr ? 'rtl' : 'ltr'}
        className="bg-white w-full max-w-5xl max-h-[92vh] rounded-2xl border border-[#E2E8F0] shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[#0B1120] truncate">
              {project.analysis.brandName} — {isAr ? 'الطلبات وإعدادات البيع' : 'Orders & Store Settings'}
            </h2>
            <p className="text-xs text-[#64748B]">
              {isAr
                ? 'إدارة الطلبات، الشحن للمحافظات، الكوبونات، بيكسل الإعلانات، ورفع المنتجات بالجملة.'
                : 'Manage orders, Egypt shipping rates, coupons, ad pixels, and CSV bulk imports.'}
            </p>
          </div>
          <button
            type="button"
            aria-label={isAr ? 'إغلاق اللوحة' : 'Close panel'}
            onClick={onClose}
            className="p-2 text-[#64748B] hover:text-[#0B1120] rounded-lg hover:bg-[#EEF2F7]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 py-2.5 bg-[#F6F7FB] border-b border-[#E2E8F0] flex items-center gap-1.5 overflow-x-auto">
          {([
            { id: 'orders', icon: Package, label: isAr ? `الطلبات (${orders.length})` : `Orders (${orders.length})` },
            { id: 'shipping', icon: Truck, label: isAr ? 'الشحن' : 'Shipping' },
            { id: 'coupons', icon: Tag, label: isAr ? 'الكوبونات' : 'Coupons' },
            { id: 'pixels', icon: Settings2, label: isAr ? 'البيكسل والإحالة' : 'Pixels & Referral' },
            { id: 'csv', icon: FileSpreadsheet, label: isAr ? 'رفع CSV' : 'CSV Import' },
          ] as const).map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                setFeedback('');
              }}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                tab === id
                  ? 'bg-[#4F46E5] text-white'
                  : 'text-[#334155] hover:bg-[#E2E8F0]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {feedback && (
            <p className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
              {feedback}
            </p>
          )}

          {tab === 'orders' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: isAr ? 'إجمالي الطلبات' : 'Total Orders', value: orders.length },
                  { label: isAr ? 'إجمالي المبيعات' : 'Sales Total', value: formatCurrencyPriceLocalized(totalSales, project.currency, isAr) },
                  { label: isAr ? 'قيد التجهيز' : 'Pending', value: pendingCount },
                  { label: isAr ? 'تم التسليم' : 'Delivered', value: deliveredCount },
                ].map((kpi) => (
                  <div key={kpi.label} className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F6F7FB]">
                    <p className="text-[11px] font-medium text-[#64748B]">{kpi.label}</p>
                    <p className="text-lg font-extrabold text-[#0B1120] font-mono mt-1">{kpi.value}</p>
                  </div>
                ))}
              </div>

              {ordersLoading ? (
                <p className="text-sm text-[#64748B] text-center py-8">
                  {isAr ? 'جاري تحميل الطلبات...' : 'Loading orders...'}
                </p>
              ) : orders.length === 0 ? (
                <div className="p-10 text-center border border-dashed border-[#CBD5E1] rounded-2xl space-y-2">
                  <Package className="w-9 h-9 text-[#4F46E5]/50 mx-auto" />
                  <p className="text-sm font-bold text-[#0B1120]">
                    {isAr ? 'لسه مفيش طلبات وصلت على المتجر ده' : 'No orders received yet'}
                  </p>
                  <p className="text-xs text-[#64748B]">
                    {isAr
                      ? 'افتح المعاينة وجرّب تطلب من السلة أو صفحة البيع السريع — هتظهر الطلبات هنا فوراً.'
                      : 'Open the live preview and test placing an order via the bag or quick-buy funnel.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {orders.map((ord) => {
                    const waDigits = normalizeWhatsAppDigits(ord.customerPhone);
                    const waLink = waDigits
                      ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
                          isAr
                            ? `أهلاً ${ord.customerName}، بخصوص طلبك رقم #${ord.orderCode} من ${project.analysis.brandName}`
                            : `Hello ${ord.customerName}, regarding your order #${ord.orderCode} from ${project.analysis.brandName}`
                        )}`
                      : '';
                    return (
                      <div key={ord.id} className="p-4 rounded-xl border border-[#E2E8F0] bg-white space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span dir="ltr" className="font-mono text-xs font-black px-2.5 py-1 rounded-lg bg-[#EEF2FF] text-[#4F46E5]">
                              #{ord.orderCode}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-[#0B1120] truncate">{ord.customerName}</p>
                              <p className="text-xs text-[#64748B]">
                                <span dir="ltr" className="inline-block">{ord.customerPhone}</span> · {ord.governorate} · {ord.address}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <select
                              value={ord.status}
                              onChange={(e) => void handleStatusChange(ord.id, e.target.value as OrderStatus)}
                              className={`px-2.5 py-1.5 text-xs font-bold rounded-lg border ${ORDER_STATUS_META[ord.status].colorClass}`}
                            >
                              {(['new', 'confirmed', 'shipped', 'delivered', 'cancelled'] as const).map((s) => (
                                <option key={s} value={s}>
                                  {ORDER_STATUS_META[s][isAr ? 'ar' : 'en']}
                                </option>
                              ))}
                            </select>
                            {waLink && (
                              <a
                                href={waLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-3 py-1.5 text-xs font-bold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg inline-flex items-center gap-1"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                {isAr ? 'واتساب' : 'WhatsApp'}
                              </a>
                            )}
                          </div>
                        </div>

                        <div className="text-xs text-[#334155] border-t border-[#E2E8F0] pt-2.5 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span>
                              {ord.items.map((it) => `${it.name}${it.variant ? ` (${it.variant})` : ''} ×${it.qty}`).join(' · ')}
                            </span>
                            {ord.riskLevel && ord.riskLevel !== 'low' && (
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10.5px] font-bold rounded border ${
                                  ord.riskLevel === 'high'
                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                    : 'bg-amber-50 text-amber-800 border-amber-200'
                                }`}
                              >
                                <ShieldAlert className="w-3 h-3" />
                                {ord.riskLevel === 'high'
                                  ? isAr ? 'مخاطرة مرتجع عالية' : 'High RTO Risk'
                                  : isAr ? 'مخاطرة متوسطة' : 'Medium Risk'}
                              </span>
                            )}
                            {ord.giftMessage && (
                              <span className="px-2 py-0.5 text-[10.5px] font-semibold rounded bg-[#EEF2FF] text-[#4F46E5]">
                                {isAr ? `كارت هدية: ${ord.giftMessage}` : `Gift: ${ord.giftMessage}`}
                              </span>
                            )}
                            {ord.bookingSlot && (
                              <span className="px-2 py-0.5 text-[10.5px] font-semibold rounded bg-[#EEF2FF] text-[#4F46E5]">
                                {isAr ? `الموعد: ${ord.bookingSlot}` : `Slot: ${ord.bookingSlot}`}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-[#0B1120]">
                              {formatCurrencyPriceLocalized(ord.total, ord.currency, isAr)} · {PAYMENT_METHOD_LABELS[ord.paymentMethod][isAr ? 'ar' : 'en']}
                              {ord.paymentMethod === 'partial_cod' && ord.depositPaid !== undefined
                                ? isAr
                                  ? ` (عربون ${ord.depositPaid} / باقي ${ord.remainingOnDelivery})`
                                  : ` (Dep ${ord.depositPaid} / Due ${ord.remainingOnDelivery})`
                                : ''}
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleToggleWhatsappConfirmed(ord)}
                              className={`px-2 py-1 text-[10.5px] font-bold rounded border ${
                                ord.whatsappConfirmed
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-[#F6F7FB] text-[#475569] border-[#CBD5E1]'
                              }`}
                            >
                              {ord.whatsappConfirmed
                                ? isAr ? 'مؤكد ✓' : 'Confirmed ✓'
                                : isAr ? 'تأكيد واتساب' : 'Mark Confirmed'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePrintOrderWaybill(ord)}
                              className="px-2 py-1 text-[10.5px] font-bold rounded border border-[#CBD5E1] bg-white hover:bg-[#EEF2FF] text-[#0B1120] inline-flex items-center gap-1"
                            >
                              <Printer className="w-3 h-3" />
                              {isAr ? 'بوليصة' : 'Waybill'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'shipping' && (
            <div className="max-w-xl space-y-4">
              <p className="text-xs text-[#64748B]">
                {isAr
                  ? 'حدد سعر الشحن لكل منطقة في مصر، وحد الشحن المجاني التلقائي لزيادة متوسط الطلب.'
                  : 'Set delivery fees per Egypt region and a free-shipping threshold to boost order value.'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(['cairo_giza', 'alexandria', 'delta_canal', 'upper_sinai'] as const).map((zone) => (
                  <div key={zone} className="p-3.5 rounded-xl border border-[#E2E8F0] bg-[#F6F7FB] space-y-1.5">
                    <label className="block text-xs font-bold text-[#0B1120]">
                      {SHIPPING_ZONE_META[zone][isAr ? 'ar' : 'en']}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={2000}
                      value={shippingRates[zone] ?? DEFAULT_COMMERCE_CONFIG.shippingRates[zone]}
                      onChange={(e) =>
                        setShippingRates((prev) => ({
                          ...prev,
                          [zone]: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full px-3 py-2 text-xs font-mono border border-[#CBD5E1] rounded-lg bg-white"
                    />
                  </div>
                ))}
              </div>
              <div className="p-4 rounded-xl border border-[#E2E8F0] bg-white space-y-1.5">
                <label className="block text-xs font-bold text-[#0B1120]">
                  {isAr ? 'الشحن المجاني فوق مبلغ (0 لإلغاء الشحن المجاني)' : 'Free shipping threshold (0 to disable)'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={freeThreshold}
                  onChange={(e) => setFreeThreshold(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 text-xs font-mono border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <button
                type="button"
                disabled={saveBusy}
                onClick={() => void handleSaveCommerce()}
                className="px-5 py-2.5 text-xs font-bold text-white bg-[#4F46E5] hover:bg-[#3730A3] rounded-xl inline-flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                {isAr ? 'حفظ أسعار الشحن' : 'Save shipping rates'}
              </button>
            </div>
          )}

          {tab === 'coupons' && (
            <div className="space-y-5">
              <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F6F7FB] grid grid-cols-1 sm:grid-cols-5 gap-2.5 items-end">
                <div>
                  <label className="block text-[11px] font-bold mb-1">{isAr ? 'الكود' : 'Code'}</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={newCouponCode}
                    onChange={(e) => setNewCouponCode(e.target.value)}
                    placeholder="SAVE15"
                    className="w-full px-3 py-2 text-xs font-mono uppercase border border-[#CBD5E1] rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1">{isAr ? 'النوع' : 'Type'}</label>
                  <select
                    value={newCouponType}
                    onChange={(e) => setNewCouponType(e.target.value as 'percent' | 'fixed')}
                    className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg bg-white"
                  >
                    <option value="percent">{isAr ? 'نسبة %' : 'Percent %'}</option>
                    <option value="fixed">{isAr ? 'مبلغ ثابت' : 'Fixed amount'}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1">{isAr ? 'القيمة' : 'Value'}</label>
                  <input
                    type="number"
                    min={1}
                    value={newCouponVal}
                    onChange={(e) => setNewCouponVal(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-[#CBD5E1] rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1">{isAr ? 'حد أدنى (اختياري)' : 'Min order'}</label>
                  <input
                    type="number"
                    min={0}
                    value={newCouponMin}
                    onChange={(e) => setNewCouponMin(e.target.value)}
                    placeholder="250"
                    className="w-full px-3 py-2 text-xs font-mono border border-[#CBD5E1] rounded-lg bg-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddCoupon}
                  className="py-2 px-3 text-xs font-bold text-white bg-[#0B1120] hover:bg-[#4F46E5] rounded-lg inline-flex items-center justify-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {isAr ? 'أضف كود' : 'Add'}
                </button>
              </div>

              <div className="space-y-2">
                {coupons.map((cp) => (
                  <div key={cp.code} className="p-3.5 rounded-xl border border-[#E2E8F0] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span dir="ltr" className="font-mono text-xs font-black px-2.5 py-1 rounded-lg bg-[#EEF2FF] text-[#4F46E5]">
                        {cp.code}
                      </span>
                      <span className="text-xs text-[#334155]">
                        {cp.type === 'percent' ? `${cp.value}%` : formatCurrencyPriceLocalized(cp.value, project.currency, isAr)}
                        {cp.minOrder ? (isAr ? ` · حد أدنى ${cp.minOrder}` : ` · min ${cp.minOrder}`) : ''}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const next = coupons.map((item) =>
                            item.code === cp.code ? { ...item, active: !item.active } : item
                          );
                          setCoupons(next);
                          void handleSaveCommerce(next);
                        }}
                        className={`px-2.5 py-1 text-[11px] font-bold rounded-lg border ${
                          cp.active
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}
                      >
                        {cp.active ? (isAr ? 'مفعّل' : 'Active') : isAr ? 'متوقف' : 'Paused'}
                      </button>
                      <button
                        type="button"
                        aria-label="Delete coupon"
                        onClick={() => {
                          const next = coupons.filter((item) => item.code !== cp.code);
                          setCoupons(next);
                          void handleSaveCommerce(next);
                        }}
                        className="p-1.5 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'pixels' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-4">
                <div className="p-4 rounded-xl border border-[#E2E8F0] space-y-3">
                  <p className="text-sm font-bold text-[#0B1120]">
                    {isAr ? 'بيكسل الإعلانات والدومين' : 'Ad Pixels & Domain'}
                  </p>
                  <div>
                    <label className="block text-xs font-semibold text-[#334155] mb-1">Meta Pixel ID</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={metaPixelId}
                      onChange={(e) => setMetaPixelId(e.target.value)}
                      placeholder="123456789012345"
                      className="w-full px-3 py-2 text-xs font-mono border border-[#CBD5E1] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#334155] mb-1">TikTok Pixel ID</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={tiktokPixelId}
                      onChange={(e) => setTiktokPixelId(e.target.value)}
                      placeholder="987654321098765"
                      className="w-full px-3 py-2 text-xs font-mono border border-[#CBD5E1] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#334155] mb-1">
                      {isAr ? 'الدومين الخاص المطلوب (اختياري)' : 'Custom Domain (optional)'}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={customDomain}
                      onChange={(e) => setCustomDomain(e.target.value)}
                      placeholder="yourbrand.com"
                      className="w-full px-3 py-2 text-xs font-mono border border-[#CBD5E1] rounded-lg"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={removeBranding}
                      onChange={(e) => setRemoveBranding(e.target.checked)}
                    />
                    {isAr ? 'إزالة شعار Swift Mynd من فوتر المتجر (إضافة ترقية)' : 'Hide Swift Mynd footer badge (upgrade add-on)'}
                  </label>
                  <button
                    type="button"
                    disabled={saveBusy}
                    onClick={() => void handleSaveCommerce()}
                    className="px-4 py-2 text-xs font-bold text-white bg-[#4F46E5] hover:bg-[#3730A3] rounded-lg inline-flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {isAr ? 'حفظ الإعدادات' : 'Save settings'}
                  </button>
                </div>
              </div>

              <div className="p-5 rounded-xl border border-emerald-200 bg-emerald-50/70 space-y-3 h-fit">
                <div className="flex items-center gap-2 text-emerald-900">
                  <Gift className="w-5 h-5" />
                  <h3 className="text-sm font-bold">
                    {isAr ? 'برنامج رشّح صاحبك واكسب شهر مجاني' : 'Refer a Store & Earn a Free Month'}
                  </h3>
                </div>
                <p className="text-xs text-emerald-800 leading-relaxed">
                  {isAr
                    ? 'شارك اللينك بتاعك مع أي صاحب بيزنس أو متجر على إنستجرام. مع كل متجر يشترك من خلالك، تاخد شهر مجاني أو خصم على إضافتك الجاية.'
                    : 'Share your referral link with other store owners. Every subscribed store earns you a free month credit.'}
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    dir="ltr"
                    value={referralUrl}
                    className="flex-1 px-3 py-2 text-[11px] font-mono bg-white border border-emerald-200 rounded-lg text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={copyReferral}
                    className="px-3 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg inline-flex items-center gap-1"
                  >
                    {refCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {isAr ? (refCopied ? 'اتنسخ' : 'نسخ') : refCopied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'csv' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#334155]">
                  {isAr
                    ? 'ارفع ملف CSV أو الصق المنتجات (الاسم، السعر، القسم، المقاسات مفصولة بـ | ، الوصف) وهيضافوا فوراً للمتجر.'
                    : 'Upload a CSV file or paste rows (name, price, category, variations separated by |, description).'}
                </p>
                <label className="px-3.5 py-2 text-xs font-bold text-[#4F46E5] bg-[#EEF2FF] hover:bg-[#E0E7FF] rounded-lg cursor-pointer inline-flex items-center gap-1.5">
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  {isAr ? 'اختر ملف CSV' : 'Choose CSV file'}
                  <input type="file" accept=".csv,text/csv" onChange={handleCsvFileUpload} className="hidden" />
                </label>
              </div>

              <textarea
                rows={6}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                dir="auto"
                className="w-full px-3.5 py-2.5 text-xs font-mono border border-[#CBD5E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
              />

              {csvFeedback && (
                <p className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                  {csvFeedback}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#64748B]">
                  {isAr
                    ? `جاهز للاستيراد: ${parsedCsv.products.length} منتج`
                    : `Ready to import: ${parsedCsv.products.length} products`}
                </span>
                <button
                  type="button"
                  disabled={csvBusy || parsedCsv.products.length === 0}
                  onClick={handleBulkImport}
                  className="px-5 py-2.5 text-xs font-bold text-white bg-[#4F46E5] hover:bg-[#3730A3] disabled:opacity-50 rounded-xl inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {csvBusy
                    ? isAr ? 'جاري الاستيراد...' : 'Importing...'
                    : isAr ? `استيراد ${parsedCsv.products.length} منتج الآن` : `Import ${parsedCsv.products.length} products`}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
