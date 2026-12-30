import type {
  CurrencyCode,
  Lead,
  LeadStatus,
  PreviewLinkConfig,
  SiteType,
  SocialPlatform,
  StoreProject,
  TemplateId,
} from '../types/store';

export interface SocialValidationResult {
  valid: boolean;
  platform: SocialPlatform;
  normalizedUrl: string;
  handle: string;
  error?: string;
}

const HOST_PATTERNS: Record<SocialPlatform, string[]> = {
  instagram: ['instagram.com', 'www.instagram.com', 'm.instagram.com'],
  tiktok: ['tiktok.com', 'www.tiktok.com', 'm.tiktok.com'],
  linktree: ['linktr.ee', 'www.linktr.ee'],
  facebook: ['facebook.com', 'www.facebook.com', 'm.facebook.com', 'fb.com', 'www.fb.com'],
};

export function validateSocialProfileUrl(
  rawUrl: string,
  platform: SocialPlatform
): SocialValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      valid: false,
      platform,
      normalizedUrl: '',
      handle: '',
      error: `Please enter your ${platform} profile URL.`,
    };
  }

  let candidate = trimmed;
  if (candidate.startsWith('@')) {
    const cleanHandle = candidate.slice(1).trim();
    if (!/^[a-zA-Z0-9._-]{2,50}$/.test(cleanHandle)) {
      return {
        valid: false,
        platform,
        normalizedUrl: '',
        handle: '',
        error: 'Enter a valid handle or full profile URL.',
      };
    }
    if (platform === 'instagram') candidate = `https://www.instagram.com/${cleanHandle}`;
    else if (platform === 'tiktok') candidate = `https://www.tiktok.com/@${cleanHandle}`;
    else if (platform === 'facebook') candidate = `https://www.facebook.com/${cleanHandle}`;
    else candidate = `https://linktr.ee/${cleanHandle}`;
  } else if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return {
      valid: false,
      platform,
      normalizedUrl: '',
      handle: '',
      error: 'Please enter a valid web address.',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      valid: false,
      platform,
      normalizedUrl: '',
      handle: '',
      error: 'Only http and https profile links are supported.',
    };
  }

  const allowedHosts = HOST_PATTERNS[platform];
  if (!allowedHosts.includes(parsed.hostname.toLowerCase())) {
    const expected = allowedHosts[0];
    return {
      valid: false,
      platform,
      normalizedUrl: '',
      handle: '',
      error: `URL must point to ${expected} for the selected platform.`,
    };
  }

  const segments = parsed.pathname
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean);

  if (segments.length === 0) {
    return {
      valid: false,
      platform,
      normalizedUrl: '',
      handle: '',
      error: `Include a profile handle after ${allowedHosts[0]}/.`,
    };
  }

  const rawFirst = segments[0].replace(/^@/, '');
  if (platform === 'facebook' && rawFirst.toLowerCase() === 'profile.php') {
    const fbId = parsed.searchParams.get('id')?.trim() || '';
    if (!/^\d{5,25}$/.test(fbId)) {
      return {
        valid: false,
        platform,
        normalizedUrl: '',
        handle: '',
        error: 'Include a valid Facebook profile ID (e.g. facebook.com/profile.php?id=1000123456789) or page username.',
      };
    }
    return {
      valid: true,
      platform,
      normalizedUrl: `https://www.facebook.com/profile.php?id=${fbId}`,
      handle: `id-${fbId}`,
    };
  }

  const rawHandle = rawFirst;
  const reserved = new Set([
    'p',
    'reel',
    'reels',
    'stories',
    'explore',
    'accounts',
    'about',
    'legal',
    'watch',
    'share',
    'sharer',
    'photo',
    'photos',
    'video',
    'videos',
    'posts',
    'events',
    'groups',
    'marketplace',
  ]);
  if (reserved.has(rawHandle.toLowerCase())) {
    const example =
      platform === 'instagram'
        ? 'instagram.com/yourbrand or @yourbrand'
        : platform === 'tiktok'
          ? 'tiktok.com/@yourbrand or @yourbrand'
          : platform === 'facebook'
            ? 'facebook.com/yourbrand or @yourbrand'
            : 'linktr.ee/yourbrand';
    return {
      valid: false,
      platform,
      normalizedUrl: '',
      handle: '',
      error: `That looks like a single post/Reel link (it doesn't contain the page username). Paste the profile link instead — e.g. ${example}.`,
    };
  }
  if (!/^[a-zA-Z0-9._-]{2,60}$/.test(rawHandle)) {
    return {
      valid: false,
      platform,
      normalizedUrl: '',
      handle: '',
      error: 'Enter a valid business profile URL or @username.',
    };
  }

  const normalizedUrl =
    platform === 'tiktok'
      ? `https://www.tiktok.com/@${rawHandle}`
      : platform === 'linktree'
        ? `https://linktr.ee/${rawHandle}`
        : platform === 'facebook'
          ? `https://www.facebook.com/${rawHandle}`
          : `https://www.instagram.com/${rawHandle}`;

  return {
    valid: true,
    platform,
    normalizedUrl,
    handle: rawHandle,
  };
}

