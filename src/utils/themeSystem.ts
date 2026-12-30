import type { StoreProject } from '../types/store.ts';
import type {
  DeveloperAccount,
  MarketplaceApp,
  MarketplaceCategory,
  MarketplaceSettings,
  MarketplaceTheme,
  SecurityIssue,
  SubscriptionPlanTier,
  ThemeFileRecord,
  ThemeFolder,
  ThemeLanguage,
  ThemePlanCapabilities,
  ThemePreviewPage,
  ThemeValidationResult,
} from '../types/themeSystem.ts';

export const THEME_FOLDERS: ThemeFolder[] = [
  'layout',
  'templates',
  'sections',
  'snippets',
  'assets',
  'config',
  'locales',
];

export const THEME_FOLDER_META: Record<ThemeFolder, { labelAr: string; labelEn: string }> = {
  layout: { labelAr: 'الهيكل الرئيسي (layout/)', labelEn: 'layout/' },
  templates: { labelAr: 'القوالب (templates/)', labelEn: 'templates/' },
  sections: { labelAr: 'الأقسام (sections/)', labelEn: 'sections/' },
  snippets: { labelAr: 'المكونات الصغيرة (snippets/)', labelEn: 'snippets/' },
  assets: { labelAr: 'الأصول والأنماط (assets/)', labelEn: 'assets/' },
  config: { labelAr: 'إعدادات الثيم (config/)', labelEn: 'config/' },
  locales: { labelAr: 'الترجمات (locales/)', labelEn: 'locales/' },
};

export const REQUIRED_THEME_FILES = [
  'layout/theme.html',
  'templates/index.html',
  'assets/theme.css',
  'config/settings_data.json',
];

export const ALLOWED_EXTENSIONS = new Set(['.html', '.css', '.js', '.json', '.txt', '.svg']);
export const MAX_THEME_FILE_BYTES = 200_000;
export const MAX_THEME_TOTAL_BYTES = 2_000_000;
export const MAX_THEME_FILES = 60;

export const MARKETPLACE_CATEGORIES: Array<{
  id: MarketplaceCategory | 'all';
  labelAr: string;
  labelEn: string;
}> = [
  { id: 'all', labelAr: 'الكل', labelEn: 'All' },
  { id: 'fashion', labelAr: 'أزياء وموضة', labelEn: 'Fashion' },
  { id: 'electronics', labelAr: 'إلكترونيات', labelEn: 'Electronics' },
  { id: 'cosmetics', labelAr: 'تجميل وعناية', labelEn: 'Cosmetics' },
  { id: 'perfumes', labelAr: 'عطور', labelEn: 'Perfumes' },
  { id: 'furniture', labelAr: 'أثاث', labelEn: 'Furniture' },
  { id: 'home_accessories', labelAr: 'إكسسوارات منزلية', labelEn: 'Home Accessories' },
  { id: 'general_business', labelAr: 'أعمال عامة', labelEn: 'General Business' },
];

export function getThemePlanCapabilities(plan: SubscriptionPlanTier): ThemePlanCapabilities {
  if (plan === 'business') {
    return {
      plan: 'business',
      labelAr: 'باقة Business',
      labelEn: 'Business Plan',
      colorsAndFonts: 'full',
      sectionCustomization: 'full',
      codeEditorMode: 'full',
      canUploadZip: true,
      canInstallMarketplaceThemes: true,
      developerHubAccess: 'independent',
    };
  }
  if (plan === 'growth') {
    return {
      plan: 'growth',
      labelAr: 'باقة Growth',
      labelEn: 'Growth Plan',
      colorsAndFonts: 'full',
      sectionCustomization: 'full',
      codeEditorMode: 'readonly',
      canUploadZip: false,
      canInstallMarketplaceThemes: true,
      developerHubAccess: 'independent',
    };
  }
  return {
    plan: 'starter',
    labelAr: 'باقة Starter',
    labelEn: 'Starter Plan',
    colorsAndFonts: 'full',
    sectionCustomization: 'limited',
    codeEditorMode: 'none',
    canUploadZip: false,
    canInstallMarketplaceThemes: true,
    developerHubAccess: 'independent',
  };
}

export function detectThemeLanguage(filePath: string): ThemeLanguage {
  const lower = filePath.toLowerCase();
  if (lower.endsWith('.css')) return 'css';
  if (lower.endsWith('.js')) return 'javascript';
  if (lower.endsWith('.json')) return 'json';
  return 'html';
}

export function normalizeThemePath(rawPath: string): string {
  return String(rawPath || '')
    .trim()
    .replace(/\\/g, '/')
    .replace(/^\.\/+/, '');
}

export function validateThemePath(rawPath: string): { ok: boolean; normalized: string; reason?: string } {
  const normalized = normalizeThemePath(rawPath);
  if (!normalized || normalized.includes('\0')) {
    return { ok: false, normalized, reason: 'Invalid or empty file path.' };
  }
  if (normalized.startsWith('/') || normalized.includes('..') || /^[a-zA-Z]:/.test(normalized)) {
    return { ok: false, normalized, reason: 'Path traversal or absolute paths are blocked.' };
  }
  const parts = normalized.split('/');
  if (parts.length !== 2) {
    return { ok: false, normalized, reason: 'Files must live directly inside a valid theme folder (e.g. sections/header.html).' };
  }
  const [folder, filename] = parts;
  if (!THEME_FOLDERS.includes(folder as ThemeFolder)) {
    return { ok: false, normalized, reason: `Unsupported theme folder: ${folder}/` };
  }
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
    return { ok: false, normalized, reason: `Unsafe characters in filename: ${filename}` };
  }
  const dot = filename.lastIndexOf('.');
  const ext = dot >= 0 ? filename.slice(dot).toLowerCase() : '';
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return { ok: false, normalized, reason: `File type not allowed: ${ext || 'none'}` };
  }
  return { ok: true, normalized };
}

