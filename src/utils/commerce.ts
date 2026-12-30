import type {
  CouponCode,
  CurrencyCode,
  EgyptShippingZone,
  OrderPaymentMethod,
  OrderStatus,
  Product,
  StoreCommerceConfig,
  StoreOrder,
  StoreProject,
} from '../types/store';
import { normalizeWhatsAppDigits } from './outreach.ts';

export interface GovernorateOption {
  id: string;
  ar: string;
  en: string;
  zone: EgyptShippingZone;
}

export const EGYPT_GOVERNORATES: GovernorateOption[] = [
  { id: 'cairo', ar: 'القاهرة', en: 'Cairo', zone: 'cairo_giza' },
  { id: 'giza', ar: 'الجيزة', en: 'Giza', zone: 'cairo_giza' },
  { id: 'qalyubia', ar: 'القليوبية', en: 'Qalyubia', zone: 'cairo_giza' },
  { id: 'alexandria', ar: 'الإسكندرية', en: 'Alexandria', zone: 'alexandria' },
  { id: 'dakahlia', ar: 'الدقهلية (المنصورة)', en: 'Dakahlia', zone: 'delta_canal' },
  { id: 'gharbia', ar: 'الغربية (طنطا)', en: 'Gharbia', zone: 'delta_canal' },
  { id: 'sharqia', ar: 'الشرقية (الزقازيق)', en: 'Sharqia', zone: 'delta_canal' },
  { id: 'menoufia', ar: 'المنوفية', en: 'Menoufia', zone: 'delta_canal' },
  { id: 'beheira', ar: 'البحيرة', en: 'Beheira', zone: 'delta_canal' },
  { id: 'kafr-el-sheikh', ar: 'كفر الشيخ', en: 'Kafr El Sheikh', zone: 'delta_canal' },
  { id: 'damietta', ar: 'دمياط', en: 'Damietta', zone: 'delta_canal' },
  { id: 'ismailia', ar: 'الإسماعيلية', en: 'Ismailia', zone: 'delta_canal' },
  { id: 'port-said', ar: 'بورسعيد', en: 'Port Said', zone: 'delta_canal' },
  { id: 'suez', ar: 'السويس', en: 'Suez', zone: 'delta_canal' },
  { id: 'fayoum', ar: 'الفيوم', en: 'Fayoum', zone: 'upper_sinai' },
  { id: 'beni-suef', ar: 'بني سويف', en: 'Beni Suef', zone: 'upper_sinai' },
  { id: 'minya', ar: 'المنيا', en: 'Minya', zone: 'upper_sinai' },
  { id: 'asyut', ar: 'أسيوط', en: 'Asyut', zone: 'upper_sinai' },
  { id: 'sohag', ar: 'سوهاج', en: 'Sohag', zone: 'upper_sinai' },
  { id: 'qena', ar: 'قنا', en: 'Qena', zone: 'upper_sinai' },
  { id: 'luxor', ar: 'الأقصر', en: 'Luxor', zone: 'upper_sinai' },
  { id: 'aswan', ar: 'أسوان', en: 'Aswan', zone: 'upper_sinai' },
  { id: 'red-sea', ar: 'البحر الأحمر (الغردقة)', en: 'Red Sea', zone: 'upper_sinai' },
  { id: 'south-sinai', ar: 'جنوب سيناء (شرم الشيخ)', en: 'South Sinai', zone: 'upper_sinai' },
  { id: 'north-sinai', ar: 'شمال سيناء', en: 'North Sinai', zone: 'upper_sinai' },
  { id: 'matrouh', ar: 'مطروح', en: 'Matrouh', zone: 'upper_sinai' },
  { id: 'new-valley', ar: 'الوادي الجديد', en: 'New Valley', zone: 'upper_sinai' },
];

export const SHIPPING_ZONE_META: Record<EgyptShippingZone, { ar: string; en: string }> = {
  cairo_giza: { ar: 'القاهرة الكبرى والجيزة', en: 'Greater Cairo & Giza' },
  alexandria: { ar: 'الإسكندرية', en: 'Alexandria' },
  delta_canal: { ar: 'الدلتا ومدن القناة', en: 'Delta & Canal Cities' },
  upper_sinai: { ar: 'الصعيد وسيناء والبحر الأحمر', en: 'Upper Egypt, Sinai & Red Sea' },
};