export function slugifyBrandName(input: string): string {
  const cleaned = input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || 'my-brand-store';
}

export function recommendTemplateForCategory(category: string): TemplateId {
  const lower = category.toLowerCase();
  if (/skin|beauty|cosmetic|makeup|fragrance|perfume|care|spa/.test(lower)) {
    return 'beauty';
  }
  if (/\b(fashion|apparel|clothing|linen|dress|boutique|abayas?|menswear|womenswear|streetwear)\b/.test(lower)) {
    return 'fashion';
  }
  if (/accessor|jewel|watch|leather|bag|eyewear|belt|wallet/.test(lower)) {
    return 'accessories';
  }
  if (/home|decor|furniture|ceramic|interior|living|kitchen|candle|lifestyle/.test(lower)) {
    return 'home';
  }
  return 'retail';
}

export interface SiteTypeDetectionResult {
  siteType: SiteType;
  confidence: 'high' | 'medium';
  detectedCategory: string;
  reason: string;
  websiteScore: number;
  storeScore: number;
}

const WEBSITE_STRONG_PATTERNS: Array<{ re: RegExp; category: string; label: string }> = [
  {
    re: /\b(agency|digital agency|marketing agency|social media agency|web design|web development|software house|software company|branding studio|creative studio|media agency|seo|ui\/ux|ux\/ui|it solutions|digital solutions)\b|شركة تصميم مواقع|تصميم مواقع|وكالة تسويق|وكالة رقمية|شركة تسويق|شركة برمجة|تطوير مواقع|حلول رقمية|تسويق رقمي|إدارة سوشيال|ادارة سوشيال|براندينج|موقع تعريفي/i,
    category: 'Digital Agency & Services',
    label: 'digital agency / web services',
  },
  {
    re: /\b(software|saas|crm|marketing strategy|b2b|startup|funding|automation|analytics|ai platform|enterprise|cloud platform|growth marketing|lead generation|digital marketing|content marketing|sales team)\b|برمجيات|تسويق|استراتيجية تسويق|مبيعات|أتمتة|تحليلات|منصة|تطبيق|شركة ناشئة|بيزنس|ريادة أعمال|ريادة اعمال/i,
    category: 'Technology & B2B Services',
    label: 'software / B2B / marketing services',
  },
  {
    re: /\b(clinic|dental|medical|doctor|dr\.|hospital|healthcare|dermatology|physio|therapy|dentist|surgery)\b|عيادة|دكتور|طبيب|أسنان|اسنان|طبي|مركز طبي|علاج طبيعي/i,
    category: 'Clinic & Healthcare',
    label: 'clinic / medical services',
  },
  {
    re: /\b(consulting|consultancy|consultant|advisor|law firm|lawyer|attorney|legal|accounting|audit|financial advisor|engineering|architecture|architect|construction|interior design studio)\b|استشارات|استشاري|محامي|محاماة|قانوني|محاسبة|هندسة|معماري|مقاولات|تشطيبات/i,
    category: 'Consulting & Professional Services',
    label: 'consulting / professional services',
  },
  {
    re: /\b(coach|coaching|mentor|training|courses?|academy|school|education|workshop|institute|trainer|tutor|keynote|speaker)\b|مدرب|تدريب|كورس|كورسات|دورات|أكاديمية|اكاديمية|تعليم|تطوير ذات/i,
    category: 'Coaching & Education',
    label: 'training / courses / coaching',
  },
  {
    re: /\b(real estate|broker|properties|property|compound|villas|apartments|developments?|realty)\b|عقارات|تطوير عقاري|تسويق عقاري|سمسار|شقق|فيلات|كمبوند/i,
    category: 'Real Estate & Property',
    label: 'real estate / property services',
  },
  {
    re: /\b(logistics|shipping company|freight|travel agency|tourism|events|event planner|photography|photographer|videography|production house|portfolio|platform|company|corporate|services)\b|سياحة|سفر|تنظيم حفلات|تصوير|مصور|إنتاج|انتاج|شركة|خدمات|بورتفوليو|موقع شركة|أعمالنا|اعمالنا/i,
    category: 'Company & Services',
    label: 'company / service profile',
  },
  {
    re: /\b(restaurant|cafe|coffee shop|bakery|bistro|gym|fitness|crossfit|salon|barber|spa)\b|مطعم|كافيه|جيم|لياقة|صالون|كوافير|سبا/i,
    category: 'Hospitality & Local Business',
    label: 'hospitality / local business',
  },
];

