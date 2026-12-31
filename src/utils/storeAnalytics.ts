import type { EgyptShippingZone, OrderPaymentMethod, Product, StoreOrder, StoreProject } from '../types/store.ts';

export type AnalyticsRangeKey = '7d' | '30d' | '90d' | 'all';

export interface DailySeriesPoint {
  dateKey: string;
  label: string;
  revenue: number;
  ordersCount: number;
}

export interface ZoneBreakdownItem {
  zone: EgyptShippingZone;
  ordersCount: number;
  revenue: number;
  sharePercent: number;
}

export interface PaymentBreakdownItem {
  method: OrderPaymentMethod;
  ordersCount: number;
  revenue: number;
  sharePercent: number;
}

export interface TopProductMetric {
  productId: string;
  name: string;
  qtySold: number;
  revenue: number;
}

export interface InventoryHealthSummary {
  totalProducts: number;
  lowStock: Product[];
  outOfStock: Product[];
  missingCostPrice: Product[];
  missingPhotos: Product[];
}

export interface AnalyticsSnapshot {
  range: AnalyticsRangeKey;
  hasActivity: boolean;
  rangeOrders: StoreOrder[];
  viewsCount: number;
  ordersCount: number;
  cancelledCount: number;
  grossRevenue: number;
  shippingCollected: number;
  discountsGiven: number;
  avgOrderValue: number;
  conversionRate: number;
  estimatedCogs: number;
  estimatedNetProfit: number;
  hasExactCogs: boolean;
  dailySeries: DailySeriesPoint[];
  zoneBreakdown: ZoneBreakdownItem[];
  paymentBreakdown: PaymentBreakdownItem[];
  topProducts: TopProductMetric[];
  inventory: InventoryHealthSummary;
}

const MS_PER_DAY = 86_400_000;

export function getRangeDays(range: AnalyticsRangeKey): number | null {
  if (range === '7d') return 7;
  if (range === '30d') return 30;
  if (range === '90d') return 90;
  return null;
}

export function formatCairoDateSpan(
  range: AnalyticsRangeKey,
  lang: 'ar' | 'en' = 'ar',
  now: Date = new Date()
): string {
  const days = getRangeDays(range);
  if (days === null) {
    return lang === 'ar' ? 'كل الفترة منذ إنشاء المتجر · بتوقيت القاهرة' : 'All time · Cairo time';
  }
  const end = new Date(now);
  const start = new Date(now.getTime() - (days - 1) * MS_PER_DAY);
  const fmt = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
    day: 'numeric',
    month: 'long',
    timeZone: 'Africa/Cairo',
  });
  const suffix = lang === 'ar' ? 'بتوقيت القاهرة' : 'Cairo time';
  return `${fmt.format(start)} – ${fmt.format(end)} · ${suffix}`;
}

