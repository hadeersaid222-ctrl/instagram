import type { DesignHeaderStyle, Product, StoreProject } from '../types/store';

export interface StylePreset {
  id: 'minimal' | 'swift' | 'luxury_dark' | 'soft_pastel' | 'bold_street';
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  primary: string;
  accent: string;
  surface: string;
  fontFamily: 'IBM Plex Sans Arabic' | 'Cairo' | 'Tajawal';
  headerStyle: DesignHeaderStyle;
  cardRadius: '8px' | '16px' | '24px';
}

export const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'minimal',
    nameAr: 'كلاسيك هادئ',
    nameEn: 'Calm Minimal',
    descAr: 'ألوان ترابية راقية وخط متزن',
    descEn: 'Warm neutral tones & balanced type',
    primary: '#1E293B',
    accent: '#9A7B56',
    surface: '#FAFAF8',
    fontFamily: 'IBM Plex Sans Arabic',
    headerStyle: 'light',
    cardRadius: '8px',
  },
  {
    id: 'swift',
    nameAr: 'سويفت عصري',
    nameEn: 'Swift Modern',
    descAr: 'أزرق ملكي وبنفسجي بطاقة عالية',
    descEn: 'Royal blue & violet energy',
    primary: '#2563EB',
    accent: '#6D28D9',
    surface: '#F6F7FB',
    fontFamily: 'IBM Plex Sans Arabic',
    headerStyle: 'light',
    cardRadius: '16px',
  },
  {
    id: 'luxury_dark',
    nameAr: 'داكن فاخر',
    nameEn: 'Luxury Dark',
    descAr: 'أسود ليلي مع لمسات ذهبية فخمة',
    descEn: 'Midnight dark header & gold accents',
    primary: '#0B1120',
    accent: '#B45309',
    surface: '#F8F7F4',
    fontFamily: 'Cairo',
    headerStyle: 'dark',
    cardRadius: '8px',
  },
  {
    id: 'soft_pastel',
    nameAr: 'باستيل ناعم',
    nameEn: 'Soft Pastel',
    descAr: 'مثالي للعناية والهدايا والأطفال',
    descEn: 'Great for beauty, gifts & kids',
    primary: '#BE185D',
    accent: '#7C3AED',
    surface: '#FFF7FA',
    fontFamily: 'Tajawal',
    headerStyle: 'tinted',
    cardRadius: '24px',
  },
  {
    id: 'bold_street',
    nameAr: 'ستريت جريء',
    nameEn: 'Bold Streetwear',
    descAr: 'تباين حاد وخط عربي عصري',
    descEn: 'Sharp contrast & modern Arabic type',
    primary: '#111827',
    accent: '#EA580C',
    surface: '#F4F4F5',
    fontFamily: 'Cairo',
    headerStyle: 'dark',
    cardRadius: '8px',
  },
];

export type FitPreference = 'slim' | 'regular' | 'oversized';
export type ClothingSize = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';

