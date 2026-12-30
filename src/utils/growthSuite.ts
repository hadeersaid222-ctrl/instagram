import type {
  AbandonedCart,
  CommentAutomationRule,
  OrderRiskLevel,
  Product,
  SocialSyncDraft,
  StoreOrder,
  StoreProject,
  VerticalMode,
} from '../types/store';
import { normalizePhoneForMatch } from './commerce.ts';
import { normalizeWhatsAppDigits } from './outreach.ts';

export const VERTICAL_MODE_META: Record<
  VerticalMode,
  { ar: string; en: string; arBadge: string; enBadge: string; arDesc: string; enDesc: string }
> = {
  general_store: {
    ar: 'متجر إلكتروني متكامل',
    en: 'General Online Store',
    arBadge: 'متجر',
    enBadge: 'Store',
    arDesc: 'كتالوج منتجات كامل مع سلة، كوبونات، ودفع عند الاستلام.',
    enDesc: 'Full catalog, cart, coupons, and local checkout.',
  },
  restaurant_qr: {
    ar: 'مطعم أو كافيه (منيو QR)',
    en: 'Restaurant / Cafe (QR Menu)',
    arBadge: 'منيو QR',
    enBadge: 'QR Menu',
    arDesc: 'منيو سريع للموبايل وطلب تيك أواي أو من داخل الفرع.',
    enDesc: 'Mobile-first QR menu with takeaway & table orders.',
  },
  clinic_booking: {
    ar: 'عيادة أو كورس (حجز مواعيد)',
    en: 'Clinic / Coaching (Booking)',
    arBadge: 'حجز بعربون',
    enBadge: 'Booking',
    arDesc: 'اختيار ميعاد مناسب مع إمكانية تأكيد الحجز بعربون.',
    enDesc: 'Time-slot selection with optional booking deposit.',
  },
  fashion_sizing: {
    ar: 'أزياء وملابس (جدول مقاسات)',
    en: 'Fashion & Apparel (Size Guide)',
    arBadge: 'جدول مقاسات',
    enBadge: 'Size Guide',
    arDesc: 'جدول مقاسات ذكي لتقليل المرتجعات واختيار اللون والمقاس.',
    enDesc: 'Built-in size chart to cut sizing returns.',
  },
  gift_store: {
    ar: 'عطور وهدايا (كارت وتغليف)',
    en: 'Perfumes & Gifts (Gift Card)',
    arBadge: 'رسالة هدية',
    enBadge: 'Gift Note',
    arDesc: 'خانة مخصصة لرسالة كارت الإهداء وخيارات التغليف الفاخر.',
    enDesc: 'Custom gift-card message field at checkout.',
  },
  custom_gift: {
    ar: 'هدايا وتخصيص بالاسم / الحفر',
    en: 'Custom Engraving & Personalization',
    arBadge: 'تخصيص لايف',
    enBadge: 'Live Preview',
    arDesc: 'العميل يكتب الاسم أو العبارة ويشوف معاينة حية قبل الطلب.',
    enDesc: 'Shoppers type custom text and preview it before ordering.',
  },
  digital_courses: {
    ar: 'منتجات رقمية وكورسات',
    en: 'Digital Products & Courses',
    arBadge: 'تسليم فوري',
    enBadge: 'Instant Access',
    arDesc: 'بيع بدون شحن — وصول فوري للرابط أو الملف بعد الطلب.',
    enDesc: 'Zero-shipping checkout with instant digital delivery.',
  },
  wholesale_b2b: {
    ar: 'جملة ومستوردين (B2B)',
    en: 'Wholesale & B2B MOQ',
    arBadge: 'أسعار جملة',
    enBadge: 'Wholesale',
    arDesc: 'تسعير متدرج للكميات الكبيرة وطلب عرض سعر للتجار.',
    enDesc: 'Bulk MOQ pricing tiers with merchant quote requests.',
  },
  vintage_drop: {
    ar: 'قطع فريدة وفينتج (One-of-One)',
    en: 'One-of-One Vintage Drops',
    arBadge: 'قطعة واحدة',
    enBadge: '1 of 1',
    arDesc: 'مناسب لبراندات الثريفت والقطع النادرة مع إمكانية الفصال الذكي.',
    enDesc: 'Rare single-piece drops with built-in smart offers.',
  },
  subscription_club: {
    ar: 'اشتراكات شهرية ووجبات',
    en: 'Subscriptions & Meal Plans',
    arBadge: 'اشتراك متكرر',
    enBadge: 'Recurring',
    arDesc: 'إعادة توصيل أسبوعية أو شهرية لمنتجات القهوة أو الدايت.',
    enDesc: 'Weekly or monthly recurring club plans with pause anytime.',
  },
};

