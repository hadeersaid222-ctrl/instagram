import type {
  StorefrontFaqEntry,
  StorefrontProductSource,
  StorefrontReviewEntry,
  StorefrontSection,
  StorefrontSectionAlign,
  StorefrontSectionBg,
  StorefrontSectionSpacing,
  StorefrontSectionType,
  StorefrontStepItem,
  StorefrontTrustEntry,
  StoreProject,
} from '../types/store';

export interface StorefrontSectionMeta {
  type: StorefrontSectionType;
  labelAr: string;
  kindAr: string;
  descAr: string;
  category: 'core' | 'conversion' | 'social';
}

export const STOREFRONT_SECTION_LIBRARY: StorefrontSectionMeta[] = [
  {
    type: 'hero_slides',
    labelAr: 'شرائح الصفحة الرئيسية',
    kindAr: 'غلاف بعرض الشاشة',
    descAr: 'صورة رئيسية مع عنوان وزر تسوّق في أعلى المتجر.',
    category: 'core',
  },
  {
    type: 'categories',
    labelAr: 'تسوّق حسب القسم',
    kindAr: 'أقسام المتجر',
    descAr: 'يعرض أقسام متجرك تلقائيًا كبطاقات أو دوائر.',
    category: 'core',
  },
  {
    type: 'products_auto',
    labelAr: 'وصل حديثًا',
    kindAr: 'منتجات تتحدّث تلقائيًا',
    descAr: 'شبكة منتجات من الأحدث أو الأكثر مبيعًا أو قسم معين.',
    category: 'core',
  },
  {
    type: 'how_to_order',
    labelAr: 'كيف تطلب',
    kindAr: 'خطوات الطلب',
    descAr: 'يشرح للعميل خطوات الطلب البسيطة في 3 خطوات.',
    category: 'conversion',
  },
  {
    type: 'faq',
    labelAr: 'أسئلة شائعة',
    kindAr: 'أسئلة عملائك',
    descAr: 'كل سؤال ينفتح على إجابته لتقليل الرسائل المتكررة.',
    category: 'conversion',
  },
  {
    type: 'trust_badges',
    labelAr: 'مميزاتنا وضمان الثقة',
    kindAr: 'شريط ثقة',
    descAr: 'الدفع عند الاستلام، الشحن لكل المحافظات، والاستبدال السريع.',
    category: 'conversion',
  },
  {
    type: 'promo_banner',
    labelAr: 'بانر عرض خاص',
    kindAr: 'إعلان ترويجي',
    descAr: 'شريط لافت وسط الصفحة لإبراز خصم أو كولكشن جديد.',
    category: 'conversion',
  },
  {
    type: 'countdown_offer',
    labelAr: 'عرض لفترة محدودة',
    kindAr: 'عدّاد تنازلي',
    descAr: 'يعرض عدّاد وقت يحفّز العميل يطلب بسرعة قبل انتهاء العرض.',
    category: 'conversion',
  },
  {
    type: 'reviews',
    labelAr: 'آراء عملائنا',
    kindAr: 'تقييمات حقيقية',
    descAr: 'يرفع ثقة الزوار الجدد بعرض تجارب عملاء سابقين.',
    category: 'social',
  },
  {
    type: 'brand_story',
    labelAr: 'قصتنا / من نحن',
    kindAr: 'تعريف بالبراند',
    descAr: 'صورة ونبذة قصيرة عن هوية متجرك وجودة منتجاتك.',
    category: 'social',
  },
  {
    type: 'instagram_gallery',
    labelAr: 'من إنستجرام',
    kindAr: 'معرض صور',
    descAr: 'مجموعة صور جذابة لمنتجاتك وإطلالات عملائك.',
    category: 'social',
  },
  {
    type: 'whatsapp_cta',
    labelAr: 'تواصل معنا على واتساب',
    kindAr: 'دعم وطلب سريع',
    descAr: 'يدعو العميل للتواصل المباشر أو طلب المساعدة في المقاس.',
    category: 'social',
  },
];

export const SECTION_META_BY_TYPE: Record<StorefrontSectionType, StorefrontSectionMeta> =
  Object.fromEntries(STOREFRONT_SECTION_LIBRARY.map((m) => [m.type, m])) as Record<
    StorefrontSectionType,
    StorefrontSectionMeta
  >;

