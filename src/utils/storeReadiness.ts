export interface ReadinessInput {
  handle: string;
  productCount: number;
  repliesOnDm: boolean;
  hasClearPrices: boolean;
  hasPhotos: boolean;
  shipsAcrossEgypt: boolean;
}

export interface ReadinessResult {
  score: number;
  levelAr: string;
  levelEn: string;
  summaryAr: string;
  summaryEn: string;
  tipsAr: string[];
  tipsEn: string[];
}

export interface SaasTierSpec {
  id: 'free' | 'starter' | 'growth' | 'business';
  nameAr: string;
  nameEn: string;
  monthlyEgp: number;
  annualTotalEgp: number;
  aiCreditsMonthly: number;
  productLimit: number | null;
  featured?: boolean;
  badgeAr?: string;
  badgeEn?: string;
  taglineAr: string;
  taglineEn: string;
  featuresAr: string[];
  featuresEn: string[];
}

export interface SetupServiceSpec {
  id: string;
  serviceAr: string;
  serviceEn: string;
  priceAr: string;
  priceEn: string;
  waivedOnAnnual?: boolean;
}

export interface OptionalAddonPricing {
  id: string;
  labelAr: string;
  labelEn: string;
  priceAr: string;
  priceEn: string;
}

export const SWIFT_STORE_PLANS: SaasTierSpec[] = [
  {
    id: 'free',
    nameAr: 'لينك مجاني',
    nameEn: 'Free Link',
    monthlyEgp: 0,
    annualTotalEgp: 0,
    aiCreditsMonthly: 10,
    productLimit: 30,
    taglineAr: 'ابدأ فورًا برابط متجر مجاني جاهز للبيع من صفحتك بدون أي تكلفة.',
    taglineEn: 'Launch instantly with a free store link ready to share and sell.',
    featuresAr: [
      'لينك متجر مجاني (yourbrand.swiftstore.site)',
      'حتى 30 منتجًا مستوردًا من Instagram أو Facebook',
      'معاينة متجر جاهز قابل للتخصيص بالألوان والشعار',
      'إدارة الطلبات الأساسية وروابط التواصل عبر واتساب',
      '10 أرصدة AI لتجربة وصف وتنسيق المنتجات',
      '0% عمولة على مبيعاتك',
    ],
    featuresEn: [
      'Free store link (yourbrand.swiftstore.site)',
      'Up to 30 products imported from Instagram or Facebook',
      'Customizable ready storefront with your brand colors',
      'Basic order tracking & WhatsApp ordering',
      '10 AI credits to try product copywriting',
      '0% commission on your sales',
    ],
  },
  {
    id: 'growth',
    nameAr: 'باقة النمو',
    nameEn: 'Growth',
    monthlyEgp: 599,
    annualTotalEgp: 5990,
    aiCreditsMonthly: 150,
    productLimit: 500,
    featured: true,
    badgeAr: 'الأكثر اختيارًا',
    badgeEn: 'Most Popular',
    taglineAr: 'لبراندات البيع النشط التي تريد دومين باسمها وأدوات تسويق كاملة.',
    taglineEn: 'For active brands ready for their own domain and full growth tools.',
    featuresAr: [
      'شراء دومين باسمك بالجنيه المصري أو ربط دومينك الخاص',
      'حتى 500 منتج + كل مميزات الباقة المجانية',
      'تصميم مخصص بالذكاء الاصطناعي',
      '150 رصيد AI شهريًا لوصف وتصنيف المنتجات',
      'كوبونات وعروض ترويجية وتقارير مبيعات',
      'تكامل WhatsApp وإعداد SEO أساسي',
      'مساعدة في إعداد المتجر عند البداية',
    ],
    featuresEn: [
      'Buy a domain in EGP or connect your own custom domain',
      'Up to 500 products + everything in Free Link',
      'AI Store Designer',
      '150 monthly AI credits for descriptions & categories',
      'Coupons, promos & sales reports',
      'WhatsApp integration & basic SEO',
      'Guided onboarding setup help',
    ],
  },
  {
    id: 'business',
    nameAr: 'باقة التوسّع',
    nameEn: 'Scale',
    monthlyEgp: 1299,
    annualTotalEgp: 12990,
    aiCreditsMonthly: 500,
    productLimit: 2000,
    taglineAr: 'للبراندات الكبيرة والمتوسعة والفرق التي تحتاج أتمتة كاملة ودومين رسمي.',
    taglineEn: 'For scaling brands and teams needing full automation and custom domain.',
    featuresAr: [
      'شراء دومين باسمك بالجنيه المصري أو ربط دومينك الخاص',
      'حتى 2,000 منتج + كل مميزات باقة النمو',
      'تخصيص متقدم لتصميم المتجر وتحرير الثيم',
      '500 رصيد AI شهريًا + مساعد مبيعات ذكي',
      'إدارة الموظفين والصلاحيات',
      'تحليلات متقدمة واستعادة السلات المتروكة',
      'تكاملات متقدمة للدفع والشحن + أولوية الدعم',
    ],
    featuresEn: [
      'Buy a domain in EGP or connect your own custom domain',
      'Up to 2,000 products + everything in Growth',
      'Advanced storefront & theme customization',
      '500 monthly AI credits & AI Sales Assistant',
      'Team members & permissions',
      'Advanced analytics & cart recovery',
      'Advanced payment & courier integrations + priority support',
    ],
  },
];