export function computeStoreAnalytics(
  project: StoreProject,
  orders: StoreOrder[],
  range: AnalyticsRangeKey,
  now: Date = new Date()
): AnalyticsSnapshot {
  const days = getRangeDays(range);
  const cutoffMs = days === null ? 0 : now.getTime() - days * MS_PER_DAY;

  const ordersInWindow = orders.filter((o) => {
    if (days === null) return true;
    const t = Date.parse(o.createdAt || '');
    return !Number.isNaN(t) && t >= cutoffMs;
  });

  const validOrders = ordersInWindow.filter((o) => o.status !== 'cancelled');
  const cancelledCount = ordersInWindow.length - validOrders.length;

  const totalViews = Math.max(0, Number(project.preview?.viewsCount || 0));
  const lastViewMs = project.preview?.lastViewedAt ? Date.parse(project.preview.lastViewedAt) : NaN;
  const viewsInRange =
    days === null
      ? totalViews
      : !Number.isNaN(lastViewMs) && lastViewMs >= cutoffMs
        ? totalViews
        : 0;

  const grossRevenue = validOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
  const shippingCollected = validOrders.reduce((s, o) => s + (Number(o.shippingFee) || 0), 0);
  const discountsGiven = validOrders.reduce((s, o) => s + (Number(o.discountAmount) || 0), 0);
  const avgOrderValue = validOrders.length > 0 ? Math.round(grossRevenue / validOrders.length) : 0;
  const conversionRate =
    viewsInRange > 0 ? Number(((validOrders.length / viewsInRange) * 100).toFixed(1)) : 0;

  // Estimate COGS from real product.costPrice where available, otherwise fallback to 50% of subtotal
  const productMap = new Map<string, Product>();
  for (const p of project.products) productMap.set(p.id, p);

  let exactCogsHits = 0;
  let totalItemsCount = 0;
  let estimatedCogs = 0;

  const productPerf = new Map<string, TopProductMetric>();
  const zoneTotals = new Map<EgyptShippingZone, { ordersCount: number; revenue: number }>();
  const payTotals = new Map<OrderPaymentMethod, { ordersCount: number; revenue: number }>();

  for (const o of validOrders) {
    const zEntry = zoneTotals.get(o.shippingZone) || { ordersCount: 0, revenue: 0 };
    zEntry.ordersCount += 1;
    zEntry.revenue += Number(o.total) || 0;
    zoneTotals.set(o.shippingZone, zEntry);

    const pEntry = payTotals.get(o.paymentMethod) || { ordersCount: 0, revenue: 0 };
    pEntry.ordersCount += 1;
    pEntry.revenue += Number(o.total) || 0;
    payTotals.set(o.paymentMethod, pEntry);

    for (const item of o.items || []) {
      const qty = Math.max(1, Number(item.qty) || 1);
      const lineRev = (Number(item.unitPrice) || 0) * qty;
      totalItemsCount += qty;
      const catalogProd = productMap.get(item.productId);
      if (catalogProd && typeof catalogProd.costPrice === 'number' && catalogProd.costPrice >= 0) {
        estimatedCogs += catalogProd.costPrice * qty;
        exactCogsHits += qty;
      } else {
        estimatedCogs += lineRev * 0.5;
      }

      const prevTop = productPerf.get(item.productId || item.name) || {
        productId: item.productId || item.name,
        name: item.name,
        qtySold: 0,
        revenue: 0,
      };
      prevTop.qtySold += qty;
      prevTop.revenue += lineRev;
      productPerf.set(item.productId || item.name, prevTop);
    }
  }

  const adSpend = Math.max(0, Number(project.commerce?.adSpend || 0));
  const netProductRevenue = Math.max(0, grossRevenue - shippingCollected);
  const estimatedNetProfit = Math.round(netProductRevenue - estimatedCogs - (days === null || days >= 30 ? adSpend : 0));

  // Build daily series buckets (7 / 14 / 12 points nicely binned for visual clarity)
  const bucketDays = days === 7 ? 7 : days === 30 ? 15 : 12;
  const spanDays = days ?? 30;
  const stepDays = Math.max(1, spanDays / bucketDays);
  const shortFmt = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short' });
  const dailySeries: DailySeriesPoint[] = [];
  for (let i = 0; i < bucketDays; i += 1) {
    const bucketEndMs = now.getTime() - (bucketDays - 1 - i) * stepDays * MS_PER_DAY;
    const bucketStartMs = bucketEndMs - stepDays * MS_PER_DAY;
    const dateKey = new Date(bucketEndMs).toISOString().slice(0, 10);
    let rev = 0;
    let cnt = 0;
    for (const o of validOrders) {
      const t = Date.parse(o.createdAt || '');
      if (Number.isNaN(t)) continue;
      if (t > bucketStartMs && t <= bucketEndMs + 1000) {
        rev += Number(o.total) || 0;
        cnt += 1;
      }
    }
    dailySeries.push({
      dateKey,
      label: shortFmt.format(new Date(bucketEndMs)),
      revenue: Math.round(rev),
      ordersCount: cnt,
    });
  }

  const zoneBreakdown: ZoneBreakdownItem[] = Array.from(zoneTotals.entries())
    .map(([zone, info]) => ({
      zone,
      ordersCount: info.ordersCount,
      revenue: Math.round(info.revenue),
      sharePercent: validOrders.length > 0 ? Math.round((info.ordersCount / validOrders.length) * 100) : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);

  const paymentBreakdown: PaymentBreakdownItem[] = Array.from(payTotals.entries())
    .map(([method, info]) => ({
      method,
      ordersCount: info.ordersCount,
      revenue: Math.round(info.revenue),
      sharePercent: validOrders.length > 0 ? Math.round((info.ordersCount / validOrders.length) * 100) : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);

  const topProducts = Array.from(productPerf.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  const inventory: InventoryHealthSummary = {
    totalProducts: project.products.length,
    lowStock: project.products.filter(
      (p) => p.availability === 'low_stock' || (typeof p.stockQty === 'number' && p.stockQty > 0 && p.stockQty <= 5)
    ),
    outOfStock: project.products.filter(
      (p) => p.availability === 'out_of_stock' || (typeof p.stockQty === 'number' && p.stockQty <= 0)
    ),
    missingCostPrice: project.products.filter((p) => typeof p.costPrice !== 'number' || p.costPrice <= 0),
    missingPhotos: project.products.filter((p) => !p.images || p.images.length === 0),
  };

  return {
    range,
    hasActivity: viewsInRange > 0 || validOrders.length > 0,
    rangeOrders: ordersInWindow,
    viewsCount: viewsInRange,
    ordersCount: validOrders.length,
    cancelledCount,
    grossRevenue: Math.round(grossRevenue),
    shippingCollected: Math.round(shippingCollected),
    discountsGiven: Math.round(discountsGiven),
    avgOrderValue,
    conversionRate,
    estimatedCogs: Math.round(estimatedCogs),
    estimatedNetProfit,
    hasExactCogs: totalItemsCount > 0 && exactCogsHits === totalItemsCount,
    dailySeries,
    zoneBreakdown,
    paymentBreakdown,
    topProducts,
    inventory,
  };
}

export interface ProfitSimInput {
  avgOrderPrice: number;
  cogsPercent: number;
  shippingAndReturnCost: number;
  dailyAdBudget: number;
  expectedDailyOrders: number;
}

export interface ProfitSimResult {
  unitCogs: number;
  unitMarginBeforeAds: number;
  breakEvenDailyOrders: number;
  projectedDailyNet: number;
  projectedMonthlyNet: number;
  roas: number;
}

export function simulateUnitEconomics(input: ProfitSimInput): ProfitSimResult {
  const price = Math.max(0, Number(input.avgOrderPrice) || 0);
  const cogsPct = Math.min(95, Math.max(0, Number(input.cogsPercent) || 0));
  const fulfill = Math.max(0, Number(input.shippingAndReturnCost) || 0);
  const dailyAd = Math.max(0, Number(input.dailyAdBudget) || 0);
  const dailyOrders = Math.max(0, Number(input.expectedDailyOrders) || 0);

  const unitCogs = Math.round(price * (cogsPct / 100));
  const unitMarginBeforeAds = Math.round(price - unitCogs - fulfill);
  const breakEvenDailyOrders =
    unitMarginBeforeAds > 0 ? Math.ceil(dailyAd / unitMarginBeforeAds) : 0;
  const projectedDailyNet = Math.round(dailyOrders * unitMarginBeforeAds - dailyAd);
  const projectedMonthlyNet = projectedDailyNet * 30;
  const roas = dailyAd > 0 ? Number(((dailyOrders * price) / dailyAd).toFixed(2)) : 0;

  return {
    unitCogs,
    unitMarginBeforeAds,
    breakEvenDailyOrders,
    projectedDailyNet,
    projectedMonthlyNet,
    roas,
  };
}

export function buildOrdersCsv(orders: StoreOrder[]): string {
  const headers = [
    'Order Code',
    'Date',
    'Customer',
    'Phone',
    'Governorate',
    'Zone',
    'Payment',
    'Status',
    'Subtotal',
    'Shipping',
    'Discount',
    'Total',
    'Currency',
  ];
  const esc = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const rows = orders.map((o) =>
    [
      o.orderCode,
      o.createdAt.slice(0, 10),
      o.customerName,
      o.customerPhone,
      o.governorate,
      o.shippingZone,
      o.paymentMethod,
      o.status,
      o.subtotal,
      o.shippingFee,
      o.discountAmount,
      o.total,
      o.currency,
    ]
      .map(esc)
      .join(',')
  );
  return `\uFEFF${[headers.map(esc).join(','), ...rows].join('\n')}`;
}
