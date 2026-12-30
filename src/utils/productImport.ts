import type { Product, ProductAvailability } from '../types/store';

export type ImportPlatformId =
  | 'shopify'
  | 'woocommerce'
  | 'easy_orders'
  | 'wuilt'
  | 'csv_excel';

export type ImportDuplicateMode = 'skip' | 'update' | 'create';

export interface ImportPlatformSpec {
  id: ImportPlatformId;
  nameAr: string;
  nameEn: string;
  shortDescAr: string;
  shortDescEn: string;
  supportsUrl: boolean;
  urlPlaceholder: string;
  stepsAr: string[];
  stepsEn: string[];
  accentBg: string;
  accentText: string;
}

export interface ColumnMapping {
  name: string;
  price: string;
  costPrice: string;
  description: string;
  category: string;
  sku: string;
  stockQty: string;
  images: string;
  variations: string;
  handle: string;
}

export interface ImportedProductDraft {
  key: string;
  name: string;
  description: string;
  price: number | null;
  costPrice: number | null;
  stockQty: number | null;
  category: string;
  sku: string;
  availability: ProductAvailability;
  images: string[];
  variations: string[];
  selected: boolean;
  duplicateOfId?: string;
}

export const IMPORT_PLATFORMS: ImportPlatformSpec[] = [
  {
    id: 'shopify',
    nameAr: 'Shopify',
    nameEn: 'Shopify',
    shortDescAr: 'استيراد مباشر عبر رابط المتجر أو ملف CSV المصدّر من Shopify.',
    shortDescEn: 'Import directly via store URL or Shopify CSV export.',
    supportsUrl: true,
    urlPlaceholder: 'https://your-brand.myshopify.com',
    stepsAr: [
      'افتح لوحة تحكم Shopify ← Products ← Export.',
      'اختر All products بصيغة CSV for Excel/Numbers وحمّل الملف.',
      'ارفعه هنا أو الصق رابط متجرك المباشر لمعاينة المنتجات قبل النقل.',
    ],
    stepsEn: [
      'Open Shopify Admin → Products → Export.',
      'Choose All products as CSV and download the file.',
      'Upload it here or paste your store URL to preview products first.',
    ],
    accentBg: 'bg-emerald-50 border-emerald-200',
    accentText: 'text-emerald-700',
  },
  {
    id: 'woocommerce',
    nameAr: 'WooCommerce',
    nameEn: 'WooCommerce',
    shortDescAr: 'استيراد من متاجر ووردبريس برابط المتجر أو ملف CSV.',
    shortDescEn: 'Import from WordPress WooCommerce via URL or CSV export.',
    supportsUrl: true,
    urlPlaceholder: 'https://your-store.com',
    stepsAr: [
      'من لوحة ووردبريس: المنتجات ← كل المنتجات ← تصدير (Export).',
      'اضغط Generate CSV لحفظ ملف المنتجات كامل بالصور والأسعار.',
      'ارفعه هنا أو أدخل رابط متجرك إذا كان الـ Store API مفتوحًا.',
    ],
    stepsEn: [
      'In WordPress Admin: Products → All Products → Export.',
      'Click Generate CSV to download products with images and prices.',
      'Upload the CSV here or enter your store URL if Store API is public.',
    ],
    accentBg: 'bg-purple-50 border-purple-200',
    accentText: 'text-purple-700',
  },
  {
    id: 'easy_orders',
    nameAr: 'Easy Orders',
    nameEn: 'Easy Orders',
    shortDescAr: 'انقل منتجاتك وأقسامك وأسعارك من ملف تصدير Easy Orders.',
    shortDescEn: 'Migrate products, categories, and prices from Easy Orders export.',
    supportsUrl: false,
    urlPlaceholder: '',
    stepsAr: [
      'افتح لوحة Easy Orders ← المنتجات ← تصدير Excel / CSV.',
      'ارفع الملف هنا وهنتعرف تلقائيًا على الاسم والسعر والصور والمخزون.',
      'راجع المنتجات المعروضة واضغط استيراد إلى متجرك.',
    ],
    stepsEn: [
      'Open Easy Orders dashboard → Products → Export Excel/CSV.',
      'Upload the file here; Arabic & English headers are mapped automatically.',
      'Review the preview list and click Import to your store.',
    ],
    accentBg: 'bg-sky-50 border-sky-200',
    accentText: 'text-sky-700',
  },
  {
    id: 'wuilt',
    nameAr: 'Wuilt',
    nameEn: 'Wuilt',
    shortDescAr: 'انقل كتالوج متجرك من Wuilt بملف Excel أو CSV بسهولة.',
    shortDescEn: 'Move your Wuilt catalog using an Excel or CSV file.',
    supportsUrl: false,
    urlPlaceholder: '',
    stepsAr: [
      'افتح لوحة Wuilt ← المنتجات ← تصدير (Export).',
      'حمّل ملف CSV أو Excel الذي يحتوي على منتجات متجرك.',
      'ارفعه هنا لمراجعة الأسعار والصور والمقاسات قبل الإضافة.',
    ],
    stepsEn: [
      'Open Wuilt dashboard → Products → Export.',
      'Download your store catalog as CSV or Excel.',
      'Upload it here to verify prices, images, and variants before saving.',
    ],
    accentBg: 'bg-indigo-50 border-indigo-200',
    accentText: 'text-indigo-700',
  },
  {
    id: 'csv_excel',
    nameAr: 'Excel / CSV (أي منصة)',
    nameEn: 'Excel / CSV (Any Platform)',
    shortDescAr: 'ارفع ملف Excel (.xlsx / .xls) أو CSV من أي منصة أخرى مع ربط الأعمدة.',
    shortDescEn: 'Upload any .xlsx, .xls, or .csv spreadsheet with column mapping.',
    supportsUrl: false,
    urlPlaceholder: '',
    stepsAr: [
      'حمّل قالب Excel/CSV الجاهز أو استخدم ملف المنتجات الحالي من منصتك.',
      'ارفع الملف واضبط ربط الأعمدة (الاسم، السعر، الصور، القسم) بضغطة.',
      'اضغط استيراد وهتظهر كل المنتجات فورًا داخل صفحة المنتجات.',
    ],
    stepsEn: [
      'Download our ready Excel/CSV template or use your current spreadsheet.',
      'Upload the file and confirm column mapping in one click.',
      'Click Import and all products appear immediately in your catalog.',
    ],
    accentBg: 'bg-amber-50 border-amber-200',
    accentText: 'text-amber-800',
  },
];