export const SWIFT_OPTIONAL_ADDONS: OptionalAddonPricing[] = [
  {
    id: 'ai-credits-100',
    labelAr: '100 رصيد AI إضافي',
    labelEn: '100 Extra AI Credits',
    priceAr: '99 جنيه',
    priceEn: '99 EGP',
  },
  {
    id: 'custom-store-design',
    labelAr: 'تصميم مخصص للمتجر',
    labelEn: 'Custom Store Design',
    priceAr: 'يبدأ من 999 جنيه',
    priceEn: 'From 999 EGP',
  },
  {
    id: 'domain-setup',
    labelAr: 'شراء أو ربط دومين بالجنيه',
    labelEn: 'Buy or Connect Domain (EGP)',
    priceAr: 'حسب امتداد الدومين',
    priceEn: 'By domain extension',
  },
  {
    id: 'tracking-setup',
    labelAr: 'ربط أدوات التحليل والتتبع',
    labelEn: 'Analytics & Pixel Setup',
    priceAr: 'يبدأ من 499 جنيه',
    priceEn: 'From 499 EGP',
  },
];

export const SWIFT_SETUP_SERVICES: SetupServiceSpec[] = [
  {
    id: 'setup-starter',
    serviceAr: 'تجهيز المتجر واستيراد حتى 50 منتجًا',
    serviceEn: 'Store setup & import (up to 50 products)',
    priceAr: '799 جنيه',
    priceEn: '799 EGP',
    waivedOnAnnual: true,
  },
  {
    id: 'setup-growth',
    serviceAr: 'تجهيز المتجر واستيراد حتى 200 منتج وتنسيق الهوية',
    serviceEn: 'Store setup, 200 products & branding',
    priceAr: '1,999 جنيه',
    priceEn: '1,999 EGP',
    waivedOnAnnual: true,
  },
  {
    id: 'custom-design',
    serviceAr: 'تصميم مخصص وهوية متقدمة للمتجر',
    serviceEn: 'Custom brand identity & storefront design',
    priceAr: 'يبدأ من 999 جنيه',
    priceEn: 'From 999 EGP',
  },
  {
    id: 'migration',
    serviceAr: 'خدمة تجهيز المنتجات يدويًا / نقل متجر قائم',
    serviceEn: 'Manual catalog prep / store migration',
    priceAr: 'حسب العدد والبيانات',
    priceEn: 'By catalog size',
  },
];

