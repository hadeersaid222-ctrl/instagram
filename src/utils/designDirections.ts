import type {
  BrandAnalysis,
  CurrencyCode,
  DesignDirection,
  PackageTier,
  SiteType,
  StoreProject,
} from '../types/store';
import { resolveProjectSiteType } from './storeLogic.ts';

export interface PlanOption {
  id: string;
  label: string;
  desc: string;
  required?: boolean;
}

export const FULL_SITE_PAGES: PlanOption[] = [
  { id: 'home', label: 'Homepage', desc: 'Hero, featured collection, and trust strip.', required: true },
  { id: 'shop', label: 'Shop Catalog', desc: 'Filterable categories and product grid.' },
  { id: 'product', label: 'Product Details', desc: 'Gallery, variants, pricing, and WhatsApp order button.' },
  { id: 'about', label: 'About Our Brand', desc: 'Founder story, materials, and local heritage.' },
  { id: 'contact', label: 'Contact & WhatsApp', desc: 'Direct inquiry form, phone, and Instagram links.' },
  { id: 'faq', label: 'FAQ & Shipping', desc: 'Delivery timelines, exchanges, and sizing answers.' },
  { id: 'policies', label: 'Store Policies', desc: 'Privacy, refund, and return policy pages.' },
  { id: 'track', label: 'Order Tracking', desc: 'Simple order status lookup page for shoppers.' },
];

export const FULL_SITE_FEATURES: PlanOption[] = [
  { id: 'whatsapp_orders', label: 'WhatsApp Direct Checkout', desc: 'Send cart items straight to your WhatsApp business number.' },
  { id: 'cod', label: 'Cash on Delivery (COD)', desc: 'Full Egypt governorate checkout with shipping rules.' },
  { id: 'online_payments', label: 'Online Payments', desc: 'Paymob, Fawry, Kashier, or Stripe integration setup.' },
  { id: 'shipping_api', label: 'Shipping Integration', desc: 'Ready for Bosta, Aramex, or local courier workflows.' },
  { id: 'bilingual_rtl', label: 'Arabic & English (RTL)', desc: 'Switch smoothly between Arabic RTL and English LTR.' },
  { id: 'seo_domain', label: 'Custom Domain & SEO', desc: 'Connect yourbrand.com with meta tags and sitemap.' },
  { id: 'pixel_analytics', label: 'Meta Pixel & Analytics', desc: 'Conversion tracking for Instagram and TikTok ads.' },
  { id: 'woocommerce_sync', label: 'WooCommerce Hand-off', desc: 'Structured catalog ready for WordPress WooCommerce launch.' },
];

export const WEBSITE_PAGES: PlanOption[] = [
  { id: 'home', label: 'Homepage', desc: 'Hero, value proposition, highlights, and inquiry CTA.', required: true },
  { id: 'services', label: 'Services & Expertise', desc: 'Clear breakdown of offerings, scope, and deliverables.' },
  { id: 'portfolio', label: 'Work / Case Studies', desc: 'Showcase recent projects, results, and client gallery.' },
  { id: 'about', label: 'About & Team', desc: 'Company story, credentials, vision, and leadership.' },
  { id: 'contact', label: 'Contact & Quote Form', desc: 'Lead inquiry form, phone, email, and map/location.' },
  { id: 'booking', label: 'Book a Consultation', desc: 'Direct call scheduling or WhatsApp appointment button.' },
  { id: 'faq', label: 'FAQ & Process', desc: 'How we work, timelines, and common client questions.' },
  { id: 'blog', label: 'Insights / Blog', desc: 'SEO-ready articles and company updates section.' },
];

