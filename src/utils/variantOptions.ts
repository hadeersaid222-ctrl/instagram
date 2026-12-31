import type {
  Product,
  ProductVariantDisplayType,
  ProductVariantOption,
  StoreProject,
  VariantOptionValue,
} from '../types/store';

export interface VariantOptionTemplate {
  id: string;
  nameAr: string;
  descAr: string;
  displayType: ProductVariantDisplayType;
  values: Array<{ label: string; colorHex?: string }>;
}

export const DEFAULT_COLOR_SWATCHES: Array<{ label: string; colorHex: string }> = [
  { label: 'أسود', colorHex: '#111827' },
  { label: 'أبيض', colorHex: '#FFFFFF' },
  { label: 'بيج', colorHex: '#D6C4A8' },
  { label: 'كحلي', colorHex: '#1E3A8A' },
  { label: 'زيتي', colorHex: '#4D7C0F' },
  { label: 'أحمر', colorHex: '#DC2626' },
  { label: 'وردي', colorHex: '#EC4899' },
  { label: 'رمادي', colorHex: '#6B7280' },
  { label: 'بني', colorHex: '#78350F' },
];

export const VARIANT_OPTION_TEMPLATES: VariantOptionTemplate[] = [
  {
    id: 'clothing_sizes',
    nameAr: 'مقاسات ملابس',
    descAr: 'XS, S, M, L, XL, XXL',
    displayType: 'buttons',
    values: ['XS', 'S', 'M', 'L', 'XL', 'XXL'].map((label) => ({ label })),
  },
  {
    id: 'shoe_sizes',
    nameAr: 'مقاسات أحذية',
    descAr: 'من 37 إلى 45',
    displayType: 'buttons',
    values: ['37', '38', '39', '40', '41', '42', '43', '44', '45'].map((label) => ({ label })),
  },
  {
    id: 'colors_basic',
    nameAr: 'الألوان الأساسية',
    descAr: 'دوائر ألوان جاهزة (أسود، أبيض، بيج، كحلي...)',
    displayType: 'color',
    values: DEFAULT_COLOR_SWATCHES,
  },
  {
    id: 'perfume_sizes',
    nameAr: 'أحجام عطور / سوائل',
    descAr: '30ml, 50ml, 100ml',
    displayType: 'buttons',
    values: ['30ml', '50ml', '100ml', '200ml'].map((label) => ({ label })),
  },
  {
    id: 'material',
    nameAr: 'الخامة',
    descAr: 'قطن، كتان، جلد طبيعي، حرير',
    displayType: 'dropdown',
    values: ['قطن 100%', 'كتان', 'جلد طبيعي', 'حرير', 'جينز'].map((label) => ({ label })),
  },
  {
    id: 'storage',
    nameAr: 'السعة / التخزين',
    descAr: '64GB, 128GB, 256GB, 512GB',
    displayType: 'buttons',
    values: ['64GB', '128GB', '256GB', '512GB'].map((label) => ({ label })),
  },
  {
    id: 'weight',
    nameAr: 'الوزن',
    descAr: '250 جرام، 500 جرام، 1 كيلو',
    displayType: 'dropdown',
    values: ['250 جرام', '500 جرام', '1 كيلو', '2 كيلو'].map((label) => ({ label })),
  },
];

export function sanitizeHexColor(raw: unknown): string | undefined {
  const s = String(raw || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(s)) {
    return `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`.toUpperCase();
  }
  return undefined;
}

export function createDefaultVariantOptions(): ProductVariantOption[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'opt-color',
      name: 'اللون',
      displayType: 'color',
      isSystem: true,
      values: DEFAULT_COLOR_SWATCHES.slice(0, 6).map((v, i) => ({
        id: `val-color-${i}`,
        label: v.label,
        colorHex: v.colorHex,
      })),
      updatedAt: now,
    },
    {
      id: 'opt-size',
      name: 'المقاس',
      displayType: 'buttons',
      isSystem: true,
      values: ['S', 'M', 'L', 'XL', 'XXL'].map((label, i) => ({
        id: `val-size-${i}`,
        label,
      })),
      updatedAt: now,
    },
  ];
}

export function sanitizeVariantOptions(raw: unknown): ProductVariantOption[] {
  if (!Array.isArray(raw)) return [];
  const out: ProductVariantOption[] = [];
  const usedNames = new Set<string>();
  for (const item of raw.slice(0, 20)) {
    if (!item || typeof item !== 'object') continue;
    const o = item as Record<string, unknown>;
    const name = String(o.name || '').trim().slice(0, 50);
    if (!name || usedNames.has(name.toLowerCase())) continue;
    usedNames.add(name.toLowerCase());

    const displayType: ProductVariantDisplayType =
      o.displayType === 'color' || o.displayType === 'dropdown' ? o.displayType : 'buttons';

    const usedLabels = new Set<string>();
    const values: VariantOptionValue[] = Array.isArray(o.values)
      ? o.values
          .slice(0, 40)
          .map((v, idx): VariantOptionValue | null => {
            if (!v || typeof v !== 'object') return null;
            const vo = v as Record<string, unknown>;
            const label = String(vo.label || '').trim().slice(0, 40);
            if (!label || usedLabels.has(label.toLowerCase())) return null;
            usedLabels.add(label.toLowerCase());
            const colorHex = displayType === 'color' ? sanitizeHexColor(vo.colorHex) || '#262626' : undefined;
            return {
              id: String(vo.id || `val-${out.length}-${idx}`).slice(0, 48),
              label,
              ...(colorHex ? { colorHex } : {}),
            };
          })
          .filter((x): x is VariantOptionValue => Boolean(x))
      : [];

    out.push({
      id: String(o.id || `opt-${Date.now()}-${out.length}`).slice(0, 48),
      name,
      displayType,
      values,
      isSystem: Boolean(o.isSystem),
      updatedAt: String(o.updatedAt || new Date().toISOString()),
    });
  }
  return out;
}

export function getEffectiveVariantOptions(project: Pick<StoreProject, 'commerce'>): ProductVariantOption[] {
  if (Array.isArray(project.commerce?.variantOptions) && project.commerce.variantOptions.length > 0) {
    return project.commerce.variantOptions;
  }
  return createDefaultVariantOptions();
}

export function countProductsUsingOption(option: ProductVariantOption, products: Product[]): number {
  const labels = option.values.map((v) => v.label.trim().toLowerCase()).filter(Boolean);
  if (labels.length === 0) return 0;
  let count = 0;
  for (const p of products) {
    const prodVars = (p.variations || []).map((v) => String(v || '').trim().toLowerCase());
    if (prodVars.some((pv) => labels.some((lbl) => pv === lbl || pv.includes(lbl)))) {
      count += 1;
    }
  }
  return count;
}

export function parseBulkOptionValues(
  rawText: string,
  displayType: ProductVariantDisplayType,
  existing: VariantOptionValue[]
): VariantOptionValue[] {
  const tokens = rawText
    .split(/[,،\n]+/)
    .map((s) => s.trim().slice(0, 40))
    .filter(Boolean);
  const used = new Set(existing.map((e) => e.label.toLowerCase()));
  const next = [...existing];
  for (const tok of tokens) {
    if (used.has(tok.toLowerCase()) || next.length >= 40) continue;
    used.add(tok.toLowerCase());
    const presetHex =
      displayType === 'color'
        ? DEFAULT_COLOR_SWATCHES.find((c) => c.label === tok)?.colorHex || '#262626'
        : undefined;
    next.push({
      id: `val-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: tok,
      ...(presetHex ? { colorHex: presetHex } : {}),
    });
  }
  return next;
}
