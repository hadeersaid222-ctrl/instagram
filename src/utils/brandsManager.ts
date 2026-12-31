import type { BrandItem, Product } from '../types/store';

const SAFE_LOGO_RE = /^(https?:\/\/|\/|data:image\/(png|jpeg|jpg|webp|svg\+xml|gif);base64,)/i;

export function sanitizeBrandSlug(raw: string): string {
  const cleaned = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^\u0621-\u064Aa-z0-9-]+/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned.slice(0, 60) || 'brand';
}

export function sanitizeBrandLogoUrl(raw: unknown): string {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (!SAFE_LOGO_RE.test(s)) return '';
  // Guard huge inline base64 strings
  if (s.startsWith('data:') && s.length > 350000) return '';
  return s.slice(0, 350000);
}

export function createUniqueBrandSlug(
  baseName: string,
  existing: BrandItem[],
  excludeId?: string
): string {
  const base = sanitizeBrandSlug(baseName);
  const taken = new Set(
    existing
      .filter((b) => b.id !== excludeId)
      .map((b) => b.slug.toLowerCase())
  );
  if (!taken.has(base)) return base;
  let i = 2;
  while (taken.has(`${base}-${i}`)) i += 1;
  return `${base}-${i}`.slice(0, 64);
}

export function sanitizeBrands(raw: unknown): BrandItem[] {
  if (!Array.isArray(raw)) return [];
  const out: BrandItem[] = [];
  const usedSlugs = new Set<string>();
  const usedNames = new Set<string>();

  for (const item of raw.slice(0, 60)) {
    if (!item || typeof item !== 'object') continue;
    const o = item as Record<string, unknown>;
    const name = String(o.name || '').trim().slice(0, 60);
    if (!name || usedNames.has(name.toLowerCase())) continue;
    usedNames.add(name.toLowerCase());

    let slug = sanitizeBrandSlug(String(o.slug || name));
    if (usedSlugs.has(slug)) {
      let n = 2;
      while (usedSlugs.has(`${slug}-${n}`)) n += 1;
      slug = `${slug}-${n}`;
    }
    usedSlugs.add(slug);

    const logoUrl = sanitizeBrandLogoUrl(o.logoUrl);
    const description = String(o.description || '').trim().slice(0, 220);

    out.push({
      id: String(o.id || `brand-${Date.now()}-${out.length}`).slice(0, 56),
      name,
      slug,
      ...(logoUrl ? { logoUrl } : {}),
      ...(description ? { description } : {}),
      visible: o.visible !== false,
      featuredOnHome: o.featuredOnHome !== false,
      updatedAt: String(o.updatedAt || new Date().toISOString()),
    });
  }
  return out;
}

export function countProductsInBrand(brand: BrandItem, products: Product[]): number {
  const target = brand.name.trim().toLowerCase();
  const targetSlug = brand.slug.trim().toLowerCase();
  let count = 0;
  for (const p of products) {
    const b = String(p.brand || '').trim().toLowerCase();
    if (b && (b === target || b === targetSlug)) {
      count += 1;
    }
  }
  return count;
}

export function getBrandMonogram(name: string): string {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'M';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}
