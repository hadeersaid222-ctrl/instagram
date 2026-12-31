import type { StoreOrder, StoreProject } from '../types/store.ts';

export interface DashboardChecklistItem {
  id: string;
  index: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  ctaAr: string;
  ctaEn: string;
  done: boolean;
  targetTab: 'products_new' | 'storefront' | 'offers' | 'pixels' | 'seo' | 'settings';
}

export interface DashboardPulseStats {
  views: number;
  ordersCount: number;
  activeOrdersCount: number;
  productsCount: number;
  totalRevenue: number;
  avgOrderValue: number;
  conversionRate: number;
  sparklinePoints: number[];
}

export function computeDashboardPulse(
  project: StoreProject,
  orders: StoreOrder[]
): DashboardPulseStats {
  const views = Math.max(0, Number(project.preview?.viewsCount || 0));
  const validOrders = orders.filter((o) => o.status !== 'cancelled');
  const activeOrders = validOrders.filter((o) => o.status === 'new' || o.status === 'confirmed' || o.status === 'shipped');
  const totalRevenue = validOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
  const avgOrderValue = validOrders.length > 0 ? Math.round(totalRevenue / validOrders.length) : 0;
  const conversionRate = views > 0 ? Number(((validOrders.length / views) * 100).toFixed(1)) : 0;

  // Build 7-day order revenue sparkline (real orders grouped by day relative to newest or today)
  const dayBuckets = new Array<number>(7).fill(0);
  const now = Date.now();
  const msPerDay = 86_400_000;
  for (const order of validOrders) {
    const t = Date.parse(order.createdAt || '');
    if (Number.isNaN(t)) continue;
    const daysAgo = Math.floor((now - t) / msPerDay);
    if (daysAgo >= 0 && daysAgo < 7) {
      dayBuckets[6 - daysAgo] += Number(order.total) || 0;
    }
  }

  return {
    views,
    ordersCount: validOrders.length,
    activeOrdersCount: activeOrders.length,
    productsCount: project.products.length,
    totalRevenue,
    avgOrderValue,
    conversionRate,
    sparklinePoints: dayBuckets,
  };
}

export function buildDashboardChecklist(project: StoreProject): DashboardChecklistItem[] {
  const commerce = project.commerce;
  const hasProducts = project.products.length >= 3;
  const hasStorefront = (commerce?.storefrontSections?.filter((s) => s.visible).length || 0) >= 3;
  const hasOffer = (commerce?.automaticOffers?.some((o) => o.active) || false) || (commerce?.coupons?.some((c) => c.active) || false);
  const hasPixel = Boolean(commerce?.metaPixelId?.trim() || commerce?.tiktokPixelId?.trim() || commerce?.ga4MeasurementId?.trim());
  const hasSeo = Boolean(project.seo?.metaDescription?.trim() && project.seo.metaDescription.trim().length >= 25);
  const hasContact = Boolean(project.pages?.whatsappNumber?.trim());

  return [
    {
      id: 'products',
      index: '01',
      titleAr: 'أضف أول 3 منتجات بصور واضحة',
      titleEn: 'Add at least 3 products with clear photos',
      descAr: 'كل ما الكتالوج يكون أوضح، قرار الشراء أسرع.',
      descEn: 'A focused catalog makes buying effortless.',
      ctaAr: 'أضف منتج',
      ctaEn: 'Add product',
      done: hasProducts,
      targetTab: 'products_new',
    },
    {
      id: 'contact',
      index: '02',
      titleAr: 'فعّل رقم واتساب وبيانات الشحن',
      titleEn: 'Configure WhatsApp and delivery settings',
      descAr: 'خلي العميل يلاقي طريقة تواصل وشحن واضحة فوراً.',
      descEn: 'Give shoppers instant contact and delivery clarity.',
      ctaAr: 'ضبط الإعدادات',
      ctaEn: 'Open settings',
      done: hasContact,
      targetTab: 'settings',
    },
    {
      id: 'storefront',
      index: '03',
      titleAr: 'رتّب أقسام واجهة متجرك',
      titleEn: 'Arrange your storefront sections',
      descAr: 'ابني صفحة رئيسية تبيع وتعرض أفضل منتجاتك فوق.',
      descEn: 'Put your hero and top products front and center.',
      ctaAr: 'تعديل الواجهة',
      ctaEn: 'Edit storefront',
      done: hasStorefront,
      targetTab: 'storefront',
    },
    {
      id: 'seo',
      index: '04',
      titleAr: 'اكتب وصف متجرك في جوجل',
      titleEn: 'Write your Google search description',
      descAr: 'يجيبلك زوار مجانيين من البحث كل يوم.',
      descEn: 'Capture free organic traffic from Google search.',
      ctaAr: 'إعداد السيو',
      ctaEn: 'Edit SEO',
      done: hasSeo,
      targetTab: 'seo',
    },
    {
      id: 'offer',
      index: '05',
      titleAr: 'شغّل أول عرض تلقائي أو بيكسل تتبع',
      titleEn: 'Launch your first offer or tracking pixel',
      descAr: 'ارفع قيمة الطلب وخلي إعلاناتك أذكى.',
      descEn: 'Lift order value and track ad conversions.',
      ctaAr: hasPixel ? 'أضف عرض' : 'ربط البيكسل',
      ctaEn: hasPixel ? 'Add offer' : 'Connect pixel',
      done: hasOffer || hasPixel,
      targetTab: hasPixel ? 'offers' : 'pixels',
    },
  ];
}

export function buildSvgPolyline(values: number[], width: number, height: number, pad = 6): {
  linePath: string;
  areaPath: string;
  hasData: boolean;
} {
  const safe = values.length >= 2 ? values : [0, 0];
  const max = Math.max(...safe, 0);
  const hasData = max > 0;
  const innerW = Math.max(1, width - pad * 2);
  const innerH = Math.max(1, height - pad * 2);
  const stepX = innerW / (safe.length - 1);

  const coords = safe.map((v, i) => {
    const x = pad + i * stepX;
    const ratio = hasData ? v / max : 0.15;
    const y = pad + innerH - ratio * innerH;
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
  });

  const linePath = coords
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
    .join(' ');
  const bottomY = Number((height - pad).toFixed(1));
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${bottomY} L ${coords[0].x} ${bottomY} Z`;

  return { linePath, areaPath, hasData };
}