export const WEBSITE_FEATURES: PlanOption[] = [
  { id: 'whatsapp_direct', label: 'WhatsApp Direct Inquiry', desc: 'One-click WhatsApp chat from every service section.' },
  { id: 'quote_form', label: 'Lead & Quote Request Form', desc: 'Capture qualified client inquiries straight to your dashboard.' },
  { id: 'booking_calendar', label: 'Consultation Booking', desc: 'Let visitors schedule discovery calls effortlessly.' },
  { id: 'bilingual_rtl', label: 'Arabic & English (RTL)', desc: 'Switch smoothly between Arabic RTL and English LTR.' },
  { id: 'seo_domain', label: 'Custom Domain & SEO', desc: 'Connect yourcompany.com with meta tags and sitemap.' },
  { id: 'pixel_analytics', label: 'Meta Pixel & Analytics', desc: 'Track lead conversions from Instagram, TikTok, and Google.' },
  { id: 'crm_leads', label: 'CRM Lead Tracking', desc: 'Organize incoming inquiries by status and follow-up.' },
  { id: 'cms_updates', label: 'Easy Content Editing', desc: 'Update services, photos, and team details anytime.' },
];

export interface LaunchPackageMeta {
  id: PackageTier | 'Free Preview';
  name: string;
  tagline: string;
  egpPrice: string;
  usdPrice: string;
  egpMonthly?: string;
  usdMonthly?: string;
  egpMonthlySetup?: string;
  usdMonthlySetup?: string;
  delivery: string;
  highlights: string[];
}

export const LAUNCH_PACKAGES: LaunchPackageMeta[] = [
  {
    id: 'Free Preview',
    name: 'Free Preview',
    tagline: 'Keep editing and sharing your interactive preview link.',
    egpPrice: '0 EGP',
    usdPrice: '$0',
    egpMonthly: '0 ج.م / شهر',
    usdMonthly: '$0 / mo',
    delivery: 'Instant',
    highlights: ['Interactive preview link', '3 design directions', 'Manual product editing'],
  },
  {
    id: 'Starter Store',
    name: 'Starter Store',
    tagline: 'Launch fast with WhatsApp ordering and Cash on Delivery.',
    egpPrice: '12,000 EGP',
    usdPrice: '$250',
    egpMonthly: '1,450 ج.م / شهر',
    usdMonthly: '$29 / mo',
    egpMonthlySetup: '2,500 ج.م تأسيس',
    usdMonthlySetup: '$55 setup',
    delivery: '7–10 days',
    highlights: ['Custom domain setup', 'Up to 30 products uploaded', 'COD & WhatsApp checkout'],
  },
  {
    id: 'Growth WooCommerce',
    name: 'Growth WooCommerce',
    tagline: 'Full e-commerce store with online payments and shipping.',
    egpPrice: '22,000 EGP',
    usdPrice: '$450',
    egpMonthly: '2,600 ج.م / شهر',
    usdMonthly: '$55 / mo',
    egpMonthlySetup: '4,500 ج.م تأسيس',
    usdMonthlySetup: '$95 setup',
    delivery: '14–21 days',
    highlights: ['Paymob / Fawry payment setup', 'Bilingual AR/EN RTL', 'Meta Pixel & SEO setup'],
  },
  {
    id: 'Agency Custom',
    name: 'Agency Custom',
    tagline: 'Bespoke storefront, custom integrations, and launch support.',
    egpPrice: 'Custom quote',
    usdPrice: 'Custom quote',
    egpMonthly: 'باقة شهرية مخصصة',
    usdMonthly: 'Custom retainer',
    delivery: '3–5 weeks',
    highlights: ['Tailored UI & animations', 'ERP / courier integration', 'Dedicated launch manager'],
  },
];