const WEBSITE_CTA_RE =
  /\b(book a call|book consultation|free consultation|get a quote|request a quote|our services|case stud(?:y|ies)|portfolio|clients?|hire us|work with us|talk to us|about us)\b|احجز استشارة|احجز الآن|اطلب عرض سعر|خدماتنا|سابقة أعمال|تواصل معنا|نبذة عنا|استشارة مجانية/i;

const ECOMMERCE_STRONG_PATTERNS: Array<{ re: RegExp; category: string; label: string }> = [
  {
    re: /\b(skincare|serum|moisturizer|makeup|cosmetics|lip balm|lip gloss|brow gel|fragrance|perfume|body mist|beauty brand|glossier|sephora)\b|بشرة|سيروم|مرطب|مكياج|عطور|برفان|تجميل|العناية بالبشرة/i,
    category: 'Beauty & Skincare',
    label: 'beauty / skincare products',
  },
  {
    re: /\b(fashion|apparel|clothing|dress(?:es)?|shirts?|hoodies?|jackets?|abayas?|hijab|menswear|womenswear|streetwear|sneakers?|footwear|shoes|jersey|kit|outfit)\b|ملابس|أزياء|ازياء|فستان|فساتين|عباية|عبايات|حجاب|شوز|أحذية|احذية|تيشيرت|هودي|جاكيت/i,
    category: 'Fashion & Apparel',
    label: 'fashion / apparel products',
  },
  {
    re: /\b(handbag|crossbody|leather bag|bags?|wallets?|watches?|jewelry|jewellery|necklaces?|bracelets?|rings?|eyewear|sunglasses|accessories)\b|شنط|شنطة|حقيبة|حقائب|محافظ|ساعات|إكسسوارات|اكسسوارات|مجوهرات|خاتم|سلسلة|نظارات/i,
    category: 'Accessories & Leather Goods',
    label: 'accessories / jewelry products',
  },
  {
    re: /\b(ceramic|stoneware|vase|home decor|candles?|furniture|tableware|kitchenware|bedding|pillows?|rugs?)\b|ديكور|شموع|أثاث|اثاث|فخار|سيراميك|أدوات منزلية|مفروشات/i,
    category: 'Home & Lifestyle',
    label: 'home / decor products',
  },
  {
    re: /\b(online store|shop now|shop online|boutique|storefront|add to cart|add to bag|new drop|restock|in stock|cash on delivery|cod|sizes?|colors?|order now|dm to order|available now|bundle|free shipping|worldwide shipping)\b|متجر|تسوق|اطلب الآن|اطلب الان|الدفع عند الاستلام|متوفر الآن|متوفر الان|مقاسات|سعر|السعر|شحن لجميع|كولكشن/i,
    category: 'General Retail',
    label: 'retail / shopping catalog',
  },
];

const ECOMMERCE_PRICE_RE =
  /\b(egp|usd|sar|aed|eur|le|l\.e\.?|\$\d+|£\d+|€\d+)\b|جنيه|ج\.م|ريال|درهم|السعر\s*:?\s*\d+/i;

export const BUSINESS_CATEGORY_OPTIONS: {
  website: string[];
  ecommerce: string[];
} = {
  website: [
    'Digital Agency & Services',
    'Technology & B2B Services',
    'Clinic & Healthcare',
    'Consulting & Professional Services',
    'Coaching & Education',
    'Real Estate & Property',
    'Hospitality & Local Business',
    'Company & Services',
  ],
  ecommerce: [
    'Fashion & Apparel',
    'Beauty & Skincare',
    'Accessories & Leather Goods',
    'Home & Lifestyle',
    'General Retail & Footwear',
  ],
};

export interface ExtractedContactDetails {
  email: string;
  phone: string;
  whatsapp: string;
  website: string;
  location: string;
}