const HEADER_ALIASES: Record<keyof ColumnMapping, string[]> = {
  name: [
    'title',
    'name',
    'product name',
    'product title',
    'item name',
    'اسم المنتج',
    'المنتج',
    'الاسم',
    'عنوان المنتج',
    'اسم',
  ],
  price: [
    'variant price',
    'regular price',
    'price',
    'selling price',
    'sale price',
    'product price',
    'السعر',
    'سعر البيع',
    'سعر المنتج',
    'سعر',
    'الثمن',
  ],
  costPrice: [
    'cost per item',
    'cost price',
    'cost',
    'wholesale price',
    'سعر التكلفة',
    'التكلفة',
    'سعر الجملة',
  ],
  description: [
    'body (html)',
    'body',
    'description',
    'short description',
    'product description',
    'details',
    'الوصف',
    'وصف المنتج',
    'التفاصيل',
    'وصف',
  ],
  category: [
    'product category',
    'custom product type',
    'type',
    'categories',
    'category',
    'collection',
    'department',
    'القسم',
    'التصنيف',
    'الفئة',
    'النوع',
    'المجموعة',
  ],
  sku: [
    'variant sku',
    'sku',
    'code',
    'product code',
    'barcode',
    'variant barcode',
    'كود المنتج',
    'الرمز',
    'كود',
  ],
  stockQty: [
    'variant inventory qty',
    'inventory qty',
    'inventory',
    'stock',
    'stock quantity',
    'quantity',
    'qty',
    'الكمية',
    'المخزون',
    'العدد',
  ],
  images: [
    'image src',
    'images',
    'image',
    'image url',
    'photo',
    'photos',
    'thumbnail',
    'الصورة',
    'الصور',
    'رابط الصورة',
    'صورة المنتج',
    'صور',
  ],
  variations: [
    'option1 value',
    'options',
    'variants',
    'variant',
    'variations',
    'sizes',
    'size',
    'colors',
    'color',
    'المقاسات',
    'الألوان',
    'المتغيرات',
    'مقاس',
    'لون',
  ],
  handle: ['handle', 'slug', 'product slug', 'معرف الرابط'],
};