export const WEBSITE_PACKAGES: LaunchPackageMeta[] = [
  {
    id: 'Free Preview',
    name: 'Free Preview',
    tagline: 'Keep editing and sharing your interactive website preview.',
    egpPrice: '0 EGP',
    usdPrice: '$0',
    egpMonthly: '0 ج.م / شهر',
    usdMonthly: '$0 / mo',
    delivery: 'Instant',
    highlights: ['Interactive preview link', '3 website directions', 'Editable copy & visuals'],
  },
  {
    id: 'Starter Store',
    name: 'Starter Website',
    tagline: 'Clean company profile website with inquiry form & WhatsApp.',
    egpPrice: '9,500 EGP',
    usdPrice: '$195',
    egpMonthly: '1,150 ج.م / شهر',
    usdMonthly: '$24 / mo',
    egpMonthlySetup: '2,000 ج.م تأسيس',
    usdMonthlySetup: '$45 setup',
    delivery: '5–7 days',
    highlights: ['Custom domain & SSL', 'Up to 5 core pages', 'Lead form & WhatsApp CTA'],
  },
  {
    id: 'Growth WooCommerce',
    name: 'Growth Business Site',
    tagline: 'Multi-page authority site with portfolio, SEO & AR/EN RTL.',
    egpPrice: '18,000 EGP',
    usdPrice: '$360',
    egpMonthly: '2,100 ج.م / شهر',
    usdMonthly: '$45 / mo',
    egpMonthlySetup: '3,500 ج.م تأسيس',
    usdMonthlySetup: '$75 setup',
    delivery: '10–14 days',
    highlights: ['Case studies & booking flow', 'Bilingual AR/EN RTL', 'Meta Pixel & SEO setup'],
  },
  {
    id: 'Agency Custom',
    name: 'Agency Custom',
    tagline: 'Bespoke corporate website, CRM integration, and launch support.',
    egpPrice: 'Custom quote',
    usdPrice: 'Custom quote',
    egpMonthly: 'باقة شهرية مخصصة',
    usdMonthly: 'Custom retainer',
    delivery: '3–5 weeks',
    highlights: ['Custom UI & motion', 'CRM / booking integrations', 'Dedicated launch manager'],
  },
];

export function getPackagesForSiteType(siteType: SiteType): LaunchPackageMeta[] {
  return siteType === 'business_website' ? WEBSITE_PACKAGES : LAUNCH_PACKAGES;
}

export function formatPackagePrice(
  pkg: LaunchPackageMeta,
  currency: CurrencyCode,
  billingModel: 'one_time' | 'monthly' = 'one_time'
): string {
  if (billingModel === 'monthly') {
    return currency === 'EGP'
      ? pkg.egpMonthly || pkg.egpPrice
      : pkg.usdMonthly || pkg.usdPrice;
  }
  return currency === 'EGP' ? pkg.egpPrice : pkg.usdPrice;
}

const DIRECTION_SETS: Array<
  (base: BrandAnalysis) => DesignDirection[]