const DANGEROUS_PATTERNS: Array<{
  rule: string;
  severity: 'error' | 'warning';
  regex: RegExp;
  messageAr: string;
  messageEn: string;
}> = [
  {
    rule: 'no_eval',
    severity: 'error',
    regex: /\b(eval|Function)\s*\(/i,
    messageAr: 'ممنوع استخدام eval() أو Function() لأسباب أمنية.',
    messageEn: 'eval() and new Function() are blocked for security.',
  },
  {
    rule: 'no_storage_or_cookie',
    severity: 'error',
    regex: /\b(document\.cookie|localStorage|sessionStorage)\b/i,
    messageAr: 'ممنوع وصول الثيم إلى الكوكيز أو التخزين المحلي للوحة التحكم.',
    messageEn: 'Theme code cannot access cookies, localStorage, or sessionStorage.',
  },
  {
    rule: 'no_parent_escape',
    severity: 'error',
    regex: /\b(window\.parent|window\.top|parent\.document|top\.location)\b/i,
    messageAr: 'ممنوع محاولة اختراق إطار المعاينة المعزول (Sandbox).',
    messageEn: 'Sandbox escape attempts (window.parent / window.top) are blocked.',
  },
  {
    rule: 'no_admin_api',
    severity: 'error',
    regex: /\/api\/(admin|developer|projects\/.*\/theme|media)/i,
    messageAr: 'ممنوع اتصال كود الثيم بمسارات الإدارة أو API الخاصة.',
    messageEn: 'Theme code cannot call internal admin or private API routes.',
  },
  {
    rule: 'no_secret_tokens',
    severity: 'error',
    regex: /(GEMINI_API_KEY|ADMIN_PASSCODE|sk-[a-zA-Z0-9]{16,}|AIza[0-9A-Za-z\-_]{20,})/,
    messageAr: 'تم اكتشاف مفتاح API أو سر حساس داخل الملفات.',
    messageEn: 'Potential API key or secret detected in theme files.',
  },
  {
    rule: 'no_external_script',
    severity: 'warning',
    regex: /<script[^>]+src=["']https?:\/\//i,
    messageAr: 'تحذير: يوجد سكربت خارجي، يفضّل إبقاء الأكواد محلية داخل assets/.',
    messageEn: 'External script tag detected; prefer local assets inside assets/.',
  },
  {
    rule: 'no_dynamic_xhr',
    severity: 'warning',
    regex: /\b(XMLHttpRequest|fetch\s*\()\b/i,
    messageAr: 'تحذير: تم رصد طلب شبكة (fetch/XHR) — لن يعمل داخل بيئة العزل الآمنة.',
    messageEn: 'Network request detected; blocked inside the sandboxed preview.',
  },
];

export function scanCodeForSecurityIssues(filePath: string, content: string): SecurityIssue[] {
  const issues: SecurityIssue[] = [];
  if (typeof content !== 'string') return issues;

  if (filePath.endsWith('.json')) {
    try {
      JSON.parse(content);
    } catch {
      issues.push({
        severity: 'error',
        file: filePath,
        rule: 'invalid_json',
        messageAr: `صيغة JSON غير صالحة داخل ${filePath}.`,
        messageEn: `Invalid JSON syntax in ${filePath}.`,
      });
    }
  }

  for (const check of DANGEROUS_PATTERNS) {
    if (check.regex.test(content)) {
      issues.push({
        severity: check.severity,
        file: filePath,
        rule: check.rule,
        messageAr: check.messageAr,
        messageEn: check.messageEn,
      });
    }
  }
  return issues;
}

export function validateThemeArchiveFiles(
  files: Record<string, string>,
  requireAllCore = true
): ThemeValidationResult {
  const errors: SecurityIssue[] = [];
  const warnings: SecurityIssue[] = [];
  const entries = Object.entries(files || {});
  let totalBytes = 0;

  if (entries.length === 0) {
    errors.push({
      severity: 'error',
      file: '/',
      rule: 'empty_theme',
      messageAr: 'ملف الثيم فارغ ولا يحتوي على ملفات.',
      messageEn: 'Theme package contains no valid files.',
    });
  }
  if (entries.length > MAX_THEME_FILES) {
    errors.push({
      severity: 'error',
      file: '/',
      rule: 'too_many_files',
      messageAr: `عدد الملفات يتجاوز الحد الأقصى (${MAX_THEME_FILES}).`,
      messageEn: `File count exceeds maximum (${MAX_THEME_FILES}).`,
    });
  }

  const normalizedKeys = new Set<string>();
  for (const [rawPath, content] of entries) {
    const pathCheck = validateThemePath(rawPath);
    if (!pathCheck.ok) {
      errors.push({
        severity: 'error',
        file: rawPath,
        rule: 'unsafe_path',
        messageAr: `مسار أو امتداد غير مسموح: ${rawPath}`,
        messageEn: pathCheck.reason || `Unsafe file path: ${rawPath}`,
      });
      continue;
    }
    normalizedKeys.add(pathCheck.normalized);
    const bytes = new TextEncoder().encode(String(content ?? '')).length;
    totalBytes += bytes;
    if (bytes > MAX_THEME_FILE_BYTES) {
      errors.push({
        severity: 'error',
        file: pathCheck.normalized,
        rule: 'file_too_large',
        messageAr: `حجم الملف أكبر من الحد المسموح (${Math.round(MAX_THEME_FILE_BYTES / 1000)}KB).`,
        messageEn: `File exceeds size limit (${Math.round(MAX_THEME_FILE_BYTES / 1000)}KB).`,
      });
      continue;
    }
    const codeIssues = scanCodeForSecurityIssues(pathCheck.normalized, String(content ?? ''));
    for (const issue of codeIssues) {
      if (issue.severity === 'error') errors.push(issue);
      else warnings.push(issue);
    }
  }

  if (totalBytes > MAX_THEME_TOTAL_BYTES) {
    errors.push({
      severity: 'error',
      file: '/',
      rule: 'archive_too_large',
      messageAr: 'إجمالي حجم الثيم يتجاوز الحد المسموح (2MB).',
      messageEn: 'Total theme size exceeds 2MB limit.',
    });
  }

  const missingRequiredFiles = requireAllCore
    ? REQUIRED_THEME_FILES.filter((req) => !normalizedKeys.has(req))
    : [];
  for (const missing of missingRequiredFiles) {
    errors.push({
      severity: 'error',
      file: missing,
      rule: 'missing_required',
      messageAr: `ملف أساسي مفقود: ${missing}`,
      messageEn: `Required file missing: ${missing}`,
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    missingRequiredFiles,
    fileCount: entries.length,
    totalBytes,
  };
}

export function buildThemeFileTree(files: Record<string, string>): ThemeFileRecord[] {
  const now = new Date().toISOString();
  return Object.entries(files)
    .map(([filePath, content]) => {
      const normalized = normalizeThemePath(filePath);
      const [folder, ...rest] = normalized.split('/');
      return {
        path: normalized,
        folder: (THEME_FOLDERS.includes(folder as ThemeFolder) ? folder : 'assets') as ThemeFolder,
        name: rest.join('/') || normalized,
        language: detectThemeLanguage(normalized),
        content,
        updatedAt: now,
      };
    })
    .sort((a, b) => {
      const fa = THEME_FOLDERS.indexOf(a.folder);
      const fb = THEME_FOLDERS.indexOf(b.folder);
      if (fa !== fb) return fa - fb;
      return a.name.localeCompare(b.name);
    });
}

export function calculateRevenueSplit(grossAmountEgp: number, platformCommissionPercent = 20) {
  const safeGross = Math.max(0, Number(grossAmountEgp) || 0);
  const clampedPct = Math.min(50, Math.max(5, Number(platformCommissionPercent) || 20));
  const platformFeeEgp = Math.round(((safeGross * clampedPct) / 100) * 100) / 100;
  const developerShareEgp = Math.round((safeGross - platformFeeEgp) * 100) / 100;
  return {
    grossAmountEgp: safeGross,
    platformCommissionPercent: clampedPct,
    platformFeeEgp,
    developerShareEgp,
  };
}

export function applyRefundToDeveloperBalances(
  dev: Pick<DeveloperAccount, 'pendingBalanceEgp' | 'availableBalanceEgp' | 'totalEarnedEgp' | 'totalSalesCount'>,
  developerShareEgp: number
) {
  const share = Math.max(0, Number(developerShareEgp) || 0);
  const deductFromPending = Math.min(dev.pendingBalanceEgp, share);
  const remaining = Math.round((share - deductFromPending) * 100) / 100;
  const nextPending = Math.round((dev.pendingBalanceEgp - deductFromPending) * 100) / 100;
  const nextAvailable = Math.round((dev.availableBalanceEgp - remaining) * 100) / 100;
  return {
    pendingBalanceEgp: nextPending,
    availableBalanceEgp: Math.max(0, nextAvailable),
    totalEarnedEgp: Math.max(0, Math.round((dev.totalEarnedEgp - share) * 100) / 100),
    totalSalesCount: Math.max(0, dev.totalSalesCount - 1),
  };
}

function escapeHtml(text: string): string {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeColor(raw: unknown, fallback: string): string {
  return typeof raw === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(raw.trim()) ? raw.trim() : fallback;
}

export function createDefaultThemeFiles(
  project?: Pick<StoreProject, 'analysis' | 'pages' | 'currency'>,
  overrides?: { primary?: string; secondary?: string; accent?: string; surface?: string; font?: string }
): Record<string, string> {
  const brand = project?.analysis.brandName || 'Swift Store';
  const primary = safeColor(overrides?.primary || project?.analysis.colors.primary, '#0B1120');
  const secondary = safeColor(overrides?.secondary || project?.analysis.colors.secondary, '#2563EB');
  const accent = safeColor(overrides?.accent || project?.analysis.colors.accent, '#4F46E5');
  const surface = safeColor(overrides?.surface || project?.analysis.colors.surface, '#F6F7FB');
  const announcement = project?.pages.announcementText || 'شحن سريع لجميع المحافظات المصرية — الدفع عند الاستلام';
  const headline = project?.pages.heroHeadline || `أهلًا بكم في ${brand}`;
  const subheadline = project?.pages.heroSubheadline || 'منتجات مختارة بعناية مع تجربة شراء سريعة ومنظمة.';
  const currency = project?.currency || 'EGP';
  const font = overrides?.font || 'IBM Plex Sans Arabic';

  return {
    'layout/theme.html': `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>{{store.name}}</title>
</head>
<body class="swift-body">
  {{section.announcement-bar}}
  {{section.header}}
  <main class="swift-main">
    {{content_for_layout}}
  </main>
  {{section.footer}}
</body>
</html>`,

    'templates/index.html': `{{section.hero-banner}}
{{section.promotional-banner}}
{{section.countdown-timer}}
<section class="swift-section">
  <div class="swift-section-head">
    <h2>الأكثر مبيعًا</h2>
    <span class="swift-badge">تشكيلة مختارة</span>
  </div>
  <div class="swift-grid">{{products.grid}}</div>
</section>
{{section.product-reviews}}
{{section.faq}}`,

    'templates/product.html': `{{section.product-details}}
{{section.countdown-timer}}
{{section.product-reviews}}
<section class="swift-section">
  <div class="swift-section-head">
    <h2>منتجات مشابهة</h2>
  </div>
  <div class="swift-grid">{{products.grid}}</div>
</section>`,

    'templates/category.html': `<section class="swift-section">
  <div class="swift-category-banner">
    <p class="swift-eyebrow">تصفّح حسب القسم</p>
    <h1>{{store.category}}</h1>
    <p>اكتشف أفضل منتجات {{store.name}} بأسعار واضحة وتوصيل لجميع المحافظات.</p>
  </div>
  <div class="swift-filters">
    <span class="swift-chip active">الكل</span>
    <span class="swift-chip">الأكثر طلبًا</span>
    <span class="swift-chip">وصل حديثًا</span>
    <span class="swift-chip">عروض خاصة</span>
  </div>
  <div class="swift-grid">{{products.grid}}</div>
</section>`,

    'templates/cart.html': `{{section.shopping-cart}}`,

    'sections/announcement-bar.html': `<div class="swift-announcement">
  <span>{{store.announcement}}</span>
</div>`,

    'sections/header.html': `<header class="swift-header">
  <div class="swift-brand">
    <span class="swift-logo-dot"></span>
    <strong>{{store.name}}</strong>
  </div>
  {{section.navigation}}
  <a href="#cart" class="swift-cart-btn">السلة (2)</a>
</header>`,

    'sections/navigation.html': `<nav class="swift-nav">
  <a href="#home">الرئيسية</a>
  <a href="#category">الأقسام</a>
  <a href="#offers">العروض</a>
  <a href="#faq">الأسئلة</a>
</nav>`,

    'sections/hero-banner.html': `<section class="swift-hero">
  <div class="swift-hero-copy">
    <span class="swift-eyebrow">Swift Store AI Theme</span>
    <h1 dir="auto">{{store.headline}}</h1>
    <p dir="auto">{{store.subheadline}}</p>
    <div class="swift-hero-actions">
      {{snippet.button}}
    </div>
  </div>
</section>`,

    'sections/promotional-banner.html': `<section class="swift-promo">
  <div>
    <strong>عرض نهاية الأسبوع</strong>
    <span>خصم 15% على الطلب الأول بكود WELCOME15</span>
  </div>
  <span class="swift-promo-tag">شحن سريع</span>
</section>`,

    'sections/product-card.html': `<article class="swift-card">
  <div class="swift-card-media">
    <img src="{{product.image}}" alt="{{product.name}}" />
    <span class="swift-card-tag">{{product.category}}</span>
  </div>
  <div class="swift-card-body">
    <h3>{{product.name}}</h3>
    {{snippet.rating-stars}}
    {{snippet.price-badge}}
    <button class="swift-add-btn" type="button">أضف للسلة</button>
  </div>
</article>`,

    'sections/product-details.html': `<section class="swift-pdp">
  <div class="swift-pdp-media">
    <img src="{{product.image}}" alt="{{product.name}}" />
  </div>
  <div class="swift-pdp-info">
    <span class="swift-eyebrow">{{product.category}}</span>
    <h1>{{product.name}}</h1>
    {{snippet.rating-stars}}
    <div class="swift-pdp-price">{{product.price}} {{store.currency}}</div>
    <p>{{product.description}}</p>
    <div class="swift-size-row">
      <span class="swift-chip active">M</span>
      <span class="swift-chip">L</span>
      <span class="swift-chip">XL</span>
    </div>
    <button class="swift-primary-btn" type="button">اطلب الآن — الدفع عند الاستلام</button>
  </div>
</section>`,

    'sections/shopping-cart.html': `<section class="swift-cart">
  <h1>سلة المشتريات</h1>
  <div class="swift-cart-layout">
    <div class="swift-cart-items">{{cart.items}}</div>
    <aside class="swift-cart-summary">
      <h3>ملخص الطلب</h3>
      <div class="swift-summary-row"><span>الإجمالي الفرعي</span><strong>{{cart.subtotal}} {{store.currency}}</strong></div>
      <div class="swift-summary-row"><span>الشحن التقديري</span><strong>55 {{store.currency}}</strong></div>
      <div class="swift-summary-row total"><span>الإجمالي</span><strong>{{cart.total}} {{store.currency}}</strong></div>
      <button class="swift-primary-btn" type="button">إتمام الطلب عبر المتجر</button>
    </aside>
  </div>
</section>`,

    'sections/countdown-timer.html': `<section class="swift-countdown">
  <span>ينتهي العرض خلال</span>
  <div class="swift-timer-boxes" dir="ltr">
    <div><strong data-timer-h>04</strong><small>ساعة</small></div>
    <div><strong data-timer-m>22</strong><small>دقيقة</small></div>
    <div><strong data-timer-s>48</strong><small>ثانية</small></div>
  </div>
</section>`,

    'sections/product-reviews.html': `<section class="swift-reviews">
  <h2>آراء عملائنا</h2>
  <div class="swift-reviews-grid">
    <div class="swift-review-card">
      <strong>سارة محمود</strong>
      <p>الخامة ممتازة والتغليف شيك جدًا ووصلني تاني يوم.</p>
    </div>
    <div class="swift-review-card">
      <strong>أحمد خالد</strong>
      <p>تجربة الطلب أسهل بكتير من الرسائل، أكيد هكرر الشراء.</p>
    </div>
  </div>
</section>`,

    'sections/faq.html': `<section class="swift-faq" id="faq">
  <h2>الأسئلة الشائعة</h2>
  <div class="swift-faq-item">
    <strong>هل يوجد دفع عند الاستلام؟</strong>
    <p>نعم، يمكنك المعاينة والدفع عند الاستلام في جميع المحافظات.</p>
  </div>
  <div class="swift-faq-item">
    <strong>كم مدة التوصيل؟</strong>
    <p>من 24 إلى 72 ساعة حسب المحافظة.</p>
  </div>
</section>`,

    'sections/footer.html': `<footer class="swift-footer">
  <p>© 2026 {{store.name}} — مدعوم بمنصة Swift Store AI</p>
</footer>`,

    'snippets/price-badge.html': `<div class="swift-price">{{product.price}} {{store.currency}}</div>`,

    'snippets/button.html': `<button class="swift-primary-btn" type="button">تسوّق التشكيلة الآن</button>`,

    'snippets/rating-stars.html': `<div class="swift-stars" aria-label="4.9 out of 5">★★★★★ <span>(4.9)</span></div>`,

    'assets/theme.css': `:root {
  --swift-primary: ${primary};
  --swift-secondary: ${secondary};
  --swift-accent: ${accent};
  --swift-surface: ${surface};
  --swift-ink: #0b1120;
  --swift-muted: #475569;
  --swift-border: #e2e8f0;
  --swift-radius: 16px;
}

* { box-sizing: border-box; }
body.swift-body {
  margin: 0;
  font-family: '${font}', system-ui, -apple-system, sans-serif;
  background: var(--swift-surface);
  color: var(--swift-ink);
  line-height: 1.6;
}
.swift-announcement {
  background: var(--swift-primary);
  color: #fff;
  text-align: center;
  padding: 8px 16px;
  font-size: 12px;
  font-weight: 700;
}
.swift-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 24px;
  background: #fff;
  border-bottom: 1px solid var(--swift-border);
}
.swift-brand { display: flex; align-items: center; gap: 10px; font-size: 16px; }
.swift-logo-dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--swift-secondary), var(--swift-accent));
}
.swift-nav { display: flex; gap: 18px; font-size: 13px; font-weight: 600; }
.swift-nav a { color: var(--swift-muted); text-decoration: none; }
.swift-cart-btn {
  padding: 8px 14px;
  border-radius: 999px;
  background: var(--swift-primary);
  color: #fff;
  text-decoration: none;
  font-size: 12px;
  font-weight: 700;
}
.swift-main { max-width: 1120px; margin: 0 auto; padding: 24px 20px 48px; }
.swift-hero {
  border-radius: 24px;
  padding: 44px 32px;
  background: linear-gradient(135deg, var(--swift-primary) 0%, var(--swift-secondary) 100%);
  color: #fff;
}
.swift-eyebrow {
  display: inline-block;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.04em;
  opacity: 0.9;
  margin-bottom: 8px;
}
.swift-hero h1 { margin: 0 0 10px; font-size: clamp(24px, 4vw, 38px); line-height: 1.25; }
.swift-hero p { margin: 0 0 20px; max-width: 560px; opacity: 0.92; font-size: 14px; }
.swift-primary-btn {
  border: 0;
  cursor: pointer;
  padding: 12px 22px;
  border-radius: 12px;
  font-weight: 800;
  font-size: 13px;
  background: var(--swift-secondary);
  color: #fff;
}
.swift-hero .swift-primary-btn { background: #fff; color: var(--swift-primary); }
.swift-promo {
  margin-top: 18px;
  padding: 14px 20px;
  border-radius: 14px;
  background: #fff;
  border: 1px solid var(--swift-border);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 13px;
}
.swift-promo-tag {
  padding: 4px 10px;
  border-radius: 999px;
  background: #eff6ff;
  color: var(--swift-secondary);
  font-size: 11px;
  font-weight: 800;
}
.swift-countdown {
  margin-top: 18px;
  padding: 14px 20px;
  border-radius: 14px;
  background: #0f172a;
  color: #fff;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 13px;
  font-weight: 700;
}
.swift-timer-boxes { display: flex; gap: 8px; }
.swift-timer-boxes div {
  background: rgba(255,255,255,0.12);
  border-radius: 10px;
  padding: 6px 10px;
  text-align: center;
  min-width: 54px;
}
.swift-timer-boxes small { display: block; font-size: 10px; opacity: 0.75; }
.swift-section { margin-top: 28px; }
.swift-section-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.swift-section-head h2 { margin: 0; font-size: 20px; }
.swift-badge {
  font-size: 11px;
  font-weight: 700;
  color: var(--swift-secondary);
  background: #eff6ff;
  padding: 4px 10px;
  border-radius: 999px;
}
.swift-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; }
.swift-card {
  background: #fff;
  border: 1px solid var(--swift-border);
  border-radius: var(--swift-radius);
  overflow: hidden;
}
.swift-card-media { position: relative; aspect-ratio: 1 / 1; background: #e2e8f0; }
.swift-card-media img { width: 100%; height: 100%; object-fit: cover; display: block; }
.swift-card-tag {
  position: absolute;
  top: 10px;
  right: 10px;
  background: rgba(255,255,255,0.92);
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 700;
}
.swift-card-body { padding: 14px; display: grid; gap: 6px; }
.swift-card-body h3 { margin: 0; font-size: 14px; }
.swift-stars { color: #f59e0b; font-size: 12px; }
.swift-stars span { color: var(--swift-muted); }
.swift-price { font-size: 14px; font-weight: 800; color: var(--swift-secondary); }
.swift-add-btn {
  margin-top: 4px;
  border: 1px solid var(--swift-border);
  background: #fff;
  color: var(--swift-ink);
  border-radius: 10px;
  padding: 8px 12px;
  font-weight: 700;
  font-size: 12px;
  cursor: pointer;
}
.swift-pdp {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 24px;
  background: #fff;
  border: 1px solid var(--swift-border);
  border-radius: 20px;
  padding: 20px;
}
.swift-pdp-media img { width: 100%; border-radius: 14px; aspect-ratio: 1 / 1; object-fit: cover; }
.swift-pdp-price { font-size: 24px; font-weight: 900; color: var(--swift-secondary); margin: 10px 0; }
.swift-size-row, .swift-filters { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0; }
.swift-chip {
  padding: 6px 14px;
  border-radius: 999px;
  border: 1px solid var(--swift-border);
  background: #fff;
  font-size: 12px;
  font-weight: 700;
}
.swift-chip.active { background: var(--swift-primary); color: #fff; border-color: var(--swift-primary); }
.swift-cart-layout { display: grid; grid-template-columns: 1.6fr 1fr; gap: 18px; }
.swift-cart-items, .swift-cart-summary {
  background: #fff;
  border: 1px solid var(--swift-border);
  border-radius: 16px;
  padding: 18px;
}
.swift-cart-row { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--swift-border); }
.swift-cart-row:last-child { border-bottom: 0; }
.swift-cart-row img { width: 58px; height: 58px; border-radius: 10px; object-fit: cover; }
.swift-summary-row { display: flex; justify-content: space-between; font-size: 13px; padding: 6px 0; }
.swift-summary-row.total { font-size: 16px; border-top: 1px solid var(--swift-border); margin-top: 6px; padding-top: 10px; }
.swift-reviews, .swift-faq { margin-top: 28px; }
.swift-reviews-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
.swift-review-card, .swift-faq-item {
  background: #fff;
  border: 1px solid var(--swift-border);
  border-radius: 14px;
  padding: 14px;
  font-size: 13px;
}
.swift-faq-item { margin-bottom: 10px; }
.swift-faq-item p, .swift-review-card p { margin: 4px 0 0; color: var(--swift-muted); }
.swift-footer {
  text-align: center;
  padding: 20px;
  font-size: 12px;
  color: var(--swift-muted);
  border-top: 1px solid var(--swift-border);
  background: #fff;
}
@media (max-width: 720px) {
  .swift-nav { display: none; }
  .swift-cart-layout { grid-template-columns: 1fr; }
}`,

    'assets/theme.js': `// Sandboxed storefront script (isolated from admin & secrets)
document.querySelectorAll('.swift-add-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    btn.textContent = '✓ تمت الإضافة للسلة';
    setTimeout(() => { btn.textContent = 'أضف للسلة'; }, 1400);
  });
});`,

    'config/settings_schema.json': JSON.stringify(
      {
        theme_name: `${brand} Theme`,
        version: '1.0.0',
        settings: [
          { id: 'primaryColor', type: 'color', label: 'Primary Color', default: primary },
          { id: 'secondaryColor', type: 'color', label: 'Electric Blue Accent', default: secondary },
          { id: 'surfaceColor', type: 'color', label: 'Background Surface', default: surface },
          { id: 'fontFamily', type: 'text', label: 'Font Family', default: font },
        ],
      },
      null,
      2
    ),

    'config/settings_data.json': JSON.stringify(
      {
        storeName: brand,
        announcementText: announcement,
        headline,
        subheadline,
        currency,
        colors: { primary, secondary, accent, surface },
        fontFamily: font,
      },
      null,
      2
    ),

    'locales/ar.json': JSON.stringify(
      {
        add_to_cart: 'أضف للسلة',
        checkout: 'إتمام الطلب',
        featured: 'الأكثر مبيعًا',
        free_shipping_note: 'توصيل سريع لجميع محافظات مصر',
      },
      null,
      2
    ),

    'locales/en.json': JSON.stringify(
      {
        add_to_cart: 'Add to cart',
        checkout: 'Proceed to checkout',
        featured: 'Best sellers',
        free_shipping_note: 'Fast delivery across Egypt',
      },
      null,
      2
    ),
  };
}

export function renderThemePreviewHtml(
  files: Record<string, string>,
  page: ThemePreviewPage,
  project: Pick<StoreProject, 'analysis' | 'pages' | 'products' | 'currency'>
): string {
  const safeFiles = files || {};
  let configData: Record<string, any> = {};
  try {
    configData = JSON.parse(safeFiles['config/settings_data.json'] || '{}');
  } catch {
    configData = {};
  }

  const rawStoreName =
    configData.storeName && configData.storeName !== 'Swift Store'
      ? configData.storeName
      : project.analysis.brandName || configData.storeName || 'Swift Store';
  const storeName = escapeHtml(rawStoreName);
  const announcement = escapeHtml(
    configData.announcementText || project.pages.announcementText || 'شحن سريع لجميع المحافظات'
  );
  const headline = escapeHtml(configData.headline || project.pages.heroHeadline || `أهلًا بكم في ${project.analysis.brandName}`);
  const subheadline = escapeHtml(
    configData.subheadline || project.pages.heroSubheadline || 'تجربة تسوق سريعة وموثوقة.'
  );
  const currency = escapeHtml(configData.currency || project.currency || 'EGP');
  const firstCat = escapeHtml(project.analysis.productCategories[0] || 'الأكثر مبيعًا');

  const sampleProducts = (project.products || []).slice(0, 4);
  const firstProd = sampleProducts[0] || {
    name: 'منتج مميز',
    price: 499,
    category: project.analysis.productCategories[0] || 'عام',
    description: 'خامة عالية الجودة ومتوفر للطلب الفوري مع شحن سريع.',
    images: [],
  };

  const renderCard = (p: { name: string; price: number | null; category: string; images: string[] }) => {
    const rawCard = safeFiles['sections/product-card.html'] || '<article class="swift-card"><h3>{{product.name}}</h3></article>';
    const rawImg = p.images?.[0] || '';
    const safeImg = /^https?:\/\/|^\/api\/media\/|^\/src\/assets\/|^data:image\//.test(rawImg) ? escapeHtml(rawImg) : '';
    return rawCard
      .replaceAll('{{product.name}}', escapeHtml(p.name))
      .replaceAll('{{product.price}}', escapeHtml(p.price == null ? '—' : String(p.price)))
      .replaceAll('{{product.category}}', escapeHtml(p.category || 'عام'))
      .replaceAll('{{product.image}}', safeImg || 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><rect width="300" height="300" fill="#e2e8f0"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#475569" font-size="18" font-family="sans-serif">${storeName}</text></svg>`));
  };

  const productsGrid = sampleProducts.map(renderCard).join('\n');
  const cartRows = sampleProducts.slice(0, 2);
  const subtotal = cartRows.reduce((s, p) => s + (Number(p.price) || 0), 0) || 499;
  const cartItemsHtml = cartRows
    .map(
      (p) =>
        `<div class="swift-cart-row"><div><strong>${escapeHtml(p.name)}</strong><div class="swift-price">${escapeHtml(String(p.price))} ${currency}</div></div></div>`
    )
    .join('\n');

  const templateMap: Record<ThemePreviewPage, string> = {
    home: safeFiles['templates/index.html'] || '',
    product: safeFiles['templates/product.html'] || '',
    category: safeFiles['templates/category.html'] || '',
    cart: safeFiles['templates/cart.html'] || '',
  };

  let html = (safeFiles['layout/theme.html'] || '{{content_for_layout}}').replace(
    '{{content_for_layout}}',
    templateMap[page] || ''
  );

  // Resolve sections & snippets (2 passes for nested snippets inside sections)
  for (let pass = 0; pass < 3; pass += 1) {
    html = html.replace(/\{\{(section|snippet)\.([a-zA-Z0-9._-]+)\}\}/g, (_m, folder, name) => {
      const key = `${folder}s/${name}.html`;
      return safeFiles[key] || '';
    });
  }

  // Strip dangerous script tags targeting parent/network if somehow saved
  html = html
    .replace(/<script[^>]*src=["']https?:\/\/[^>]*><\/script>/gi, '')
    .replaceAll('{{products.grid}}', productsGrid)
    .replaceAll('{{cart.items}}', cartItemsHtml)
    .replaceAll('{{cart.subtotal}}', escapeHtml(String(subtotal)))
    .replaceAll('{{cart.total}}', escapeHtml(String(subtotal + 55)))
    .replaceAll('{{product.name}}', escapeHtml(firstProd.name))
    .replaceAll('{{product.price}}', escapeHtml(String(firstProd.price)))
    .replaceAll('{{product.category}}', escapeHtml(firstProd.category || 'عام'))
    .replaceAll('{{product.description}}', escapeHtml(firstProd.description || ''))
    .replaceAll(
      '{{product.image}}',
      firstProd.images?.[0] && /^https?:\/\/|^\/api\/media\/|^\/src\/assets\/|^data:image\//.test(firstProd.images[0])
        ? escapeHtml(firstProd.images[0])
        : 'data:image/svg+xml;utf8,' +
            encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><rect width="300" height="300" fill="#dbeafe"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#1e3a8a" font-size="20" font-family="sans-serif">${storeName}</text></svg>`)
    )
    .replaceAll('{{store.name}}', storeName)
    .replaceAll('{{store.announcement}}', announcement)
    .replaceAll('{{store.headline}}', headline)
    .replaceAll('{{store.subheadline}}', subheadline)
    .replaceAll('{{store.currency}}', currency)
    .replaceAll('{{store.category}}', firstCat);

  const css = (safeFiles['assets/theme.css'] || '').replace(/<\/style>/gi, '');
  const js = (safeFiles['assets/theme.js'] || '').replace(/<\/script>/gi, '');
  const jsIssues = scanCodeForSecurityIssues('assets/theme.js', js).filter((i) => i.severity === 'error');
  const safeInlineJs = jsIssues.length === 0 ? js : '// Script blocked by security scanner';

  const headInject = `<style>${css}</style>`;
  const scriptInject = `<script>${safeInlineJs}</script>`;

  if (html.includes('</head>')) {
    html = html.replace('</head>', `${headInject}</head>`);
  } else {
    html = `${headInject}${html}`;
  }
  if (html.includes('</body>')) {
    html = html.replace('</body>', `${scriptInject}</body>`);
  } else {
    html = `${html}${scriptInject}`;
  }
  return html;
}

export const INITIAL_MARKETPLACE_SETTINGS: MarketplaceSettings = {
  platformCommissionPercent: 20,
  payoutHoldDays: 7,
  autoBackupBeforeInstall: true,
};

export const INITIAL_DEVELOPERS: DeveloperAccount[] = [
  {
    id: 'dev-swift-studio',
    name: 'Karim Nabil',
    email: 'studio@swiftmynd.com',
    studioName: 'Swift Studio Labs',
    bio: 'Official theme and extension team crafting fast RTL-first themes for Egyptian & GCC brands.',
    status: 'active',
    verified: true,
    pendingBalanceEgp: 1200,
    availableBalanceEgp: 4800,
    totalEarnedEgp: 6000,
    totalSalesCount: 14,
    createdAt: '2026-10-01T10:00:00.000Z',
  },
  {
    id: 'dev-nile-code',
    name: 'Mariam Hassan',
    email: 'mariam@nilecode.dev',
    studioName: 'NileCode Commerce',
    bio: 'Independent frontend engineer specializing in fashion, beauty, and perfume storefronts.',
    status: 'active',
    verified: true,
    pendingBalanceEgp: 640,
    availableBalanceEgp: 2560,
    totalEarnedEgp: 3200,
    totalSalesCount: 8,
    createdAt: '2026-11-05T10:00:00.000Z',
  },
];

export const INITIAL_MARKETPLACE_THEMES: MarketplaceTheme[] = [
  {
    id: 'theme-velvet-fashion',
    slug: 'velvet-fashion',
    nameAr: 'فيلفيت فاشون (Velvet Fashion)',
    nameEn: 'Velvet Fashion',
    category: 'fashion',
    developerId: 'dev-nile-code',
    developerName: 'NileCode Commerce',
    descriptionAr: 'ثيم أزياء راقي يدعم عرض المقاسات والألوان، عداد العروض، وصفحة منتج عالية التحويل.',
    descriptionEn: 'Editorial fashion theme with swatches, countdown offers, and high-converting PDP.',
    featuresAr: ['شبكة منتجات عصرية', 'دليل مقاسات', 'عداد عروض Flash Drop', 'متوافق مع الجوال 100%'],
    featuresEn: ['Editorial product grid', 'Size guide ready', 'Flash drop timer', 'Mobile-first RTL'],
    priceEgp: 450,
    rating: 4.9,
    reviewsCount: 38,
    downloadsCount: 142,
    previewImage: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=900&q=80',
    demoSlug: 'atelier-marwan',
    version: '2.1.0',
    changelog: [
      { version: '2.1.0', date: '2026-12-18', noteAr: 'تحسين سرعة عرض الصور وإضافة شريط عروض.', noteEn: 'Faster image loading and promo banner.' },
      { version: '2.0.0', date: '2026-11-02', noteAr: 'تحديث كامل لصفحة السلة والدفع.', noteEn: 'Refreshed cart layout.' },
    ],
    status: 'approved',
    files: createDefaultThemeFiles(undefined, { primary: '#18181B', secondary: '#2563EB', accent: '#6D28D9', surface: '#FAFAFA' }),
    createdAt: '2026-10-15T10:00:00.000Z',
    updatedAt: '2026-12-18T10:00:00.000Z',
  },
  {
    id: 'theme-volt-tech',
    slug: 'volt-electronics',
    nameAr: 'فولت تك (Volt Electronics)',
    nameEn: 'Volt Electronics',
    category: 'electronics',
    developerId: 'dev-swift-studio',
    developerName: 'Swift Studio Labs',
    descriptionAr: 'تصميم تقني نظيف لإكسسوارات الموبايل والإلكترونيات مع إبراز المواصفات والمقارنات.',
    descriptionEn: 'Clean tech storefront for gadgets and accessories with spec highlights.',
    featuresAr: ['ألوان أزرق كهربائي وكحلي', 'مقارنة مواصفات', 'بطاقات ضمان سريعة', 'أداء فائق'],
    featuresEn: ['Navy & electric blue UI', 'Spec callouts', 'Warranty badges', 'Ultra-fast load'],
    priceEgp: 550,
    rating: 4.8,
    reviewsCount: 24,
    downloadsCount: 96,
    previewImage: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=900&q=80',
    demoSlug: 'sable-steel',
    version: '1.4.2',
    changelog: [
      { version: '1.4.2', date: '2026-12-10', noteAr: 'إضافة فلاتر سريعة للأقسام.', noteEn: 'Added quick category chips.' },
    ],
    status: 'approved',
    files: createDefaultThemeFiles(undefined, { primary: '#0B1120', secondary: '#0284C7', accent: '#2563EB', surface: '#F1F5F9' }),
    createdAt: '2026-10-22T10:00:00.000Z',
    updatedAt: '2026-12-10T10:00:00.000Z',
  },
  {
    id: 'theme-glow-cosmetics',
    slug: 'glow-cosmetics',
    nameAr: 'جلو بيوتي (Glow Cosmetics)',
    nameEn: 'Glow Cosmetics',
    category: 'cosmetics',
    developerId: 'dev-nile-code',
    developerName: 'NileCode Commerce',
    descriptionAr: 'ثيم ناعم ومشرق لبراندات العناية بالبشرة والمكياج مع قسم تقييمات العملاء.',
    descriptionEn: 'Soft luminous theme tailored for skincare and cosmetics brands.',
    featuresAr: ['عرض مكونات المنتج', 'قسم تقييمات مرئي', 'دعم الباقات والروتين', 'خطوط عربية واضحة'],
    featuresEn: ['Ingredient focus blocks', 'Visual reviews section', 'Routine bundles', 'Crisp Arabic type'],
    priceEgp: 399,
    rating: 4.9,
    reviewsCount: 41,
    downloadsCount: 168,
    previewImage: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=900&q=80',
    demoSlug: 'noura-botanicals',
    version: '1.8.0',
    changelog: [
      { version: '1.8.0', date: '2026-12-05', noteAr: 'إضافة بلوك الأسئلة الشائعة التفاعلي.', noteEn: 'Added FAQ showcase section.' },
    ],
    status: 'approved',
    files: createDefaultThemeFiles(undefined, { primary: '#1E293B', secondary: '#0F766E', accent: '#2563EB', surface: '#F8FAFC' }),
    createdAt: '2026-11-01T10:00:00.000Z',
    updatedAt: '2026-12-05T10:00:00.000Z',
  },
  {
    id: 'theme-oud-atelier',
    slug: 'oud-perfumes',
    nameAr: 'أود أتيليه (Oud Atelier)',
    nameEn: 'Oud Atelier',
    category: 'perfumes',
    developerId: 'dev-swift-studio',
    developerName: 'Swift Studio Labs',
    descriptionAr: 'واجهة فاخرة للعطور والبخور مع إبراز النوتات العطرية والأحجام.',
    descriptionEn: 'Luxury fragrance theme highlighting scent notes and bottle sizes.',
    featuresAr: ['طابع كحلي وملكي فخم', 'اختيار الحجم بسرعة', 'شريط هدايا', 'سلة طلب مختصرة'],
    featuresEn: ['Royal midnight aesthetic', 'Fast bottle sizes', 'Gift ribbon bar', 'Minimal checkout'],
    priceEgp: 499,
    rating: 4.7,
    reviewsCount: 19,
    downloadsCount: 73,
    previewImage: 'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=900&q=80',
    demoSlug: 'noura-botanicals',
    version: '1.2.0',
    changelog: [
      { version: '1.2.0', date: '2026-11-28', noteAr: 'تحسين تباين الخطوط في الهيرو.', noteEn: 'Improved hero text contrast.' },
    ],
    status: 'approved',
    files: createDefaultThemeFiles(undefined, { primary: '#0F172A', secondary: '#4F46E5', accent: '#2563EB', surface: '#F8FAFC' }),
    createdAt: '2026-11-12T10:00:00.000Z',
    updatedAt: '2026-11-28T10:00:00.000Z',
  },
  {
    id: 'theme-nordic-furniture',
    slug: 'nordic-furniture',
    nameAr: 'نورديك هوم (Nordic Furniture)',
    nameEn: 'Nordic Furniture',
    category: 'furniture',
    developerId: 'dev-swift-studio',
    developerName: 'Swift Studio Labs',
    descriptionAr: 'مثالي لمعارض الأثاث والمفروشات بمساحات عرض واسعة للصور عالية الدقة.',
    descriptionEn: 'Spacious showroom layout designed for furniture and interior studios.',
    featuresAr: ['عرض صور كبير', 'ملف مستقل للغرف والأقسام', 'تباعد مريح', 'دعم استفسارات واتساب'],
    featuresEn: ['Gallery-sized media', 'Room category template', 'Clean whitespace', 'WhatsApp inquiry ready'],
    priceEgp: 599,
    rating: 4.8,
    reviewsCount: 14,
    downloadsCount: 54,
    previewImage: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=80',
    demoSlug: 'kayan-home',
    version: '1.5.0',
    changelog: [
      { version: '1.5.0', date: '2026-12-01', noteAr: 'دعم عرض مجموعات الغرف.', noteEn: 'Added room collection layout.' },
    ],
    status: 'approved',
    files: createDefaultThemeFiles(undefined, { primary: '#1E293B', secondary: '#2563EB', accent: '#334155', surface: '#F8FAFC' }),
    createdAt: '2026-11-15T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'theme-casa-decor',
    slug: 'casa-home-accessories',
    nameAr: 'كاسا ديكور (Casa Accessories)',
    nameEn: 'Casa Home Accessories',
    category: 'home_accessories',
    developerId: 'dev-nile-code',
    developerName: 'NileCode Commerce',
    descriptionAr: 'ثيم أنيق لقطع الديكور والهدايا المنزلية بتجربة تصفح خفيفة وسريعة.',
    descriptionEn: 'Warm, crisp layout for home decor, candles, and giftware.',
    featuresAr: ['بطاقات هدايا منظمة', 'فلاتر ألوان', 'أيقونات ثقة وشحن', 'تعديل ألوان كامل'],
    featuresEn: ['Gift card blocks', 'Quick color filters', 'Trust badges', 'Full token editing'],
    priceEgp: 0,
    rating: 4.6,
    reviewsCount: 31,
    downloadsCount: 215,
    previewImage: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80',
    demoSlug: 'kayan-home',
    version: '1.1.0',
    changelog: [
      { version: '1.1.0', date: '2026-11-20', noteAr: 'إصدار مجاني متاح لجميع الباقات.', noteEn: 'Free community release.' },
    ],
    status: 'approved',
    files: createDefaultThemeFiles(undefined, { primary: '#0B1120', secondary: '#2563EB', accent: '#0EA5E9', surface: '#F6F7FB' }),
    createdAt: '2026-11-20T10:00:00.000Z',
    updatedAt: '2026-11-20T10:00:00.000Z',
  },
  {
    id: 'theme-swift-business',
    slug: 'swift-general-business',
    nameAr: 'سويفت بيزنس (Swift Business)',
    nameEn: 'Swift General Business',
    category: 'general_business',
    developerId: 'dev-swift-studio',
    developerName: 'Swift Studio Labs',
    descriptionAr: 'ثيم مرن يناسب الشركات والخدمات وأي متجر عام بهوية Swift Store الحديثة.',
    descriptionEn: 'Versatile SaaS-grade theme for general retail and service businesses.',
    featuresAr: ['متكامل مع جميع الأقسام', 'بنية SEO جاهزة', 'تعديل كامل من المحرر', 'سرعة عالية'],
    featuresEn: ['All sections supported', 'SEO ready markup', 'Full editor support', 'High performance'],
    priceEgp: 299,
    rating: 4.8,
    reviewsCount: 27,
    downloadsCount: 118,
    previewImage: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=900&q=80',
    demoSlug: 'verve-footwear',
    version: '2.0.0',
    changelog: [
      { version: '2.0.0', date: '2026-12-20', noteAr: 'إضافة دعم ترجمات ar.json / en.json.', noteEn: 'Added ar/en locales support.' },
    ],
    status: 'approved',
    files: createDefaultThemeFiles(undefined, { primary: '#0B1120', secondary: '#2563EB', accent: '#4F46E5', surface: '#F6F7FB' }),
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-20T10:00:00.000Z',
  },
];

export const INITIAL_MARKETPLACE_APPS: MarketplaceApp[] = [
  {
    id: 'app-wa-order',
    slug: 'whatsapp-order-integration',
    nameAr: 'ربط طلبات واتساب الذكي',
    nameEn: 'WhatsApp Order Integration',
    developerId: 'dev-swift-studio',
    developerName: 'Swift Studio Labs',
    summaryAr: 'يرسل ملخص الطلب مباشرة لرقم واتساب التاجر برسالة منسقة.',
    summaryEn: 'Sends formatted order summaries straight to merchant WhatsApp.',
    descriptionAr: 'تطبيق خفيف يحوّل كل أوردر جديد إلى رسالة جاهزة باسم العميل والعنوان والمنتجات والمجموع.',
    descriptionEn: 'Streamlines order confirmation with pre-filled WhatsApp receipts.',
    featuresAr: ['قالب رسالة قابل للتخصيص', 'زر طلب سريع', 'تضمين كود الكوبون'],
    featuresEn: ['Custom message template', 'Quick order CTA', 'Includes coupon details'],
    priceEgp: 0,
    billingCycle: 'free',
    permissions: ['orders:read', 'store:contact_read'],
    rating: 4.9,
    reviewsCount: 64,
    installsCount: 310,
    version: '1.3.0',
    categoryLabelAr: 'مبيعات ورسائل',
    categoryLabelEn: 'Sales & Messaging',
    status: 'approved',
    configFields: [{ key: 'whatsappTemplate', labelAr: 'قالب الرسالة', labelEn: 'Message Template', placeholder: 'طلب جديد #{orderCode} بقيمة {total}' }],
    createdAt: '2026-10-05T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'app-product-reviews',
    slug: 'product-reviews-pro',
    nameAr: 'تقييمات وآراء العملاء',
    nameEn: 'Product Reviews',
    developerId: 'dev-nile-code',
    developerName: 'NileCode Commerce',
    summaryAr: 'اجمع تقييمات النجوم والصور من المشترين لزيادة ثقة العملاء الجدد.',
    summaryEn: 'Collect verified star ratings and customer feedback on every PDP.',
    descriptionAr: 'يعرض متوسط التقييمات في بطاقة المنتج وصفحة التفاصيل مع مراجعة قبل النشر.',
    descriptionEn: 'Adds rating badges and moderated reviews to your theme.',
    featuresAr: ['تقييم بالنجوم', 'اعتماد قبل النشر', 'تضمين تلقائي في الثيم'],
    featuresEn: ['Star ratings', 'Moderation queue', 'Theme section ready'],
    priceEgp: 120,
    billingCycle: 'monthly',
    permissions: ['products:read', 'theme:section_mount'],
    rating: 4.8,
    reviewsCount: 33,
    installsCount: 145,
    version: '2.0.1',
    categoryLabelAr: 'ثقة وتحويل',
    categoryLabelEn: 'Trust & Conversion',
    status: 'approved',
    configFields: [{ key: 'autoApprove', labelAr: 'الموافقة التلقائية (yes/no)', labelEn: 'Auto Approve (yes/no)', placeholder: 'no' }],
    createdAt: '2026-10-12T10:00:00.000Z',
    updatedAt: '2026-12-02T10:00:00.000Z',
  },
  {
    id: 'app-loyalty-program',
    slug: 'loyalty-points',
    nameAr: 'برنامج الولاء والنقاط',
    nameEn: 'Loyalty Program',
    developerId: 'dev-swift-studio',
    developerName: 'Swift Studio Labs',
    summaryAr: 'اكسب عملائك المتكررين بنقاط خصم على كل عملية شراء.',
    summaryEn: 'Reward repeat shoppers with redeemable points on every order.',
    descriptionAr: 'يحدد التاجر عدد النقاط لكل 100 جنيه وقيمة الاستبدال بكوبونات داخل المتجر.',
    descriptionEn: 'Configurable earn/burn rules linked to merchant checkout.',
    featuresAr: ['قواعد مرنة للنقاط', 'تحويل لكوبون', 'زيادة معدل العودة'],
    featuresEn: ['Flexible earn rules', 'Coupon redemption', 'Boosts retention'],
    priceEgp: 199,
    billingCycle: 'monthly',
    permissions: ['customers:read', 'coupons:write'],
    rating: 4.7,
    reviewsCount: 18,
    installsCount: 68,
    version: '1.1.0',
    categoryLabelAr: 'ولاء العملاء',
    categoryLabelEn: 'Retention',
    status: 'approved',
    configFields: [{ key: 'pointsPer100', labelAr: 'نقاط لكل 100 جنيه', labelEn: 'Points per 100 EGP', placeholder: '10' }],
    createdAt: '2026-11-01T10:00:00.000Z',
    updatedAt: '2026-12-04T10:00:00.000Z',
  },
  {
    id: 'app-advanced-filters',
    slug: 'advanced-product-filters',
    nameAr: 'فلاتر المنتجات المتقدمة',
    nameEn: 'Advanced Product Filters',
    developerId: 'dev-nile-code',
    developerName: 'NileCode Commerce',
    summaryAr: 'فلترة فورية بالسعر والمقاس واللون والقسم داخل الكتالوج.',
    summaryEn: 'Instant filtering by price, size, color, and category.',
    descriptionAr: 'يحسّن تجربة التصفح للمتاجر اللي عندها أكتر من 30 منتجًا.',
    descriptionEn: 'Helps buyers narrow large catalogs in seconds.',
    featuresAr: ['شريط سعر مرن', 'فلترة بالمقاس واللون', 'متوافق مع الجوال'],
    featuresEn: ['Price range filter', 'Size & color chips', 'Mobile drawer'],
    priceEgp: 150,
    billingCycle: 'one_time',
    permissions: ['products:read', 'theme:section_mount'],
    rating: 4.9,
    reviewsCount: 29,
    installsCount: 112,
    version: '1.4.0',
    categoryLabelAr: 'تجربة التسوق',
    categoryLabelEn: 'Merchandising',
    status: 'approved',
    configFields: [{ key: 'defaultSort', labelAr: 'الترتيب الافتراضي', labelEn: 'Default Sort', placeholder: 'bestselling' }],
    createdAt: '2026-11-03T10:00:00.000Z',
    updatedAt: '2026-12-07T10:00:00.000Z',
  },
  {
    id: 'app-countdown-offers',
    slug: 'countdown-offers',
    nameAr: 'عدادات العروض والخصومات',
    nameEn: 'Countdown Offers',
    developerId: 'dev-swift-studio',
    developerName: 'Swift Studio Labs',
    summaryAr: 'أضف مؤقت تنازلي جذاب داخل الصفحة الرئيسية وصفحة المنتج.',
    summaryEn: 'High-urgency countdown timers for flash sales and drops.',
    descriptionAr: 'يرتبط مباشرة مع قسم countdown-timer.html داخل محرر الثيمات.',
    descriptionEn: 'Connects directly with the countdown-timer theme section.',
    featuresAr: ['تصميم نظيف ومتجاوب', 'إخفاء تلقائي بعد الانتهاء', 'لون متناسق مع الثيم'],
    featuresEn: ['Responsive styling', 'Auto-hide on expiry', 'Inherits theme tokens'],
    priceEgp: 0,
    billingCycle: 'free',
    permissions: ['theme:section_mount'],
    rating: 4.8,
    reviewsCount: 45,
    installsCount: 224,
    version: '1.2.1',
    categoryLabelAr: 'عروض وتسويق',
    categoryLabelEn: 'Promotions',
    status: 'approved',
    configFields: [{ key: 'offerLabel', labelAr: 'عنوان العرض', labelEn: 'Offer Headline', placeholder: 'خصم نهاية الأسبوع' }],
    createdAt: '2026-11-08T10:00:00.000Z',
    updatedAt: '2026-12-09T10:00:00.000Z',
  },
  {
    id: 'app-upsell-crosssell',
    slug: 'upsell-cross-sell',
    nameAr: 'اقتراحات البيع الإضافي (Upsell)',
    nameEn: 'Upsell & Cross-sell',
    developerId: 'dev-swift-studio',
    developerName: 'Swift Studio Labs',
    summaryAr: 'ارفع متوسط قيمة الطلب بعروض مكمّلة داخل السلة.',
    summaryEn: 'Boost average order value with complementary cart suggestions.',
    descriptionAr: 'يعرض للعميل منتجًا مكملًا قبل إتمام الطلب مع خصم باقة اختياري.',
    descriptionEn: 'Recommends matching items inside the shopping cart.',
    featuresAr: ['اقتراحات داخل السلة', 'خصم باقة مخصص', 'تتبع المبيعات الإضافية'],
    featuresEn: ['In-cart recommendations', 'Bundle discounts', 'Uplift tracking'],
    priceEgp: 220,
    billingCycle: 'one_time',
    permissions: ['products:read', 'cart:suggest'],
    rating: 4.8,
    reviewsCount: 21,
    installsCount: 89,
    version: '1.0.5',
    categoryLabelAr: 'رفع المبيعات',
    categoryLabelEn: 'AOV Growth',
    status: 'approved',
    configFields: [{ key: 'bundleDiscount', labelAr: 'نسبة خصم الباقة (%)', labelEn: 'Bundle Discount (%)', placeholder: '10' }],
    createdAt: '2026-11-12T10:00:00.000Z',
    updatedAt: '2026-12-10T10:00:00.000Z',
  },
  {
    id: 'app-shipping-integrations',
    slug: 'shipping-integrations',
    nameAr: 'ربط شركات الشحن',
    nameEn: 'Shipping Integrations',
    developerId: 'dev-swift-studio',
    developerName: 'Swift Studio Labs',
    summaryAr: 'قواعد شحن موحدة لمحافظات مصر وتجهيز بوالص بوسطة وأرامكس.',
    summaryEn: 'Automated Egyptian shipping zones and courier manifest prep.',
    descriptionAr: 'ينظم أسعار الشحن والتتبع بدون كشف أي مفاتيح API داخل المتجر.',
    descriptionEn: 'Organizes courier rates and tracking securely server-side.',
    featuresAr: ['27 محافظة مصرية', 'شحن مجاني فوق حد معين', 'تجهيز بيانات البوليصة'],
    featuresEn: ['27 Egyptian zones', 'Free shipping threshold', 'Manifest export'],
    priceEgp: 180,
    billingCycle: 'monthly',
    permissions: ['orders:read', 'shipping:configure'],
    rating: 4.7,
    reviewsCount: 26,
    installsCount: 103,
    version: '1.6.0',
    categoryLabelAr: 'الشحن واللوجستيات',
    categoryLabelEn: 'Shipping',
    status: 'approved',
    configFields: [{ key: 'courierName', labelAr: 'شركة الشحن المفضلة', labelEn: 'Preferred Courier', placeholder: 'Bosta / Aramex' }],
    createdAt: '2026-11-15T10:00:00.000Z',
    updatedAt: '2026-12-12T10:00:00.000Z',
  },
  {
    id: 'app-marketing-automation',
    slug: 'marketing-automation',
    nameAr: 'أتمتة التسويق والسلات المتروكة',
    nameEn: 'Marketing Automation',
    developerId: 'dev-nile-code',
    developerName: 'NileCode Commerce',
    summaryAr: 'تذكير العملاء بالسلات المتروكة وإرسال كوبونات إعادة الاستهداف.',
    summaryEn: 'Automate abandoned cart reminders and win-back coupons.',
    descriptionAr: 'يجهّز رسائل متابعة ذكية للعملاء الذين لم يكملوا الشراء.',
    descriptionEn: 'Prepares smart follow-up campaigns for stalled checkouts.',
    featuresAr: ['استرداد السلات', 'كوبونات تلقائية', 'جدولة الرسائل'],
    featuresEn: ['Cart recovery', 'Auto coupons', 'Campaign scheduling'],
    priceEgp: 250,
    billingCycle: 'monthly',
    permissions: ['orders:read', 'customers:read', 'coupons:write'],
    rating: 4.8,
    reviewsCount: 16,
    installsCount: 57,
    version: '1.0.2',
    categoryLabelAr: 'تسويق',
    categoryLabelEn: 'Marketing',
    status: 'approved',
    configFields: [{ key: 'recoveryDelayHours', labelAr: 'التأخير بالساعات', labelEn: 'Delay (hours)', placeholder: '2' }],
    createdAt: '2026-11-18T10:00:00.000Z',
    updatedAt: '2026-12-14T10:00:00.000Z',
  },
  {
    id: 'app-advanced-analytics',
    slug: 'advanced-analytics',
    nameAr: 'التحليلات والتقارير المتقدمة',
    nameEn: 'Advanced Analytics',
    developerId: 'dev-swift-studio',
    developerName: 'Swift Studio Labs',
    summaryAr: 'لوحة أرقام معمّقة لأفضل المنتجات والمدن ومعدل التحويل.',
    summaryEn: 'Deep reporting for top SKUs, governorates, and conversion funnel.',
    descriptionAr: 'يستخرج تقارير واضحة لصاحب المتجر بدون مشاركة بيانات حساسة مع أطراف خارجية.',
    descriptionEn: 'Privacy-safe merchant KPIs with zero third-party secret exposure.',
    featuresAr: ['تحليل حسب المحافظة', 'المنتجات الأعلى ربحية', 'تصدير CSV'],
    featuresEn: ['Regional breakdown', 'Top-margin products', 'CSV export'],
    priceEgp: 149,
    billingCycle: 'monthly',
    permissions: ['analytics:read', 'orders:read'],
    rating: 4.9,
    reviewsCount: 22,
    installsCount: 94,
    version: '1.5.1',
    categoryLabelAr: 'تحليلات',
    categoryLabelEn: 'Analytics',
    status: 'approved',
    configFields: [{ key: 'reportDay', labelAr: 'يوم التقرير الأسبوعي', labelEn: 'Weekly Report Day', placeholder: 'sunday' }],
    createdAt: '2026-11-22T10:00:00.000Z',
    updatedAt: '2026-12-16T10:00:00.000Z',
  },
];