export function detectVerticalMode(project?: Partial<StoreProject> | null): VerticalMode {
  if (project?.commerce?.verticalMode) return project.commerce.verticalMode;
  const hay = `${project?.analysis?.businessCategory || ''} ${project?.analysis?.brandName || ''} ${project?.templateId || ''}`.toLowerCase();
  if (/(مطعم|كافيه|قهوة|حلويات|restaurant|cafe|coffee|bakery|food|menu)/.test(hay)) {
    return 'restaurant_qr';
  }
  if (/(عيادة|طبيب|دكتور|كورس|تدريب|وكالة|agency|clinic|dental|doctor|coaching|academy)/.test(hay)) {
    return 'clinic_booking';
  }
  if (/(عطور|هدايا|ورد|شموع|عناية|perfume|gift|flower|candle|beauty|skincare|serum)/.test(hay)) {
    return 'gift_store';
  }
  if (/(ملابس|أزياء|موضة|هودي|حذاء|fashion|apparel|clothing|wear|atelier|menswear|shoes)/.test(hay)) {
    return 'fashion_sizing';
  }
  return 'general_store';
}

export function calculatePartialCod(total: number, shippingFee: number): {
  depositNow: number;
  remainingOnDelivery: number;
} {
  const safeTotal = Math.max(0, Math.round(total * 100) / 100);
  const safeShip = Math.max(0, Math.round(shippingFee * 100) / 100);
  // Deposit equals shipping fee (minimum 50 EGP when free shipping is triggered on partial COD)
  const depositNow = Math.min(safeTotal, safeShip > 0 ? safeShip : Math.min(safeTotal, 50));
  const remainingOnDelivery = Math.max(0, Math.round((safeTotal - depositNow) * 100) / 100);
  return { depositNow, remainingOnDelivery };
}

export interface RiskAssessment {
  level: OrderRiskLevel;
  score: number;
  reasonsAr: string[];
  reasonsEn: string[];
}

