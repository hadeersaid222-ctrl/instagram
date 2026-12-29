import type { Product, StoreOrder } from '../types/store';

export interface BuyerTrustEvaluation {
  phoneNormalized: string;
  score: number;
  tier: 'trusted' | 'neutral' | 'high_risk';
  totalOrders: number;
  delivered: number;
  cancelled: number;
  requireDeposit: boolean;
  messageAr: string;
  messageEn: string;
}

export interface OfferEvaluation {
  status: 'accepted' | 'counter' | 'invalid';
  finalPrice: number;
  counterPrice?: number;
  messageAr: string;
  messageEn: string;
}

export function normalizeTrustPhone(raw?: string): string {
  const digits = String(raw || '').replace(/\D/g, '');
  return digits.slice(-10);
}

/**
 * Evaluates a buyer's delivery reliability across ALL stores on the platform
 * using normalized phone matching (no personal addresses or store names leaked).
 */
export function evaluateBuyerTrustScore(
  phone: string,
  allOrders: Pick<StoreOrder, 'customerPhone' | 'status'>[]
): BuyerTrustEvaluation {
  const phoneNormalized = normalizeTrustPhone(phone);
  if (phoneNormalized.length < 8) {
    return {
      phoneNormalized,
      score: 75,
      tier: 'neutral',
      totalOrders: 0,
      delivered: 0,
      cancelled: 0,
      requireDeposit: false,
      messageAr: 'أدخل رقم موبايل صحيح لفحص سجل الاستلام.',
      messageEn: 'Enter a valid phone number to check delivery history.',
    };
  }

  const matched = allOrders.filter(
    (o) => normalizeTrustPhone(o.customerPhone) === phoneNormalized
  );
  const totalOrders = matched.length;
  const delivered = matched.filter((o) => o.status === 'delivered').length;
  const cancelled = matched.filter((o) => o.status === 'cancelled').length;

  // Baseline neutral score for new shoppers
  let score = 75;
  score += delivered * 10;
  score -= cancelled * 28;
  score = Math.max(0, Math.min(100, score));

  if (cancelled >= 2 || (totalOrders >= 2 && cancelled / totalOrders >= 0.5)) {
    return {
      phoneNormalized,
      score: Math.min(score, 44),
      tier: 'high_risk',
      totalOrders,
      delivered,
      cancelled,
      requireDeposit: true,
      messageAr:
        'الرقم لديه مرتجعات متكررة — ننصح بتفعيل عربون الشحن فقط لضمان الجدية.',
      messageEn:
        'Repeated cancellations detected — shipping deposit recommended to confirm.',
    };
  }

  if (delivered >= 2 && cancelled === 0) {
    return {
      phoneNormalized,
      score: Math.max(score, 90),
      tier: 'trusted',
      totalOrders,
      delivered,
      cancelled,
      requireDeposit: false,
      messageAr: 'مشتري موثوق — سجل استلام ممتاز بدون مرتجعات.',
      messageEn: 'Trusted buyer — clean delivery record with zero returns.',
    };
  }

  if (totalOrders === 0) {
    return {
      phoneNormalized,
      score: 75,
      tier: 'neutral',
      totalOrders: 0,
      delivered: 0,
      cancelled: 0,
      requireDeposit: false,
      messageAr: 'مشتري جديد على الشبكة — متاح الدفع عند الاستلام.',
      messageEn: 'New buyer on the network — Cash on Delivery available.',
    };
  }

  const requireDeposit = score < 50;
  return {
    phoneNormalized,
    score,
    tier: requireDeposit ? 'high_risk' : score >= 85 ? 'trusted' : 'neutral',
    totalOrders,
    delivered,
    cancelled,
    requireDeposit,
    messageAr: requireDeposit
      ? 'يفضل طلب عربون الشحن لتأكيد الطلب.'
      : 'سجل المشتري طبيعي ومتاح الدفع عند الاستلام.',
    messageEn: requireDeposit
      ? 'Shipping deposit is recommended to confirm this order.'
      : 'Normal buyer history — Cash on Delivery available.',
  };
}