const ARABIC_DIGITS_MAP: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
  '٬': ',',
  '٫': '.',
};

function normalizeArabicDigits(input: string): string {
  return input.replace(/[٠-٩۰-۹٬٫]/g, (ch) => ARABIC_DIGITS_MAP[ch] ?? ch);
}

function normalizeHeaderKey(header: string): string {
  return header
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ');
}

export function normalizeProductKey(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export function stripHtmlToText(input: string): string {
  if (!input) return '';
  return String(input)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim()
    .slice(0, 900);
}

export function parsePriceValue(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && raw >= 0 ? Math.round(raw * 100) / 100 : null;
  }
  const normalized = normalizeArabicDigits(String(raw)).trim();
  if (!normalized) return null;
  // Remove currency symbols/letters and keep digits, comma, dot
  const numericOnly = normalized.replace(/[^\d.,-]/g, '').replace(/^-+/, '');
  if (!numericOnly) return null;

  let cleaned = numericOnly;
  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  if (lastComma > -1 && lastDot > -1) {
    if (lastComma > lastDot) {
      // European format: 1.250,50
      cleaned = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      // Standard format: 1,250.50
      cleaned = cleaned.replace(/,/g, '');
    }
  } else if (lastComma > -1) {
    const decimals = cleaned.length - lastComma - 1;
    cleaned = decimals === 2 ? cleaned.replace(',', '.') : cleaned.replace(/,/g, '');
  }

  const parsed = Number.parseFloat(cleaned);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 10_000_000) return null;
  return Math.round(parsed * 100) / 100;
}

export function parseIntegerValue(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  const str = normalizeArabicDigits(String(raw)).trim();
  if (!str) return null;
  const match = str.match(/-?\d+/);
  if (!match) return null;
  const n = Number.parseInt(match[0], 10);
  if (!Number.isFinite(n)) return null;
  return Math.max(0, Math.min(1_000_000, n));
}

export function sanitizeImageUrlList(raw: unknown): string[] {
  const candidates: string[] = [];
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === 'string') candidates.push(item);
      else if (item && typeof item === 'object' && 'src' in item) {
        candidates.push(String((item as { src?: unknown }).src || ''));
      }
    }
  } else if (typeof raw === 'string') {
    for (const part of raw.split(/[\n,|;]+/)) {
      candidates.push(part);
    }
  }

  const unique = new Set<string>();
  for (const c of candidates) {
    const trimmed = c.trim();
    if (!trimmed) continue;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        unique.add(parsed.toString());
      }
    } catch {
      // skip invalid or unsafe image URLs
    }
    if (unique.size >= 6) break;
  }
  return Array.from(unique);
}

function detectDelimiter(sample: string): string {
  const firstLine = sample.split(/\r?\n/, 1)[0] || '';
  const commaCount = (firstLine.match(/,/g) || []).length;
  const semiCount = (firstLine.match(/;/g) || []).length;
  const tabCount = (firstLine.match(/\t/g) || []).length;
  if (tabCount > commaCount && tabCount > semiCount) return '\t';
  if (semiCount > commaCount) return ';';
  return ',';
}

export function parseDelimitedText(input: string): {
  headers: string[];
  rows: Record<string, string>[];
} {
  const text = input.replace(/^\uFEFF/, '');
  if (!text.trim()) return { headers: [], rows: [] };

  const delimiter = detectDelimiter(text);
  const matrix: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      matrix.push(row);
      row = [];
      cell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      matrix.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c.length > 0)) {
    matrix.push(row);
  }

  const rawHeaders = (matrix[0] || []).map((h, idx) => h.replace(/^\uFEFF/, '').trim() || `column_${idx + 1}`);
  const rows: Record<string, string>[] = [];
  for (let r = 1; r < matrix.length; r += 1) {
    const values = matrix[r];
    if (!values || values.every((v) => !v.trim())) continue;
    const obj: Record<string, string> = {};
    for (let c = 0; c < rawHeaders.length; c += 1) {
      obj[rawHeaders[c]] = String(values[c] ?? '').trim();
    }
    rows.push(obj);
  }

  return { headers: rawHeaders, rows };
}

