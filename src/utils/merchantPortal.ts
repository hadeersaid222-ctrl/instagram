import type { Product } from '../types/store';

export interface ProductReadinessCheck {
  key: 'images' | 'name' | 'price' | 'description' | 'category';
  labelAr: string;
  labelEn: string;
  done: boolean;
}

export interface ProductReadinessResult {
  score: number;
  total: number;
  percent: number;
  checks: ProductReadinessCheck[];
  missingAr: string[];
  missingEn: string[];
}

export function sanitizeSubdomainSlug(raw: string): string {
  const clean = (raw || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 42);
  return clean || 'my-store';
}

export function extractRootDomain(previewDomain?: string): string {
  const cleaned = (previewDomain || 'swiftmynd.com')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .split('/')[0]
    .replace(/:\d+$/, '');

  if (!cleaned || cleaned === 'localhost' || /^(\d+\.){3}\d+$/.test(cleaned)) {
    return 'swiftmynd.com';
  }

  // Strip common preview/app/www prefixes so merchant stores live at <slug>.<rootDomain>
  const stripped = cleaned.replace(/^(preview|app|www)\./, '');
  return stripped || 'swiftmynd.com';
}

export function buildStoreSubdomainUrl(slug: string, previewDomain?: string): string {
  const safeSlug = sanitizeSubdomainSlug(slug);
  const root = extractRootDomain(previewDomain);
  return `https://${safeSlug}.${root}`;
}

export function buildMerchantAdminUrl(
  slug: string,
  previewDomain?: string,
  pathWithQuery = '/admin/products/new?welcome=1'
): string {
  const base = buildStoreSubdomainUrl(slug, previewDomain);
  const path = pathWithQuery.startsWith('/') ? pathWithQuery : `/${pathWithQuery}`;
  return `${base}${path}`;
}

export function resolveSubdomainFromHost(
  hostname: string,
  configuredRootDomain?: string
): string | null {
  const host = (hostname || '').toLowerCase().trim().replace(/:\d+$/, '');
  if (!host || host === 'localhost' || /^(\d+\.){3}\d+$/.test(host)) return null;
  if (host.endsWith('.run.app') || host.endsWith('.web.app') || host.endsWith('.firebaseapp.com')) {
    return null;
  }

  const root = extractRootDomain(configuredRootDomain);
  const reserved = new Set(['www', 'preview', 'api', 'app', 'admin', 'mail', 'cdn', 'static']);

  if (host.endsWith(`.${root}`)) {
    const sub = host.slice(0, -(root.length + 1));
    if (!sub || sub.includes('.') || reserved.has(sub)) return null;
    return sanitizeSubdomainSlug(sub);
  }

  // Generic wildcard fallback for custom 3-label domains like highclass85.matgarko.com
  const parts = host.split('.');
  if (parts.length === 3 && !reserved.has(parts[0])) {
    return sanitizeSubdomainSlug(parts[0]);
  }
  return null;
}

export function computeProductReadiness(input: {
  images: string[];
  name: string;
  price: string | number | null | undefined;
  description: string;
  category: string;
}): ProductReadinessResult {
  const parsedPrice = typeof input.price === 'number' ? input.price : Number(String(input.price ?? '').trim());
  const checks: ProductReadinessCheck[] = [
    {
      key: 'images',
      labelAr: 'الصور',
      labelEn: 'Images',
      done: Array.isArray(input.images) && input.images.some((u) => Boolean(u && u.trim())),
    },
    {
      key: 'name',
      labelAr: 'الاسم',
      labelEn: 'Name',
      done: (input.name || '').trim().length >= 2,
    },
    {
      key: 'price',
      labelAr: 'السعر',
      labelEn: 'Price',
      done: Number.isFinite(parsedPrice) && parsedPrice > 0,
    },
    {
      key: 'description',
      labelAr: 'الوصف',
      labelEn: 'Description',
      done: (input.description || '').trim().length >= 8,
    },
    {
      key: 'category',
      labelAr: 'القسم',
      labelEn: 'Category',
      done: (input.category || '').trim().length >= 2,
    },
  ];

  const score = checks.filter((c) => c.done).length;
  const total = checks.length;
  const missingAr = checks.filter((c) => !c.done).map((c) => c.labelAr);
  const missingEn = checks.filter((c) => !c.done).map((c) => c.labelEn);
  return {
    score,
    total,
    percent: Math.round((score / total) * 100),
    checks,
    missingAr,
    missingEn,
  };
}

export function summarizeCatalogTaxonomy(products: Product[]) {
  const categories = new Map<string, number>();
  const variations = new Map<string, number>();
  for (const p of products) {
    const cat = (p.category || 'عام').trim();
    categories.set(cat, (categories.get(cat) || 0) + 1);
    for (const v of p.variations || []) {
      const clean = v.trim();
      if (clean) variations.set(clean, (variations.get(clean) || 0) + 1);
    }
  }
  return {
    categories: Array.from(categories.entries()).map(([name, count]) => ({ name, count })),
    variations: Array.from(variations.entries()).map(([name, count]) => ({ name, count })),
  };
}
