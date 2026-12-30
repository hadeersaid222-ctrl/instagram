import type {
  CurrencyCode,
  MarketRegion,
  Product,
  SeasonalPackId,
  StoreOrder,
  TeamRole,
  TieredBundleOption,
} from '../types/store';
import { normalizePhoneForMatch } from './commerce.ts';

export interface StylePresetMeta {
  id: 'default' | 'minimal' | 'luxury_dark' | 'pastel' | 'bold_street' | 'classic';
  ar: string;
  en: string;
  surface: string;
  cardBg: string;
  text: string;
  accent: string;
  accentAlt: string;
  border: string;
  isDark: boolean;
}

export const STYLE_PRESETS: StylePresetMeta[] = [
  {
    id: 'default',
    ar: 'سويفت الأصلي',
    en: 'Swift Brand',
    surface: '#F6F7FB',
    cardBg: '#FFFFFF',
    text: '#0B1120',
    accent: '#2563EB',
    accentAlt: '#6D28D9',
    border: '#E2E8F0',
    isDark: false,
  },
  {
    id: 'minimal',
    ar: 'مينيمال هادئ',
    en: 'Minimal',
    surface: '#FAFAFA',
    cardBg: '#FFFFFF',
    text: '#111827',
    accent: '#111827',
    accentAlt: '#475569',
    border: '#E5E7EB',
    isDark: false,
  },
  {
    id: 'luxury_dark',
    ar: 'داكن فاخر',
    en: 'Luxury Dark',
    surface: '#0B1120',
    cardBg: '#111827',
    text: '#F8FAFC',
    accent: '#3B82F6',
    accentAlt: '#A78BFA',
    border: '#1E293B',
    isDark: true,
  },
  {
    id: 'pastel',
    ar: 'باستيل ناعم',
    en: 'Soft Pastel',
    surface: '#FAF5FF',
    cardBg: '#FFFFFF',
    text: '#3B0764',
    accent: '#7C3AED',
    accentAlt: '#EC4899',
    border: '#E9D5FF',
    isDark: false,
  },
  {
    id: 'bold_street',
    ar: 'ستريت جريء',
    en: 'Bold Street',
    surface: '#F1F5F9',
    cardBg: '#FFFFFF',
    text: '#020617',
    accent: '#2563EB',
    accentAlt: '#0F172A',
    border: '#94A3B8',
    isDark: false,
  },
];

export type ArabicFontChoice = 'ibm_plex' | 'cairo' | 'tajawal';

export const ARABIC_FONT_OPTIONS: Array<{ id: ArabicFontChoice; labelAr: string; labelEn: string; cssFamily: string }> = [
  { id: 'ibm_plex', labelAr: 'IBM Plex Arabic', labelEn: 'IBM Plex Arabic', cssFamily: '"IBM Plex Sans Arabic", sans-serif' },
  { id: 'cairo', labelAr: 'Cairo عصري', labelEn: 'Cairo Modern', cssFamily: '"Cairo", "IBM Plex Sans Arabic", sans-serif' },
  { id: 'tajawal', labelAr: 'Tajawal ناعم', labelEn: 'Tajawal Soft', cssFamily: '"Tajawal", "IBM Plex Sans Arabic", sans-serif' },
];

export interface SeasonalPackMeta {
  id: SeasonalPackId;
  ar: string;
  en: string;
  bannerAr: string;
  bannerEn: string;
  badgeAr: string;
  badgeEn: string;
  bgClass: string;
  accentHex: string;
  countdownHours: number;
}