export function detectImportPlatform(headers: string[]): ImportPlatformId {
  const norm = new Set(headers.map(normalizeHeaderKey));
  if (norm.has('handle') && (norm.has('variant price') || norm.has('body (html)') || norm.has('image src'))) {
    return 'shopify';
  }
  if (norm.has('regular price') && (norm.has('in stock?') || norm.has('short description') || norm.has('published'))) {
    return 'woocommerce';
  }
  if (norm.has('sale price') && (norm.has('اسم المنتج') || norm.has('product name') || norm.has('thumb'))) {
    return 'easy_orders';
  }
  if (norm.has('compare price') || norm.has('wuilt id') || (norm.has('product title') && norm.has('inventory'))) {
    return 'wuilt';
  }
  return 'csv_excel';
}

export function autoMapColumns(headers: string[]): ColumnMapping {
  const mapping: ColumnMapping = {
    name: '',
    price: '',
    costPrice: '',
    description: '',
    category: '',
    sku: '',
    stockQty: '',
    images: '',
    variations: '',
    handle: '',
  };

  const normalizedHeaders = headers.map((raw) => ({ raw, norm: normalizeHeaderKey(raw) }));
  const usedHeaders = new Set<string>();

  for (const field of Object.keys(HEADER_ALIASES) as Array<keyof ColumnMapping>) {
    const aliases = HEADER_ALIASES[field];
    let match = '';
    for (const alias of aliases) {
      const exact = normalizedHeaders.find((h) => !usedHeaders.has(h.raw) && h.norm === alias);
      if (exact) {
        match = exact.raw;
        break;
      }
    }
    if (!match) {
      for (const alias of aliases) {
        const partial = normalizedHeaders.find(
          (h) => !usedHeaders.has(h.raw) && alias.length >= 3 && h.norm.includes(alias)
        );
        if (partial) {
          match = partial.raw;
          break;
        }
      }
    }
    if (match) {
      mapping[field] = match;
      usedHeaders.add(match);
    }
  }

  return mapping;
}

function buildDuplicateLookup(existingProducts: Product[]) {
  const byName = new Map<string, string>();
  const bySku = new Map<string, string>();
  for (const p of existingProducts) {
    const key = normalizeProductKey(p.name);
    if (key) byName.set(key, p.id);
    const skuKey = p.sku.trim().toLowerCase();
    if (skuKey) bySku.set(skuKey, p.id);
  }
  return { byName, bySku };
}

function resolveAvailability(stockQty: number | null): ProductAvailability {
  if (stockQty === null) return 'in_stock';
  if (stockQty <= 0) return 'out_of_stock';
  if (stockQty <= 5) return 'low_stock';
  return 'in_stock';
}