/**
 * Evaluates a buyer's bargaining offer against merchant's minimum allowed percentage.
 */
export function evaluateOffer(
  listedPrice: number,
  offeredPrice: number,
  minPercent = 75
): OfferEvaluation {
  const base = Number(listedPrice);
  const offer = Number(offeredPrice);
  const safeMinPct = Math.min(98, Math.max(50, Number(minPercent) || 75));

  if (!Number.isFinite(base) || base <= 0 || !Number.isFinite(offer) || offer <= 0) {
    return {
      status: 'invalid',
      finalPrice: base > 0 ? base : 0,
      messageAr: 'من فضلك اكتب عرض سعر صحيح.',
      messageEn: 'Please enter a valid price offer.',
    };
  }

  const minAllowed = Math.ceil((base * safeMinPct) / 100);

  if (offer >= base) {
    return {
      status: 'accepted',
      finalPrice: Math.round(base),
      messageAr: 'تم قبول السعر الأساسي فوراً!',
      messageEn: 'Accepted at the listed price right away!',
    };
  }

  if (offer >= minAllowed) {
    const rounded = Math.round(offer);
    return {
      status: 'accepted',
      finalPrice: rounded,
      messageAr: `اتفقنا! تم قبول عرضك بـ ${rounded} — كمّل بياناتك فوراً.`,
      messageEn: `Deal! Your offer of ${rounded} is accepted — finish checkout now.`,
    };
  }

  // Smart counter halfway between minAllowed and listedPrice, rounded to nearest 5
  const rawCounter = Math.max(minAllowed, Math.round((minAllowed + base * 0.08) / 5) * 5);
  const counterPrice = Math.min(Math.round(base), rawCounter);

  return {
    status: 'counter',
    finalPrice: counterPrice,
    counterPrice,
    messageAr: `عرضك قليل شوية — نقدر نوافقلك على ${counterPrice} بدل ${Math.round(base)}!`,
    messageEn: `Close! We can lock it in at ${counterPrice} instead of ${Math.round(base)}.`,
  };
}

export function calculateGroupBuyPrice(
  unitPrice: number,
  discountPercent = 20
): { regularPrice: number; groupPrice: number; savings: number } {
  const regularPrice = Math.max(0, Math.round(Number(unitPrice) || 0));
  const pct = Math.min(50, Math.max(5, Number(discountPercent) || 20));
  const groupPrice = Math.max(0, Math.round(regularPrice * (1 - pct / 100)));
  return {
    regularPrice,
    groupPrice,
    savings: Math.max(0, regularPrice - groupPrice),
  };
}

export function calculateOutfitBundle(
  items: Array<{ price: number | null }>,
  discountPercent = 15
): { regularTotal: number; finalTotal: number; savings: number } {
  const regularTotal = Math.round(
    items.reduce((sum, it) => sum + (Number.isFinite(it.price) && it.price !== null ? Math.max(0, it.price) : 0), 0)
  );
  const pct = Math.min(45, Math.max(5, Number(discountPercent) || 15));
  const savings = Math.round((regularTotal * pct) / 100);
  return {
    regularTotal,
    finalTotal: Math.max(0, regularTotal - savings),
    savings,
  };
}

export function calculateAffiliateCommission(
  subtotal: number,
  commissionPercent: number
): number {
  const cleanSubtotal = Math.max(0, Number(subtotal) || 0);
  const cleanPct = Math.min(50, Math.max(0, Number(commissionPercent) || 0));
  return Math.round(cleanSubtotal * (cleanPct / 100) * 100) / 100;
}

export function formatLiveTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function findProductByLiveCode(
  products: Product[],
  rawCode: string
): { product: Product; codeNumber: number } | null {
  const digits = String(rawCode || '').replace(/[^\d]/g, '');
  if (!digits) return null;
  const idx = Number.parseInt(digits, 10) - 1;
  if (!Number.isInteger(idx) || idx < 0 || idx >= products.length) return null;
  return { product: products[idx], codeNumber: idx + 1 };
}

export function sanitizeAffiliateCode(raw?: string): string {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 24);
}