export function extractContactDetailsFromText(rawText: string): ExtractedContactDetails {
  const text = (rawText || '').trim();
  if (!text) {
    return { email: '', phone: '', whatsapp: '', website: '', location: '' };
  }

  // Extract email (ignore social-handle-like fake strings)
  const emailMatches = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
  const email =
    emailMatches.find((m) => !/\.(png|jpg|jpeg|webp|svg|gif)$/i.test(m) && isValidEmail(m)) || '';

  // Extract WhatsApp direct links first (wa.me/2010... or api.whatsapp.com/send?phone=...)
  let whatsapp = '';
  const waLinkMatch = text.match(
    /(?:wa\.me\/|api\.whatsapp\.com\/send\?[^ \n]*phone=)\+?(\d{9,15})/i
  );
  if (waLinkMatch?.[1]) {
    whatsapp = `+${waLinkMatch[1]}`;
  }

  // Extract phone numbers (Egyptian mobile 010/011/012/015, +20..., or international +XX...)
  let phone = '';
  const intlMatch = text.match(/(?:\+|00)(?:\d[\d\s\-().]{8,16}\d)/);
  if (intlMatch?.[0]) {
    const cleaned = intlMatch[0].replace(/^00/, '+').replace(/[^\d+]/g, '');
    if (cleaned.length >= 10 && cleaned.length <= 16) {
      phone = cleaned;
    }
  }
  if (!phone) {
    const egMobileMatch = text.match(/(?:^|[^\d])(01[0125][\d\s\-]{8,10})(?:[^\d]|$)/);
    if (egMobileMatch?.[1]) {
      const digits = egMobileMatch[1].replace(/\D/g, '');
      if (digits.length === 11) {
        phone = `+20${digits.slice(1)}`;
      }
    }
  }
  if (!phone && whatsapp) {
    phone = whatsapp;
  }
  if (!whatsapp && phone) {
    whatsapp = phone;
  }

  // Extract non-social external website URL
  let website = '';
  const urlMatches = text.match(/(?:https?:\/\/)?(?:www\.)?[a-zA-Z0-9-]+\.[a-zA-Z]{2,}(?:\/[^\s,;)]*)?/gi) || [];
  for (const candidate of urlMatches) {
    const lower = candidate.toLowerCase();
    if (
      lower.includes('instagram.com') ||
      lower.includes('tiktok.com') ||
      lower.includes('facebook.com') ||
      lower.includes('wa.me') ||
      lower.includes('whatsapp.com') ||
      lower.includes('@') ||
      /\.(png|jpg|jpeg|webp|svg|gif)$/i.test(lower)
    ) {
      continue;
    }
    const normalized = /^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`;
    website = sanitizeExternalHref(normalized) || '';
    if (website) break;
  }

  // Extract simple city/location signal (Egypt/Gulf major cities)
  const locMatch = text.match(
    /\b(Cairo|New Cairo|Nasr City|Maadi|Zamalek|Heliopolis|Sheikh Zayed|6th of October|October|Alexandria|Giza|Mansoura|Tanta|Dubai|Abu Dhabi|Riyadh|Jeddah|Doha|Kuwait|Egypt|UAE|Saudi Arabia)\b|القاهرة|التجمع|مدينة نصر|المعادي|الزمالك|مصر الجديدة|الشيخ زايد|أكتوبر|اكتوبر|الإسكندرية|الاسكندرية|الجيزة|المنصورة|طنطا|دبي|أبوظبي|ابوظبي|الرياض|جدة|الدوحة|الكويت|مصر|السعودية|الإمارات|الامارات/i
  );
  const location = locMatch?.[0] || '';

  return { email, phone, whatsapp, website, location };
}

export function inferCategoryFromProfileText(text: string): string {
  for (const p of WEBSITE_STRONG_PATTERNS) {
    if (p.re.test(text)) return p.category;
  }
  for (const p of ECOMMERCE_STRONG_PATTERNS) {
    if (p.re.test(text)) return p.category;
  }
  return '';
}

export function detectSiteTypeFromProfile(input: {
  brandName?: string;
  businessCategory?: string;
  description?: string;
  handle?: string;
  captions?: string[];
  existingSiteType?: SiteType;
}): SiteTypeDetectionResult {
  const identityText = [input.brandName, input.businessCategory, input.handle]
    .filter(Boolean)
    .join(' ');
  const bodyText = [input.description, ...(input.captions || [])]
    .filter(Boolean)
    .join(' ');
  const fullText = `${identityText} ${bodyText}`.trim();

  let websiteScore = 0;
  let storeScore = 0;
  let websiteLabel = '';
  let storeLabel = '';
  let detectedCategory = '';

  for (const p of WEBSITE_STRONG_PATTERNS) {
    if (p.re.test(identityText)) {
      websiteScore += 3;
      if (!websiteLabel) websiteLabel = p.label;
      if (!detectedCategory) detectedCategory = p.category;
    } else if (p.re.test(bodyText)) {
      websiteScore += 2;
      if (!websiteLabel) websiteLabel = p.label;
      if (!detectedCategory) detectedCategory = p.category;
    }
  }
  if (WEBSITE_CTA_RE.test(fullText)) {
    websiteScore += 2;
    if (!websiteLabel) websiteLabel = 'service / consultation inquiry signals';
  }

  for (const p of ECOMMERCE_STRONG_PATTERNS) {
    if (p.re.test(identityText)) {
      storeScore += 3;
      if (!storeLabel) storeLabel = p.label;
      if (!detectedCategory) detectedCategory = p.category;
    } else if (p.re.test(bodyText)) {
      storeScore += 2;
      if (!storeLabel) storeLabel = p.label;
      if (!detectedCategory) detectedCategory = p.category;
    }
  }
  if (ECOMMERCE_PRICE_RE.test(bodyText)) {
    storeScore += 2;
    if (!storeLabel) storeLabel = 'product pricing signals';
  }

  if (websiteScore > storeScore) {
    return {
      siteType: 'business_website',
      confidence: websiteScore >= 3 && websiteScore - storeScore >= 2 ? 'high' : 'medium',
      detectedCategory: detectedCategory || input.businessCategory || 'Company & Services',
      reason: `Detected ${websiteLabel || 'company / services'} signals — tailored as a business website (no shopping cart).`,
      websiteScore,
      storeScore,
    };
  }

  if (storeScore > websiteScore) {
    return {
      siteType: 'ecommerce',
      confidence: storeScore >= 3 && storeScore - websiteScore >= 2 ? 'high' : 'medium',
      detectedCategory: detectedCategory || input.businessCategory || 'General Retail & Footwear',
      reason: `Detected ${storeLabel || 'retail / product'} signals — tailored as an online store.`,
      websiteScore,
      storeScore,
    };
  }

  const fallbackType: SiteType = input.existingSiteType || 'ecommerce';
  return {
    siteType: fallbackType,
    confidence: 'medium',
    detectedCategory: input.businessCategory || '',
    reason:
      fallbackType === 'business_website'
        ? 'No clear category detected yet — pick the business field below or paste the bio.'
        : 'No clear category detected yet — choose Website or Store and pick the real business field.',
    websiteScore,
    storeScore,
  };
}

export function resolveProjectSiteType(project: Pick<StoreProject, 'siteType' | 'analysis'>): SiteType {
  if (project.siteType === 'business_website' || project.siteType === 'ecommerce') {
    return project.siteType;
  }
  if (project.analysis?.siteType === 'business_website' || project.analysis?.siteType === 'ecommerce') {
    return project.analysis.siteType;
  }
  return detectSiteTypeFromProfile({
    brandName: project.analysis?.brandName,
    businessCategory: project.analysis?.businessCategory,
    description: project.analysis?.description,
  }).siteType;
}

export function formatCurrencyPrice(price: number | null | undefined, currency: CurrencyCode): string {
  if (price === null || price === undefined || Number.isNaN(price)) {
    return 'Price on request';
  }
  const symbols: Record<CurrencyCode, string> = {
    USD: '$',
    EUR: '€',
    EGP: 'EGP ',
    SAR: 'SAR ',
    AED: 'AED ',
  };
  const formatted = price.toLocaleString('en-US', {
    minimumFractionDigits: price % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${symbols[currency] ?? `${currency} `}${formatted}`;
}

