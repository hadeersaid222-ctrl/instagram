import type {
  BackInStockAlert,
  CurrencyCode,
  DiySectionConfig,
  Product,
  StoreOrder,
} from '../types/store';

export const DEFAULT_DIY_SECTIONS: DiySectionConfig[] = [
  { id: 'sec-hero', type: 'hero', labelAr: 'الواجهة الرئيسية (Hero)', labelEn: 'Hero Banner', visible: true },
  { id: 'sec-trust', type: 'trust_bar', labelAr: 'شريط الثقة والشحن', labelEn: 'Trust & Shipping Bar', visible: true },
  { id: 'sec-products', type: 'products', labelAr: 'المنتجات المميزة', labelEn: 'Featured Products', visible: true },
  { id: 'sec-quiz', type: 'finder_quiz', labelAr: 'اختبار ترشيح المنتج', labelEn: 'Product Finder Quiz', visible: true },
  { id: 'sec-byob', type: 'byob_box', labelAr: 'اصنع بوكسك بنفسك', labelEn: 'Build Your Own Box', visible: true },
  { id: 'sec-outfit', type: 'outfit_builder', labelAr: 'نسّق اللوك الكامل', labelEn: 'Complete the Look', visible: true },
  { id: 'sec-giftcards', type: 'gift_cards', labelAr: 'كروت الهدايا الرقمية', labelEn: 'Digital Gift Cards', visible: true },
  { id: 'sec-story', type: 'story', labelAr: 'حكاية البراند', labelEn: 'Brand Story', visible: true },
  { id: 'sec-reviews', type: 'reviews', labelAr: 'آراء العملاء', labelEn: 'Customer Reviews', visible: true },
];

export function moveSectionOrder(
  sections: DiySectionConfig[],
  index: number,
  direction: 'up' | 'down'
): DiySectionConfig[] {
  const next = [...sections];
  const target = direction === 'up' ? index - 1 : index + 1;
  if (index < 0 || index >= next.length || target < 0 || target >= next.length) {
    return next;
  }
  const tmp = next[index];
  next[index] = next[target];
  next[target] = tmp;
  return next;
}

export function calculateInstallmentSplit(
  price: number | null,
  installments = 4
): { count: number; monthlyAmount: number } {
  const count = installments === 3 ? 3 : 4;
  if (price === null || !Number.isFinite(price) || price <= 0) {
    return { count, monthlyAmount: 0 };
  }
  return {
    count,
    monthlyAmount: Math.ceil(price / count),
  };
}

export function calculateFreeGiftProgress(
  subtotal: number,
  threshold = 1000
): { unlocked: boolean; remaining: number; percent: number } {
  const safeSub = Math.max(0, Number(subtotal) || 0);
  const safeThresh = Math.max(100, Number(threshold) || 1000);
  const remaining = Math.max(0, Math.round(safeThresh - safeSub));
  const percent = Math.min(100, Math.round((safeSub / safeThresh) * 100));
  return {
    unlocked: safeSub >= safeThresh,
    remaining,
    percent,
  };
}

export function calculateCustomBoxTotal(
  items: Array<{ price: number | null }>,
  requiredSize = 3,
  discountPercent = 20
): {
  regularTotal: number;
  finalTotal: number;
  savings: number;
  unlocked: boolean;
  remainingItems: number;
} {
  const size = Math.min(5, Math.max(2, Math.round(Number(requiredSize) || 3)));
  const pct = Math.min(50, Math.max(5, Number(discountPercent) || 20));
  const regularTotal = Math.round(
    items.reduce((s, it) => s + (typeof it.price === 'number' && it.price > 0 ? it.price : 0), 0)
  );
  const unlocked = items.length >= size;
  const savings = unlocked ? Math.round((regularTotal * pct) / 100) : 0;
  return {
    regularTotal,
    finalTotal: Math.max(0, regularTotal - savings),
    savings,
    unlocked,
    remainingItems: Math.max(0, size - items.length),
  };
}

