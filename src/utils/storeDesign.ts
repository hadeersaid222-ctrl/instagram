import type {
  DesignBadgeStyle,
  DesignBodyFont,
  DesignBottomNavStyle,
  DesignButtonShape,
  DesignCardStyle,
  DesignCoverStyle,
  DesignFooterLayout,
  DesignHeaderLayout,
  DesignHeadingFont,
  DesignImageRatio,
  DesignLogoMode,
  DesignPageBg,
  DesignProductPageStyle,
  DesignRadiusPreset,
  DesignSectionHeadingStyle,
  DesignStoreMood,
  DesignTone,
  StoreDesignConfig,
  StoreProject,
} from '../types/store';

export interface DesignColorSwatch {
  id: string;
  labelAr: string;
  labelEn: string;
  hex: string;
  mood?: DesignStoreMood;
}

export const NICHE_PALETTES: DesignColorSwatch[] = [
  { id: 'general', labelAr: 'متنوع', labelEn: 'General', hex: '#262626' },
  { id: 'fashion', labelAr: 'أزياء', labelEn: 'Fashion', hex: '#1F2937' },
  { id: 'electronics', labelAr: 'إلكترونيات', labelEn: 'Electronics', hex: '#1D4ED8' },
  { id: 'beauty', labelAr: 'تجميل وعناية', labelEn: 'Beauty', hex: '#9D4EDD' },
  { id: 'food', labelAr: 'أطعمة ومشروبات', labelEn: 'Food & Drink', hex: '#C2410C' },
  { id: 'kids', labelAr: 'أطفال وألعاب', labelEn: 'Kids & Toys', hex: '#0D9488' },
  { id: 'home', labelAr: 'منزل وديكور', labelEn: 'Home & Decor', hex: '#6B4F3A' },
];

export const QUICK_COLOR_SWATCHES: DesignColorSwatch[] = [
  { id: 'neutral', labelAr: 'محايد', labelEn: 'Neutral', hex: '#262626' },
  { id: 'emerald', labelAr: 'أخضر زمردي', labelEn: 'Emerald', hex: '#047857' },
  { id: 'royal_blue', labelAr: 'أزرق ملكي', labelEn: 'Royal Blue', hex: '#1D4ED8' },
  { id: 'warm_orange', labelAr: 'برتقالي دافئ', labelEn: 'Warm Orange', hex: '#EA580C' },
  { id: 'berry', labelAr: 'توتي', labelEn: 'Berry', hex: '#BE123C' },
  { id: 'violet', labelAr: 'بنفسجي', labelEn: 'Violet', hex: '#6D28D9' },
];

export const HEADER_LAYOUT_OPTIONS: Array<{ id: DesignHeaderLayout; labelAr: string; labelEn: string }> = [
  { id: 'side', labelAr: 'الشعار على الجنب', labelEn: 'Logo Side' },
  { id: 'centered', labelAr: 'الشعار في النص', labelEn: 'Centered' },
  { id: 'overlay', labelAr: 'فوق الصورة', labelEn: 'Overlay' },
  { id: 'search_first', labelAr: 'البحث أولًا', labelEn: 'Search First' },
  { id: 'category_row', labelAr: 'صف الأقسام', labelEn: 'Category Row' },
  { id: 'category_circles', labelAr: 'دوائر الأقسام', labelEn: 'Category Circles' },
  { id: 'floating_pill', labelAr: 'كبسولة عائمة', labelEn: 'Floating Pill' },
  { id: 'minimal', labelAr: 'بسيط', labelEn: 'Minimal' },
];

export const TONE_OPTIONS: Array<{ id: DesignTone; labelAr: string; labelEn: string }> = [
  { id: 'light', labelAr: 'فاتح', labelEn: 'Light' },
  { id: 'brand', labelAr: 'بلون المتجر', labelEn: 'Brand' },
  { id: 'dark', labelAr: 'أسود', labelEn: 'Dark' },
];

export const LOGO_MODE_OPTIONS: Array<{ id: DesignLogoMode; labelAr: string; labelEn: string }> = [
  { id: 'both', labelAr: 'الشعار والاسم', labelEn: 'Logo & Name' },
  { id: 'logo_only', labelAr: 'الشعار فقط', labelEn: 'Logo Only' },
  { id: 'name_only', labelAr: 'الاسم فقط', labelEn: 'Name Only' },
];