export function isPreviewAccessible(preview: PreviewLinkConfig, now: Date = new Date()): {
  accessible: boolean;
  reason?: 'disabled' | 'expired';
} {
  if (!preview.enabled) {
    return { accessible: false, reason: 'disabled' };
  }
  if (preview.expiresAt) {
    const expiry = new Date(preview.expiresAt);
    if (!Number.isNaN(expiry.getTime()) && expiry.getTime() < now.getTime()) {
      return { accessible: false, reason: 'expired' };
    }
  }
  return { accessible: true };
}

export function computeAgencyKpis(projects: StoreProject[], leads: Lead[]) {
  const totalBrands = projects.length;
  const generatedWebsites = projects.filter((p) => p.status !== 'draft').length;
  const publishedWebsites = projects.filter((p) => p.status === 'published').length;
  const draftWebsites = projects.filter((p) => p.status === 'draft').length;
  const pendingPreviews = projects.filter((p) => p.preview.enabled && p.status !== 'published').length;
  const interestedLeads = leads.filter((l) =>
    ['interested', 'meeting_scheduled', 'proposal_sent'].includes(l.status)
  ).length;
  const convertedClients = leads.filter((l) => l.status === 'won').length;
  const previewViews = projects.reduce((sum, p) => sum + (p.preview.viewsCount || 0), 0);
  const conversionRate =
    leads.length > 0 ? Math.round((convertedClients / leads.length) * 100) : 0;

  return {
    totalBrands,
    generatedWebsites,
    publishedWebsites,
    draftWebsites,
    pendingPreviews,
    interestedLeads,
    convertedClients,
    totalLeads: leads.length,
    previewViews,
    conversionRate,
  };
}