export function recommendClothingSize(
  heightCm: number,
  weightKg: number,
  fit: FitPreference = 'regular'
): { size: ClothingSize; noteAr: string; noteEn: string } {
  const h = Math.max(135, Math.min(215, Number.isFinite(heightCm) ? heightCm : 170));
  const w = Math.max(35, Math.min(180, Number.isFinite(weightKg) ? weightKg : 70));
  const score = (w - 45) * 0.72 + (h - 150) * 0.25;
  const order: ClothingSize[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
  let idx = 2;
  if (score < 10) idx = 0;
  else if (score < 18) idx = 1;
  else if (score < 27) idx = 2;
  else if (score < 36) idx = 3;
  else if (score < 46) idx = 4;
  else idx = 5;

  if (fit === 'oversized' && idx < order.length - 1) idx += 1;
  if (fit === 'slim' && idx > 0 && score < 44) idx -= 1;

  const size = order[idx];
  const fitLabelAr = fit === 'oversized' ? 'واسع' : fit === 'slim' ? 'مظبوط على الجسم' : 'كلاسيك مريح';
  return {
    size,
    noteAr: `الأنسب ليك مقاس ${size} بقَصّة ${fitLabelAr} (${Math.round(h)} سم · ${Math.round(w)} كجم).`,
    noteEn: `Best match is ${size} for a ${fit} fit (${Math.round(h)} cm · ${Math.round(w)} kg).`,
  };
}

export function computeFlashDropRemaining(
  endsAtIso: string | null | undefined,
  nowMs: number = Date.now()
): { active: boolean; expired: boolean; label: string; totalSeconds: number } {
  if (!endsAtIso) {
    return { active: false, expired: false, label: '00:00:00', totalSeconds: 0 };
  }
  const endMs = Date.parse(endsAtIso);
  if (!Number.isFinite(endMs)) {
    return { active: false, expired: false, label: '00:00:00', totalSeconds: 0 };
  }
  const diffSec = Math.floor((endMs - nowMs) / 1000);
  if (diffSec <= 0) {
    return { active: false, expired: true, label: '00:00:00', totalSeconds: 0 };
  }
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    active: true,
    expired: false,
    label: `${pad(hrs)}:${pad(mins)}:${pad(secs)}`,
    totalSeconds: diffSec,
  };
}

export function generateStorePolicies(input: {
  brandName: string;
  phone?: string;
  email?: string;
  location?: string;
  returnDays?: number;
}) {
  const brand = (input.brandName || 'متجرنا').trim();
  const days = Math.max(1, Math.min(60, Math.round(input.returnDays ?? 14)));
  const contactRaw = (input.phone || input.email || 'واتساب الدعم').trim();
  const contactLtr = /[+\d@]/.test(contactRaw) ? `\u2066${contactRaw}\u2069` : contactRaw;
  const loc = input.location || 'مصر';

  return {
    returnPolicyAr: `يحق لعملاء ${brand} الاستبدال أو الاسترجاع خلال ${days} يوماً من تاريخ الاستلام بشرط أن يكون المنتج في حالته الأصلية وغير مستخدم وبالتغليف الكامل. لبدء طلب الاستبدال تواصل معنا مباشرة عبر ${contactLtr}.`,
    returnPolicyEn: `${brand} accepts exchanges and returns within ${days} days of delivery for unused items in original packaging. Contact us at ${contactRaw} to initiate a request.`,
    shippingPolicyAr: `نقوم بالشحن من ${loc} إلى جميع محافظات مصر خلال 2 إلى 5 أيام عمل (القاهرة والجيزة عادة خلال 24–48 ساعة). يتاح فحص الطلب عند الاستلام قبل الدفع وفق سياسة الشحن.`,
    shippingPolicyEn: `Orders ship from ${loc} across all Egyptian governorates within 2–5 business days (Cairo & Giza typically within 24–48 hours).`,
    privacyPolicyAr: `يحترم ${brand} خصوصية بياناتك الشخصية. يتم استخدام الاسم ورقم الموبايل والعنوان فقط لتأكيد وتوصيل طلبك وللتواصل بشأن حالة الشحنة، ولا تتم مشاركة بياناتك مع أي طرف خارجي لأغراض تسويقية. لأي استفسار راسلنا عبر ${contactLtr}.`,
    privacyPolicyEn: `${brand} protects your personal information. Your name, phone, and address are used solely to confirm and fulfill your orders. For questions reach us at ${contactRaw}.`,
  };
}