export const ORDER_STATUS_META: Record<OrderStatus, { ar: string; en: string; colorClass: string }> = {
  new: { ar: 'طلب جديد', en: 'New', colorClass: 'bg-blue-50 text-blue-700 border-blue-200' },
  confirmed: { ar: 'تم التأكيد', en: 'Confirmed', colorClass: 'bg-violet-50 text-violet-700 border-violet-200' },
  shipped: { ar: 'جاري الشحن', en: 'Shipped', colorClass: 'bg-amber-50 text-amber-800 border-amber-200' },
  delivered: { ar: 'تم التسليم', en: 'Delivered', colorClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  cancelled: { ar: 'ملغي', en: 'Cancelled', colorClass: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export const PAYMENT_METHOD_LABELS: Record<OrderPaymentMethod, { ar: string; en: string }> = {
  cod: { ar: 'الدفع عند الاستلام', en: 'Cash on Delivery' },
  partial_cod: { ar: 'عربون الشحن فقط', en: 'Shipping Deposit' },
  instapay: { ar: 'إنستاباي', en: 'InstaPay' },
  vodafone_cash: { ar: 'فودافون كاش', en: 'Vodafone Cash' },
};

export const DEFAULT_COMMERCE_CONFIG: StoreCommerceConfig = {
  shippingRates: {
    cairo_giza: 50,
    alexandria: 65,
    delta_canal: 75,
    upper_sinai: 95,
  },
  freeShippingThreshold: 1500,
  coupons: [
    {
      code: 'WELCOME10',
      type: 'percent',
      value: 10,
      active: true,
      minOrder: 250,
    },
  ],
  metaPixelId: '',
  tiktokPixelId: '',
  removeBranding: false,
  customDomain: '',
  referralCode: '',
  referralCount: 0,
};

export function getEffectiveCommerceConfig(project?: Partial<StoreProject> | null): StoreCommerceConfig {
  const c = project?.commerce;
  return {
    shippingRates: {
      cairo_giza: Number.isFinite(c?.shippingRates?.cairo_giza)
        ? Math.max(0, Number(c!.shippingRates.cairo_giza))
        : DEFAULT_COMMERCE_CONFIG.shippingRates.cairo_giza,
      alexandria: Number.isFinite(c?.shippingRates?.alexandria)
        ? Math.max(0, Number(c!.shippingRates.alexandria))
        : DEFAULT_COMMERCE_CONFIG.shippingRates.alexandria,
      delta_canal: Number.isFinite(c?.shippingRates?.delta_canal)
        ? Math.max(0, Number(c!.shippingRates.delta_canal))
        : DEFAULT_COMMERCE_CONFIG.shippingRates.delta_canal,
      upper_sinai: Number.isFinite(c?.shippingRates?.upper_sinai)
        ? Math.max(0, Number(c!.shippingRates.upper_sinai))
        : DEFAULT_COMMERCE_CONFIG.shippingRates.upper_sinai,
    },
    freeShippingThreshold: Number.isFinite(c?.freeShippingThreshold)
      ? Math.max(0, Number(c!.freeShippingThreshold))
      : DEFAULT_COMMERCE_CONFIG.freeShippingThreshold,
    coupons: Array.isArray(c?.coupons) ? c!.coupons : DEFAULT_COMMERCE_CONFIG.coupons,
    metaPixelId: sanitizePixelId(c?.metaPixelId),
    tiktokPixelId: sanitizePixelId(c?.tiktokPixelId),
    ga4MeasurementId: typeof c?.ga4MeasurementId === 'string' ? c.ga4MeasurementId.trim() : '',
    removeBranding: Boolean(c?.removeBranding),
    customDomain: (c?.customDomain || '').trim(),
    referralCode: (c?.referralCode || '').trim() || makeReferralCode(project?.preview?.slug || project?.analysis?.brandName || 'STORE'),
    referralCount: Number.isFinite(c?.referralCount) ? Math.max(0, Number(c!.referralCount)) : 0,
    verticalMode: c?.verticalMode,
    partialCodEnabled: c?.partialCodEnabled !== false,
    upsellEnabled: c?.upsellEnabled !== false,
    upsellDiscountPercent: Number.isFinite(c?.upsellDiscountPercent)
      ? Math.min(50, Math.max(5, Number(c!.upsellDiscountPercent)))
      : 15,
    giftWrapEnabled: Boolean(c?.giftWrapEnabled),
    abandonedRecoveryMessage: typeof c?.abandonedRecoveryMessage === 'string' ? c.abandonedRecoveryMessage : '',
    commentRules: Array.isArray(c?.commentRules) ? c!.commentRules : [],
    socialSyncDrafts: Array.isArray(c?.socialSyncDrafts) ? c!.socialSyncDrafts : [],
    adSpend: Number.isFinite(c?.adSpend) ? Math.max(0, Number(c!.adSpend)) : 0,
    returnCostPerOrder: Number.isFinite(c?.returnCostPerOrder) ? Math.max(0, Number(c!.returnCostPerOrder)) : 65,
    whiteLabelEnabled: Boolean(c?.whiteLabelEnabled),
    whiteLabelBrandName: typeof c?.whiteLabelBrandName === 'string' ? c.whiteLabelBrandName : '',
    seasonalPack: c?.seasonalPack || 'none',
    bundlesEnabled: c?.bundlesEnabled !== false,
    tieredBundles: Array.isArray(c?.tieredBundles) && c!.tieredBundles.length > 0 ? c!.tieredBundles : undefined,
    loyaltyEnabled: c?.loyaltyEnabled !== false,
    pointsPer100Egp: Number.isFinite(c?.pointsPer100Egp) ? Math.max(1, Number(c!.pointsPer100Egp)) : 10,
    pointValueEgp: Number.isFinite(c?.pointValueEgp) ? Math.max(0.1, Number(c!.pointValueEgp)) : 1,
    reviews: Array.isArray(c?.reviews) ? c!.reviews : [],
    socialProofToastEnabled: c?.socialProofToastEnabled !== false,
    enabledMarkets: Array.isArray(c?.enabledMarkets) && c!.enabledMarkets.length > 0 ? c!.enabledMarkets : ['EG', 'SA', 'AE'],
    pwaEnabled: c?.pwaEnabled !== false,
    pushCampaigns: Array.isArray(c?.pushCampaigns) ? c!.pushCampaigns : [],
    teamMembers: Array.isArray(c?.teamMembers) ? c!.teamMembers : [],
    liveModeEnabled: c?.liveModeEnabled !== false,
    groupBuyEnabled: c?.groupBuyEnabled !== false,
    groupBuyDiscountPercent: Number.isFinite(c?.groupBuyDiscountPercent)
      ? Math.min(50, Math.max(5, Number(c!.groupBuyDiscountPercent)))
      : 20,
    outfitBuilderEnabled: c?.outfitBuilderEnabled !== false,
    outfitDiscountPercent: Number.isFinite(c?.outfitDiscountPercent)
      ? Math.min(45, Math.max(5, Number(c!.outfitDiscountPercent)))
      : 15,
    makeOfferEnabled: c?.makeOfferEnabled !== false,
    makeOfferMinPercent: Number.isFinite(c?.makeOfferMinPercent)
      ? Math.min(98, Math.max(50, Number(c!.makeOfferMinPercent)))
      : 75,
    voiceCheckoutEnabled: c?.voiceCheckoutEnabled !== false,
    buyerTrustShieldEnabled: c?.buyerTrustShieldEnabled !== false,
    affiliates: Array.isArray(c?.affiliates) ? c!.affiliates : [],
    diySections: Array.isArray(c?.diySections) && c!.diySections.length > 0 ? c!.diySections : undefined,
    diyFontFamily: c?.diyFontFamily || 'IBM Plex Sans Arabic',
    diyHeaderStyle: c?.diyHeaderStyle || 'light',
    bnplEnabled: c?.bnplEnabled !== false,
    bnplInstallments: c?.bnplInstallments === 3 ? 3 : 4,
    scratchCardEnabled: c?.scratchCardEnabled !== false,
    scratchCardDiscountPercent: Number.isFinite(c?.scratchCardDiscountPercent)
      ? Math.min(40, Math.max(5, Number(c!.scratchCardDiscountPercent)))
      : 15,
    freeGiftEnabled: c?.freeGiftEnabled !== false,
    freeGiftThreshold: Number.isFinite(c?.freeGiftThreshold)
      ? Math.max(100, Number(c!.freeGiftThreshold))
      : 1200,
    freeGiftLabel: typeof c?.freeGiftLabel === 'string' && c.freeGiftLabel.trim()
      ? c.freeGiftLabel.trim()
      : 'عيّنة فاخرة هدية مجانية',
    byobEnabled: c?.byobEnabled !== false,
    byobSize: Number.isFinite(c?.byobSize) ? Math.min(5, Math.max(2, Number(c!.byobSize))) : 3,
    byobDiscountPercent: Number.isFinite(c?.byobDiscountPercent)
      ? Math.min(50, Math.max(5, Number(c!.byobDiscountPercent)))
      : 20,
    finderQuizEnabled: c?.finderQuizEnabled !== false,
    giftCardsEnabled: c?.giftCardsEnabled !== false,
    giftCards: Array.isArray(c?.giftCards) ? c!.giftCards : [],
    backInStockEnabled: c?.backInStockEnabled !== false,
    backInStockAlerts: Array.isArray(c?.backInStockAlerts) ? c!.backInStockAlerts : [],
    reorderDays: Number.isFinite(c?.reorderDays) ? Math.max(0, Math.round(Number(c!.reorderDays))) : 0,
    stylePresetId: c?.stylePresetId || 'swift',
    cardRadius: c?.cardRadius || '16px',
    beforeAfterEnabled: c?.beforeAfterEnabled !== false,
    beforeImage: typeof c?.beforeImage === 'string' ? c.beforeImage : '',
    afterImage: typeof c?.afterImage === 'string' ? c.afterImage : '',
    beforeLabelAr: typeof c?.beforeLabelAr === 'string' && c.beforeLabelAr.trim() ? c.beforeLabelAr.trim() : 'قبل الاستخدام',
    afterLabelAr: typeof c?.afterLabelAr === 'string' && c.afterLabelAr.trim() ? c.afterLabelAr.trim() : 'بعد النتيجة',
    sizeFinderEnabled: c?.sizeFinderEnabled !== false,
    wishlistCompareEnabled: c?.wishlistCompareEnabled !== false,
    flashDropEnabled: Boolean(c?.flashDropEnabled),
    flashDropTitle: typeof c?.flashDropTitle === 'string' && c.flashDropTitle.trim() ? c.flashDropTitle.trim() : 'عرض الساعات الذهبية',
    flashDropDiscountPercent: Number.isFinite(c?.flashDropDiscountPercent)
      ? Math.min(60, Math.max(5, Number(c!.flashDropDiscountPercent)))
      : 20,
    flashDropEndsAt: typeof c?.flashDropEndsAt === 'string' ? c.flashDropEndsAt : null,
    returnPolicyDays: Number.isFinite(c?.returnPolicyDays) ? Math.min(60, Math.max(1, Number(c!.returnPolicyDays))) : 14,
    bookingEnabled: c?.bookingEnabled !== false,
    enabledAddons: Array.isArray(c?.enabledAddons)
      ? c!.enabledAddons.filter((id): id is string => typeof id === 'string')
      : [],
    addonsConfig:
      c?.addonsConfig && typeof c.addonsConfig === 'object' && !Array.isArray(c.addonsConfig)
        ? c.addonsConfig
        : {},
  };
}

export function sanitizePixelId(raw?: string): string {
  const digits = String(raw || '').replace(/[^\d]/g, '');
  if (digits.length < 5 || digits.length > 22) return '';
  return digits;
}

export function makeReferralCode(seed: string): string {
  const base = seed
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 6) || 'SWIFT';
  return `${base}-REF`;
}

export function resolveShippingZone(governorate: string): EgyptShippingZone {
  const normalized = governorate.trim().toLowerCase();
  const match = EGYPT_GOVERNORATES.find(
    (g) =>
      g.id === normalized ||
      g.ar.toLowerCase() === normalized ||
      g.en.toLowerCase() === normalized ||
      g.ar.toLowerCase().includes(normalized) ||
      g.en.toLowerCase().includes(normalized)
  );
  return match?.zone || 'cairo_giza';
}

export function getShippingFee(
  config: StoreCommerceConfig,
  zone: EgyptShippingZone,
  subtotal: number
): number {
  if (subtotal <= 0) return 0;
  if (config.freeShippingThreshold > 0 && subtotal >= config.freeShippingThreshold) {
    return 0;
  }
  return Math.max(0, Number(config.shippingRates[zone] ?? 0));
}

export function validateCoupon(
  config: StoreCommerceConfig,
  rawCode: string,
  subtotal: number
): { valid: boolean; discount: number; coupon?: CouponCode; reason?: 'empty' | 'not_found' | 'inactive' | 'min_order' } {
  const code = rawCode.trim().toUpperCase();
  if (!code) return { valid: false, discount: 0, reason: 'empty' };
  const found = (config.coupons || []).find((c) => c.code.trim().toUpperCase() === code);
  if (!found) return { valid: false, discount: 0, reason: 'not_found' };
  if (!found.active) return { valid: false, discount: 0, reason: 'inactive' };
  if (found.minOrder && subtotal < found.minOrder) {
    return { valid: false, discount: 0, coupon: found, reason: 'min_order' };
  }
  const rawDiscount =
    found.type === 'percent'
      ? (subtotal * Math.min(90, Math.max(0, found.value))) / 100
      : Math.max(0, found.value);
  const discount = Math.min(subtotal, Math.round(rawDiscount * 100) / 100);
  return { valid: true, discount, coupon: found };
}

export function calculateOrderTotals(input: {
  config: StoreCommerceConfig;
  zone: EgyptShippingZone;
  subtotal: number;
  couponCode?: string;
}): {
  subtotal: number;
  shippingFee: number;
  discountAmount: number;
  appliedCoupon?: string;
  total: number;
} {
  const subtotal = Math.max(0, Math.round(input.subtotal * 100) / 100);
  const couponCheck = input.couponCode
    ? validateCoupon(input.config, input.couponCode, subtotal)
    : { valid: false, discount: 0 as number, coupon: undefined };
  const discountAmount = couponCheck.valid ? couponCheck.discount : 0;
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const shippingFee = getShippingFee(input.config, input.zone, afterDiscount);
  const total = Math.round((afterDiscount + shippingFee) * 100) / 100;
  return {
    subtotal,
    shippingFee,
    discountAmount,
    appliedCoupon: couponCheck.valid ? couponCheck.coupon?.code : undefined,
    total,
  };
}

export function buildWhatsAppOrderMessage(
  order: StoreOrder,
  brandName: string,
  isAr: boolean
): string {
  const currLabel = isAr ? (order.currency === 'EGP' ? 'ج.م' : order.currency) : order.currency;
  const itemLines = order.items
    .map(
      (it) =>
        `• ${it.name}${it.variant ? ` (${it.variant})` : ''} × ${it.qty} = ${it.unitPrice * it.qty} ${currLabel}`
    )
    .join('\n');
  const payment = PAYMENT_METHOD_LABELS[order.paymentMethod][isAr ? 'ar' : 'en'];

  if (isAr) {
    return [
      `أهلاً ${brandName}، طلبي رقم #${order.orderCode}`,
      ``,
      itemLines,
      ``,
      `الاسم: ${order.customerName}`,
      `الموبايل: ${order.customerPhone}`,
      `المحافظة: ${order.governorate}`,
      `العنوان: ${order.address}`,
      `الدفع: ${payment}`,
      order.couponCode ? `كود الخصم: ${order.couponCode} (-${order.discountAmount} ${currLabel})` : '',
      `الشحن: ${order.shippingFee === 0 ? 'مجاني' : `${order.shippingFee} ${currLabel}`}`,
      `الإجمالي: ${order.total} ${currLabel}`,
      order.notes ? `ملاحظات: ${order.notes}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }

  return [
    `Hello ${brandName}, order #${order.orderCode}`,
    ``,
    itemLines,
    ``,
    `Name: ${order.customerName}`,
    `Phone: ${order.customerPhone}`,
    `Governorate: ${order.governorate}`,
    `Address: ${order.address}`,
    `Payment: ${payment}`,
    order.couponCode ? `Coupon: ${order.couponCode} (-${order.discountAmount} ${currLabel})` : '',
    `Shipping: ${order.shippingFee === 0 ? 'Free' : `${order.shippingFee} ${currLabel}`}`,
    `Total: ${order.total} ${currLabel}`,
    order.notes ? `Notes: ${order.notes}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildWhatsAppOrderUrl(
  merchantPhone: string | undefined,
  order: StoreOrder,
  brandName: string,
  isAr: boolean
): string {
  const digits = normalizeWhatsAppDigits(merchantPhone);
  if (!digits) return '';
  return `https://wa.me/${digits}?text=${encodeURIComponent(buildWhatsAppOrderMessage(order, brandName, isAr))}`;
}

export function normalizePhoneForMatch(raw?: string): string {
  const digits = normalizeWhatsAppDigits(raw);
  return digits.slice(-10);
}

// Parse a simple CSV line respecting quoted commas
function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseProductsCsv(
  csvText: string,
  defaultCurrency: CurrencyCode = 'EGP',
  fallbackImage = ''
): { products: Omit<Product, 'id'>[]; errors: string[] } {
  const lines = csvText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { products: [], errors: ['CSV is empty'] };
  }

  const firstCells = splitCsvLine(lines[0]).map((c) => c.toLowerCase());
  const looksLikeHeader = firstCells.some((c) =>
    /^(name|title|product|الاسم|اسم المنتج|price|السعر|category|القسم)/.test(c)
  );
  const startIdx = looksLikeHeader ? 1 : 0;

  const products: Omit<Product, 'id'>[] = [];
  const errors: string[] = [];

  for (let i = startIdx; i < lines.length; i += 1) {
    const cells = splitCsvLine(lines[i]);
    const name = (cells[0] || '').trim().slice(0, 140);
    if (!name) {
      errors.push(`Row ${i + 1}: missing product name`);
      continue;
    }
    const rawPrice = (cells[1] || '').replace(/[^\d.]/g, '');
    const price = rawPrice === '' ? null : Number(rawPrice);
    if (price !== null && (Number.isNaN(price) || price < 0)) {
      errors.push(`Row ${i + 1}: invalid price`);
      continue;
    }
    const category = (cells[2] || 'General').trim().slice(0, 80);
    const variations = (cells[3] || '')
      .split(/[|/؛;]/)
      .map((v) => v.trim())
      .filter(Boolean)
      .slice(0, 10);
    const description = (cells[4] || '').trim().slice(0, 900);
    const rawImg = (cells[5] || '').trim();
    const images = rawImg && /^https?:\/\//i.test(rawImg)
      ? [rawImg]
      : fallbackImage
        ? [fallbackImage]
        : [];

    products.push({
      name,
      description,
      price,
      currency: defaultCurrency,
      category,
      sku: `CSV-${i + 100}`,
      availability: 'in_stock',
      images,
      variations,
    });
  }

  return { products: products.slice(0, 50), errors };
}

export interface StoreAddonMeta {
  id: string;
  arTitle: string;
  enTitle: string;
  arDesc: string;
  enDesc: string;
  egpPrice: number;
  usdPrice: number;
  billing: 'one_time' | 'yearly' | 'monthly';
}

export const STORE_ADDONS: StoreAddonMeta[] = [
  {
    id: 'custom_domain',
    arTitle: 'دومين خاص (.com) وربطه',
    enTitle: 'Custom .com domain setup',
    arDesc: 'اسم رسمي لمتجرك بدل السب دومين مع شهادة SSL.',
    enDesc: 'Official .com address with automatic SSL.',
    egpPrice: 650,
    usdPrice: 15,
    billing: 'yearly',
  },
  {
    id: 'remove_branding',
    arTitle: 'إزالة شعار Swift Mynd من الفوتر',
    enTitle: 'Remove Swift Mynd footer badge',
    arDesc: 'يظهر المتجر باسم براندك فقط بدون أي إشارة للمنصة.',
    enDesc: 'White-label storefront with your brand only.',
    egpPrice: 350,
    usdPrice: 8,
    billing: 'one_time',
  },
  {
    id: 'paymob_fawry',
    arTitle: 'تفعيل بوابة دفع Paymob / فوري',
    enTitle: 'Paymob / Fawry payment gateway',
    arDesc: 'استقبال دفع بالكارت وميزة وفوري أونلاين داخل المتجر.',
    enDesc: 'Accept Visa, Mastercard, Meeza & Fawry online.',
    egpPrice: 1200,
    usdPrice: 25,
    billing: 'one_time',
  },
  {
    id: 'bosta_shipping',
    arTitle: 'ربط شركة الشحن (بوسطة / أرامكس)',
    enTitle: 'Bosta / Aramex shipping sync',
    arDesc: 'إصدار بوالص الشحن وتتبع الشحنات تلقائياً من لوحة المتجر.',
    enDesc: 'Auto-create waybills and sync delivery updates.',
    egpPrice: 1000,
    usdPrice: 20,
    billing: 'one_time',
  },
  {
    id: 'ads_pixel_setup',
    arTitle: 'تجهيز Meta & TikTok Pixel والإعلانات',
    enTitle: 'Meta & TikTok Pixel ad tracking',
    arDesc: 'ربط أحداث الشراء (Purchase) لقياس نتائج حملاتك بدقة.',
    enDesc: 'Verify Purchase events for better ad ROAS.',
    egpPrice: 500,
    usdPrice: 12,
    billing: 'one_time',
  },
];

export function calcAddonsTotal(selectedIds: string[], currency: CurrencyCode): number {
  const isEgp = currency === 'EGP';
  return STORE_ADDONS.filter((a) => selectedIds.includes(a.id)).reduce(
    (sum, a) => sum + (isEgp ? a.egpPrice : a.usdPrice),
    0
  );
}