export const CARD_STYLE_OPTIONS: Array<{ id: DesignCardStyle; labelAr: string; labelEn: string }> = [
  { id: 'bordered', labelAr: 'بإطار', labelEn: 'Bordered' },
  { id: 'soft', labelAr: 'خفيف', labelEn: 'Soft' },
  { id: 'minimal', labelAr: 'بسيط', labelEn: 'Minimal' },
  { id: 'overlay_card', labelAr: 'بطاقة على الصورة', labelEn: 'Overlay Card' },
  { id: 'horizontal', labelAr: 'أفقي', labelEn: 'Horizontal' },
  { id: 'with_variants', labelAr: 'بالألوان والمقاسات', labelEn: 'With Variants' },
  { id: 'with_qty', labelAr: 'بالكمية', labelEn: 'With Qty' },
  { id: 'with_brand', labelAr: 'بالماركة', labelEn: 'With Brand' },
];

export const BADGE_STYLE_OPTIONS: Array<{ id: DesignBadgeStyle; labelAr: string; labelEn: string }> = [
  { id: 'filled', labelAr: 'ملوّنة', labelEn: 'Filled' },
  { id: 'outlined', labelAr: 'مفرّغة', labelEn: 'Outlined' },
  { id: 'soft', labelAr: 'هادئة', labelEn: 'Soft' },
];

export const PAGE_BG_OPTIONS: Array<{ id: DesignPageBg; labelAr: string; labelEn: string }> = [
  { id: 'white', labelAr: 'أبيض', labelEn: 'White' },
  { id: 'brand_tint', labelAr: 'لون متجرك الفاتح', labelEn: 'Brand Tint' },
];

export const PRODUCT_PAGE_OPTIONS: Array<{ id: DesignProductPageStyle; labelAr: string; labelEn: string }> = [
  { id: 'standard', labelAr: 'عادية', labelEn: 'Standard' },
  { id: 'gallery', labelAr: 'معرض', labelEn: 'Gallery' },
];

export const COVER_STYLE_OPTIONS: Array<{ id: DesignCoverStyle; labelAr: string; labelEn: string }> = [
  { id: 'text_on_image', labelAr: 'الكلام على الصورة', labelEn: 'Text on Image' },
  { id: 'brand_card', labelAr: 'بطاقة بلون المتجر', labelEn: 'Brand Card' },
  { id: 'soft_card', labelAr: 'بطاقة هادئة', labelEn: 'Soft Card' },
];

export const STORE_MOOD_OPTIONS: Array<{
  id: DesignStoreMood;
  labelAr: string;
  labelEn: string;
  bgHint: string;
  accentHint?: string;
  isDark?: boolean;
}> = [
  { id: 'default', labelAr: 'عادي', labelEn: 'Classic', bgHint: '#FFFFFF' },
  { id: 'vitrine', labelAr: 'الفاترينة', labelEn: 'Vitrine', bgHint: '#FAFAF9' },
  { id: 'playroom', labelAr: 'أوضة اللعب', labelEn: 'Playroom', bgHint: '#FFFBEB', accentHint: '#F59E0B' },
  { id: 'poster', labelAr: 'البوستر', labelEn: 'Poster', bgHint: '#F8FAFC', accentHint: '#0F172A' },
  { id: 'magazine', labelAr: 'المجلة', labelEn: 'Magazine', bgHint: '#F7F5F2' },
  { id: 'night', labelAr: 'الليل', labelEn: 'Night', bgHint: '#0B1120', isDark: true },
  { id: 'fresh', labelAr: 'الطازج', labelEn: 'Fresh', bgHint: '#F0FDF4', accentHint: '#16A34A' },
  { id: 'routine', labelAr: 'الروتين', labelEn: 'Routine', bgHint: '#FDF2F8', accentHint: '#DB2777' },
  { id: 'maison', labelAr: 'ميزون', labelEn: 'Maison', bgHint: '#FAF5EF', accentHint: '#78350F' },
  { id: 'dibaj', labelAr: 'ديباج', labelEn: 'Dibaj', bgHint: '#FFF7ED', accentHint: '#9A3412' },
  { id: 'hyper', labelAr: 'هايبر', labelEn: 'Hyper', bgHint: '#EFF6FF', accentHint: '#2563EB' },
  { id: 'lab', labelAr: 'معمل', labelEn: 'Lab', bgHint: '#F1F5F9', accentHint: '#0284C7' },
  { id: 'craft', labelAr: 'صنعة', labelEn: 'Craft', bgHint: '#F5F0E6', accentHint: '#854D0E' },
  { id: 'warraq', labelAr: 'ورّاق', labelEn: 'Warraq', bgHint: '#FEFCE8', accentHint: '#44403C' },
  { id: 'stadium', labelAr: 'ملعب', labelEn: 'Stadium', bgHint: '#0F172A', accentHint: '#22C55E', isDark: true },
];