export function buildSeoMetaForStore(project: Pick<StoreProject, 'analysis' | 'pages' | 'preview' | 'products'>, baseUrl = 'https://swiftstore.site') {
  const brand = project.analysis.brandName || 'Swift Store';
  const category = project.analysis.businessCategory || 'Online Store';
  const title = `${brand} | ${category}`;
  const description = (
    project.pages.heroSubheadline ||
    `${brand} — تسوق منتجات ${category} أونلاين في مصر مع توصيل لجميع المحافظات.`
  ).slice(0, 155);
  const canonicalUrl = `${baseUrl.replace(/\/+$/, '')}/?preview=${encodeURIComponent(project.preview.slug)}`;
  const ogImage = project.pages.heroImage || project.products[0]?.images[0] || '';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Store',
    name: brand,
    description,
    url: canonicalUrl,
    image: ogImage || undefined,
    telephone: project.pages.whatsappNumber || project.pages.contactPhone || undefined,
    address: {
      '@type': 'PostalAddress',
      addressLocality: project.pages.location || 'Cairo',
      addressCountry: 'EG',
    },
  };
  const htmlMetaTags = [
    `<title>${title}</title>`,
    `<meta name="description" content="${description.replace(/"/g, '&quot;')}" />`,
    `<meta property="og:title" content="${title.replace(/"/g, '&quot;')}" />`,
    `<meta property="og:description" content="${description.replace(/"/g, '&quot;')}" />`,
    ogImage ? `<meta property="og:image" content="${ogImage}" />` : '',
    `<meta property="og:url" content="${canonicalUrl}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ]
    .filter(Boolean)
    .join('\n');

  return { title, description, canonicalUrl, ogImage, jsonLd, htmlMetaTags };
}

export function buildStructuredWhatsAppOrderText(input: {
  brandName: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  governorate: string;
  address: string;
  mapsLink?: string;
  items: Array<{ name: string; qty: number; unitPrice: number; variation?: string }>;
  subtotal: number;
  shippingFee: number;
  discountAmount: number;
  total: number;
  currency: string;
  bookingSlot?: string;
  notes?: string;
}): string {
  const lines = [
    `✅ *طلب جديد — ${input.brandName}*`,
    `رقم الطلب: #${input.orderCode}`,
    `━━━━━━━━━━━━`,
    `👤 الاسم: ${input.customerName}`,
    `📱 الموبايل: ${input.customerPhone}`,
    `📍 المحافظة: ${input.governorate}`,
    `🏠 العنوان: ${input.address}`,
  ];
  if (input.mapsLink?.trim()) {
    lines.push(`🗺️ رابط اللوكيشن: ${input.mapsLink.trim()}`);
  }
  if (input.bookingSlot?.trim()) {
    lines.push(`📅 ميعاد الحجز: ${input.bookingSlot.trim()}`);
  }
  lines.push(`━━━━━━━━━━━━`);
  lines.push(`🛍️ *المنتجات:*`);
  for (const item of input.items) {
    const v = item.variation ? ` (${item.variation})` : '';
    lines.push(`• ${item.name}${v} × ${item.qty} = ${Math.round(item.unitPrice * item.qty)} ${input.currency}`);
  }
  lines.push(`━━━━━━━━━━━━`);
  lines.push(`المجموع الفرعي: ${Math.round(input.subtotal)} ${input.currency}`);
  lines.push(`الشحن: ${Math.round(input.shippingFee)} ${input.currency}`);
  if (input.discountAmount > 0) {
    lines.push(`الخصم: -${Math.round(input.discountAmount)} ${input.currency}`);
  }
  lines.push(`💰 *الإجمالي المطلوب: ${Math.round(input.total)} ${input.currency}*`);
  if (input.notes?.trim()) {
    lines.push(`📝 ملاحظات: ${input.notes.trim()}`);
  }
  return lines.join('\n');
}

export function getDefaultBookingDays(): string[] {
  return ['السبت', 'الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];
}

export function getDefaultBookingSlots(): string[] {
  return ['11:00 ص', '01:00 م', '03:00 م', '05:00 م', '07:00 م', '09:00 م'];
}

export function toggleWishlistId(ids: string[], productId: string): string[] {
  return ids.includes(productId) ? ids.filter((id) => id !== productId) : [productId, ...ids].slice(0, 40);
}

export function toggleCompareSelection(ids: string[], productId: string): string[] {
  if (ids.includes(productId)) return ids.filter((id) => id !== productId);
  if (ids.length >= 2) return [ids[1], productId];
  return [...ids, productId];
}

export function pickComparePair(products: Product[], ids: string[]): Product[] {
  return ids
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p))
    .slice(0, 2);
}
