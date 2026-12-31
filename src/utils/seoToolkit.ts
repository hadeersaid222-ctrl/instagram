import type { CategorySeoEntry, Product, StoreProject, WebsiteSeo } from '../types/store';

export interface SeoCheckItem {
  id: string;
  labelAr: string;
  labelEn: string;
  passed: boolean;
  weight: number;
  tipAr: string;
  tipEn: string;
  targetSection: 'serp' | 'social' | 'verify' | 'items' | 'schema' | 'content';
}

export interface SeoAuditResult {
  score: number;
  grade: 'excellent' | 'good' | 'needs_work';
  passedCount: number;
  totalCount: number;
  checks: SeoCheckItem[];
}

export function extractGoogleVerificationToken(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  // Accept full <meta name="google-site-verification" content="TOKEN"> tag
  const metaMatch = trimmed.match(/content\s*=\s*["']([^"']+)["']/i);
  const candidate = (metaMatch ? metaMatch[1] : trimmed)
    .replace(/^google-site-verification\s*[:=]\s*/i, '')
    .trim();
  // Strip any unsafe chars (tokens are URL-safe base64 / alphanumeric / _ / -)
  return candidate.replace(/[^A-Za-z0-9._-]/g, '').slice(0, 128);
}

export function sanitizeSeoImageRef(raw: unknown): string {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(s) && s.length < 4_500_000) {
    return s;
  }
  if (/^https?:\/\//i.test(s) || (s.startsWith('/') && !s.startsWith('//'))) {
    return s.slice(0, 600);
  }
  return '';
}

export function sanitizeCategorySeoMap(raw: unknown): Record<string, CategorySeoEntry> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, CategorySeoEntry> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>).slice(0, 40)) {
    const key = String(k || '').trim().slice(0, 80);
    if (!key || !v || typeof v !== 'object' || Array.isArray(v)) continue;
    const entry = v as Record<string, unknown>;
    const title = String(entry.title ?? '').trim().slice(0, 70);
    const description = String(entry.description ?? '').trim().slice(0, 170);
    if (title || description) {
      result[key] = { title, description };
    }
  }
  return result;
}

export function sanitizeWebsiteSeo(raw: unknown, fallback?: WebsiteSeo): WebsiteSeo {
  const obj = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const base: WebsiteSeo = fallback || {
    title: '',
    metaDescription: '',
    keywords: [],
    heroAltText: '',
  };

  const keywords = Array.isArray(obj.keywords)
    ? Array.from(
        new Set(
          obj.keywords
            .map((k) => String(k || '').trim().slice(0, 50))
            .filter(Boolean)
        )
      ).slice(0, 20)
    : Array.isArray(base.keywords)
      ? base.keywords
      : [];

  return {
    title: obj.title !== undefined ? String(obj.title).trim().slice(0, 80) : base.title || '',
    metaDescription:
      obj.metaDescription !== undefined
        ? String(obj.metaDescription).trim().slice(0, 200)
        : base.metaDescription || '',
    keywords,
    heroAltText:
      obj.heroAltText !== undefined ? String(obj.heroAltText).trim().slice(0, 140) : base.heroAltText || '',
    ogImage: obj.ogImage !== undefined ? sanitizeSeoImageRef(obj.ogImage) : base.ogImage || '',
    googleVerificationCode:
      obj.googleVerificationCode !== undefined
        ? extractGoogleVerificationToken(String(obj.googleVerificationCode))
        : base.googleVerificationCode || '',
    enableItemSeoFields:
      typeof obj.enableItemSeoFields === 'boolean'
        ? obj.enableItemSeoFields
        : Boolean(base.enableItemSeoFields),
    allowIndexing:
      typeof obj.allowIndexing === 'boolean'
        ? obj.allowIndexing
        : base.allowIndexing !== false,
    includeProductSchema:
      typeof obj.includeProductSchema === 'boolean'
        ? obj.includeProductSchema
        : base.includeProductSchema !== false,
    includeFaqSchema:
      typeof obj.includeFaqSchema === 'boolean'
        ? obj.includeFaqSchema
        : base.includeFaqSchema !== false,
    categorySeo:
      obj.categorySeo !== undefined ? sanitizeCategorySeoMap(obj.categorySeo) : base.categorySeo || {},
  };
}

