import type { CategoryItem, Product } from '../types/store';

const SAFE_IMG_RE = /^(https?:\/\/|\/|data:image\/(png|jpeg|jpg|webp|svg\+xml|gif);base64,)/i;

export function sanitizeCategorySlug(raw: string): string {
  const cleaned = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^\u0621-\u064Aa-z0-9-]+/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned.slice(0, 60) || 'category';
}

export function sanitizeCategoryImageUrl(raw: unknown): string {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (!SAFE_IMG_RE.test(s)) return '';
  if (s.startsWith('data:') && s.length > 350000) return '';
  return s.slice(0, 350000);
}

export function createUniqueCategorySlug(
  baseName: string,
  existing: CategoryItem[],
  excludeId?: string
): string {
  const base = sanitizeCategorySlug(baseName);
  const taken = new Set(
    existing.filter((c) => c.id !== excludeId).map((c) => c.slug.toLowerCase())
  );
  if (!taken.has(base)) return base;
  let i = 2;
  while (taken.has(`${base}-${i}`)) i += 1;
  return `${base}-${i}`.slice(0, 64);
}

export function sanitizeCategories(raw: unknown): CategoryItem[] {
  if (!Array.isArray(raw)) return [];
  const out: CategoryItem[] = [];
  const usedSlugs = new Set<string>();
  const usedNames = new Set<string>();

  for (const item of raw.slice(0, 80)) {
    if (!item || typeof item !== 'object') continue;
    const o = item as Record<string, unknown>;
    const name = String(o.name || '').trim().slice(0, 60);
    if (!name || usedNames.has(name.toLowerCase())) continue;
    usedNames.add(name.toLowerCase());

    let slug = sanitizeCategorySlug(String(o.slug || name));
    if (usedSlugs.has(slug)) {
      let n = 2;
      while (usedSlugs.has(`${slug}-${n}`)) n += 1;
      slug = `${slug}-${n}`;
    }
    usedSlugs.add(slug);

    const imageUrl = sanitizeCategoryImageUrl(o.imageUrl);
    const description = String(o.description || '').trim().slice(0, 220);
    const order =
      typeof o.order === 'number' && Number.isFinite(o.order) ? o.order : out.length;

    out.push({
      id: String(o.id || `cat-${Date.now()}-${out.length}`).slice(0, 56),
      name,
      slug,
      ...(imageUrl ? { imageUrl } : {}),
      ...(description ? { description } : {}),
      visible: o.visible !== false,
      featuredOnHome: o.featuredOnHome !== false,
      order,
      updatedAt: String(o.updatedAt || new Date().toISOString()),
    });
  }

  return out
    .sort((a, b) => a.order - b.order)
    .map((item, idx) => ({ ...item, order: idx }));
}

export interface CategoryStats {
  count: number;
  inStockCount: number;
  outOfStockCount: number;
  lowStockCount: number;
  inventoryValue: number;
  coverImageUrl: string;
}

export function computeCategoryStats(
  category: CategoryItem,
  products: Product[]
): CategoryStats {
  const targetName = category.name.trim().toLowerCase();
  const targetSlug = category.slug.trim().toLowerCase();

  let count = 0;
  let inStockCount = 0;
  let outOfStockCount = 0;
  let lowStockCount = 0;
  let inventoryValue = 0;
  let fallbackImg = '';

  for (const p of products) {
    const pCat = String(p.category || '').trim().toLowerCase();
    if (!pCat || (pCat !== targetName && pCat !== targetSlug)) continue;
    count += 1;
    const rawQty =
      typeof p.stockQty === 'number' && Number.isFinite(p.stockQty) ? p.stockQty : null;
    const isOut =
      p.availability === 'out_of_stock' || (rawQty !== null && rawQty <= 0);
    const isLow =
      !isOut && (p.availability === 'low_stock' || (rawQty !== null && rawQty <= 3));
    if (isOut) outOfStockCount += 1;
    else {
      inStockCount += 1;
      if (isLow) lowStockCount += 1;
    }
    const price = typeof p.price === 'number' && Number.isFinite(p.price) ? p.price : 0;
    const qtyForValue = rawQty !== null ? Math.max(0, rawQty) : isOut ? 0 : 1;
    inventoryValue += price * qtyForValue;
    const firstImg = Array.isArray(p.images) ? String(p.images[0] || '').trim() : '';
    if (!fallbackImg && firstImg) {
      fallbackImg = firstImg;
    }
  }

  return {
    count,
    inStockCount,
    outOfStockCount,
    lowStockCount,
    inventoryValue,
    coverImageUrl: category.imageUrl || fallbackImg,
  };
}

export function mergeCategoriesWithCatalog(
  saved: CategoryItem[],
  products: Product[]
): { merged: CategoryItem[]; inferredNames: string[] } {
  const out: CategoryItem[] = saved.map((c, idx) => ({ ...c, order: idx }));
  const known = new Set<string>();
  for (const c of out) {
    known.add(c.name.trim().toLowerCase());
    known.add(c.slug.trim().toLowerCase());
  }

  const inferredNames: string[] = [];
  for (const p of products) {
    const rawCat = String(p.category || '').trim();
    if (!rawCat) continue;
    const key = rawCat.toLowerCase();
    if (known.has(key)) continue;
    known.add(key);
    inferredNames.push(rawCat);
    const slug = createUniqueCategorySlug(rawCat, out);
    known.add(slug.toLowerCase());
    const firstImg = Array.isArray(p.images) ? String(p.images[0] || '').trim() : '';
    out.push({
      id: `cat-auto-${slug}`,
      name: rawCat.slice(0, 60),
      slug,
      ...(firstImg && SAFE_IMG_RE.test(firstImg) ? { imageUrl: firstImg } : {}),
      visible: true,
      featuredOnHome: true,
      order: out.length,
      updatedAt: new Date().toISOString(),
    });
  }

  return { merged: out, inferredNames };
}

export function getCategoryMonogram(name: string): string {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'C';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export const CATEGORY_STARTER_PACKS: Array<{
  id: string;
  labelAr: string;
  labelEn: string;
  namesAr: string[];
  namesEn: string[];
}> = [
  {
    id: 'fashion',
    labelAr: 'أزياء وملابس',
    labelEn: 'Fashion & Apparel',
    namesAr: ['الأكثر مبيعًا', 'وصل حديثًا', 'تيشيرتات وقمصان', 'بنطلونات', 'أحذية وإكسسوارات'],
    namesEn: ['Best Sellers', 'New Arrivals', 'Tops & Shirts', 'Bottoms', 'Shoes & Accessories'],
  },
  {
    id: 'beauty',
    labelAr: 'عناية وجمال',
    labelEn: 'Beauty & Care',
    namesAr: ['العناية بالبشرة', 'العناية بالشعر', 'عطور', 'مجموعات الهدايا'],
    namesEn: ['Skincare', 'Haircare', 'Fragrances', 'Gift Sets'],
  },
  {
    id: 'home',
    labelAr: 'منزل وديكور',
    labelEn: 'Home & Living',
    namesAr: ['ديكور منزلي', 'إضاءة', 'منسوجات ومفارش', 'مستلزمات المطبخ'],
    namesEn: ['Decor', 'Lighting', 'Linens', 'Kitchen Essentials'],
  },
  {
    id: 'electronics',
    labelAr: 'إلكترونيات',
    labelEn: 'Electronics',
    namesAr: ['سماعات', 'شواحن وكابلات', 'إكسسوارات موبايل', 'عروض الأسبوع'],
    namesEn: ['Audio', 'Chargers & Cables', 'Phone Accessories', 'Weekly Deals'],
  },
];