export function normalizeRowsToProducts(
  rows: Record<string, string>[],
  mapping: ColumnMapping,
  platform: ImportPlatformId,
  existingProducts: Product[] = []
): ImportedProductDraft[] {
  const { byName, bySku } = buildDuplicateLookup(existingProducts);
  const grouped = new Map<string, ImportedProductDraft>();
  const ordered: ImportedProductDraft[] = [];

  for (let idx = 0; idx < rows.length; idx += 1) {
    const row = rows[idx];
    const handleVal = mapping.handle ? String(row[mapping.handle] || '').trim() : '';
    const rawName = mapping.name ? String(row[mapping.name] || '').trim() : '';
    const rawImages = mapping.images ? sanitizeImageUrlList(row[mapping.images]) : [];
    const rawVariant = mapping.variations ? String(row[mapping.variations] || '').trim() : '';

    // Shopify exports extra images / variants on continuation rows sharing the same Handle
    if (platform === 'shopify' && handleVal && grouped.has(handleVal)) {
      const existing = grouped.get(handleVal)!;
      for (const img of rawImages) {
        if (!existing.images.includes(img) && existing.images.length < 6) {
          existing.images.push(img);
        }
      }
      if (rawVariant && rawVariant.toLowerCase() !== 'default title' && !existing.variations.includes(rawVariant) && existing.variations.length < 12) {
        existing.variations.push(rawVariant);
      }
      if (existing.price === null && mapping.price) {
        existing.price = parsePriceValue(row[mapping.price]);
      }
      const nextStock = mapping.stockQty ? parseIntegerValue(row[mapping.stockQty]) : null;
      if (nextStock !== null) {
        existing.stockQty = (existing.stockQty ?? 0) + nextStock;
        existing.availability = resolveAvailability(existing.stockQty);
      }
      continue;
    }

    if (!rawName) continue;

    const price = mapping.price ? parsePriceValue(row[mapping.price]) : null;
    const costPrice = mapping.costPrice ? parsePriceValue(row[mapping.costPrice]) : null;
    const stockQty = mapping.stockQty ? parseIntegerValue(row[mapping.stockQty]) : null;
    const description = mapping.description ? stripHtmlToText(row[mapping.description]) : '';
    const rawCat = mapping.category ? String(row[mapping.category] || '').trim() : '';
    const category = (rawCat.split('>').pop()?.split(',')[0] || rawCat || 'عام').trim().slice(0, 80);
    const sku = mapping.sku ? String(row[mapping.sku] || '').trim().slice(0, 40) : '';
    const variations = rawVariant
      ? rawVariant
          .split(/[,|/;]+/)
          .map((v) => v.trim())
          .filter((v) => v && v.toLowerCase() !== 'default title')
          .slice(0, 12)
      : [];

    const duplicateOfId =
      (sku && bySku.get(sku.toLowerCase())) || byName.get(normalizeProductKey(rawName)) || undefined;

    const draft: ImportedProductDraft = {
      key: `${platform}-${idx}-${handleVal || idx}`,
      name: rawName.slice(0, 140),
      description,
      price,
      costPrice,
      stockQty,
      category: category || 'عام',
      sku,
      availability: resolveAvailability(stockQty),
      images: rawImages,
      variations,
      selected: !duplicateOfId,
      duplicateOfId,
    };

    if (platform === 'shopify' && handleVal) {
      grouped.set(handleVal, draft);
    }
    ordered.push(draft);
    if (ordered.length >= 250) break;
  }

  return ordered;
}

export function parseShopifyJsonCatalog(
  payload: unknown,
  existingProducts: Product[] = []
): ImportedProductDraft[] {
  const list =
    payload && typeof payload === 'object' && Array.isArray((payload as { products?: unknown[] }).products)
      ? (payload as { products: unknown[] }).products
      : Array.isArray(payload)
        ? payload
        : [];
  const { byName, bySku } = buildDuplicateLookup(existingProducts);
  const out: ImportedProductDraft[] = [];

  for (let i = 0; i < list.length && out.length < 250; i += 1) {
    const item = list[i] as Record<string, unknown>;
    const name = String(item?.title || item?.name || '').trim();
    if (!name) continue;
    const variants = Array.isArray(item?.variants) ? (item.variants as Array<Record<string, unknown>>) : [];
    const firstVar = variants[0] || {};
    const price = parsePriceValue(firstVar.price ?? item?.price);
    const sku = String(firstVar.sku || item?.sku || '').trim().slice(0, 40);
    const varLabels = variants
      .map((v) => String(v?.title || '').trim())
      .filter((t) => t && t.toLowerCase() !== 'default title')
      .slice(0, 12);
    const images = sanitizeImageUrlList(item?.images);
    const category = String(item?.product_type || item?.category || 'عام').trim().slice(0, 80) || 'عام';
    const description = stripHtmlToText(String(item?.body_html || item?.description || ''));
    const duplicateOfId =
      (sku && bySku.get(sku.toLowerCase())) || byName.get(normalizeProductKey(name)) || undefined;

    out.push({
      key: `shopify-json-${item?.id || i}`,
      name: name.slice(0, 140),
      description,
      price,
      costPrice: null,
      stockQty: null,
      category,
      sku,
      availability: 'in_stock',
      images,
      variations: varLabels,
      selected: !duplicateOfId,
      duplicateOfId,
    });
  }
  return out;
}