export function assessOrderRisk(
  input: {
    customerPhone: string;
    address: string;
    total: number;
    paymentMethod: StoreOrder['paymentMethod'];
  },
  historicalOrders: StoreOrder[]
): RiskAssessment {
  let score = 0;
  const reasonsAr: string[] = [];
  const reasonsEn: string[] = [];
  const phoneKey = normalizePhoneForMatch(input.customerPhone);

  if (phoneKey.length < 10) {
    score += 35;
    reasonsAr.push('رقم الموبايل غير مكتمل');
    reasonsEn.push('Incomplete phone number');
  }

  const trimmedAddr = (input.address || '').trim();
  if (trimmedAddr.length < 12) {
    score += 25;
    reasonsAr.push('العنوان قصير ومحتاج توضيح');
    reasonsEn.push('Short delivery address');
  }

  const pastForPhone = phoneKey
    ? historicalOrders.filter((o) => normalizePhoneForMatch(o.customerPhone) === phoneKey)
    : [];
  const cancelledCount = pastForPhone.filter((o) => o.status === 'cancelled').length;
  const deliveredCount = pastForPhone.filter((o) => o.status === 'delivered').length;

  if (cancelledCount >= 2) {
    score += 55;
    reasonsAr.push(`سجل مرتجعات متكرر (${cancelledCount} طلب ملغي)`);
    reasonsEn.push(`Repeat cancellations (${cancelledCount})`);
  } else if (cancelledCount === 1) {
    score += 25;
    reasonsAr.push('له طلب ملغي سابقاً');
    reasonsEn.push('1 previous cancelled order');
  }

  if (deliveredCount > 0 && cancelledCount === 0) {
    score = Math.max(0, score - 20);
    reasonsAr.push(`عميل موثوق (${deliveredCount} طلب مكتمل)`);
    reasonsEn.push(`Trusted buyer (${deliveredCount} delivered)`);
  }

  if (input.paymentMethod === 'cod' && input.total >= 2500 && deliveredCount === 0) {
    score += 20;
    reasonsAr.push('أول طلب دفع عند الاستلام بمبلغ كبير');
    reasonsEn.push('High-value first-time COD order');
  }

  if (input.paymentMethod === 'partial_cod' || input.paymentMethod === 'instapay' || input.paymentMethod === 'vodafone_cash') {
    score = Math.max(0, score - 20);
  }

  const clamped = Math.min(100, Math.max(0, score));
  const level: OrderRiskLevel = clamped >= 55 ? 'high' : clamped >= 25 ? 'medium' : 'low';
  return { level, score: clamped, reasonsAr, reasonsEn };
}

export function pickUpsellProduct(
  catalog: Product[],
  excludedProductIds: string[],
  discountPercent = 15
): { product: Product; originalPrice: number; discountedPrice: number } | null {
  const safeDiscount = Math.min(50, Math.max(5, Number(discountPercent) || 15));
  const excluded = new Set(excludedProductIds);
  const candidates = catalog.filter(
    (p) => !excluded.has(p.id) && p.price !== null && p.price > 0 && p.availability !== 'out_of_stock'
  );
  if (candidates.length === 0) return null;
  // Pick the most affordable complementary product for easy impulse bump
  const sorted = [...candidates].sort((a, b) => (a.price || 0) - (b.price || 0));
  const picked = sorted[0];
  const originalPrice = picked.price || 0;
  const discountedPrice = Math.max(1, Math.round(originalPrice * (1 - safeDiscount / 100)));
  return { product: picked, originalPrice, discountedPrice };
}

export interface NetProfitReport {
  totalOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  grossSales: number;
  realizedSales: number;
  cogs: number;
  shippingAndReturns: number;
  adSpend: number;
  netProfit: number;
  profitMarginPercent: number;
  roas: number;
  returnRatePercent: number;
  perProduct: Array<{
    productId: string;
    name: string;
    unitsSold: number;
    revenue: number;
    cost: number;
    profit: number;
  }>;
}