> = [
  (base) => [
    {
      id: 'dir-d1',
      code: 'D1',
      name: 'Editorial Daylight',
      tagline: 'Crisp light canvas with rich brand tones and calm product rhythm.',
      colors: {
        primary: base.colors.primary || '#1B4332',
        secondary: base.colors.secondary || '#2D6A4F',
        accent: base.colors.accent || '#B45309',
        surface: '#FAF8F4',
        text: '#1C1917',
      },
      typography: base.typography || 'modern_sans',
      headerStyle: 'dark',
    },
    {
      id: 'dir-d2',
      code: 'D2',
      name: 'Noir Flagship',
      tagline: 'Deep charcoal showcase with bold high-contrast accent buttons.',
      colors: {
        primary: '#2563EB',
        secondary: '#0B1120',
        accent: '#A78BFA',
        surface: '#0B1120',
        text: '#F8FAFC',
      },
      typography: 'modern_sans',
      headerStyle: 'dark',
    },
    {
      id: 'dir-d3',
      code: 'D3',
      name: 'Warm Atelier',
      tagline: 'Soft sand and espresso palette with classic serif display headings.',
      colors: {
        primary: '#233024',
        secondary: '#3F4E41',
        accent: '#B08968',
        surface: '#F4EFE6',
        text: '#231F1A',
      },
      typography: 'luxury_serif',
      headerStyle: 'light',
    },
  ],
  () => [
    {
      id: 'dir-d4',
      code: 'D4',
      name: 'Cobalt Studio',
      tagline: 'Modern architectural white with crisp cobalt-indigo calls to action.',
      colors: {
        primary: '#1E3A8A',
        secondary: '#2563EB',
        accent: '#0EA5E9',
        surface: '#F8FAFC',
        text: '#0F172A',
      },
      typography: 'modern_sans',
      headerStyle: 'light',
    },
    {
      id: 'dir-d5',
      code: 'D5',
      name: 'Emerald Heritage',
      tagline: 'Deep forest emerald ground paired with warm brass highlights.',
      colors: {
        primary: '#D4A373',
        secondary: '#112A24',
        accent: '#E9C46A',
        surface: '#0E1F1B',
        text: '#F4F1EA',
      },
      typography: 'luxury_serif',
      headerStyle: 'dark',
    },
    {
      id: 'dir-d6',
      code: 'D6',
      name: 'Soft Rose Boutique',
      tagline: 'Airy blush-tinted ivory built for skincare, fragrance, and gifting.',
      colors: {
        primary: '#7A2E47',
        secondary: '#3D2730',
        accent: '#9D174D',
        surface: '#FDF8F7',
        text: '#22171B',
      },
      typography: 'editorial_clean',
      headerStyle: 'tinted',
    },
  ],
];

const WEBSITE_DIRECTION_SETS: Array<
  (base: BrandAnalysis) => DesignDirection[]
> = [
  (base) => {
    const rawPrimary = base.colors.primary || '';
    const isTooDark = !rawPrimary || /^#(0|1|2)[0-9a-f]{5}$/i.test(rawPrimary);
    return [
      {
        id: 'dir-w1',
        code: 'D1',
        name: 'Agency Editorial',
        tagline: 'Crisp light canvas built for company positioning, services, and trust.',
        colors: {
          primary: isTooDark ? base.colors.accent || '#4F46E5' : rawPrimary,
          secondary: base.colors.secondary || '#1E293B',
          accent: base.colors.accent || '#2563EB',
          surface: '#F6F7FB',
          text: '#0B1120',
        },
        typography: 'luxury_serif',
        headerStyle: 'dark',
      },
    {
      id: 'dir-w2',
      code: 'D2',
      name: 'Executive Noir',
      tagline: 'High-contrast obsidian authority showcase for agencies and consultants.',
      colors: {
        primary: '#6D28D9',
        secondary: '#0B1120',
        accent: '#60A5FA',
        surface: '#0B1120',
        text: '#F8FAFC',
      },
      typography: 'modern_sans',
      headerStyle: 'dark',
    },
    {
      id: 'dir-w3',
      code: 'D3',
      name: 'Consultancy Warm',
      tagline: 'Calm ivory and deep slate palette tailored for advisory, clinics, and studios.',
      colors: {
        primary: '#1E3A34',
        secondary: '#334E47',
        accent: '#9C7A54',
        surface: '#F6F2EA',
        text: '#1F1D1A',
      },
        typography: 'luxury_serif',
        headerStyle: 'light',
      },
    ];
  },
  () => [
    {
      id: 'dir-w4',
      code: 'D4',
      name: 'Architect Cobalt',
      tagline: 'Clean grid-driven corporate layout with sharp cobalt inquiry CTAs.',
      colors: {
        primary: '#1E3A8A',
        secondary: '#1D4ED8',
        accent: '#0EA5E9',
        surface: '#F8FAFC',
        text: '#0F172A',
      },
      typography: 'modern_sans',
      headerStyle: 'light',
    },
    {
      id: 'dir-w5',
      code: 'D5',
      name: 'Heritage Slate',
      tagline: 'Deep charcoal-emerald ground with warm brass highlights for prestige firms.',
      colors: {
        primary: '#C99A6B',
        secondary: '#11221E',
        accent: '#E2C092',
        surface: '#0E1917',
        text: '#F4F1EA',
      },
      typography: 'luxury_serif',
      headerStyle: 'dark',
    },
    {
      id: 'dir-w6',
      code: 'D6',
      name: 'Minimal Portfolio',
      tagline: 'Airy gallery layout placing your work, credentials, and contact front and center.',
      colors: {
        primary: '#0B1120',
        secondary: '#334155',
        accent: '#4F46E5',
        surface: '#FFFFFF',
        text: '#0B1120',
      },
      typography: 'editorial_clean',
      headerStyle: 'tinted',
    },
  ],
];