export function parseWooCommerceStoreApiCatalog(
  payload: unknown,
  existingProducts: Product[] = []
): ImportedProductDraft[] {
  const list = Array.isArray(payload) ? payload : [];
  const { byName, bySku } = buildDuplicateLookup(existingProducts);
  const out: ImportedProductDraft[] = [];

  for (let i = 0; i < list.length && out.length < 250; i += 1) {
    const item = list[i] as Record<string, unknown>;
    const name = stripHtmlToText(String(item?.name || '')).trim();
    if (!name) continue;
    const pricesObj = (item?.prices && typeof item.prices === 'object'
      ? item.prices
      : {}) as Record<string, unknown>;
    const minorUnit = Number(pricesObj.currency_minor_unit ?? 2);
    const rawPriceNum = Number(pricesObj.price ?? NaN);
    const price = Number.isFinite(rawPriceNum)
      ? Math.round((rawPriceNum / Math.pow(10, Number.isFinite(minorUnit) ? minorUnit : 2)) * 100) / 100
      : parsePriceValue(item?.price);
    const images = sanitizeImageUrlList(item?.images);
    const categories = Array.isArray(item?.categories) ? (item.categories as Array<Record<string, unknown>>) : [];
    const category = String(categories[0]?.name || 'عام').trim().slice(0, 80) || 'عام';
    const sku = String(item?.sku || '').trim().slice(0, 40);
    const description = stripHtmlToText(String(item?.short_description || item?.description || ''));
    const duplicateOfId =
      (sku && bySku.get(sku.toLowerCase())) || byName.get(normalizeProductKey(name)) || undefined;

    out.push({
      key: `woo-api-${item?.id || i}`,
      name: name.slice(0, 140),
      description,
      price,
      costPrice: null,
      stockQty: null,
      category,
      sku,
      availability: item?.is_in_stock === false ? 'out_of_stock' : 'in_stock',
      images,
      variations: [],
      selected: !duplicateOfId,
      duplicateOfId,
    });
  }
  return out;
}

export function buildImportTemplateRows(): string[][] {
  return [
    ['name', 'price', 'category', 'description', 'sku', 'stock_qty', 'images', 'variations'],
    [
      'هودي قطن أوفر سايز',
      '850',
      'ملابس',
      'خامة قطن تقيلة مريحة مناسبة للخروج اليومي',
      'HD-101',
      '25',
      'https://example.com/hoodie.jpg',
      'M, L, XL',
    ],
    [
      'حقيبة كروس جلد طبيعي',
      '1250',
      'إكسسوارات',
      'تصميم عملي وأنيق مناسب لكل المناسبات',
      'BG-204',
      '12',
      'https://example.com/bag.jpg',
      'أسود, جملي',
    ],
  ];
}

function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildImportTemplateCsv(): string {
  const rows = buildImportTemplateRows();
  return `\uFEFF${rows.map((r) => r.map(escapeCsvCell).join(',')).join('\r\n')}`;
}

export function isPrivateOrReservedIpv4(ip: string): boolean {
  const parts = ip.split('.').map((p) => Number.parseInt(p, 10));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true;
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true;
  return false;
}

export function validateImportStoreUrl(
  rawUrl: string
): { ok: true; origin: string; url: string } | { ok: false; errorAr: string; errorEn: string } {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    return {
      ok: false,
      errorAr: 'من فضلك اكتب رابط المتجر أولًا.',
      errorEn: 'Please enter a store URL first.',
    };
  }
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    return {
      ok: false,
      errorAr: 'رابط المتجر غير صالح. مثال: https://brand.myshopify.com',
      errorEn: 'Invalid store URL. Example: https://brand.myshopify.com',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      ok: false,
      errorAr: 'الرابط لازم يبدأ بـ https:// أو http://',
      errorEn: 'URL must start with https:// or http://',
    };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.startsWith('[') ||
    host.includes(':')
  ) {
    return {
      ok: false,
      errorAr: 'هذا الرابط غير مسموح باستيراده لأسباب أمنية.',
      errorEn: 'This store host is blocked for security reasons.',
    };
  }

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) && isPrivateOrReservedIpv4(host)) {
    return {
      ok: false,
      errorAr: 'غير مسموح بالاتصال بعناوين داخلية أو خاصة.',
      errorEn: 'Private or internal IP addresses are not allowed.',
    };
  }

  return { ok: true, origin: parsed.origin, url: parsed.toString() };
}