export function calculateNetProfitReport(input: {
  orders: StoreOrder[];
  products: Product[];
  adSpend?: number;
  returnCostPerOrder?: number;
}): NetProfitReport {
  const productCostMap = new Map<string, number>();
  for (const p of input.products) {
    const cost = typeof p.costPrice === 'number' && p.costPrice >= 0
      ? p.costPrice
      : p.price !== null && p.price > 0
        ? Math.round(p.price * 0.45) // Sensible default estimate when user hasn't entered unit cost yet
        : 0;
    productCostMap.set(p.id, cost);
  }

  const adSpend = Math.max(0, Number(input.adSpend) || 0);
  const returnCostPerOrder = Math.max(0, Number(input.returnCostPerOrder) || 65);

  const nonCancelled = input.orders.filter((o) => o.status !== 'cancelled');
  const cancelled = input.orders.filter((o) => o.status === 'cancelled');
  const delivered = input.orders.filter((o) => o.status === 'delivered');

  const grossSales = input.orders.reduce((sum, o) => sum + o.total, 0);
  const realizedSales = nonCancelled.reduce((sum, o) => sum + o.total, 0);

  let cogs = 0;
  let shippingFees = 0;
  const prodStats = new Map<string, { name: string; unitsSold: number; revenue: number; cost: number }>();

  for (const ord of nonCancelled) {
    shippingFees += ord.shippingFee;
    for (const item of ord.items) {
      const unitCost = productCostMap.get(item.productId) ?? Math.round(item.unitPrice * 0.45);
      const itemRev = item.unitPrice * item.qty;
      const itemCost = unitCost * item.qty;
      cogs += itemCost;
      const prev = prodStats.get(item.productId) || { name: item.name, unitsSold: 0, revenue: 0, cost: 0 };
      prodStats.set(item.productId, {
        name: item.name,
        unitsSold: prev.unitsSold + item.qty,
        revenue: prev.revenue + itemRev,
        cost: prev.cost + itemCost,
      });
    }
  }

  const returnLoss = cancelled.length * returnCostPerOrder;
  const shippingAndReturns = shippingFees + returnLoss;
  const netProfit = Math.round(realizedSales - cogs - shippingAndReturns - adSpend);
  const profitMarginPercent = realizedSales > 0 ? Math.round((netProfit / realizedSales) * 1000) / 10 : 0;
  const roas = adSpend > 0 ? Math.round((realizedSales / adSpend) * 100) / 100 : 0;
  const returnRatePercent = input.orders.length > 0 ? Math.round((cancelled.length / input.orders.length) * 100) : 0;

  const perProduct = Array.from(prodStats.entries())
    .map(([productId, s]) => ({
      productId,
      name: s.name,
      unitsSold: s.unitsSold,
      revenue: Math.round(s.revenue),
      cost: Math.round(s.cost),
      profit: Math.round(s.revenue - s.cost),
    }))
    .sort((a, b) => b.profit - a.profit);

  return {
    totalOrders: input.orders.length,
    deliveredOrders: delivered.length,
    cancelledOrders: cancelled.length,
    grossSales: Math.round(grossSales),
    realizedSales: Math.round(realizedSales),
    cogs: Math.round(cogs),
    shippingAndReturns: Math.round(shippingAndReturns),
    adSpend: Math.round(adSpend),
    netProfit,
    profitMarginPercent,
    roas,
    returnRatePercent,
    perProduct,
  };
}

export function matchCommentAutomation(
  commentText: string,
  rules: CommentAutomationRule[],
  products: Product[],
  storeBaseUrl: string
): { matched: true; rule: CommentAutomationRule; dmReply: string; productLink: string } | { matched: false } {
  const clean = (commentText || '').trim().toLowerCase();
  if (!clean) return { matched: false };

  for (const rule of rules) {
    if (!rule.active) continue;
    const kw = (rule.keyword || '').trim().toLowerCase();
    if (!kw) continue;
    if (clean.includes(kw)) {
      const prod = products.find((p) => p.id === rule.productId) || products[0];
      const productLink = prod
        ? `${storeBaseUrl}${storeBaseUrl.includes('?') ? '&' : '?'}buy=${encodeURIComponent(prod.id)}`
        : storeBaseUrl;
      const prodName = prod?.name || 'المنتج';
      const dmReply = (rule.replyTemplate || 'أهلاً بك! ده رابط {{product}} للطلب المباشر: {{link}}')
        .replace(/\{\{product\}\}/g, prodName)
        .replace(/\{\{link\}\}/g, productLink);
      return { matched: true, rule, dmReply, productLink };
    }
  }
  return { matched: false };
}

function normalizeArabicDigits(raw: string): string {
  const map: Record<string, string> = {
    '٠': '0',
    '١': '1',
    '٢': '2',
    '٣': '3',
    '٤': '4',
    '٥': '5',
    '٦': '6',
    '٧': '7',
    '٨': '8',
    '٩': '9',
  };
  return raw.replace(/[٠-٩]/g, (d) => map[d] || d);
}

