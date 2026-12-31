import type { CurrencyCode, CurrencyFormat, StoreCommerceConfig, TeamMember, TeamRole } from '../types/store.ts';

export const CURRENCY_LABELS: Record<CurrencyCode, { ar: string; en: string; symbolAr: string; symbolEn: string }> = {
  EGP: { ar: 'جنيه مصري', en: 'Egyptian Pound', symbolAr: 'ج.م', symbolEn: 'EGP' },
  SAR: { ar: 'ريال سعودي', en: 'Saudi Riyal', symbolAr: 'ر.س', symbolEn: 'SAR' },
  AED: { ar: 'درهم إماراتي', en: 'UAE Dirham', symbolAr: 'د.إ', symbolEn: 'AED' },
  USD: { ar: 'دولار أمريكي', en: 'US Dollar', symbolAr: '$', symbolEn: '$' },
  EUR: { ar: 'يورو', en: 'Euro', symbolAr: '€', symbolEn: '€' },
};

export const STORE_COUNTRIES: Array<{ code: string; nameAr: string; nameEn: string; defaultCurrency: CurrencyCode }> = [
  { code: 'EG', nameAr: 'مصر', nameEn: 'Egypt', defaultCurrency: 'EGP' },
  { code: 'SA', nameAr: 'السعودية', nameEn: 'Saudi Arabia', defaultCurrency: 'SAR' },
  { code: 'AE', nameAr: 'الإمارات', nameEn: 'UAE', defaultCurrency: 'AED' },
  { code: 'KW', nameAr: 'الكويت', nameEn: 'Kuwait', defaultCurrency: 'USD' },
  { code: 'QA', nameAr: 'قطر', nameEn: 'Qatar', defaultCurrency: 'USD' },
  { code: 'JO', nameAr: 'الأردن', nameEn: 'Jordan', defaultCurrency: 'USD' },
];

export function formatPricePreview(
  amount: number,
  currency: CurrencyCode,
  format: CurrencyFormat = 'symbol_after',
  lang: 'ar' | 'en' = 'ar'
): string {
  const safeAmount = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  const formattedNum = safeAmount.toLocaleString(lang === 'ar' ? 'en-US' : 'en-US', {
    maximumFractionDigits: 0,
  });
  const meta = CURRENCY_LABELS[currency] || CURRENCY_LABELS.EGP;
  const sym = lang === 'ar' ? meta.symbolAr : meta.symbolEn;
  if (format === 'symbol_before') return `${sym} ${formattedNum}`;
  if (format === 'code') return `${formattedNum} ${currency}`;
  return `${formattedNum} ${sym}`;
}

export function hasActivePaymentMethod(commerce?: Partial<StoreCommerceConfig>): boolean {
  const cod = commerce?.codEnabled !== false;
  const partialCod = Boolean(commerce?.partialCodEnabled);
  const instapay = Boolean(commerce?.instapayEnabled);
  const vodafone = Boolean(commerce?.vodafoneCashEnabled);
  return cod || partialCod || instapay || vodafone;
}

export function getPaymentStatusLabel(
  commerce?: Partial<StoreCommerceConfig>,
  lang: 'ar' | 'en' = 'ar'
): { label: string; active: boolean } {
  const active = hasActivePaymentMethod(commerce);
  if (lang === 'ar') {
    return { label: active ? 'مفعّل' : 'متوقف', active };
  }
  return { label: active ? 'Active' : 'Paused', active };
}

export function getShippingBadgeLabel(
  freeShippingThreshold: number | undefined,
  lang: 'ar' | 'en' = 'ar'
): { label: string; isFreeShipping: boolean } {
  const isFree = typeof freeShippingThreshold === 'number' && freeShippingThreshold > 0;
  if (lang === 'ar') {
    return { label: isFree ? 'شحن مجاني' : 'حسب المنطقة', isFreeShipping: isFree };
  }
  return { label: isFree ? 'Free shipping' : 'By zone', isFreeShipping: isFree };
}

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  if (!trimmed) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function isValidHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function sanitizeTeamMembers(input: unknown): TeamMember[] {
  if (!Array.isArray(input)) return [];
  const allowedRoles: TeamRole[] = ['owner', 'orders_agent', 'catalog_manager'];
  const seenEmails = new Set<string>();
  const result: TeamMember[] = [];
  for (let i = 0; i < Math.min(input.length, 20); i += 1) {
    const raw = input[i] as Partial<TeamMember> | null | undefined;
    if (!raw || typeof raw !== 'object') continue;
    const name = String(raw.name || '').trim().slice(0, 80);
    const email = String(raw.email || '').trim().toLowerCase().slice(0, 120);
    if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) continue;
    if (seenEmails.has(email)) continue;
    seenEmails.add(email);
    const role: TeamRole = allowedRoles.includes(raw.role as TeamRole) ? (raw.role as TeamRole) : 'orders_agent';
    result.push({
      id: String(raw.id || `tm-${Date.now()}-${i}`).slice(0, 60),
      name,
      email,
      role,
      addedAt: String(raw.addedAt || new Date().toISOString()),
    });
  }
  return result;
}
