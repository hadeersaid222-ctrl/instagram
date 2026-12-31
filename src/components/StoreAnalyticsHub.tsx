import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Download,
  RefreshCw,
  Share2,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import type {
  AppLanguage,
  EgyptShippingZone,
  OrderPaymentMethod,
  StoreOrder,
  StoreProject,
} from '../types/store';
import { formatCurrencyPriceLocalized } from '../utils/arabicLocale';
import { PAYMENT_METHOD_LABELS } from '../utils/commerce';
import {
  type AnalyticsRangeKey,
  buildOrdersCsv,
  computeStoreAnalytics,
  formatCairoDateSpan,
  simulateUnitEconomics,
} from '../utils/storeAnalytics';

interface StoreAnalyticsHubProps {
  project: StoreProject;
  orders: StoreOrder[];
  subdomainUrl: string;
  lang: AppLanguage;
  onRefresh: () => Promise<void>;
  onNavigateTab: (tab: 'products' | 'products_new' | 'offers' | 'orders') => void;
  onShareLink: () => void;
  onToast: (msg: string) => void;
}

const ZONE_LABELS: Record<EgyptShippingZone, { ar: string; en: string }> = {
  cairo_giza: { ar: 'القاهرة والجيزة', en: 'Cairo & Giza' },
  alexandria: { ar: 'الإسكندرية', en: 'Alexandria' },
  delta_canal: { ar: 'الدلتا ومدن القناة', en: 'Delta & Canal' },
  upper_sinai: { ar: 'الصعيد وسيناء', en: 'Upper Egypt & Sinai' },
};

const RANGE_OPTIONS: Array<{ key: AnalyticsRangeKey; ar: string; en: string }> = [
  { key: '7d', ar: 'آخر 7 أيام', en: 'Last 7 days' },
  { key: '30d', ar: 'آخر 30 يومًا', en: 'Last 30 days' },
  { key: '90d', ar: 'آخر 90 يومًا', en: 'Last 90 days' },
  { key: 'all', ar: 'كل الوقت', en: 'All time' },
];