export function buildDraftProductsFromPosts(
  rawText: string,
  defaultCategory = 'Instagram Sync',
  fallbackImage = ''
): SocialSyncDraft[] {
  const blocks = (rawText || '')
    .split(/\n{2,}|\n(?=[•\-*])/)
    .map((b) => b.replace(/^[•\-*\s]+/, '').trim())
    .filter((b) => b.length >= 4);

  const now = new Date().toISOString();
  return blocks.slice(0, 12).map((caption, idx) => {
    const normalized = normalizeArabicDigits(caption);
    const priceMatch = normalized.match(/(\d{2,6}(?:\.\d{1,2})?)\s*(?:جنيه|ج\.م|جم|egp|le|l\.e)/i);
    const suggestedPrice = priceMatch ? Number(priceMatch[1]) : null;
    const firstLine = caption.split('\n')[0].replace(/https?:\/\/\S+/g, '').trim();
    const cleanedName = firstLine
      .replace(/(\d{2,6}(?:\.\d{1,2})?)\s*(?:جنيه|ج\.م|جم|egp|le|l\.e)/gi, '')
      .replace(/[—–|:]+\s*$/g, '')
      .trim()
      .slice(0, 80);

    return {
      id: `sync-${Date.now()}-${idx}`,
      caption: caption.slice(0, 300),
      suggestedName: cleanedName || `منتج جديد من إنستجرام ${idx + 1}`,
      suggestedPrice: Number.isFinite(suggestedPrice) && suggestedPrice! > 0 ? suggestedPrice : null,
      category: defaultCategory,
      imageUrl: fallbackImage || undefined,
      approved: false,
      createdAt: now,
    };
  });
}

export function buildAbandonedRecoveryUrl(
  cart: AbandonedCart,
  brandName: string,
  storeUrl: string,
  customTemplate?: string
): string {
  const digits = normalizeWhatsAppDigits(cart.customerPhone);
  if (!digits) return '';
  const defaultMsg = `أهلاً ${cart.customerName || ''}، لاحظنا إنك ما كملتش طلبك (${cart.itemsSummary}) من ${brandName}. تقدر ترجع تكمله من هنا في ثواني: ${storeUrl}`;
  const text = (customTemplate || defaultMsg)
    .replace(/\{\{name\}\}/g, cart.customerName || '')
    .replace(/\{\{items\}\}/g, cart.itemsSummary)
    .replace(/\{\{brand\}\}/g, brandName)
    .replace(/\{\{link\}\}/g, storeUrl);
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function estimateReferralRewards(referredStoresCount: number, monthlyCommissionEgp = 150): {
  stores: number;
  monthlyEgp: number;
  yearlyEgp: number;
  freeMonthsEarned: number;
} {
  const stores = Math.max(0, Math.round(referredStoresCount));
  const monthlyEgp = stores * Math.max(0, monthlyCommissionEgp);
  return {
    stores,
    monthlyEgp,
    yearlyEgp: monthlyEgp * 12,
    freeMonthsEarned: stores,
  };
}

export function buildWaybillText(order: StoreOrder, brandName: string): string {
  const itemsLine = order.items
    .map((it) => `${it.name}${it.variant ? ` (${it.variant})` : ''} × ${it.qty}`)
    .join(' | ');
  const codCollect =
    order.paymentMethod === 'cod'
      ? `${order.total} ${order.currency}`
      : order.paymentMethod === 'partial_cod'
        ? `${order.remainingOnDelivery ?? order.total} ${order.currency}`
        : `0 ${order.currency} (مدفوع)`;
  return [
    `بوليصة شحن — ${brandName}`,
    `رقم الطلب: #${order.orderCode}`,
    `العميل: ${order.customerName}`,
    `الموبايل: ${order.customerPhone}`,
    `المحافظة: ${order.governorate}`,
    `العنوان: ${order.address}`,
    `المحتوى: ${itemsLine}`,
    `المبلغ المطلوب تحصيله: ${codCollect}`,
  ].join('\n');
}