export const BOTTOM_NAV_OPTIONS: Array<{ id: DesignBottomNavStyle; labelAr: string; labelEn: string }> = [
  { id: 'full_bar', labelAr: 'شريط بعرض الشاشة', labelEn: 'Full Bar' },
  { id: 'floating', labelAr: 'عائم', labelEn: 'Floating' },
];

export const FOOTER_LAYOUT_OPTIONS: Array<{ id: DesignFooterLayout; labelAr: string; labelEn: string }> = [
  { id: 'columns', labelAr: 'أعمدة', labelEn: 'Columns' },
  { id: 'centered', labelAr: 'في المنتصف', labelEn: 'Centered' },
  { id: 'big_name', labelAr: 'الاسم كبير', labelEn: 'Big Brand Name' },
  { id: 'single_line', labelAr: 'سطر واحد', labelEn: 'Single Line' },
  { id: 'accordion', labelAr: 'أقسام تنفتح', labelEn: 'Expandable' },
  { id: 'shop_card', labelAr: 'بطاقة المحل', labelEn: 'Shop Card' },
];

export const BODY_FONT_OPTIONS: Array<{ id: DesignBodyFont; labelAr: string; family: string }> = [
  { id: 'Cairo', labelAr: 'Cairo', family: "'Cairo', sans-serif" },
  { id: 'Tajawal', labelAr: 'Tajawal', family: "'Tajawal', sans-serif" },
  { id: 'Almarai', labelAr: 'Almarai', family: "'Almarai', sans-serif" },
  { id: 'IBM Plex Sans Arabic', labelAr: 'IBM Plex', family: "'IBM Plex Sans Arabic', sans-serif" },
  { id: 'Rubik', labelAr: 'Rubik', family: "'Rubik', sans-serif" },
  { id: 'Readex Pro', labelAr: 'Readex Pro', family: "'Readex Pro', sans-serif" },
  { id: 'Noto Kufi Arabic', labelAr: 'Noto Kufi', family: "'Noto Kufi Arabic', sans-serif" },
  { id: 'Changa', labelAr: 'Changa', family: "'Changa', sans-serif" },
  { id: 'system', labelAr: 'خط الجهاز', family: "system-ui, -apple-system, sans-serif" },
];

export const HEADING_FONT_OPTIONS: Array<{ id: DesignHeadingFont; labelAr: string; family: string }> = [
  { id: 'same', labelAr: 'نفس الخط', family: 'inherit' },
  { id: 'Amiri', labelAr: 'أميري', family: "'Amiri', serif" },
  { id: 'El Messiri', labelAr: 'المسيري', family: "'El Messiri', sans-serif" },
  { id: 'Reem Kufi', labelAr: 'ريم كوفي', family: "'Reem Kufi', sans-serif" },
  { id: 'Lalezar', labelAr: 'لاله زار', family: "'Lalezar', cursive" },
  { id: 'Marhey', labelAr: 'مرحي', family: "'Marhey', cursive" },
  { id: 'Aref Ruqaa', labelAr: 'خط اليد', family: "'Aref Ruqaa', serif" },
];

export const SECTION_HEADING_OPTIONS: Array<{
  id: DesignSectionHeadingStyle;
  labelAr: string;
  labelEn: string;
}> = [
  { id: 'side', labelAr: 'على الجانب', labelEn: 'Side' },
  { id: 'centered', labelAr: 'في المنتصف', labelEn: 'Centered' },
  { id: 'lined', labelAr: 'بين خطين', labelEn: 'Between Lines' },
  { id: 'accent_bar', labelAr: 'بشريط ملوّن', labelEn: 'Accent Bar' },
  { id: 'large_simple', labelAr: 'كبيرة وبسيطة', labelEn: 'Large Minimal' },
];