export function buildDesignDirections(
  project: Pick<StoreProject, 'analysis' | 'customDirections' | 'siteType'>,
  batchIndex = 0,
  overrideSiteType?: SiteType
): DesignDirection[] {
  const siteType = overrideSiteType || resolveProjectSiteType(project);
  const pool = siteType === 'business_website' ? WEBSITE_DIRECTION_SETS : DIRECTION_SETS;
  const safeBatch = ((batchIndex % pool.length) + pool.length) % pool.length;
  const generated = pool[safeBatch](project.analysis);

  if (!project.customDirections || project.customDirections.length === 0) {
    return generated;
  }

  return generated.map((dir) => {
    const saved = project.customDirections?.find((c) => c.id === dir.id);
    return saved ? { ...dir, ...saved, colors: { ...dir.colors, ...saved.colors } } : dir;
  });
}

export const QUICK_DESIGN_EDITS = [
  'Make the header darker',
  'Add our opening hours',
  'Add client testimonials',
  'Add pricing packages',
  'Warm cream background',
  'Switch to serif headings',
  'Highlight WhatsApp ordering',
  'Use emerald accent buttons',
];

export const QUICK_WEBSITE_EDITS = [
  'Make the header darker',
  'Add our opening hours',
  'Add client testimonials',
  'Add pricing packages',
  'Warm cream background',
  'Switch to serif headings',
  'Highlight consultation booking',
  'Use emerald accent buttons',
];