export const SEASONAL_PACKS: Record<SeasonalPackId, SeasonalPackMeta> = {
  none: {
    id: 'none',
    ar: 'بدون موسم',
    en: 'Default',
    bannerAr: '',
    bannerEn: '',
    badgeAr: '',
    badgeEn: '',
    bgClass: '',
    accentHex: '#4F46E5',
    countdownHours: 0,
  },
  ramadan: {
    id: 'ramadan',
    ar: 'باقة رمضان',
    en: 'Ramadan Pack',
    bannerAr: 'عروض رمضان الكريم — خصومات خاصة وشحن سريع قبل العيد',
    bannerEn: 'Ramadan Specials — Curated bundles & express delivery',
    badgeAr: 'عرض رمضان',
    badgeEn: 'Ramadan',
    bgClass: 'from-[#1E1B4B] via-[#312E81] to-[#6D28D9]',
    accentHex: '#F59E0B',
    countdownHours: 72,
  },
  black_friday: {
    id: 'black_friday',
    ar: 'بلاك فرايدي',
    en: 'Black Friday',
    bannerAr: 'أقوى تخفيضات البلاك فرايدي — خصم حتى 40% لفترة محدودة',
    bannerEn: 'Black Friday Event — Up to 40% off for a limited time',
    badgeAr: 'بلاك فرايدي',
    badgeEn: 'Black Friday',
    bgClass: 'from-[#070B14] via-[#111827] to-[#2563EB]',
    accentHex: '#2563EB',
    countdownHours: 24,
  },
  mothers_day: {
    id: 'mothers_day',
    ar: 'عيد الأم والهدايا',
    en: "Mother's Day",
    bannerAr: 'هدايا عيد الأم بتغليف فاخر وكارت إهداء مجاني على كل طلب',
    bannerEn: "Mother's Day Gifting — Free gift wrap & card note included",
    badgeAr: 'هدية مميزة',
    badgeEn: 'Gift Edit',
    bgClass: 'from-[#4C1D95] via-[#6D28D9] to-[#BE185D]',
    accentHex: '#EC4899',
    countdownHours: 48,
  },
  summer_sale: {
    id: 'summer_sale',
    ar: 'عروض الصيف',
    en: 'Summer Sale',
    bannerAr: 'خصومات الصيف بدأت — شحن مجاني على باقات القطعتين وأكتر',
    bannerEn: 'Summer Sale Live — Free shipping on 2+ item bundles',
    badgeAr: 'تخفيض صيفي',
    badgeEn: 'Summer',
    bgClass: 'from-[#1D4ED8] via-[#2563EB] to-[#0891B2]',
    accentHex: '#0EA5E9',
    countdownHours: 36,
  },
};

export const DEFAULT_TIERED_BUNDLES: TieredBundleOption[] = [
  { qty: 1, discountPercent: 0, labelAr: 'قطعة واحدة', labelEn: '1 Piece' },
  { qty: 2, discountPercent: 10, labelAr: 'قطعتين (وفّر 10%)', labelEn: '2 Pieces (Save 10%)', freeShipping: true },
  { qty: 3, discountPercent: 18, labelAr: '3 قطع (وفّر 18% + شحن مجاني)', labelEn: '3 Pieces (Save 18% + Free Ship)', freeShipping: true },
];

export function calculateTieredBundlePrice(
  unitPrice: number,
  bundle: TieredBundleOption
): {
  regularTotal: number;
  finalTotal: number;
  savings: number;
  effectiveUnitPrice: number;
} {
  const safePrice = Math.max(0, Number(unitPrice) || 0);
  const safeQty = Math.max(1, Math.round(Number(bundle.qty) || 1));
  const safeDiscount = Math.min(60, Math.max(0, Number(bundle.discountPercent) || 0));
  const regularTotal = Math.round(safePrice * safeQty);
  const finalTotal = Math.max(0, Math.round(regularTotal * (1 - safeDiscount / 100)));
  const savings = Math.max(0, regularTotal - finalTotal);
  const effectiveUnitPrice = Math.round((finalTotal / safeQty) * 100) / 100;
  return { regularTotal, finalTotal, savings, effectiveUnitPrice };
}

export function calculateLoyaltyBalance(
  orders: StoreOrder[],
  customerPhone: string,
  pointsPer100Egp = 10,
  pointValueEgp = 1
): {
  deliveredOrders: number;
  pointsEarned: number;
  creditValue: number;
} {
  const key = normalizePhoneForMatch(customerPhone);
  if (!key) return { deliveredOrders: 0, pointsEarned: 0, creditValue: 0 };
  const eligible = orders.filter(
    (o) => normalizePhoneForMatch(o.customerPhone) === key && o.status !== 'cancelled'
  );
  const spent = eligible.reduce((sum, o) => sum + o.total, 0);
  const safeRate = Math.max(1, Number(pointsPer100Egp) || 10);
  const safeVal = Math.max(0.1, Number(pointValueEgp) || 1);
  const pointsEarned = Math.floor((spent / 100) * safeRate);
  const creditValue = Math.round(pointsEarned * safeVal);
  return { deliveredOrders: eligible.length, pointsEarned, creditValue };
}

