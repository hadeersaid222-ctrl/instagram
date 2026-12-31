import type {
  FooterCustomLink,
  FooterLinkGroup,
  FooterLinkGroupId,
  StorePageItem,
  StoreProject,
} from '../types/store';

export interface StorePageTemplateDef {
  id: string;
  slug: string;
  titleAr: string;
  descAr: string;
  defaultGroup: FooterLinkGroupId | 'none';
  buildContent: (ctx: StorePageTemplateContext) => string;
}

export interface StorePageTemplateContext {
  brandName: string;
  category: string;
  location: string;
  whatsapp: string;
  email: string;
  returnDays: number;
  cairoFee: number;
  alexFee: number;
  deltaFee: number;
  upperFee: number;
  freeThreshold: number;
  currency: string;
}

export function sanitizePageSlug(raw: string, fallback = 'page'): string {
  const cleaned = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/^\/+/, '')
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9\u0600-\u06ff-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
  return cleaned || fallback;
}

export function createUniquePageSlug(
  raw: string,
  existing: StorePageItem[],
  excludeId?: string
): string {
  const base = sanitizePageSlug(raw, 'custom-page');
  const taken = new Set(
    existing.filter((p) => p.id !== excludeId).map((p) => p.slug.toLowerCase())
  );
  if (!taken.has(base.toLowerCase())) return base;
  let i = 2;
  while (taken.has(`${base}-${i}`.toLowerCase()) && i < 100) i += 1;
  return `${base}-${i}`;
}