export function cleanCaptionForSeo(text: string, maxLen = 60): string {
  const cleaned = String(text || '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/[«»"'`]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length <= maxLen) return cleaned;
  return cleaned.slice(0, maxLen - 1).trim();
}

export function suggestStoreSeoTitle(project: Pick<StoreProject, 'analysis' | 'pages'>, isAr = true): string {
  const brand = project.analysis.brandName?.trim() || 'Swift Store';
  const cat = project.analysis.businessCategory?.trim() || '';
  const loc = project.pages.location?.trim() || '';
  if (isAr) {
    const parts = [brand, cat || 'تسوق أونلاين', loc ? `في ${loc}` : 'في مصر'].filter(Boolean);
    return cleanCaptionForSeo(parts.join(' — '), 60);
  }
  const parts = [brand, cat || 'Online Store', loc || 'Egypt'].filter(Boolean);
  return cleanCaptionForSeo(parts.join(' | '), 60);
}

export function suggestStoreSeoDescription(
  project: Pick<StoreProject, 'analysis' | 'pages' | 'products'>,
  isAr = true
): string {
  const brand = project.analysis.brandName?.trim() || 'Swift Store';
  const cat = project.analysis.businessCategory?.trim() || (isAr ? 'منتجات مميزة' : 'quality products');
  const loc = project.pages.location?.trim() || (isAr ? 'مصر' : 'Egypt');
  const base =
    project.pages.heroSubheadline?.trim() ||
    (isAr
      ? `تسوّق ${cat} من ${brand} أونلاين بأفضل الأسعار مع توصيل سريع لجميع محافظات ${loc} والدفع عند الاستلام.`
      : `Shop ${cat} from ${brand} online with fast delivery across ${loc} and cash on delivery.`);
  return cleanCaptionForSeo(base, 155);
}

export function suggestStoreKeywords(
  project: Pick<StoreProject, 'analysis' | 'pages' | 'products'>
): string[] {
  const out: string[] = [];
  const push = (val: string) => {
    const t = cleanCaptionForSeo(val, 40);
    if (t && t.length >= 2 && !out.includes(t)) out.push(t);
  };
  push(project.analysis.brandName);
  push(project.analysis.businessCategory);
  if (project.pages.location) {
    push(`${project.analysis.businessCategory || ''} ${project.pages.location}`.trim());
  }
  for (const cat of project.analysis.productCategories || []) {
    push(cat);
  }
  for (const p of project.products.slice(0, 4)) {
    const shortName = cleanCaptionForSeo(p.name, 28);
    if (shortName) push(shortName);
  }
  push('توصيل لجميع المحافظات');
  push('دفع عند الاستلام');
  return out.slice(0, 12);
}

export function suggestProductSeo(
  product: Product,
  brandName: string,
  currency: string,
  isAr = true
): { seoTitle: string; seoDescription: string; imageAlt: string } {
  const cleanName = cleanCaptionForSeo(product.name, 42) || (isAr ? 'منتج مميز' : 'Featured Product');
  const priceText =
    product.price && product.price > 0
      ? isAr
        ? `${product.price} ${currency === 'EGP' ? 'جنيه' : currency}`
        : `${product.price} ${currency}`
      : '';
  const seoTitle = cleanCaptionForSeo(
    `${cleanName} | ${brandName}`,
    60
  );
  const descBase = product.description?.trim()
    ? cleanCaptionForSeo(product.description, 105)
    : isAr
      ? `اطلب ${cleanName} من ${brandName} بجودة عالية`
      : `Order ${cleanName} from ${brandName} online`;
  const suffix = isAr
    ? `${priceText ? ` بسعر ${priceText}.` : '.'} شحن لجميع محافظات مصر ودفع عند الاستلام.`
    : `${priceText ? ` for ${priceText}.` : '.'} Fast delivery across Egypt.`;
  const seoDescription = cleanCaptionForSeo(`${descBase}${suffix}`, 158);
  const imageAlt = cleanCaptionForSeo(
    isAr ? `${cleanName} من ${brandName}` : `${cleanName} by ${brandName}`,
    120
  );
  return { seoTitle, seoDescription, imageAlt };
}

export function computeSeoAudit(project: StoreProject, seo: WebsiteSeo): SeoAuditResult {
  const effectiveTitle = (seo.title || '').trim();
  const effectiveDesc = (seo.metaDescription || '').trim();
  const ogImg = (seo.ogImage || project.pages.heroImage || project.products[0]?.images[0] || '').trim();
  const hasCustomOg = Boolean((seo.ogImage || '').trim());
  const keywordsCount = (seo.keywords || []).filter((k) => k.trim().length > 1).length;
  const hasVerification = Boolean(extractGoogleVerificationToken(seo.googleVerificationCode || ''));
  const allowIndex = seo.allowIndexing !== false;
  const hasFaq = (project.pages.faq || []).length > 0;
  const productsWithSeo = project.products.filter(
    (p) => Boolean(p.seoTitle?.trim() || p.description?.trim())
  ).length;
  const productSeoOk =
    project.products.length === 0 || productsWithSeo >= Math.ceil(project.products.length * 0.5);
  const hasAlt = Boolean((seo.heroAltText || '').trim());

  const checks: SeoCheckItem[] = [
    {
      id: 'title',
      labelAr: 'عنوان جذاب في جوجل (25–60 حرف)',
      labelEn: 'Compelling Google title (25–60 chars)',
      passed: effectiveTitle.length >= 20 && effectiveTitle.length <= 65,
      weight: 20,
      tipAr: 'اكتب اسم متجرك + المجال + المدينة (مثل: نورة — عناية بالبشرة في القاهرة).',
      tipEn: 'Include brand name + category + city.',
      targetSection: 'serp',
    },
    {
      id: 'description',
      labelAr: 'وصف مقنع يرفع نسبة النقر (70–160 حرف)',
      labelEn: 'Compelling meta description (70–160 chars)',
      passed: effectiveDesc.length >= 70 && effectiveDesc.length <= 165,
      weight: 20,
      tipAr: 'اذكر المميزات مثل الشحن السريع، الدفع عند الاستلام، أو الضمان.',
      tipEn: 'Highlight shipping, COD, or guarantees.',
      targetSection: 'serp',
    },
    {
      id: 'keywords',
      labelAr: 'كلمات مفتاحية مستهدفة (3 كلمات أو أكثر)',
      labelEn: 'Target keywords (3+ tags)',
      passed: keywordsCount >= 3,
      weight: 10,
      tipAr: 'أضف كلمات يبحث بها عملاؤك بالعربي والإنجليزي.',
      tipEn: 'Add words your shoppers actually search for.',
      targetSection: 'serp',
    },
    {
      id: 'og_image',
      labelAr: 'صورة مشاركة رابط المتجر (1200×630)',
      labelEn: 'Social share OG image (1200×630)',
      passed: hasCustomOg || Boolean(ogImg),
      weight: 12,
      tipAr: 'اختار صورة واضحة بمقاس 1200×630 تظهر في واتساب وفيسبوك.',
      tipEn: 'Choose a clear 1200×630 image for WhatsApp and Facebook.',
      targetSection: 'social',
    },
    {
      id: 'alt_text',
      labelAr: 'وصف بديل للصورة الرئيسية (Alt Text)',
      labelEn: 'Hero image alt text',
      passed: hasAlt,
      weight: 8,
      tipAr: 'يساعد صور متجرك في الظهور داخل بحث صور جوجل.',
      tipEn: 'Helps your photos rank in Google Images.',
      targetSection: 'social',
    },
    {
      id: 'verification',
      labelAr: 'ربط إثبات الملكية (Google Search Console)',
      labelEn: 'Google Search Console verified',
      passed: hasVerification,
      weight: 10,
      tipAr: 'ألصق كود التحقق لمتابعة عدد الزيارات والكلمات التي تجلب عملاء.',
      tipEn: 'Paste verification code to monitor clicks and queries.',
      targetSection: 'verify',
    },
    {
      id: 'indexing',
      labelAr: 'السماح لجوجل بفهرسة المتجر',
      labelEn: 'Search engine indexing enabled',
      passed: allowIndex,
      weight: 5,
      tipAr: 'فعّل الفهرسة عند جاهزية متجرك للظهور في نتائج البحث.',
      tipEn: 'Enable indexing once your store is ready.',
      targetSection: 'verify',
    },
    {
      id: 'items_and_faq',
      labelAr: 'وصف وسيو المنتجات + أسئلة شائعة (FAQ)',
      labelEn: 'Product SEO & FAQ rich snippets',
      passed: productSeoOk && (hasFaq || seo.includeProductSchema !== false),
      weight: 15,
      tipAr: 'فعّل حقول جوجل للمنتجات واستخدم التوليد التلقائي لملء المنتجات الناقصة.',
      tipEn: 'Enable item SEO fields and auto-fill missing products.',
      targetSection: 'items',
    },
  ];

  const totalWeight = checks.reduce((sum, c) => sum + c.weight, 0);
  const earned = checks.reduce((sum, c) => sum + (c.passed ? c.weight : 0), 0);
  const score = Math.round((earned / Math.max(1, totalWeight)) * 100);
  const passedCount = checks.filter((c) => c.passed).length;
  const grade = score >= 80 ? 'excellent' : score >= 55 ? 'good' : 'needs_work';

  return { score, grade, passedCount, totalCount: checks.length, checks };
}

export function buildStoreStructuredDataJsonLd(
  project: StoreProject,
  canonicalUrl: string,
  seoOverride?: WebsiteSeo
): Record<string, unknown>[] {
  const seo = seoOverride || project.seo || { title: '', metaDescription: '', keywords: [], heroAltText: '' };
  const brand = project.analysis.brandName || 'Swift Store';
  const description = seo.metaDescription?.trim() || project.pages.heroSubheadline || project.analysis.description || '';
  const image = seo.ogImage || project.pages.heroImage || project.products[0]?.images[0] || undefined;

  const storeSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Store',
    name: brand,
    description,
    url: canonicalUrl,
    ...(image ? { image } : {}),
    ...(project.pages.whatsappNumber || project.pages.contactPhone
      ? { telephone: project.pages.whatsappNumber || project.pages.contactPhone }
      : {}),
    address: {
      '@type': 'PostalAddress',
      addressLocality: project.pages.location || 'Cairo',
      addressCountry: 'EG',
    },
  };

  const schemas: Record<string, unknown>[] = [storeSchema];

  if (seo.includeProductSchema !== false && project.products.length > 0) {
    for (const p of project.products.slice(0, 8)) {
      if (!p.price || p.price <= 0) continue;
      schemas.push({
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: p.seoTitle?.trim() || p.name,
        description: p.seoDescription?.trim() || p.description || p.name,
        ...(p.images[0] ? { image: [p.images[0]] } : {}),
        ...(p.sku ? { sku: p.sku } : {}),
        brand: {
          '@type': 'Brand',
          name: brand,
        },
        offers: {
          '@type': 'Offer',
          url: canonicalUrl,
          priceCurrency: p.currency || project.currency || 'EGP',
          price: p.price,
          availability:
            p.availability === 'out_of_stock'
              ? 'https://schema.org/OutOfStock'
              : 'https://schema.org/InStock',
        },
      });
    }
  }

  if (seo.includeFaqSchema !== false && (project.pages.faq || []).length > 0) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: project.pages.faq.slice(0, 10).map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: f.answer,
        },
      })),
    });
  }

  return schemas;
}

export function buildFullSeoMetaHtml(project: StoreProject, canonicalUrl: string, seoOverride?: WebsiteSeo): string {
  const seo = seoOverride || project.seo || { title: '', metaDescription: '', keywords: [], heroAltText: '' };
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const title = seo.title?.trim() || `${project.analysis.brandName} | ${project.analysis.businessCategory || 'Store'}`;
  const description = seo.metaDescription?.trim() || project.pages.heroSubheadline || `تسوق منتجات ${project.analysis.brandName}`;
  const ogImage = seo.ogImage || project.pages.heroImage || project.products[0]?.images[0] || '';
  const keywords = (seo.keywords || []).filter(Boolean).join(', ');
  const token = extractGoogleVerificationToken(seo.googleVerificationCode || '');
  const robots = seo.allowIndexing === false ? 'noindex, nofollow' : 'index, follow';

  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    keywords ? `<meta name="keywords" content="${esc(keywords)}" />` : '',
    `<meta name="robots" content="${robots}" />`,
    `<link rel="canonical" href="${esc(canonicalUrl)}" />`,
    token ? `<meta name="google-site-verification" content="${esc(token)}" />` : '',
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${esc(canonicalUrl)}" />`,
    `<meta property="og:site_name" content="${esc(project.analysis.brandName || 'Swift Store')}" />`,
    ogImage && !ogImage.startsWith('data:') ? `<meta property="og:image" content="${esc(ogImage)}" />` : '',
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(description)}" />`,
  ]
    .filter(Boolean)
    .join('\n');
}

function escapeXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildSitemapXml(project: StoreProject, baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const slug = encodeURIComponent(project.preview.slug);
  const lastmod = (project.updatedAt || new Date().toISOString()).slice(0, 10);
  const urls: Array<{ loc: string; priority: string; changefreq: string }> = [
    { loc: `${cleanBase}/?preview=${slug}`, priority: '1.0', changefreq: 'daily' },
  ];

  const publishedPages = (project.commerce?.landingPages || []).filter((lp) => lp.status === 'published');
  for (const lp of publishedPages) {
    urls.push({
      loc: `${cleanBase}/?preview=${slug}&lp=${encodeURIComponent(lp.slug)}`,
      priority: '0.8',
      changefreq: 'weekly',
    });
  }

  const visibleStorePages = (project.commerce?.storePages || []).filter((sp) => sp.visible);
  for (const sp of visibleStorePages) {
    urls.push({
      loc: `${cleanBase}/?preview=${slug}&sp=${encodeURIComponent(sp.slug)}`,
      priority: '0.6',
      changefreq: 'monthly',
    });
  }

  for (const p of project.products.slice(0, 100)) {
    urls.push({
      loc: `${cleanBase}/?preview=${slug}#product-${encodeURIComponent(p.id)}`,
      priority: '0.7',
      changefreq: 'weekly',
    });
  }

  const entries = urls
    .map(
      (u) =>
        `  <url>\n    <loc>${escapeXml(u.loc)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>`;
}

export function buildRobotsTxt(project: StoreProject, sitemapUrl: string): string {
  const allowIndex = project.seo?.allowIndexing !== false;
  if (!allowIndex) {
    return `User-agent: *\nDisallow: /\n`;
  }
  return `User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: ${sitemapUrl}\n`;
}
