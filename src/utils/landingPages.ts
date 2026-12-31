import type {
  LandingPageDesign,
  LandingPageFaq,
  LandingPageOffer,
  LandingPageReview,
  LandingPageThemeStyle,
  Product,
  StoreProject,
} from '../types/store';

export const LANDING_THEME_PRESETS: Array<{
  id: LandingPageThemeStyle;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
  swatch: string;
}> = [
  {
    id: 'light',
    labelAr: 'نهاري أنيق',
    labelEn: 'Clean Light',
    descAr: 'خلفية بيضاء نظيفة تبرز صور المنتج والسعر بوضوح.',
    descEn: 'Crisp white canvas focused on product clarity.',
    swatch: '#2563EB',
  },
  {
    id: 'warm',
    labelAr: 'كريمي دافئ',
    labelEn: 'Warm Boutique',
    descAr: 'مثالي لبراندات الشنط والعطور والعناية والهدايا.',
    descEn: 'Ideal for bags, beauty, fragrance, and gifts.',
    swatch: '#9A3412',
  },
  {
    id: 'dark',
    labelAr: 'داكن فاخر',
    labelEn: 'Luxury Dark',
    descAr: 'تباين عالي ومظهر فخم للإعلانات الجريئة والساعات.',
    descEn: 'High-contrast dark look for bold ad drops.',
    swatch: '#0F172A',
  },
  {
    id: 'editorial',
    labelAr: 'إعلاني سريع',
    labelEn: 'Direct Response',
    descAr: 'يركّز على العرض والفائدة والطلب الفوري في شاشة واحدة.',
    descEn: 'Built for social ad conversions and bundle offers.',
    swatch: '#6D28D9',
  },
];