export interface PilotMetrics {
  realBrandsTested: number;
  sampleBrandsCount: number;
  targetBrands: number;
  progressPct: number;
  pilotLeadsCount: number;
  pilotWonCount: number;
  pilotConversionPct: number;
}

export function computePilotMetrics(
  projects: StoreProject[],
  leads: Lead[],
  targetBrands = 10
): PilotMetrics {
  const safeTarget = Math.max(1, targetBrands);
  const realProjects = projects.filter((p) => !p.isSampleShowcase);
  const realIds = new Set(realProjects.map((p) => p.id));
  const realBrandsTested = realProjects.length;
  const sampleBrandsCount = projects.length - realBrandsTested;
  const progressPct = Math.min(100, Math.round((realBrandsTested / safeTarget) * 100));

  const pilotLeads = leads.filter((l) => l.projectId && realIds.has(l.projectId));
  const pilotLeadsCount = pilotLeads.length;
  const pilotWonCount = pilotLeads.filter((l) => l.status === 'won').length;
  const pilotConversionPct =
    pilotLeadsCount > 0 ? Math.round((pilotWonCount / pilotLeadsCount) * 100) : 0;

  return {
    realBrandsTested,
    sampleBrandsCount,
    targetBrands: safeTarget,
    progressPct,
    pilotLeadsCount,
    pilotWonCount,
    pilotConversionPct,
  };
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function sanitizeExternalHref(url: string | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function buildWhatsAppHref(phone: string, message: string): string | null {
  const digits = phone.replace(/[^\d]/g, '');
  if (digits.length < 7) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export const LEAD_STATUS_OPTIONS: Array<{ value: LeadStatus; label: string }> = [
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'interested', label: 'Interested' },
  { value: 'meeting_scheduled', label: 'Meeting Scheduled' },
  { value: 'proposal_sent', label: 'Proposal Sent' },
  { value: 'won', label: 'Won' },
  { value: 'lost', label: 'Lost' },
];

export const TEMPLATE_META: Record<
  TemplateId,
  { name: string; nameAr: string; subtitle: string; idealFor: string }
> = {
  fashion: {
    name: 'Fashion Store',
    nameAr: 'متجر أزياء',
    subtitle: 'Editorial lookbook grids with full-bleed garment framing',
    idealFor: 'Apparel, tailoring, modest fashion, streetwear',
  },
  beauty: {
    name: 'Beauty & Skincare',
    nameAr: 'العناية والجمال',
    subtitle: 'Calm travertine palette highlighting formulation & ingredients',
    idealFor: 'Skincare, botanical oils, fragrance, cosmetics',
  },
  accessories: {
    name: 'Accessories Boutique',
    nameAr: 'إكسسوارات وجلود',
    subtitle: 'Crisp slate contrast built for leather goods & timepieces',
    idealFor: 'Bags, watches, fine jewelry, eyewear',
  },
  home: {
    name: 'Home & Lifestyle',
    nameAr: 'المنزل والديكور',
    subtitle: 'Warm architectural spacing tailored to objects & interiors',
    idealFor: 'Ceramics, decor, candles, furniture, tableware',
  },
  retail: {
    name: 'General Retail',
    nameAr: 'تجزئة عامة',
    subtitle: 'Structured clean commerce layout for multi-category catalogs',
    idealFor: 'Footwear, gifts, everyday essentials, concept stores',
  },
};