export function sanitizeSafeLinkUrl(raw: unknown): string {
  const s = String(raw || '').trim().slice(0, 400);
  if (!s) return '';
  if (/^https?:\/\//i.test(s) || /^mailto:/i.test(s) || /^tel:/i.test(s)) return s;
  if (s.startsWith('/') && !s.startsWith('//')) return s;
  return '';
}

export function buildTemplateContext(project: StoreProject): StorePageTemplateContext {
  const c = project.commerce;
  return {
    brandName: project.analysis.brandName || 'متجرنا',
    category: project.analysis.businessCategory || 'منتجاتنا',
    location: project.pages.location || 'القاهرة، مصر',
    whatsapp: project.pages.whatsappNumber || project.pages.contactPhone || 'واتساب المتجر',
    email: project.pages.contactEmail || '',
    returnDays: c?.returnPolicyDays ?? 14,
    cairoFee: c?.shippingRates?.cairo_giza ?? 50,
    alexFee: c?.shippingRates?.alexandria ?? 65,
    deltaFee: c?.shippingRates?.delta_canal ?? 70,
    upperFee: c?.shippingRates?.upper_sinai ?? 85,
    freeThreshold: c?.freeShippingThreshold ?? 1500,
    currency: project.currency === 'EGP' ? 'جنيه' : project.currency,
  };
}

export const SYSTEM_PAGE_TEMPLATES: StorePageTemplateDef[] = [
  {
    id: 'shipping-policy',
    slug: 'shipping-policy',
    titleAr: 'سياسة الشحن والتوصيل',
    descAr: 'أسعار ومدة الشحن لجميع محافظات مصر.',
    defaultGroup: 'support',
    buildContent: (ctx) =>
      `نحرص في ${ctx.brandName} على توصيل طلبك بسرعة وأمان إلى جميع محافظات مصر.\n\n## مدة التوصيل\n- القاهرة والجيزة: خلال 24 إلى 48 ساعة عمل.\n- الإسكندرية: خلال 2 إلى 3 أيام عمل.\n- الدلتا ومدن القناة: خلال 2 إلى 4 أيام عمل.\n- الصعيد وسيناء: خلال 3 إلى 5 أيام عمل.\n\n## تكلفة الشحن\n- القاهرة والجيزة: ${ctx.cairoFee} ${ctx.currency}.\n- الإسكندرية: ${ctx.alexFee} ${ctx.currency}.\n- الدلتا ومدن القناة: ${ctx.deltaFee} ${ctx.currency}.\n- الصعيد وسيناء: ${ctx.upperFee} ${ctx.currency}.\n- شحن مجاني للطلبات فوق ${ctx.freeThreshold} ${ctx.currency}.\n\n## معاينة الطلب\nيمكنك معاينة الطلب والتأكد من سلامته ومطابقته للمواصفات قبل الدفع عند الاستلام.\n\nللاستفسار عن حالة شحنتك تواصل معنا عبر: ${ctx.whatsapp}.`,
  },
  {
    id: 'returns-policy',
    slug: 'returns-policy',
    titleAr: 'سياسة الاستبدال والاسترجاع',
    descAr: 'شروط الاستبدال والاسترجاع وفق قانون حماية المستهلك.',
    defaultGroup: 'support',
    buildContent: (ctx) =>
      `رضاك هو أولويتنا في ${ctx.brandName}. طبقًا لقانون حماية المستهلك، يمكنك طلب الاستبدال أو الاسترجاع خلال ${ctx.returnDays} يومًا من تاريخ الاستلام.\n\n## شروط الاستبدال والاسترجاع\n- أن يكون المنتج في حالته الأصلية وغير مستخدم وبكامل ملحقاته وتغليفه.\n- إرفاق صورة أو رقم الطلب لتسهيل المراجعة.\n- في حال وجود عيب صناعة أو خطأ في الطلب، نتحمل كامل مصاريف الشحن.\n- في حال تغيير الرأي أو المقاس، يتحمل العميل تكلفة الشحن ذهابًا وإيابًا.\n\n## خطوات تقديم الطلب\n- راسلنا عبر واتساب على ${ctx.whatsapp} برقم الطلب وصورة المنتج.\n- نراجع الطلب ونؤكد موعد المندوب خلال 24 ساعة.\n- يتم رد المبلغ خلال 3 إلى 5 أيام عمل بعد فحص المنتج.`,
  },
  {
    id: 'privacy-policy',
    slug: 'privacy-policy',
    titleAr: 'سياسة الخصوصية',
    descAr: 'كيف نحمي بيانات عملائك الشخصية.',
    defaultGroup: 'about',
    buildContent: (ctx) =>
      `يحترم ${ctx.brandName} خصوصيتك ويلتزم بحماية بياناتك الشخصية.\n\n## البيانات التي نجمعها\n- الاسم، رقم الموبايل، المحافظة والعنوان التفصيلي لتنفيذ وتوصيل طلبك.\n- البريد الإلكتروني (اختياري) لإرسال تأكيد الطلبات.\n\n## كيف نستخدم بياناتك\n- تأكيد الطلب وتوصيله عبر شركة الشحن فقط.\n- التواصل معك في حال وجود أي استفسار أو تحديث بخصوص شحنتك.\n- لا نبيع أو نشارك بياناتك مع أي جهة تسويقية خارجية.\n\nلأي استفسار عن الخصوصية تواصل معنا${ctx.email ? ` عبر ${ctx.email}` : ` عبر ${ctx.whatsapp}`}.`,
  },
  {
    id: 'terms-and-conditions',
    slug: 'terms-and-conditions',
    titleAr: 'شروط الشراء',
    descAr: 'الأحكام العامة للطلب والدفع والشحن.',
    defaultGroup: 'about',
    buildContent: (ctx) =>
      `باستخدامك لمتجر ${ctx.brandName} وتأكيد أي طلب، فإنك توافق على الشروط التالية:\n\n## الأسعار والتوفر\n- جميع الأسعار موضحة بالجنيه المصري وقد تخضع للتحديث دون إشعار مسبق للطلبات الجديدة.\n- يتم تأكيد توفر المنتج قبل شحنه مباشرة.\n\n## طرق الدفع\n- الدفع عند الاستلام.\n- إنستاباي أو فودافون كاش (عند توفرها في صفحة الدفع).\n\n## إلغاء الطلب\n- يمكنك إلغاء الطلب مجانًا قبل تسليمه لشركة الشحن عبر التواصل على ${ctx.whatsapp}.`,
  },
  {
    id: 'about-us',
    slug: 'about-us',
    titleAr: 'من نحن',
    descAr: 'قصة البراند وما يميّزكم عن غيركم.',
    defaultGroup: 'about',
    buildContent: (ctx) =>
      `أهلاً بك في ${ctx.brandName}!\n\nنحن براند مصري متخصص في ${ctx.category}، انطلقنا من ${ctx.location} بهدف تقديم جودة حقيقية وسعر عادل وتجربة تسوق مريحة وسريعة.\n\n## لماذا يختارنا عملاؤنا؟\n- خامات مختارة بعناية ومراجعة قبل كل شحنة.\n- توصيل سريع لجميع محافظات مصر.\n- خدمة عملاء سريعة عبر واتساب على ${ctx.whatsapp}.\n- سياسة استبدال واسترجاع واضحة تضمن حقك.`,
  },
];

export const EXTRA_PAGE_TEMPLATES: StorePageTemplateDef[] = [
  {
    id: 'faq',
    slug: 'faq',
    titleAr: 'الأسئلة الشائعة',
    descAr: 'أجوبة سريعة لأكثر أسئلة العملاء.',
    defaultGroup: 'support',
    buildContent: (ctx) =>
      `## كيف أطلب من ${ctx.brandName}؟\nاختر المنتج والمقاس أو اللون، أضفه للسلة، ثم اكتب اسمك ورقم موبايلك وعنوانك لتأكيد الطلب فورًا.\n\n## هل يوجد دفع عند الاستلام؟\nنعم، يتوفر الدفع عند الاستلام في جميع المحافظات.\n\n## هل يمكن معاينة الطلب؟\nنعم، يمكنك معاينة الطلب قبل الدفع للمندوب.\n\n## كم مدة التوصيل؟\nالقاهرة والجيزة خلال 24–48 ساعة، وباقي المحافظات خلال 2–5 أيام عمل.`,
  },
  {
    id: 'contact-us',
    slug: 'contact-us',
    titleAr: 'تواصل معنا',
    descAr: 'أرقام واتساب ومواعيد الرد والعنوان.',
    defaultGroup: 'support',
    buildContent: (ctx) =>
      `يسعدنا تواصلك مع فريق ${ctx.brandName} في أي وقت!\n\n## قنوات التواصل\n- واتساب: ${ctx.whatsapp}${ctx.email ? `\n- البريد الإلكتروني: ${ctx.email}` : ''}\n- العنوان: ${ctx.location}\n\n## مواعيد خدمة العملاء\nيومياً من 10 صباحًا حتى 10 مساءً بتوقيت القاهرة.`,
  },
  {
    id: 'size-guide',
    slug: 'size-guide',
    titleAr: 'دليل المقاسات',
    descAr: 'يساعد عميلك يختار المقاس الصح ويقلل المرتجعات.',
    defaultGroup: 'support',
    buildContent: (ctx) =>
      `اختر مقاسك بدقة لتستمتع بأفضل راحة من ${ctx.brandName}:\n\n## جدول المقاسات التقريبي\n- S: الوزن 50 – 60 كجم\n- M: الوزن 60 – 72 كجم\n- L: الوزن 72 – 84 كجم\n- XL: الوزن 84 – 96 كجم\n- XXL: الوزن 96 – 110 كجم\n\nإذا كنت مترددًا بين مقاسين، راسلنا بطولك ووزنك على واتساب (${ctx.whatsapp}) وسنرشّح لك الأنسب فورًا.`,
  },
  {
    id: 'branches',
    slug: 'branches',
    titleAr: 'فروعنا ومواعيد العمل',
    descAr: 'عناوين الفروع وأوقات الزيارة.',
    defaultGroup: 'about',
    buildContent: (ctx) =>
      `تفضل بزيارتنا في ${ctx.brandName}:\n\n## الفرع الرئيسي\n- المنطقة: ${ctx.location}\n- المواعيد: يوميًا من 12 ظهرًا حتى 10 مساءً\n- للحجز أو الاستفسار: ${ctx.whatsapp}`,
  },
  {
    id: 'payment-policy',
    slug: 'payment-policy',
    titleAr: 'طرق الدفع والتقسيط',
    descAr: 'تفاصيل الدفع عند الاستلام والمحافظ الإلكترونية.',
    defaultGroup: 'support',
    buildContent: (ctx) =>
      `نوفر في ${ctx.brandName} طرق دفع مرنة وآمنة تناسب كل عميل في مصر:\n\n- الدفع نقدًا عند الاستلام (بعد معاينة الطلب).\n- التحويل عبر إنستاباي (InstaPay).\n- المحافظ الإلكترونية (فودافون كاش).\n\nلتأكيد التحويل أرسل صورة الإيصال مع رقم الطلب على واتساب: ${ctx.whatsapp}.`,
  },
];

export function createDefaultStorePages(project: StoreProject): StorePageItem[] {
  const ctx = buildTemplateContext(project);
  const now = new Date().toISOString();
  return SYSTEM_PAGE_TEMPLATES.map((tpl) => ({
    id: `sp-${tpl.slug}`,
    slug: tpl.slug,
    title: tpl.titleAr,
    content: tpl.buildContent(ctx),
    visible: true,
    isSystem: true,
    footerGroup: tpl.defaultGroup,
    updatedAt: now,
  }));
}

export function createDefaultFooterGroups(): FooterLinkGroup[] {
  return [
    {
      id: 'support',
      title: 'خدمة العملاء',
      subtitle: 'سياسات الشحن والاسترجاع وطرق المساعدة.',
      visible: true,
      orderedPageSlugs: ['shipping-policy', 'returns-policy'],
      customLinks: [],
    },
    {
      id: 'about',
      title: 'عن المتجر',
      subtitle: 'من نحن والخصوصية والشروط.',
      visible: true,
      orderedPageSlugs: ['privacy-policy', 'terms-and-conditions', 'about-us'],
      customLinks: [],
    },
  ];
}

export function sanitizeStorePages(raw: unknown): StorePageItem[] {
  if (!Array.isArray(raw)) return [];
  const usedSlugs = new Set<string>();
  const out: StorePageItem[] = [];
  for (const item of raw.slice(0, 30)) {
    if (!item || typeof item !== 'object') continue;
    const o = item as Record<string, unknown>;
    const title = String(o.title || '').trim().slice(0, 100);
    if (!title) continue;
    let slug = sanitizePageSlug(String(o.slug || title), `page-${out.length + 1}`);
    if (usedSlugs.has(slug)) {
      slug = `${slug}-${out.length + 1}`;
    }
    usedSlugs.add(slug);
    const footerGroup: FooterLinkGroupId | 'none' =
      o.footerGroup === 'support' || o.footerGroup === 'about' ? o.footerGroup : 'none';
    out.push({
      id: String(o.id || `sp-${slug}`).trim().slice(0, 64),
      slug,
      title,
      content: String(o.content || '').slice(0, 12000),
      visible: o.visible !== false,
      isSystem: Boolean(o.isSystem),
      footerGroup,
      seoTitle: String(o.seoTitle || '').trim().slice(0, 70),
      seoDescription: String(o.seoDescription || '').trim().slice(0, 170),
      updatedAt: String(o.updatedAt || new Date().toISOString()),
    });
  }
  return out;
}

export function sanitizeFooterLinkGroups(raw: unknown): FooterLinkGroup[] {
  if (!Array.isArray(raw)) return createDefaultFooterGroups();
  const defaults = createDefaultFooterGroups();
  return defaults.map((def) => {
    const match = raw.find(
      (item): item is Record<string, unknown> =>
        Boolean(item && typeof item === 'object' && (item as Record<string, unknown>).id === def.id)
    );
    if (!match) return def;
    const customLinks: FooterCustomLink[] = Array.isArray(match.customLinks)
      ? match.customLinks
          .slice(0, 12)
          .map((cl, idx): FooterCustomLink | null => {
            if (!cl || typeof cl !== 'object') return null;
            const c = cl as Record<string, unknown>;
            const label = String(c.label || '').trim().slice(0, 60);
            const url = sanitizeSafeLinkUrl(c.url);
            if (!label || !url) return null;
            return {
              id: String(c.id || `fl-${def.id}-${idx}`).slice(0, 48),
              label,
              url,
              isExternal: /^https?:\/\//i.test(url),
            };
          })
          .filter((x): x is FooterCustomLink => Boolean(x))
      : [];

    return {
      id: def.id,
      title: String(match.title || def.title).trim().slice(0, 60) || def.title,
      subtitle: String(match.subtitle ?? def.subtitle).trim().slice(0, 140),
      visible: match.visible !== false,
      orderedPageSlugs: Array.isArray(match.orderedPageSlugs)
        ? Array.from(
            new Set(
              match.orderedPageSlugs
                .map((s) => sanitizePageSlug(String(s || ''), ''))
                .filter(Boolean)
            )
          ).slice(0, 20)
        : def.orderedPageSlugs,
      customLinks,
    };
  });
}

export function getEffectiveStorePages(project: StoreProject): StorePageItem[] {
  if (Array.isArray(project.commerce?.storePages) && project.commerce.storePages.length > 0) {
    return project.commerce.storePages;
  }
  return createDefaultStorePages(project);
}

export function getEffectiveFooterGroups(project: StoreProject): FooterLinkGroup[] {
  if (Array.isArray(project.commerce?.footerLinkGroups) && project.commerce.footerLinkGroups.length > 0) {
    return sanitizeFooterLinkGroups(project.commerce.footerLinkGroups);
  }
  return createDefaultFooterGroups();
}

export function buildStorePageShareUrl(
  storeSlug: string,
  pageSlug: string,
  origin?: string
): string {
  const base = (
    origin ||
    (typeof window !== 'undefined' ? window.location.origin : 'https://swiftstore.site')
  ).replace(/\/+$/, '');
  return `${base}/?preview=${encodeURIComponent(storeSlug)}&sp=${encodeURIComponent(pageSlug)}`;
}

export function resolveFooterGroupLinks(
  group: FooterLinkGroup,
  pages: StorePageItem[]
): Array<{ key: string; label: string; kind: 'page' | 'custom'; slug?: string; url?: string; isExternal?: boolean }> {
  const visibleMap = new Map(pages.filter((p) => p.visible).map((p) => [p.slug, p]));
  const items: Array<{
    key: string;
    label: string;
    kind: 'page' | 'custom';
    slug?: string;
    url?: string;
    isExternal?: boolean;
  }> = [];
  const added = new Set<string>();

  for (const slug of group.orderedPageSlugs) {
    const p = visibleMap.get(slug);
    if (p && p.footerGroup === group.id) {
      items.push({ key: `p-${p.slug}`, label: p.title, kind: 'page', slug: p.slug });
      added.add(p.slug);
    }
  }
  for (const p of pages) {
    if (p.visible && p.footerGroup === group.id && !added.has(p.slug)) {
      items.push({ key: `p-${p.slug}`, label: p.title, kind: 'page', slug: p.slug });
      added.add(p.slug);
    }
  }
  for (const cl of group.customLinks || []) {
    items.push({
      key: `c-${cl.id}`,
      label: cl.label,
      kind: 'custom',
      url: cl.url,
      isExternal: cl.isExternal,
    });
  }
  return items;
}