export function sanitizeLandingSlug(raw: string): string {
  const cleaned = String(raw || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned;
}

export function cleanSocialCaptionTitle(rawName: string, fallback = 'عرض خاص من المتجر'): string {
  const stripped = String(rawName || '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/[«»""''🔥😱✨❤️💚🎉]+/g, ' ')
    .replace(/\.{2,}$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!stripped || stripped.length < 3) return fallback;
  return stripped.slice(0, 72);
}

export function createUniqueLandingSlug(baseRaw: string, existingSlugs: string[], fallbackIndex = 1): string {
  const base = sanitizeLandingSlug(baseRaw) || `offer-${fallbackIndex}`;
  const taken = new Set(existingSlugs.map((s) => s.toLowerCase()));
  if (!taken.has(base)) return base;
  let counter = 2;
  while (taken.has(`${base}-${counter}`)) counter += 1;
  return `${base}-${counter}`;
}

export function createDefaultLandingPage(
  project: StoreProject,
  product: Product,
  existingSlugs: string[] = [],
  themeStyle: LandingPageThemeStyle = 'light'
): LandingPageDesign {
  const brand = project.analysis.brandName || 'متجرنا';
  const cleanTitle = cleanSocialCaptionTitle(product.name, `عرض ${brand} المميز`);
  const basePrice = product.price && product.price > 0 ? Math.round(product.price) : 500;
  const slugBase = sanitizeLandingSlug(product.name) || `product-${existingSlugs.length + 1}`;
  const slug = createUniqueLandingSlug(slugBase, existingSlugs, existingSlugs.length + 1);
  const accent = project.analysis.colors?.primary || '#2563EB';
  const heroImage = product.images?.[0] || project.analysis.logoUrl || '';

  const offers: LandingPageOffer[] = [
    {
      id: `off-1-${Date.now()}`,
      qty: 1,
      label: 'قطعة واحدة (السعر الأساسي)',
      price: basePrice,
      compareAtPrice: Math.round(basePrice * 1.2),
    },
    {
      id: `off-2-${Date.now()}`,
      qty: 2,
      label: 'قطعتين (وفر 10%)',
      price: Math.round(basePrice * 2 * 0.9),
      compareAtPrice: basePrice * 2,
      badge: 'الأكثر طلبًا',
    },
    {
      id: `off-3-${Date.now()}`,
      qty: 3,
      label: '3 قطع (وفر 15% + أولوية شحن)',
      price: Math.round(basePrice * 3 * 0.85),
      compareAtPrice: basePrice * 3,
      badge: 'أفضل قيمة',
    },
  ];

  const reviews: LandingPageReview[] = [
    {
      id: 'rev-1',
      author: 'سارة محمود — القاهرة',
      rating: 5,
      comment: 'الخامة نفس الصورة بالظبط والشحن وصل سريع ومعاينة قبل الاستلام.',
    },
    {
      id: 'rev-2',
      author: 'أحمد خالد — الإسكندرية',
      rating: 5,
      comment: 'تجربة ممتازة وسهلة جدًا من غير انتظار رد في الرسايل.',
    },
  ];

  const faqs: LandingPageFaq[] = [
    {
      id: 'faq-1',
      q: 'هل متاح المعاينة قبل الاستلام؟',
      a: 'أيوه، تقدر تعاين الأوردر بنفسك مع المندوب قبل ما تدفع أي مبلغ.',
    },
    {
      id: 'faq-2',
      q: 'مدة الشحن والتوصيل قد إيه؟',
      a: 'القاهرة والجيزة خلال 1–2 يوم عمل، وباقي المحافظات خلال 2–4 أيام عمل.',
    },
  ];

  return {
    id: `lp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    slug,
    productId: product.id,
    status: 'published',
    themeStyle,
    primaryColor: /^#[0-9a-fA-F]{6}$/.test(accent) ? accent : '#2563EB',
    headline: cleanTitle,
    subheadline:
      product.description && product.description.trim().length > 10
        ? product.description.trim().slice(0, 180)
        : `اطلب ${cleanTitle} مباشرة من ${brand} مع دفع عند الاستلام أو إنستاباي وشحن لجميع محافظات مصر.`,
    heroBadge: 'عرض محدود · شحن سريع لكل المحافظات',
    heroImage,
    ctaText: 'اطلب الآن — الدفع عند الاستلام',
    urgencyText: 'الكمية المتاحة للعرض الحالي محدودة — احجز طلبك قبل نفاد المخزون.',
    showCountdown: true,
    countdownMinutes: 45,
    benefits: [
      'خامة مضمونة مطابقة تمامًا للصور المعروضة.',
      'معاينة قبل الاستلام في جميع المحافظات.',
      'دفع مرن: عند الاستلام، إنستاباي، أو فودافون كاش.',
      'تأكيد ومتابعة فورية للطلب عبر واتساب.',
    ],
    offers,
    reviews,
    faqs,
    showReviews: true,
    showGuarantee: true,
    guaranteeText: 'ضمان استبدال أو استرجاع مرن خلال 14 يومًا لو المنتج مش مطابق للوصف.',
    showStickyMobileCta: true,
    updatedAt: new Date().toISOString(),
  };
}

export function buildLandingPageShareUrl(storeSlug: string, landingSlug: string): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://swiftstore.site';
  return `${origin}/?preview=${encodeURIComponent(storeSlug)}&lp=${encodeURIComponent(landingSlug)}`;
}

export function sanitizeImageRef(raw: unknown): string | undefined {
  const val = String(raw || '').trim();
  if (!val) return undefined;
  if (val.startsWith('https://') || val.startsWith('http://') || val.startsWith('/assets/')) {
    return val.slice(0, 600);
  }
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(val) && val.length <= 2_500_000) {
    return val;
  }
  return undefined;
}

export function sanitizeLandingPage(raw: unknown): LandingPageDesign | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const src = raw as Partial<LandingPageDesign>;
  const id = String(src.id || '').trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  const slug = sanitizeLandingSlug(String(src.slug || ''));
  const productId = String(src.productId || '').trim().slice(0, 80);
  const headline = String(src.headline || '').trim().slice(0, 140);
  if (!id || !slug || !productId || !headline) return null;

  const themeStyle: LandingPageThemeStyle =
    src.themeStyle === 'dark' ||
    src.themeStyle === 'warm' ||
    src.themeStyle === 'editorial' ||
    src.themeStyle === 'light'
      ? src.themeStyle
      : 'light';

  const primaryColor = /^#[0-9a-fA-F]{6}$/.test(String(src.primaryColor || ''))
    ? String(src.primaryColor)
    : '#2563EB';

  const offers: LandingPageOffer[] = Array.isArray(src.offers)
    ? src.offers
        .slice(0, 6)
        .map((o, idx): LandingPageOffer | null => {
          const qty = Math.max(1, Math.min(20, Math.round(Number(o?.qty) || 1)));
          const price = Math.max(0, Math.min(1_000_000, Math.round(Number(o?.price) || 0)));
          const compareRaw = Number(o?.compareAtPrice);
          const label = String(o?.label || '').trim().slice(0, 90);
          if (!label) return null;
          return {
            id: String(o?.id || `off-${idx}`).slice(0, 48),
            qty,
            label,
            price,
            compareAtPrice:
              Number.isFinite(compareRaw) && compareRaw > price ? Math.round(compareRaw) : undefined,
            badge: o?.badge ? String(o.badge).trim().slice(0, 32) : undefined,
          };
        })
        .filter((x): x is LandingPageOffer => Boolean(x))
    : [];

  const reviews: LandingPageReview[] = Array.isArray(src.reviews)
    ? src.reviews
        .slice(0, 10)
        .map((r, idx) => {
          const author = String(r?.author || '').trim().slice(0, 70);
          const comment = String(r?.comment || '').trim().slice(0, 260);
          if (!author || !comment) return null;
          return {
            id: String(r?.id || `rev-${idx}`).slice(0, 48),
            author,
            rating: Math.max(1, Math.min(5, Math.round(Number(r?.rating) || 5))),
            comment,
          };
        })
        .filter((x): x is LandingPageReview => Boolean(x))
    : [];

  const faqs: LandingPageFaq[] = Array.isArray(src.faqs)
    ? src.faqs
        .slice(0, 10)
        .map((f, idx) => {
          const q = String(f?.q || '').trim().slice(0, 140);
          const a = String(f?.a || '').trim().slice(0, 360);
          if (!q || !a) return null;
          return {
            id: String(f?.id || `faq-${idx}`).slice(0, 48),
            q,
            a,
          };
        })
        .filter((x): x is LandingPageFaq => Boolean(x))
    : [];

  const benefits = Array.isArray(src.benefits)
    ? src.benefits
        .slice(0, 10)
        .map((b) => String(b || '').trim().slice(0, 140))
        .filter(Boolean)
    : [];

  return {
    id,
    slug,
    productId,
    status: src.status === 'draft' ? 'draft' : 'published',
    themeStyle,
    primaryColor,
    headline,
    subheadline: String(src.subheadline || '').trim().slice(0, 320),
    heroBadge: String(src.heroBadge || '').trim().slice(0, 80),
    heroImage: sanitizeImageRef(src.heroImage),
    ctaText: String(src.ctaText || 'اطلب الآن').trim().slice(0, 70),
    urgencyText: String(src.urgencyText || '').trim().slice(0, 180),
    showCountdown: src.showCountdown !== false,
    countdownMinutes: Math.max(5, Math.min(720, Math.round(Number(src.countdownMinutes) || 45))),
    benefits,
    offers,
    reviews,
    faqs,
    showReviews: src.showReviews !== false,
    showGuarantee: src.showGuarantee !== false,
    guaranteeText: String(src.guaranteeText || '').trim().slice(0, 240),
    showStickyMobileCta: src.showStickyMobileCta !== false,
    updatedAt: new Date().toISOString(),
  };
}