export const StoreAnalyticsHub: React.FC<StoreAnalyticsHubProps> = ({
  project,
  orders,
  subdomainUrl,
  lang,
  onRefresh,
  onNavigateTab,
  onShareLink,
  onToast,
}) => {
  const isAr = lang === 'ar';
  const [range, setRange] = useState<AnalyticsRangeKey>('7d');
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdatedLabel, setLastUpdatedLabel] = useState(() =>
    new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: 'Africa/Cairo',
    }).format(new Date())
  );
  const [detailTab, setDetailTab] = useState<'zones' | 'products' | 'inventory'>('inventory');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const snapshot = useMemo(
    () => computeStoreAnalytics(project, orders, range),
    [project, orders, range]
  );

  // Interactive Profit & Break-Even Studio (initialized from real store AOV if available!)
  const defaultAvgPrice = useMemo(() => {
    if (snapshot.avgOrderValue > 0) return snapshot.avgOrderValue;
    const priced = project.products.map((p) => Number(p.price) || 0).filter((p) => p > 0);
    if (priced.length > 0) {
      return Math.round(priced.reduce((a, b) => a + b, 0) / priced.length);
    }
    return 450;
  }, [snapshot.avgOrderValue, project.products]);

  const [simPrice, setSimPrice] = useState<number>(defaultAvgPrice);
  const [simCogsPct, setSimCogsPct] = useState<number>(45);
  const [simShipCost, setSimShipCost] = useState<number>(60);
  const [simDailyAd, setSimDailyAd] = useState<number>(500);
  const [simDailyOrders, setSimDailyOrders] = useState<number>(5);

  const sim = useMemo(
    () =>
      simulateUnitEconomics({
        avgOrderPrice: simPrice,
        cogsPercent: simCogsPct,
        shippingAndReturnCost: simShipCost,
        dailyAdBudget: simDailyAd,
        expectedDailyOrders: simDailyOrders,
      }),
    [simPrice, simCogsPct, simShipCost, simDailyAd, simDailyOrders]
  );

  const dateSpanText = useMemo(() => formatCairoDateSpan(range, lang), [range, lang]);

  const handleRefreshClick = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
      setLastUpdatedLabel(
        new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
          hour: 'numeric',
          minute: '2-digit',
          timeZone: 'Africa/Cairo',
        }).format(new Date())
      );
      onToast(isAr ? 'تم تحديث الأرقام.' : 'Metrics refreshed.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleExportCsv = () => {
    const csv = buildOrdersCsv(snapshot.rangeOrders);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.preview.slug}-analytics-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onToast(isAr ? 'تم تحميل تقرير CSV بنجاح.' : 'CSV report downloaded.');
  };

  const maxBarRev = Math.max(...snapshot.dailySeries.map((d) => d.revenue), 1);
  const hoveredPoint = hoveredIdx !== null ? snapshot.dailySeries[hoveredIdx] : null;

  const totalAlerts =
    snapshot.inventory.outOfStock.length +
    snapshot.inventory.lowStock.length +
    snapshot.inventory.missingCostPrice.length +
    snapshot.inventory.missingPhotos.length;

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      {/* === HEADER === */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-bold text-[#64748B]">
            {isAr ? 'الإحصائيات' : 'Analytics'}
          </p>
          <h1 className="text-2xl sm:text-[32px] font-extrabold tracking-tight text-[#0A1628]">
            {isAr ? 'الإحصائيات' : 'Analytics'}
          </h1>
          <p className="text-sm text-[#64748B]">
            {isAr
              ? 'مبيعاتك وزوار متجرك وربحك ومخزونك، في الفترة التي تختارها.'
              : 'Track sales, visits, profit, and inventory health over any period.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {snapshot.rangeOrders.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#DDE5F0] hover:border-[#CBD5E1] text-xs font-bold text-[#0A1628] transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              {isAr ? 'تصدير CSV' : 'Export CSV'}
            </button>
          )}
          <button
            type="button"
            disabled={refreshing}
            onClick={() => void handleRefreshClick()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-[#DDE5F0] hover:border-[#1E40AF]/40 text-xs font-bold text-[#0A1628] transition-colors whitespace-nowrap disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            {isAr ? 'تحديث' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* === RANGE FILTER BAR === */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          aria-label={isAr ? 'اختر الفترة الزمنية' : 'Select date range'}
          value={range}
          onChange={(e) => setRange(e.target.value as AnalyticsRangeKey)}
          className="px-4 py-2.5 rounded-xl bg-white border border-[#CBD5E1] text-sm font-bold text-[#0A1628] focus:outline-none focus:border-[#1E40AF] min-w-[156px]"
        >
          {RANGE_OPTIONS.map((opt) => (
            <option key={opt.key} value={opt.key}>
              {isAr ? opt.ar : opt.en}
            </option>
          ))}
        </select>

        <p className="text-xs text-[#64748B]">
          {dateSpanText}
          <span className="mx-1.5 opacity-50" aria-hidden="true">·</span>
          {isAr ? `آخر تحديث ${lastUpdatedLabel}` : `Updated ${lastUpdatedLabel}`}
        </p>
      </div>

      {/* === EMPTY STATE OR POPULATED METRICS === */}
      {!snapshot.hasActivity ? (
        <section className="rounded-[24px] bg-white border border-[#DDE5F0] px-6 py-16 sm:py-20 text-center flex flex-col items-center justify-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#EBF2FF] text-[#1D4ED8] flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div className="space-y-1.5 max-w-md">
            <h2 className="text-xl font-extrabold text-[#0A1628]">
              {isAr ? 'ستظهر أرقامك بعد أول زيارة أو طلب' : 'Your numbers appear after the first visit or order'}
            </h2>
            <p className="text-sm text-[#64748B] leading-relaxed">
              {isAr
                ? 'شارك رابط متجرك على فيسبوك وواتساب ليبدأ العملاء بالزيارة، أو اعرض فترة زمنية أطول.'
                : 'Share your store link on social media to start tracking visits and sales, or widen the date range.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={onShareLink}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-extrabold transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              {isAr ? 'شارك رابط متجرك' : 'Share store link'}
            </button>
            {range !== '90d' && range !== 'all' && (
              <button
                type="button"
                onClick={() => setRange('90d')}
                className="px-3 py-2 text-xs font-extrabold text-[#1E40AF] hover:text-[#0A1628] transition-colors"
              >
                {isAr ? 'عرض آخر 90 يومًا' : 'Show last 90 days'}
              </button>
            )}
          </div>
          <p dir="ltr" className="text-[11px] text-[#94A3B8] font-mono pt-1">
            {subdomainUrl.replace(/^https?:\/\//, '')}
          </p>
        </section>
      ) : (
        <div className="space-y-5">
          {/* Unified Architectural Hairline Ledger */}
          <section className="rounded-[20px] bg-white border border-[#DDE5F0] overflow-hidden">
            <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x-0 sm:divide-x rtl:sm:divide-x-reverse divide-[#DDE5F0]">
              {[
                {
                  label: isAr ? 'إجمالي المبيعات' : 'Gross sales',
                  value: formatCurrencyPriceLocalized(snapshot.grossRevenue, project.currency, isAr),
                  note:
                    snapshot.ordersCount > 0
                      ? isAr
                        ? `${snapshot.ordersCount} طلب مؤكد`
                        : `${snapshot.ordersCount} active orders`
                      : isAr
                        ? 'بانتظار أول طلب'
                        : 'Waiting for first order',
                },
                {
                  label: isAr ? 'زيارات المتجر' : 'Store views',
                  value: snapshot.viewsCount.toLocaleString('en-US'),
                  note: isAr ? 'ضمن الفترة المختارة' : 'In selected range',
                },
                {
                  label: isAr ? 'صافي الربح التقديري' : 'Estimated net profit',
                  value: formatCurrencyPriceLocalized(snapshot.estimatedNetProfit, project.currency, isAr),
                  note: snapshot.ordersCount === 0
                    ? isAr ? 'يُحسب تلقائياً مع الطلبات' : 'Calculated with orders'
                    : snapshot.hasExactCogs
                      ? isAr ? 'محسوب من تكلفة منتجاتك' : 'From exact product cost'
                      : isAr ? 'تقدير مبدئي (أضف تكلفة المنتجات لدقة أكبر)' : 'Estimate — add unit costs for precision',
                },
                {
                  label: isAr ? 'متوسط الطلب والتحويل' : 'AOV & Conversion',
                  value: `${snapshot.conversionRate}%`,
                  note:
                    snapshot.avgOrderValue > 0
                      ? isAr
                        ? `متوسط ${formatCurrencyPriceLocalized(snapshot.avgOrderValue, project.currency, isAr)}`
                        : `Avg ${formatCurrencyPriceLocalized(snapshot.avgOrderValue, project.currency, isAr)}`
                      : isAr
                        ? 'نسبة الطلبات من الزيارات'
                        : 'Orders divided by views',
                },
              ].map((stat) => (
                <div key={stat.label} className="p-5 sm:p-6 space-y-1.5">
                  <p className="text-xs font-medium text-[#4F6480]">{stat.label}</p>
                  <p
                    className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#0A1628] tabular-nums"
                    style={{ fontFamily: "'Readex Pro', 'IBM Plex Sans Arabic', sans-serif" }}
                  >
                    {stat.value}
                  </p>
                  <p className="text-[11px] text-[#6B809C] leading-snug">{stat.note}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Chart + Actionable Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* Daily Sales & Orders Interactive Bar Chart */}
            <section className="lg:col-span-7 rounded-[20px] bg-white border border-[#DDE5F0] p-6 flex flex-col justify-between gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-[#0A1628]">
                    {isAr ? 'حركة المبيعات في الفترة' : 'Revenue timeline'}
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    {hoveredPoint
                      ? isAr
                        ? `${hoveredPoint.label}: ${formatCurrencyPriceLocalized(hoveredPoint.revenue, project.currency, isAr)} · ${hoveredPoint.ordersCount} طلب`
                        : `${hoveredPoint.label}: ${formatCurrencyPriceLocalized(hoveredPoint.revenue, project.currency, isAr)} · ${hoveredPoint.ordersCount} orders`
                      : isAr
                        ? 'مرّر على أي عمود لعرض تفاصيل اليوم.'
                        : 'Hover any bar to inspect period totals.'}
                  </p>
                </div>
                {snapshot.cancelledCount > 0 && (
                  <span className="text-xs font-semibold text-[#64748B]">
                    {isAr ? `${snapshot.cancelledCount} طلب ملغي مستبعد` : `${snapshot.cancelledCount} cancelled excluded`}
                  </span>
                )}
              </div>

              {snapshot.ordersCount === 0 ? (
                <div className="h-[190px] rounded-xl bg-[#F6F9FD] border border-dashed border-[#CFDCED] flex flex-col items-center justify-center text-center p-4 gap-2">
                  <p className="text-sm font-bold text-[#0A1628]">
                    {isAr
                      ? `متجرك حقق ${snapshot.viewsCount} زيارة بالفعل!`
                      : `Your store already has ${snapshot.viewsCount} visits!`}
                  </p>
                  <p className="text-xs text-[#64748B] max-w-sm leading-relaxed">
                    {isAr
                      ? 'الخطوة الجاية لتحويل الزيارات دي لمبيعات: فعّل عرض تلقائي أو أضف صفحة هبوط للمنتج الأكثر طلباً.'
                      : 'Convert those visits into sales by activating an automatic offer or dedicated landing page.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('offers')}
                    className="mt-1 px-4 py-2 rounded-xl bg-[#0A1628] text-white text-xs font-bold"
                  >
                    {isAr ? 'إنشاء عرض يحفّز الشراء' : 'Create an offer'}
                  </button>
                </div>
              ) : (
                <div className="h-[190px] flex items-end gap-2 pt-4">
                  {snapshot.dailySeries.map((pt, idx) => {
                    const heightPct = pt.revenue > 0 ? Math.max(10, Math.round((pt.revenue / maxBarRev) * 100)) : 4;
                    const active = hoveredIdx === idx;
                    return (
                      <div
                        key={pt.dateKey}
                        onMouseEnter={() => setHoveredIdx(idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                        className="flex-1 h-full flex flex-col items-center justify-end gap-1.5 cursor-pointer"
                      >
                        <div className="w-full flex-1 flex items-end">
                          <div
                            className={`w-full rounded-t-lg transition-colors duration-150 ${
                              pt.revenue > 0
                                ? active
                                  ? 'bg-[#3B82F6]'
                                  : 'bg-[#1E40AF]'
                                : 'bg-[#E2EBF6]'
                            }`}
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-[#6B809C] truncate max-w-full" dir="ltr">
                          {idx % Math.max(1, Math.floor(snapshot.dailySeries.length / 5)) === 0 ? pt.label.split(' ')[0] : ''}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Right Detail Panel: Zones & Payments / Top Products / Inventory Health */}
            <section className="lg:col-span-5 rounded-[20px] bg-white border border-[#DDE5F0] p-6 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-[#0A1628]">
                  {isAr ? 'تفاصيل المتجر' : 'Breakdown'}
                </h2>
                <div className="inline-flex items-center gap-0.5 p-1 bg-[#EFF4FA] rounded-xl">
                  {(
                    [
                      { key: 'inventory', label: isAr ? `المخزون (${totalAlerts})` : `Stock (${totalAlerts})` },
                      { key: 'products', label: isAr ? 'المنتجات' : 'Products' },
                      { key: 'zones', label: isAr ? 'المناطق' : 'Zones' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => setDetailTab(t.key)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap ${
                        detailTab === t.key
                          ? 'bg-white text-[#0A1628] shadow-sm'
                          : 'text-[#4F6480] hover:text-[#0A1628]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {detailTab === 'inventory' && (
                <div className="divide-y divide-[#EBF0F7] flex-1">
                  {[
                    {
                      label: isAr ? 'منتجات نفد مخزونها' : 'Out of stock items',
                      count: snapshot.inventory.outOfStock.length,
                      warn: snapshot.inventory.outOfStock.length > 0,
                      note: isAr ? 'أعد التوفير عشان ما تخسرش مبيعات' : 'Restock to avoid missed sales',
                    },
                    {
                      label: isAr ? 'مخزون منخفض (5 قطع أو أقل)' : 'Low stock (≤5)',
                      count: snapshot.inventory.lowStock.length,
                      warn: snapshot.inventory.lowStock.length > 0,
                      note: isAr ? 'قربت تخلص، جهّز دفعة جديدة' : 'Running low, plan replenishment',
                    },
                    {
                      label: isAr ? 'منتجات بدون سعر تكلفة' : 'Missing cost price',
                      count: snapshot.inventory.missingCostPrice.length,
                      warn: snapshot.inventory.missingCostPrice.length > 0,
                      note: isAr ? 'أضفه لحساب صافي ربحك بدقة 100%' : 'Add cost for accurate net profit',
                    },
                    {
                      label: isAr ? 'منتجات بدون صور' : 'Missing photos',
                      count: snapshot.inventory.missingPhotos.length,
                      warn: snapshot.inventory.missingPhotos.length > 0,
                      note: isAr ? 'الصور ترفع معدل التحويل بشكل كبير' : 'Photos dramatically lift conversion',
                    },
                  ].map((row) => (
                    <div key={row.label} className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0A1628] flex items-center gap-1.5">
                          {row.warn && <AlertCircle className="w-3.5 h-3.5 text-[#D97706] shrink-0" />}
                          {row.label}
                        </p>
                        <p className="text-[11px] text-[#64748B]">{row.note}</p>
                      </div>
                      <span
                        className={`text-sm font-extrabold tabular-nums shrink-0 ${
                          row.warn ? 'text-[#B45309]' : 'text-[#1D4ED8]'
                        }`}
                        style={{ fontFamily: "'IBM Plex Mono', monospace" }}
                      >
                        {row.count}
                      </span>
                    </div>
                  ))}
                  <div className="pt-3">
                    <button
                      type="button"
                      onClick={() => onNavigateTab('products')}
                      className="text-xs font-extrabold text-[#1E40AF] hover:text-[#0A1628]"
                    >
                      {isAr ? 'مراجعة المنتجات والمخزون ←' : 'Review catalog & stock →'}
                    </button>
                  </div>
                </div>
              )}

              {detailTab === 'products' && (
                <div className="divide-y divide-[#EBF0F7] flex-1">
                  {snapshot.topProducts.length === 0 ? (
                    <p className="py-10 text-center text-xs text-[#64748B]">
                      {isAr ? 'ستظهر المنتجات الأكثر مبيعًا بعد أول طلب.' : 'Top-selling products appear after your first order.'}
                    </p>
                  ) : (
                    snapshot.topProducts.map((tp) => (
                      <div key={tp.productId} className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p dir="auto" className="text-xs font-bold text-[#0A1628] truncate">{tp.name}</p>
                          <p className="text-[11px] text-[#64748B]">
                            {isAr ? `${tp.qtySold} قطعة مباعة` : `${tp.qtySold} sold`}
                          </p>
                        </div>
                        <span className="text-xs font-bold text-[#1E40AF] tabular-nums whitespace-nowrap">
                          {formatCurrencyPriceLocalized(tp.revenue, project.currency, isAr)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}

              {detailTab === 'zones' && (
                <div className="space-y-4 flex-1">
                  {snapshot.zoneBreakdown.length === 0 ? (
                    <p className="py-10 text-center text-xs text-[#64748B]">
                      {isAr ? 'لا توجد طلبات مسجلة في هذه الفترة لتوزيع المناطق.' : 'No orders in this range to break down by zone.'}
                    </p>
                  ) : (
                    <>
                      <div className="space-y-2.5">
                        {snapshot.zoneBreakdown.map((z) => (
                          <div key={z.zone} className="space-y-1">
                            <div className="flex items-center justify-between text-xs font-bold text-[#0A1628]">
                              <span>{isAr ? ZONE_LABELS[z.zone].ar : ZONE_LABELS[z.zone].en}</span>
                              <span className="tabular-nums text-[#4F6480]">
                                {z.sharePercent}% · {z.ordersCount}
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-[#EBF0F7] overflow-hidden">
                              <div className="h-full rounded-full bg-[#1E40AF]" style={{ width: `${z.sharePercent}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>
                      {snapshot.paymentBreakdown.length > 0 && (
                        <div className="pt-3 border-t border-[#EBF0F7] space-y-1.5">
                          <p className="text-[11px] font-bold text-[#64748B]">
                            {isAr ? 'طرق الدفع' : 'Payment methods'}
                          </p>
                          {snapshot.paymentBreakdown.map((pm) => (
                            <div key={pm.method} className="flex items-center justify-between text-xs">
                              <span className="text-[#334155]">
                                {isAr
                                  ? PAYMENT_METHOD_LABELS[pm.method as OrderPaymentMethod]?.ar
                                  : PAYMENT_METHOD_LABELS[pm.method as OrderPaymentMethod]?.en}
                              </span>
                              <span className="font-bold text-[#0A1628] tabular-nums">{pm.sharePercent}%</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* === OUR SIGNATURE DIFFERENT IDEA: INTERACTIVE PROFIT & BREAK-EVEN STUDIO === */}
      <section className="rounded-[24px] bg-[#0A1628] text-white p-6 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#9DB4D4] inline-flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#60A5FA]" />
              {isAr ? 'أداة تخطيط خاصة بمتجرك' : 'Interactive Store Planner'}
            </p>
            <h2
              className="text-xl sm:text-2xl font-bold text-white"
              style={{ fontFamily: "'Readex Pro', 'IBM Plex Sans Arabic', sans-serif" }}
            >
              {isAr ? 'محاكي الأرباح ونقطة التعادل' : 'Profit & Break-Even Studio'}
            </h2>
            <p className="text-xs text-[#C7D6EA] max-w-xl leading-relaxed">
              {isAr
                ? 'حرّك المؤشرات وشوف فوراً كام طلب يوميًا تحتاجه لتغطية إعلاناتك وصافي ربحك الشهري قبل ما تصرف جنيه واحد.'
                : 'Adjust pricing, cost, and ad budget to see your break-even orders and monthly profit projection before spending.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Interactive Sliders */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-[#C7D6EA]">{isAr ? 'متوسط سعر الطلب' : 'Avg order price'}</span>
                <span className="font-bold text-[#60A5FA] tabular-nums">
                  {formatCurrencyPriceLocalized(simPrice, project.currency, isAr)}
                </span>
              </div>
              <input
                type="range"
                min={100}
                max={3000}
                step={25}
                value={simPrice}
                onChange={(e) => setSimPrice(Number(e.target.value))}
                className="w-full accent-[#3B82F6]"
              />
            </label>

            <label className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-[#C7D6EA]">{isAr ? 'نسبة تكلفة المنتج' : 'Product cost %'}</span>
                <span className="font-bold text-[#60A5FA] tabular-nums">{simCogsPct}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={80}
                step={1}
                value={simCogsPct}
                onChange={(e) => setSimCogsPct(Number(e.target.value))}
                className="w-full accent-[#3B82F6]"
              />
            </label>

            <label className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-[#C7D6EA]">{isAr ? 'متوسط شحن ومرتجع للطلب' : 'Shipping/return cost'}</span>
                <span className="font-bold text-[#60A5FA] tabular-nums">
                  {formatCurrencyPriceLocalized(simShipCost, project.currency, isAr)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={200}
                step={5}
                value={simShipCost}
                onChange={(e) => setSimShipCost(Number(e.target.value))}
                className="w-full accent-[#3B82F6]"
              />
            </label>

            <label className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-[#C7D6EA]">{isAr ? 'ميزانية الإعلانات اليومية' : 'Daily ad budget'}</span>
                <span className="font-bold text-[#60A5FA] tabular-nums">
                  {formatCurrencyPriceLocalized(simDailyAd, project.currency, isAr)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={5000}
                step={50}
                value={simDailyAd}
                onChange={(e) => setSimDailyAd(Number(e.target.value))}
                className="w-full accent-[#3B82F6]"
              />
            </label>

            <label className="space-y-2 sm:col-span-2">
              <div className="flex justify-between text-xs">
                <span className="text-[#C7D6EA]">{isAr ? 'الطلبات المتوقعة يوميًا' : 'Expected daily orders'}</span>
                <span className="font-bold text-[#60A5FA] tabular-nums">
                  {simDailyOrders} {isAr ? 'طلبات / يوم' : 'orders / day'}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={50}
                step={1}
                value={simDailyOrders}
                onChange={(e) => setSimDailyOrders(Number(e.target.value))}
                className="w-full accent-[#3B82F6]"
              />
            </label>
          </div>

          {/* Live Output Readout */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3 border-t lg:border-t-0 lg:border-s border-white/10 pt-5 lg:pt-0 lg:ps-6">
            <div className="space-y-1">
              <p className="text-[11px] text-[#9DB4D4]">{isAr ? 'ربح الطلب قبل الإعلان' : 'Margin per order'}</p>
              <p className="text-xl font-bold text-white tabular-nums">
                {formatCurrencyPriceLocalized(sim.unitMarginBeforeAds, project.currency, isAr)}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-[11px] text-[#9DB4D4]">{isAr ? 'نقطة التعادل اليومية' : 'Break-even orders/day'}</p>
              <p className="text-xl font-bold text-[#60A5FA] tabular-nums">
                {sim.unitMarginBeforeAds > 0 ? sim.breakEvenDailyOrders : '—'}
              </p>
            </div>
            <div className="space-y-1 pt-2 border-t border-white/10">
              <p className="text-[11px] text-[#9DB4D4]">{isAr ? 'عائد الإعلان (ROAS)' : 'Projected ROAS'}</p>
              <p className="text-xl font-bold text-white tabular-nums" dir="ltr">
                {sim.roas}x
              </p>
            </div>
            <div className="space-y-1 pt-2 border-t border-white/10">
              <p className="text-[11px] text-[#9DB4D4]">{isAr ? 'صافي الربح الشهري المتوقع' : 'Est. monthly net'}</p>
              <p
                className={`text-xl font-bold tabular-nums ${
                  sim.projectedMonthlyNet >= 0 ? 'text-[#93C5FD]' : 'text-[#FCA5A5]'
                }`}
              >
                {formatCurrencyPriceLocalized(sim.projectedMonthlyNet, project.currency, isAr)}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