export const RADIUS_OPTIONS: Array<{ id: DesignRadiusPreset; labelAr: string; px: number }> = [
  { id: 'none', labelAr: 'مستقيمة', px: 0 },
  { id: 'sm', labelAr: 'خفيفة', px: 6 },
  { id: 'md', labelAr: 'متوسطة', px: 10 },
  { id: 'lg', labelAr: 'ناعمة', px: 14 },
  { id: 'xl', labelAr: 'مستديرة', px: 18 },
  { id: 'full', labelAr: 'دائرية', px: 24 },
];

export const BUTTON_SHAPE_OPTIONS: Array<{ id: DesignButtonShape; labelAr: string; labelEn: string }> = [
  { id: 'match_radius', labelAr: 'مثل الحواف', labelEn: 'Match Radius' },
  { id: 'pill', labelAr: 'كبسولة', labelEn: 'Pill' },
];

export const IMAGE_RATIO_OPTIONS: Array<{ id: DesignImageRatio; labelAr: string; labelEn: string }> = [
  { id: 'square', labelAr: 'مربع', labelEn: 'Square 1:1' },
  { id: 'portrait_3_4', labelAr: 'طولي 3:4', labelEn: 'Portrait 3:4' },
];

export function normalizeHex(hex: string, fallback = '#262626'): string {
  const s = String(hex || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(s)) {
    const r = s[1];
    const g = s[2];
    const b = s[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = normalizeHex(hex).slice(1);
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${clamp(r).toString(16).padStart(2, '0')}${clamp(g).toString(16).padStart(2, '0')}${clamp(b).toString(16).padStart(2, '0')}`.toUpperCase();
}

export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const srgb = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const l1 = getRelativeLuminance(hexA);
  const l2 = getRelativeLuminance(hexB);
  const light = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return Math.round(((light + 0.05) / (dark + 0.05)) * 10) / 10;
}

export function deriveBrandColorTokens(primaryHex: string) {
  const primary = normalizeHex(primaryHex);
  const { r, g, b } = hexToRgb(primary);
  const darker = rgbToHex(r * 0.78, g * 0.78, b * 0.78);
  const tint = rgbToHex(r + (255 - r) * 0.93, g + (255 - g) * 0.93, b + (255 - b) * 0.93);
  const softBorder = rgbToHex(r + (255 - r) * 0.76, g + (255 - g) * 0.76, b + (255 - b) * 0.76);
  const whiteRatio = getContrastRatio(primary, '#FFFFFF');
  const darkRatio = getContrastRatio(primary, '#111111');
  const useDarkText = darkRatio > whiteRatio;
  return {
    primary,
    darker,
    tint,
    softBorder,
    buttonText: useDarkText ? '#111111' : '#FFFFFF',
    contrastRatio: Math.max(whiteRatio, darkRatio),
  };
}

export function sanitizeCustomCss(raw: unknown): string {
  const input = String(raw || '').slice(0, 8000);
  if (!input.trim()) return '';
  return input
    .replace(/<\/?style[^>]*>/gi, '')
    .replace(/@import[^;]*;?/gi, '')
    .replace(/url\s*\([^)]*\)/gi, '')
    .replace(/expression\s*\([^)]*\)/gi, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/behavior\s*:[^;]*;?/gi, '')
    .trim();
}

export function getRadiusPx(preset: DesignRadiusPreset): number {
  return RADIUS_OPTIONS.find((r) => r.id === preset)?.px ?? 14;
}

export function getFontFamilyCss(bodyFont: DesignBodyFont): string {
  return BODY_FONT_OPTIONS.find((f) => f.id === bodyFont)?.family ?? "'IBM Plex Sans Arabic', sans-serif";
}

export function getHeadingFontFamilyCss(headingFont: DesignHeadingFont, bodyFont: DesignBodyFont): string {
  if (headingFont === 'same') return getFontFamilyCss(bodyFont);
  return HEADING_FONT_OPTIONS.find((f) => f.id === headingFont)?.family ?? getFontFamilyCss(bodyFont);
}

export function createDefaultStoreDesign(primaryColor = '#262626'): StoreDesignConfig {
  return {
    primaryColor: normalizeHex(primaryColor),
    paletteId: 'general',
    headerLayout: 'side',
    headerTone: 'light',
    logoMode: 'both',
    cardStyle: 'bordered',
    badgeStyle: 'filled',
    pageBg: 'white',
    productPageStyle: 'standard',
    coverStyle: 'brand_card',
    storeMood: 'default',
    bottomNavStyle: 'full_bar',
    footerLayout: 'columns',
    footerTone: 'light',
    bodyFont: 'IBM Plex Sans Arabic',
    headingFont: 'same',
    sectionHeadingStyle: 'large_simple',
    radiusPreset: 'lg',
    buttonShape: 'match_radius',
    imageRatio: 'square',
    showAnnouncement: true,
    showFloatingWhatsapp: true,
    customCss: '',
  };
}

function pickEnum<T extends string>(val: unknown, allowed: readonly T[], fallback: T): T {
  return typeof val === 'string' && (allowed as readonly string[]).includes(val) ? (val as T) : fallback;
}

export function sanitizeStoreDesign(raw: unknown, fallback?: StoreDesignConfig): StoreDesignConfig {
  const base = fallback || createDefaultStoreDesign();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const o = raw as Record<string, unknown>;
  return {
    primaryColor: normalizeHex(String(o.primaryColor ?? base.primaryColor), base.primaryColor),
    paletteId: String(o.paletteId ?? base.paletteId ?? 'general').slice(0, 32),
    headerLayout: pickEnum(o.headerLayout, HEADER_LAYOUT_OPTIONS.map((x) => x.id), base.headerLayout),
    headerTone: pickEnum(o.headerTone, TONE_OPTIONS.map((x) => x.id), base.headerTone),
    logoMode: pickEnum(o.logoMode, LOGO_MODE_OPTIONS.map((x) => x.id), base.logoMode),
    cardStyle: pickEnum(o.cardStyle, CARD_STYLE_OPTIONS.map((x) => x.id), base.cardStyle),
    badgeStyle: pickEnum(o.badgeStyle, BADGE_STYLE_OPTIONS.map((x) => x.id), base.badgeStyle),
    pageBg: pickEnum(o.pageBg, PAGE_BG_OPTIONS.map((x) => x.id), base.pageBg),
    productPageStyle: pickEnum(o.productPageStyle, PRODUCT_PAGE_OPTIONS.map((x) => x.id), base.productPageStyle),
    coverStyle: pickEnum(o.coverStyle, COVER_STYLE_OPTIONS.map((x) => x.id), base.coverStyle),
    storeMood: pickEnum(o.storeMood, STORE_MOOD_OPTIONS.map((x) => x.id), base.storeMood),
    bottomNavStyle: pickEnum(o.bottomNavStyle, BOTTOM_NAV_OPTIONS.map((x) => x.id), base.bottomNavStyle),
    footerLayout: pickEnum(o.footerLayout, FOOTER_LAYOUT_OPTIONS.map((x) => x.id), base.footerLayout),
    footerTone: pickEnum(o.footerTone, TONE_OPTIONS.map((x) => x.id), base.footerTone),
    bodyFont: pickEnum(o.bodyFont, BODY_FONT_OPTIONS.map((x) => x.id), base.bodyFont),
    headingFont: pickEnum(o.headingFont, HEADING_FONT_OPTIONS.map((x) => x.id), base.headingFont),
    sectionHeadingStyle: pickEnum(
      o.sectionHeadingStyle,
      SECTION_HEADING_OPTIONS.map((x) => x.id),
      base.sectionHeadingStyle
    ),
    radiusPreset: pickEnum(o.radiusPreset, RADIUS_OPTIONS.map((x) => x.id), base.radiusPreset),
    buttonShape: pickEnum(o.buttonShape, BUTTON_SHAPE_OPTIONS.map((x) => x.id), base.buttonShape),
    imageRatio: pickEnum(o.imageRatio, IMAGE_RATIO_OPTIONS.map((x) => x.id), base.imageRatio),
    showAnnouncement:
      typeof o.showAnnouncement === 'boolean' ? o.showAnnouncement : base.showAnnouncement,
    showFloatingWhatsapp:
      typeof o.showFloatingWhatsapp === 'boolean'
        ? o.showFloatingWhatsapp
        : base.showFloatingWhatsapp,
    customCss: o.customCss !== undefined ? sanitizeCustomCss(o.customCss) : base.customCss || '',
  };
}

export function getEffectiveStoreDesign(project: Pick<StoreProject, 'analysis' | 'commerce'>): StoreDesignConfig {
  const base = createDefaultStoreDesign(project.analysis.colors?.primary || '#262626');
  return project.commerce?.storeDesign ? sanitizeStoreDesign(project.commerce.storeDesign, base) : base;
}