const SAFE_URL_RE = /^(https?:\/\/|\/|data:image\/(png|jpeg|jpg|webp|gif);base64,)/i;

function safeImageUrl(raw: unknown): string {
  const s = String(raw || '').trim();
  if (!s) return '';
  return SAFE_URL_RE.test(s) ? s.slice(0, 600) : '';
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export function createSectionFromType(
  type: StorefrontSectionType,
  project?: Pick<StoreProject, 'analysis' | 'pages' | 'products'>
): StorefrontSection {
  const now = new Date().toISOString();
  const brand = project?.analysis?.brandName || 'متجرنا';
  const heroImg = project?.pages?.heroImage || project?.products?.[0]?.images?.[0] || '';
  const defaultFaqs: StorefrontFaqEntry[] =
    project?.pages?.faq && project.pages.faq.length > 0
      ? project.pages.faq.slice(0, 6).map((f, i) => ({
          id: f.id || `faq-${i}`,
          question: f.question,
          answer: f.answer,
        }))
      : [
          {
            id: 'faq-1',
            question: 'كيف أطلب؟',
            answer: 'اختر المنتج والمقاس، وأضفه إلى السلة، ثم اكتب عنوانك ورقم هاتفك وأكّد الطلب.',
          },
          {
            id: 'faq-2',
            question: 'متى يصل طلبي؟',
            answer: 'التوصيل خلال 2 إلى 4 أيام عمل حسب محافظتك.',
          },
          {
            id: 'faq-3',
            question: 'كيف أدفع؟',
            answer: 'الدفع عند الاستلام متاح، أو عبر إنستاباي وفودافون كاش.',
          },
          {
            id: 'faq-4',
            question: 'هل يمكنني التواصل معكم؟',
            answer: 'نعم، فريقنا متاح يوميًا على واتساب لمساعدتك في أي استفسار.',
          },
        ];

  const base: StorefrontSection = {
    id: makeId(`sec-${type}`),
    type,
    visible: true,
    title: SECTION_META_BY_TYPE[type].labelAr,
    bgTone: 'white',
    spacing: 'normal',
    align: 'start',
    updatedAt: now,
  };

  switch (type) {
    case 'hero_slides':
      return {
        ...base,
        title: 'شرائح الصفحة الرئيسية',
        subtitle: project?.pages?.heroSubheadline || `منتجات مختارة بعناية من ${brand} · شحن لكل المحافظات`,
        badgeText: project?.pages?.heroHeadline || `أهلاً بك في ${brand}`,
        ctaText: project?.pages?.heroCtaText || 'تسوّق الآن',
        imageUrl: heroImg,
        bgTone: 'dark',
        align: 'center',
      };
    case 'categories':
      return {
        ...base,
        title: 'تسوّق حسب القسم',
        subtitle: 'أقسام المتجر الرئيسية تلقائيًا',
        layoutVariant: 'grid',
        columns: 4,
      };
    case 'products_auto':
      return {
        ...base,
        title: 'وصل حديثًا',
        subtitle: 'أحدث الإضافات في متجرنا',
        productSource: 'newest',
        productLimit: 8,
        columns: 4,
        layoutVariant: 'grid',
      };
    case 'how_to_order':
      return {
        ...base,
        title: 'كيف تطلب',
        subtitle: 'خطوات بسيطة وسريعة',
        bgTone: 'soft',
        align: 'center',
        steps: [
          { id: 'st-1', title: 'اختر منتجك', desc: 'اختر المقاس أو اللون، وأضفه إلى السلة.' },
          { id: 'st-2', title: 'اكتب بياناتك', desc: 'اسمك ورقم هاتفك وعنوانك، ليصل طلبك.' },
          { id: 'st-3', title: 'استلم طلبك', desc: 'نتواصل معك لتأكيد الطلب، ثم نوصله إليك.' },
        ],
      };
    case 'faq':
      return {
        ...base,
        title: 'أسئلة شائعة',
        subtitle: 'إجابات سريعة على أكثر الأسئلة',
        align: 'center',
        faqs: defaultFaqs,
      };
    case 'trust_badges':
      return {
        ...base,
        title: 'ليه تشتري مننا؟',
        bgTone: 'brand_tint',
        layoutVariant: 'cards',
        columns: 4,
        trustItems: [
          { id: 'tr-1', title: 'الدفع عند الاستلام', desc: 'عاين طلبك وادفع براحتك' },
          { id: 'tr-2', title: 'شحن لكل المحافظات', desc: 'توصيل سريع خلال 2-4 أيام' },
          { id: 'tr-3', title: 'استبدال خلال 14 يوم', desc: 'بسيط وبدون أي تعقيد' },
          { id: 'tr-4', title: 'دعم سريع واتساب', desc: 'نرد على كل استفساراتك' },
        ],
      };
    case 'promo_banner':
      return {
        ...base,
        title: 'عرض خاص لفترة محدودة',
        subtitle: 'وفّر حتى 20% على الكولكشن الجديد عند الطلب اليوم.',
        badgeText: 'خصم خاص',
        ctaText: 'اكتشف العرض',
        bgTone: 'brand',
        align: 'center',
      };
    case 'countdown_offer':
      return {
        ...base,
        title: 'العرض ينتهي قريبًا!',
        subtitle: 'استفد من الخصم قبل نفاد الكمية المتاحة.',
        badgeText: 'ينتهي خلال ساعات',
        ctaText: 'اطلب قبل انتهاء العرض',
        bgTone: 'dark',
        align: 'center',
        countdownHours: 24,
      };
    case 'reviews':
      return {
        ...base,
        title: 'آراء عملائنا',
        subtitle: 'تجارب حقيقية لعملاء اشتروا مننا',
        bgTone: 'soft',
        columns: 3,
        reviews: [
          { id: 'rv-1', name: 'سارة أحمد', text: 'الخامة تحفة والتغليف شيك جدًا، والتوصيل كان أسرع من المتوقع!', rating: 5 },
          { id: 'rv-2', name: 'محمد حسن', text: 'طلبت مرتين والمقاس مظبوط بالمللي، تعامل محترم جدًا.', rating: 5 },
          { id: 'rv-3', name: 'ندى علي', text: 'أفضل تجربة شراء أونلاين، نفس الصور بالظبط.', rating: 5 },
        ],
      };
    case 'brand_story':
      return {
        ...base,
        title: `قصة ${brand}`,
        subtitle:
          project?.pages?.aboutStory ||
          `بنختار كل منتج في ${brand} بعناية عشان يجمع بين الجودة العالية والسعر المناسب لكل عميل في مصر.`,
        imageUrl: project?.pages?.aboutImage || heroImg,
        layoutVariant: 'split',
        ctaText: 'اعرف أكثر',
      };
    case 'instagram_gallery':
      return {
        ...base,
        title: 'من إنستجرام',
        subtitle: project?.pages?.instagramHandle ? `@${project.pages.instagramHandle.replace(/^@/, '')}` : 'أحدث الصور من صفحتنا',
        columns: 4,
      };
    case 'whatsapp_cta':
      return {
        ...base,
        title: 'محتاج مساعدة في اختيار المقاس أو اللون؟',
        subtitle: 'ابعتلنا رسالة على واتساب وفريقنا هيرد عليك فورًا.',
        ctaText: 'تحدث معنا على واتساب',
        bgTone: 'brand_tint',
        align: 'center',
      };
  }
}

export function createDefaultStorefrontSections(
  project: Pick<StoreProject, 'analysis' | 'pages' | 'products'>
): StorefrontSection[] {
  return [
    createSectionFromType('hero_slides', project),
    createSectionFromType('categories', project),
    createSectionFromType('products_auto', project),
    createSectionFromType('how_to_order', project),
    createSectionFromType('faq', project),
  ];
}

export function sanitizeStorefrontSections(raw: unknown): StorefrontSection[] {
  if (!Array.isArray(raw)) return [];
  const validTypes = new Set<string>(STOREFRONT_SECTION_LIBRARY.map((m) => m.type));
  const out: StorefrontSection[] = [];
  const usedIds = new Set<string>();

  for (const item of raw.slice(0, 24)) {
    if (!item || typeof item !== 'object') continue;
    const o = item as Record<string, unknown>;
    const type = validTypes.has(String(o.type))
      ? (String(o.type) as StorefrontSectionType)
      : 'promo_banner';

    let id = String(o.id || makeId(`sec-${type}`)).slice(0, 64);
    if (usedIds.has(id)) id = makeId(`sec-${type}`);
    usedIds.add(id);

    const bgTone: StorefrontSectionBg =
      o.bgTone === 'soft' ||
      o.bgTone === 'brand_tint' ||
      o.bgTone === 'brand' ||
      o.bgTone === 'dark'
        ? o.bgTone
        : 'white';

    const spacing: StorefrontSectionSpacing =
      o.spacing === 'compact' || o.spacing === 'spacious' ? o.spacing : 'normal';
    const align: StorefrontSectionAlign = o.align === 'center' ? 'center' : 'start';
    const columns: 2 | 3 | 4 =
      o.columns === 2 || o.columns === 3 || o.columns === 4 ? o.columns : 4;
    const productSource: StorefrontProductSource =
      o.productSource === 'bestsellers' ||
      o.productSource === 'on_sale' ||
      o.productSource === 'category'
        ? o.productSource
        : 'newest';
    const productLimit = Math.max(2, Math.min(16, Number(o.productLimit) || 8));

    const steps: StorefrontStepItem[] | undefined = Array.isArray(o.steps)
      ? o.steps
          .slice(0, 6)
          .filter((s) => s && typeof s === 'object')
          .map((s, idx) => {
            const so = s as Record<string, unknown>;
            return {
              id: String(so.id || `st-${idx}`).slice(0, 40),
              title: String(so.title || '').trim().slice(0, 60),
              desc: String(so.desc || '').trim().slice(0, 140),
            };
          })
          .filter((s) => s.title)
      : undefined;

    const faqs: StorefrontFaqEntry[] | undefined = Array.isArray(o.faqs)
      ? o.faqs
          .slice(0, 12)
          .filter((f) => f && typeof f === 'object')
          .map((f, idx) => {
            const fo = f as Record<string, unknown>;
            return {
              id: String(fo.id || `fq-${idx}`).slice(0, 40),
              question: String(fo.question || '').trim().slice(0, 140),
              answer: String(fo.answer || '').trim().slice(0, 360),
            };
          })
          .filter((f) => f.question)
      : undefined;

    const reviews: StorefrontReviewEntry[] | undefined = Array.isArray(o.reviews)
      ? o.reviews
          .slice(0, 9)
          .filter((r) => r && typeof r === 'object')
          .map((r, idx) => {
            const ro = r as Record<string, unknown>;
            return {
              id: String(ro.id || `rv-${idx}`).slice(0, 40),
              name: String(ro.name || '').trim().slice(0, 60),
              text: String(ro.text || '').trim().slice(0, 260),
              rating: Math.max(1, Math.min(5, Math.round(Number(ro.rating) || 5))),
            };
          })
          .filter((r) => r.name && r.text)
      : undefined;

    const trustItems: StorefrontTrustEntry[] | undefined = Array.isArray(o.trustItems)
      ? o.trustItems
          .slice(0, 6)
          .filter((t) => t && typeof t === 'object')
          .map((t, idx) => {
            const to = t as Record<string, unknown>;
            return {
              id: String(to.id || `tr-${idx}`).slice(0, 40),
              title: String(to.title || '').trim().slice(0, 60),
              desc: String(to.desc || '').trim().slice(0, 120),
            };
          })
          .filter((t) => t.title)
      : undefined;

    const layoutVariant =
      o.layoutVariant === 'grid' ||
      o.layoutVariant === 'circles' ||
      o.layoutVariant === 'cards' ||
      o.layoutVariant === 'minimal' ||
      o.layoutVariant === 'split'
        ? o.layoutVariant
        : undefined;

    out.push({
      id,
      type,
      visible: o.visible !== false,
      title: String(o.title || SECTION_META_BY_TYPE[type].labelAr).trim().slice(0, 90),
      ...(o.subtitle ? { subtitle: String(o.subtitle).trim().slice(0, 280) } : {}),
      ...(o.ctaText ? { ctaText: String(o.ctaText).trim().slice(0, 50) } : {}),
      ...(o.ctaUrl ? { ctaUrl: String(o.ctaUrl).trim().slice(0, 200) } : {}),
      ...(o.badgeText ? { badgeText: String(o.badgeText).trim().slice(0, 80) } : {}),
      ...(o.imageUrl ? { imageUrl: safeImageUrl(o.imageUrl) } : {}),
      bgTone,
      spacing,
      align,
      ...(layoutVariant ? { layoutVariant } : {}),
      columns,
      ...(type === 'products_auto' ? { productSource, productLimit } : {}),
      ...(o.targetCategory ? { targetCategory: String(o.targetCategory).trim().slice(0, 80) } : {}),
      ...(steps && steps.length > 0 ? { steps } : {}),
      ...(faqs && faqs.length > 0 ? { faqs } : {}),
      ...(reviews && reviews.length > 0 ? { reviews } : {}),
      ...(trustItems && trustItems.length > 0 ? { trustItems } : {}),
      ...(type === 'countdown_offer'
        ? { countdownHours: Math.max(1, Math.min(168, Number(o.countdownHours) || 24)) }
        : {}),
      updatedAt: String(o.updatedAt || new Date().toISOString()),
    });
  }

  return out;
}

export function getEffectiveStorefrontSections(
  project: Pick<StoreProject, 'commerce' | 'analysis' | 'pages' | 'products'>
): StorefrontSection[] {
  if (
    Array.isArray(project.commerce?.storefrontSections) &&
    project.commerce.storefrontSections.length > 0
  ) {
    return project.commerce.storefrontSections;
  }
  return createDefaultStorefrontSections(project);
}

export function reorderSections(
  sections: StorefrontSection[],
  fromIndex: number,
  toIndex: number
): StorefrontSection[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= sections.length ||
    toIndex >= sections.length ||
    fromIndex === toIndex
  ) {
    return sections;
  }
  const next = [...sections];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function insertSectionAt(
  sections: StorefrontSection[],
  index: number,
  section: StorefrontSection
): StorefrontSection[] {
  const clamped = Math.max(0, Math.min(sections.length, index));
  const next = [...sections];
  next.splice(clamped, 0, section);
  return next;
}

export function getSectionSummaryLine(
  section: StorefrontSection,
  project: Pick<StoreProject, 'products' | 'analysis'>
): string {
  switch (section.type) {
    case 'hero_slides':
      return section.imageUrl
        ? section.badgeText || 'صورة رئيسية مخصصة مع عنوان وزر تسوّق.'
        : 'صورة وكلام مؤقتان لتبدأ بهما. غيّرهما بصورة من متجرك.';
    case 'categories': {
      const catCount = (project.analysis?.productCategories || []).length;
      return catCount > 0
        ? `أقسام المتجر الرئيسية تلقائيًا · ${catCount} ${catCount >= 3 && catCount <= 10 ? 'أقسام' : 'قسم'}`
        : 'أقسام المتجر الرئيسية تلقائيًا';
    }
    case 'products_auto': {
      const srcLabel =
        section.productSource === 'bestsellers'
          ? 'الأكثر مبيعًا'
          : section.productSource === 'on_sale'
            ? 'المنتجات المخفضة'
            : section.productSource === 'category'
              ? section.targetCategory || 'قسم محدد'
              : 'أحدث المنتجات';
      return `${srcLabel} · ${section.productLimit || 8} منتجات`;
    }
    case 'how_to_order':
      return (section.steps || []).map((s) => s.title).join(' · ') || 'اختر منتجك · اكتب بياناتك · استلم طلبك';
    case 'faq':
      return (section.faqs || []).slice(0, 4).map((f) => f.question).join(' · ') || 'أسئلة عملائك وإجاباتها';
    case 'trust_badges':
      return (section.trustItems || []).map((t) => t.title).join(' · ') || 'الدفع عند الاستلام · شحن سريع';
    case 'promo_banner':
      return section.subtitle || 'بانر عرض خاص وسط الصفحة';
    case 'countdown_offer':
      return `ينتهي خلال ${section.countdownHours || 24} ساعة`;
    case 'reviews': {
      const n = (section.reviews || []).length;
      return `${n} تقييمات عملاء`;
    }
    case 'brand_story':
      return section.subtitle ? section.subtitle.slice(0, 70) : 'تعريف مختصر ببراندك';
    case 'instagram_gallery':
      return section.subtitle || 'معرض صور من إنستجرام';
    case 'whatsapp_cta':
      return section.ctaText || 'زر تواصل مباشر على واتساب';
  }
}