export function computeStoreReadinessScore(input: ReadinessInput): ReadinessResult {
  let score = 20;
  const tipsAr: string[] = [];
  const tipsEn: string[] = [];

  if (input.handle.trim().length >= 3) score += 10;
  if (input.productCount >= 5) {
    score += 18;
  } else if (input.productCount >= 1) {
    score += 10;
    tipsAr.push('زود عدد المنتجات المعروضة لـ 5 منتجات على الأقل عشان المتجر يبان غني وجاهز للشراء.');
    tipsEn.push('Add at least 5 products so your storefront feels complete on day one.');
  } else {
    tipsAr.push('ابدأ بتجميع أول 5–10 منتجات جاهزة للبيع لاستيرادها تلقائيًا.');
    tipsEn.push('Prepare 5–10 hero products to import into your starter catalog.');
  }

  if (input.hasPhotos) {
    score += 18;
  } else {
    tipsAr.push('ارفع صور واضحة بخلفية مرتبة — أول صورة بتحدد قرار الشراء خلال ثوانٍ.');
    tipsEn.push('Use crisp, well-lit product photos — your first image drives conversions.');
  }

  if (input.hasClearPrices) {
    score += 14;
  } else {
    tipsAr.push('وضّح الأسعار مباشرة على المتجر لتوفير 60% من أسئلة «بكام؟» المتكررة.');
    tipsEn.push('Show clear prices on every product to eliminate repetitive DM price checks.');
  }

  if (input.shipsAcrossEgypt) {
    score += 10;
  } else {
    tipsAr.push('حدّد تكلفة الشحن للمحافظات عشان العميل يعرف الإجمالي النهائي قبل تأكيد الطلب.');
    tipsEn.push('Define governorate shipping rates so buyers see total cost before checkout.');
  }

  if (input.repliesOnDm) {
    score += 10;
    tipsAr.push('استبدل الرد اليدوي في الرسائل برابط متجر مباشر ينظم الطلبات ويمنع ضياع أي عميل.');
    tipsEn.push('Replace manual DM ordering with a direct storefront checkout link.');
  }

  const finalScore = Math.min(100, Math.max(20, score));

  if (finalScore >= 80) {
    return {
      score: finalScore,
      levelAr: 'جاهز للانطلاق الفوري',
      levelEn: 'Ready to Launch',
      summaryAr: 'براندك جاهز جدًا ينتقل من البيع عبر الرسائل لمتجر إلكتروني منظم ويستقبل طلبات مباشرة.',
      summaryEn: 'Your brand is ready to move from DMs to a high-converting online storefront.',
      tipsAr: tipsAr.length ? tipsAr : ['انقل رابط المتجر الجديد لبايو Instagram وابدأ استقبال الطلبات فورًا.'],
      tipsEn: tipsEn.length ? tipsEn : ['Add your new store subdomain to your Instagram bio and start converting.'],
    };
  }

  if (finalScore >= 55) {
    return {
      score: finalScore,
      levelAr: 'قريب من الجاهزية',
      levelEn: 'Almost Ready',
      summaryAr: 'عندك أساس ممتاز — خطوتين بسيطين وهيظهر متجرك بشكل احترافي ويضاعف تحويلاتك.',
      summaryEn: 'Strong foundation — two quick upgrades will lift your conversion rate.',
      tipsAr,
      tipsEn,
    };
  }

  return {
    score: finalScore,
    levelAr: 'فرصة نمو كبيرة',
    levelEn: 'High Growth Opportunity',
    summaryAr: 'تنظيم الأسعار والصور في متجر واحد هيوفرلك وقت كبير ويحوّل المشاهدين لطلبات مؤكدة.',
    summaryEn: 'Organizing prices and photos in one storefront will turn browsers into buyers.',
    tipsAr,
    tipsEn,
  };
}

export function generateQuickProductCopy(input: {
  name: string;
  category: string;
  benefit: string;
  lang: 'ar' | 'en';
}): {
  title: string;
  seoTitle: string;
  description: string;
  bullets: string[];
} {
  const cleanName = input.name.trim() || (input.lang === 'ar' ? 'منتجك المميز' : 'Your Signature Product');
  const cleanCat = input.category.trim() || (input.lang === 'ar' ? 'تشكيلة البراند' : 'Collection');
  const cleanBenefit =
    input.benefit.trim() ||
    (input.lang === 'ar' ? 'جودة عالية وتجربة استخدام يومية مريحة' : 'premium quality built for everyday wear');

  if (input.lang === 'ar') {
    return {
      title: cleanName,
      seoTitle: `${cleanName} | ${cleanCat} — اطلب أونلاين الآن`,
      description: `استمتع بتجربة مميزة مع ${cleanName} من قسم ${cleanCat}. مصمم بعناية ليمنحك ${cleanBenefit}، مع سهولة الطلب المباشر والشحن السريع لجميع المحافظات.`,
      bullets: [
        `تصميم عملي يمنحك ${cleanBenefit}.`,
        'متوفر للطلب الفوري مع تأكيد سريع عبر المتجر.',
        'شحن منظم ومتابعة لحالة الطلب حتى باب البيت.',
      ],
    };
  }

  return {
    title: cleanName,
    seoTitle: `${cleanName} | ${cleanCat} — Shop Online`,
    description: `Discover ${cleanName} from our ${cleanCat} lineup. Thoughtfully crafted for ${cleanBenefit}, available for instant checkout and reliable delivery.`,
    bullets: [
      `Engineered to deliver ${cleanBenefit}.`,
      'Ready to order directly with clear pricing and checkout.',
      'Fast dispatch and real-time order confirmation.',
    ],
  };
}