export function applyQuickDesignEdit(
  direction: DesignDirection,
  instruction: string,
  currentAnnouncement: string,
  language: 'en' | 'ar' = 'en'
): {
  direction: DesignDirection;
  announcementText: string;
  heroCtaText?: string;
  summary: string;
  matchedCount: number;
} {
  const isAr = language === 'ar';
  const cleanInstruction = instruction.trim();
  const lower = cleanInstruction.toLowerCase();
  const next: DesignDirection = {
    ...direction,
    colors: { ...direction.colors },
    editHistory: [...(direction.editHistory || []), cleanInstruction],
  };
  let announcementText = direction.announcementText ?? currentAnnouncement;
  let heroCtaText = direction.heroCtaText;
  const changes: string[] = [];

  if (/darker header|header darker|dark header|هيدر غامق|الهيدر أغمق|أغمق/.test(lower)) {
    next.headerStyle = 'dark';
    changes.push(isAr ? 'تم جعل الهيدر أغمق' : 'switched header to dark contrast');
  }
  if (/lighter header|light header|white header|هيدر فاتح|الهيدر فاتح|أفتح/.test(lower)) {
    next.headerStyle = 'light';
    changes.push(isAr ? 'تم جعل الهيدر فاتح' : 'switched header to crisp light');
  }
  if (/opening hour|hours|مواعيد العمل|ساعات العمل|ساعات/.test(lower)) {
    announcementText = isAr
      ? 'مفتوح يوميًا 10 ص – 10 م · توصيل سريع داخل مصر'
      : 'Open daily 10:00 AM – 10:00 PM · Fast Cairo & nationwide delivery';
    next.announcementText = announcementText;
    next.showHours = true;
    changes.push(
      isAr
        ? 'تمت إضافة قسم ساعات العمل وشريط الإعلان'
        : 'added daily opening hours section & announcement bar'
    );
  }
  if (/testimonial|review|آراء|اراء|تقييمات|ريفيو|شهادات/.test(lower)) {
    next.showTestimonials = true;
    changes.push(isAr ? 'تمت إضافة قسم آراء العملاء' : 'added client testimonials section');
  }
  if (/pricing|package|plans|باقات|أسعار|اسعار|خطط/.test(lower)) {
    next.showPricing = true;
    changes.push(isAr ? 'تمت إضافة قسم باقات الأسعار' : 'added pricing packages section');
  }
  if (/cream|warm|sand|beige|كريمي|كريمية|دافئ|دافئة/.test(lower)) {
    next.colors.surface = '#F5EFE6';
    next.colors.text = '#1F1B16';
    changes.push(isAr ? 'تم تطبيق خلفية كريمية دافئة' : 'applied warm cream background');
  }
  if (/dark mode|dark background|obsidian|خلفية غامقة|وضع داكن/.test(lower)) {
    next.colors.surface = '#12131A';
    next.colors.text = '#F7F7F5';
    next.headerStyle = 'dark';
    changes.push(isAr ? 'تم تحويل الخلفية إلى داكنة' : 'switched storefront to deep dark surface');
  }
  if (/serif|classic|luxury font|خط كلاسيك|خطًا كلاسيك|خطا كلاسيك|كلاسيكي|كلاسيكية|فاخر/.test(lower)) {
    next.typography = 'luxury_serif';
    changes.push(isAr ? 'تم تغيير الخط إلى كلاسيكي' : 'updated headings to luxury serif');
  }
  if (/sans|modern font|clean font|خط حديث|بسيط|عصري/.test(lower)) {
    next.typography = 'modern_sans';
    changes.push(isAr ? 'تم تغيير الخط إلى عصري بسيط' : 'updated headings to modern sans-serif');
  }
  if (/consultation|book|quote|حجز|استشارة|عرض سعر/.test(lower)) {
    heroCtaText = isAr ? 'احجز استشارة' : 'Book a Consultation';
    next.heroCtaText = heroCtaText;
    changes.push(isAr ? 'تم إبراز زر حجز الاستشارة' : 'highlighted consultation booking CTA');
  } else if (/whatsapp|واتساب/.test(lower)) {
    heroCtaText = isAr ? 'اطلب عبر واتساب' : 'Order on WhatsApp';
    next.heroCtaText = heroCtaText;
    changes.push(isAr ? 'تم إبراز زر الطلب عبر واتساب' : 'highlighted WhatsApp ordering CTA');
  }
  if (/violet|purple|بنفسجي/.test(lower)) {
    next.colors.primary = '#6D28D9';
    next.colors.accent = '#7C3AED';
    changes.push(isAr ? 'تم تطبيق اللون البنفسجي للأزرار' : 'applied crisp violet accent');
  }
  if (/emerald|green|أخضر|اخضر|زمردي|الزمردي/.test(lower)) {
    next.colors.primary = '#166534';
    next.colors.accent = '#15803D';
    changes.push(isAr ? 'تم تطبيق اللون الأخضر الزمردي للأزرار' : 'applied emerald primary tone');
  }

  const matchedCount = changes.length;
  if (matchedCount === 0) {
    next.colors.primary = next.colors.primary === '#6D28D9' ? '#1B1023' : '#6D28D9';
    changes.push(
      isAr
        ? `تم حفظ ملاحظتك "${cleanInstruction.slice(0, 60)}" وتحديث تباين الألوان`
        : `saved custom note "${cleanInstruction.slice(0, 60)}" and refreshed accent contrast`
    );
  }

  return {
    direction: next,
    announcementText,
    heroCtaText,
    summary: isAr
      ? `تم تطبيق التعديل: ${changes.join('، ')}.`
      : `Applied edit: ${changes.join(', ')}.`,
    matchedCount,
  };
}