export function getStockBadge(
  product: Pick<Product, 'availability' | 'stockQty'>,
  isAr: boolean
): { show: boolean; text: string; tone: 'amber' | 'rose' | 'indigo' } {
  if (product.availability === 'preorder') {
    return { show: true, text: isAr ? 'حجز مسبق متاح' : 'Pre-order open', tone: 'indigo' };
  }
  if (product.availability === 'out_of_stock' || product.stockQty === 0) {
    return { show: true, text: isAr ? 'نفدت الكمية' : 'Out of stock', tone: 'rose' };
  }
  if (typeof product.stockQty === 'number' && product.stockQty > 0 && product.stockQty <= 5) {
    return {
      show: true,
      text: isAr ? `باقي ${product.stockQty} قطع فقط` : `Only ${product.stockQty} left`,
      tone: 'amber',
    };
  }
  if (product.availability === 'low_stock') {
    return { show: true, text: isAr ? 'كمية محدودة جداً' : 'Low stock', tone: 'amber' };
  }
  return { show: false, text: '', tone: 'indigo' };
}

export interface MarketMeta {
  id: MarketRegion;
  ar: string;
  en: string;
  flag: string;
  currency: CurrencyCode;
  rateFromEgp: number;
  paymentsAr: string[];
  paymentsEn: string[];
}

export const MARKET_REGIONS: Record<MarketRegion, MarketMeta> = {
  EG: {
    id: 'EG',
    ar: 'مصر',
    en: 'Egypt',
    flag: '🇪🇬',
    currency: 'EGP',
    rateFromEgp: 1,
    paymentsAr: ['الدفع عند الاستلام', 'إنستاباي', 'فودافون كاش', 'فوري / Paymob'],
    paymentsEn: ['Cash on Delivery', 'InstaPay', 'Vodafone Cash', 'Paymob / Fawry'],
  },
  SA: {
    id: 'SA',
    ar: 'السعودية',
    en: 'Saudi Arabia',
    flag: '🇸🇦',
    currency: 'SAR',
    rateFromEgp: 0.075,
    paymentsAr: ['مدى', 'تابي / تمارا (تقسيط)', 'Apple Pay', 'الدفع عند الاستلام'],
    paymentsEn: ['Mada', 'Tabby / Tamara', 'Apple Pay', 'Cash on Delivery'],
  },
  AE: {
    id: 'AE',
    ar: 'الإمارات',
    en: 'UAE',
    flag: '🇦🇪',
    currency: 'AED',
    rateFromEgp: 0.073,
    paymentsAr: ['بطاقة ائتمان', 'تابي / تمارا', 'Apple Pay', 'الدفع عند الاستلام'],
    paymentsEn: ['Credit Card', 'Tabby / Tamara', 'Apple Pay', 'Cash on Delivery'],
  },
};

export function convertPriceForMarket(
  amount: number | null,
  sourceCurrency: CurrencyCode,
  targetMarket: MarketRegion
): { amount: number | null; currency: CurrencyCode } {
  const meta = MARKET_REGIONS[targetMarket];
  if (amount === null || !Number.isFinite(amount)) {
    return { amount: null, currency: meta.currency };
  }
  if (sourceCurrency === meta.currency) {
    return { amount, currency: meta.currency };
  }
  // Approximate display conversion using EGP pivot for clean multi-country previewing
  const toEgpFactor: Record<CurrencyCode, number> = {
    EGP: 1,
    USD: 50,
    EUR: 54,
    SAR: 13.3,
    AED: 13.6,
  };
  const inEgp = amount * (toEgpFactor[sourceCurrency] || 1);
  const converted = Math.max(1, Math.round(inEgp * meta.rateFromEgp));
  return { amount: converted, currency: meta.currency };
}

export const TEAM_ROLE_META: Record<
  TeamRole,
  { ar: string; en: string; permsAr: string; permsEn: string; colorClass: string }
> = {
  owner: {
    ar: 'مالك المتجر',
    en: 'Owner',
    permsAr: 'صلاحية كاملة شاملة الأرباح والدفع',
    permsEn: 'Full access including profit & payouts',
    colorClass: 'bg-[#EEF2FF] text-[#4F46E5] border-[#C7D2FE]',
  },
  orders_agent: {
    ar: 'مسؤول أوردرات',
    en: 'Orders Agent',
    permsAr: 'إدارة وتأكيد الطلبات فقط (بدون صافي الربح)',
    permsEn: 'Orders & shipping only (no profit data)',
    colorClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  catalog_manager: {
    ar: 'مدير منتجات ومخزون',
    en: 'Catalog Manager',
    permsAr: 'إضافة وتعديل المنتجات والصور والمخزون',
    permsEn: 'Products, pricing & inventory only',
    colorClass: 'bg-violet-50 text-violet-700 border-violet-200',
  },
};