export function recommendProductFromQuiz(
  products: Product[],
  answers: { budget: 'low' | 'mid' | 'high'; goal: 'gift' | 'daily' | 'premium' }
): Product | null {
  if (products.length === 0) return null;
  const priced = [...products].sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
  if (answers.budget === 'low') return priced[0];
  if (answers.budget === 'high' || answers.goal === 'premium') return priced[priced.length - 1];
  const midIdx = Math.floor(priced.length / 2);
  return priced[midIdx] || priced[0];
}

export function generateGiftCardCode(seed = 'GIFT'): string {
  const clean = seed.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4) || 'GIFT';
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `${clean}-${rand}`;
}

export function buildBackInStockWhatsAppUrl(
  alert: Pick<BackInStockAlert, 'customerPhone' | 'productName'>,
  storeUrl: string,
  brandName: string,
  isAr = true
): string {
  const digits = String(alert.customerPhone || '').replace(/\D/g, '');
  const intl = digits.startsWith('01') && digits.length === 11 ? `20${digits.slice(1)}` : digits;
  const msg = isAr
    ? `أهلاً بك من ${brandName}! 🎉 المنتج اللي طلبت تنبيه عليه «${alert.productName}» رجع متوفر تاني دلوقتي. تقدر تطلبه فوراً من هنا: ${storeUrl}`
    : `Hi from ${brandName}! ${alert.productName} is back in stock now. Order directly here: ${storeUrl}`;
  return `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`;
}

export interface ReorderCandidate {
  orderId: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  lastProductSummary: string;
  daysSinceOrder: number;
  whatsappUrl: string;
}

export function findReorderCandidates(
  orders: StoreOrder[],
  storeUrl: string,
  brandName: string,
  minDays = 0,
  isAr = true
): ReorderCandidate[] {
  const now = Date.now();
  const seenPhones = new Set<string>();
  const out: ReorderCandidate[] = [];

  for (const o of orders) {
    if (o.status === 'cancelled') continue;
    const phoneKey = String(o.customerPhone || '').replace(/\D/g, '').slice(-10);
    if (phoneKey.length < 8 || seenPhones.has(phoneKey)) continue;
    const createdMs = new Date(o.createdAt).getTime();
    const daysSinceOrder = Number.isFinite(createdMs)
      ? Math.max(0, Math.floor((now - createdMs) / (1000 * 60 * 60 * 24)))
      : 0;
    if (daysSinceOrder < minDays) continue;

    seenPhones.add(phoneKey);
    const summary = o.items.map((i) => i.name).slice(0, 2).join(' + ') || brandName;
    const digits = String(o.customerPhone || '').replace(/\D/g, '');
    const intl = digits.startsWith('01') && digits.length === 11 ? `20${digits.slice(1)}` : digits;
    const msg = isAr
      ? `أهلاً ${o.customerName}! وحشتنا في ${brandName} 😊 مر ${daysSinceOrder > 0 ? `${daysSinceOrder} يوم` : 'فترة'} على طلبك (${summary}). تحب نجدّدلك نفس الطلب بخصم خاص للعملاء الدائمين؟ ${storeUrl}`
      : `Hi ${o.customerName}! Ready to reorder (${summary}) from ${brandName}? Tap here to reorder fast: ${storeUrl}`;

    out.push({
      orderId: o.id,
      orderCode: o.orderCode,
      customerName: o.customerName,
      customerPhone: o.customerPhone,
      lastProductSummary: summary,
      daysSinceOrder,
      whatsappUrl: `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`,
    });
  }
  return out;
}

export function formatGiftCardValue(value: number, currency: CurrencyCode, isAr: boolean): string {
  const curr = currency === 'EGP' ? (isAr ? 'ج.م' : 'EGP') : currency;
  return `${Math.round(value).toLocaleString()} ${curr}`;
}
