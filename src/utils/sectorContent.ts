import type { CurrencyCode, Product, SiteType, StoreProject } from '../types/store';
import { localizeCategoryToArabic, localizeCountryToArabic } from './arabicLocale.ts';

export const SERVICE_ASSET_IMAGES = {
  agencyHero: '/src/assets/images/agency_hero_strategy_1798536870167.jpg',
  agencySocial: '/src/assets/images/agency_service_social_1798536870082.jpg',
  agencyAds: '/src/assets/images/agency_service_ads_1798536870003.jpg',
  agencyBranding: '/src/assets/images/agency_service_branding_1798536870676.jpg',
  agencyWeb: '/src/assets/images/agency_service_web_1798536895781.jpg',
  consultingHero: '/src/assets/images/service_consulting_hero_1798536871998.jpg',
  clinicHero: '/src/assets/images/service_clinic_hero_1798536873279.jpg',
  realEstateHero: '/src/assets/images/service_realestate_hero_1798536897533.jpg',
} as const;

const LEGACY_ECOMMERCE_ASSETS = new Set<string>([
  '/src/assets/images/hero_store_studio_1798451126208.jpg',
  '/src/assets/images/store_fashion_linen_1798451126075.jpg',
  '/src/assets/images/store_beauty_serum_1798451129379.jpg',
  '/src/assets/images/store_accessories_leather_1798451128543.jpg',
  '/src/assets/images/store_home_ceramic_1798451128402.jpg',
  '/src/assets/images/store_retail_sneaker_1798451130013.jpg',
]);

export type SectorKey =
  | 'marketing_agency'
  | 'tech_b2b'
  | 'clinic'
  | 'consulting'
  | 'coaching'
  | 'real_estate'
  | 'hospitality'
  | 'company'
  | 'fashion'
  | 'beauty'
  | 'accessories'
  | 'home'
  | 'retail';

export function detectSectorKey(category: string, siteType: SiteType, contextText = ''): SectorKey {
  const text = `${category || ''} ${contextText || ''}`.toLowerCase();

  if (siteType === 'business_website') {
    if (
      /clinic|dental|medical|doctor|dr\.|hospital|health|dermat|physio|عيادة|أسنان|اسنان|طبي|دكتور|علاج/.test(
        text
      )
    ) {
      return 'clinic';
    }
    if (
      /real estate|property|villa|compound|broker|realty|architect|عقار|عقارات|تطوير عقاري|فيلات|شقق|تشطيبات/.test(
        text
      )
    ) {
      return 'real_estate';
    }
    if (/coach|mentor|training|course|academy|education|workshop|تدريب|كورس|كورسات|أكاديمية|اكاديمية|تعليم/.test(text)) {
      return 'coaching';
    }
    if (
      /consult|advisor|law|lawyer|legal|account|audit|financial|engineer|استشار|محام|قانون|محاسب|هندس/.test(
        text
      )
    ) {
      return 'consulting';
    }
    if (/restaurant|cafe|coffee|bakery|gym|fitness|salon|spa|مطعم|كافيه|جيم|صالون|سبا|ضيافة/.test(text)) {
      return 'hospitality';
    }
    if (
      /software|saas|crm|erp|it solution|cloud|automation|برمجة|برمجيات|تقنية|تطبيق|سيستم/.test(text)
    ) {
      return 'tech_b2b';
    }
    if (
      /marketing|agency|digital|social media|seo|ads|media buying|branding|creative|design|web|content|تسويق|وكالة|سوشيال|إعلان|اعلان|هوية|براند|تصميم مواقع|محتوى|ميديا/.test(
        text
      )
    ) {
      return 'marketing_agency';
    }
    return 'company';
  }

  if (/skin|beauty|cosmetic|makeup|fragrance|perfume|serum|تجميل|بشرة|عطور|مكياج/.test(text)) {
    return 'beauty';
  }
  if (/fashion|apparel|clothing|dress|abaya|linen|menswear|womenswear|أزياء|ملابس|فساتين|عباي/.test(text)) {
    return 'fashion';
  }
  if (/accessor|jewel|watch|leather|bag|eyewear|إكسسوار|شنط|جلد|ساعات|مجوهرات/.test(text)) {
    return 'accessories';
  }
  if (/home|decor|furniture|ceramic|interior|candle|منزل|ديكور|أثاث|شموع|سيراميك/.test(text)) {
    return 'home';
  }
  return 'retail';
}

export interface SectorHighlight {
  title: string;
  desc: string;
}

export interface SectorStarterItem {
  title: string;
  description: string;
  category: string;
  image: string;
  sku: string;
}

export interface SectorFallbackBundle {
  sectorKey: SectorKey;
  heroImage: string;
  aboutImage: string;
  galleryImages: string[];
  heroHeadline: string;
  heroSubheadline: string;
  heroCtaText: string;
  announcementText: string;
  aboutTitle: string;
  aboutStory: string;
  categories: string[];
  highlights: SectorHighlight[];
  items: SectorStarterItem[];
  faq: Array<{ id: string; question: string; answer: string }>;
  keywords: string[];
}

export function isLegacyEcommerceAsset(url?: string): boolean {
  if (!url) return false;
  return LEGACY_ECOMMERCE_ASSETS.has(url.trim());
}

export function isGenericSignaturePlaceholder(products: Product[]): boolean {
  if (products.length === 0) return true;
  if (products.length === 1) {
    const p = products[0];
    if (/signature item|feature 1$/i.test(p.name.trim())) return true;
    if (/add your real product photo/i.test(p.description || '')) return true;
  }
  return false;
}

export function isRepetitiveHeadline(headline: string, brandName: string, category: string): boolean {
  const h = (headline || '').trim();
  if (!h) return true;
  const b = (brandName || '').trim();
  const c = (category || '').trim();
  const arC = localizeCategoryToArabic(c);
  if (b && c && (h === `${b} — ${c}` || h === `${b} — ${c}.`)) return true;
  if (b && arC && (h === `${b} — ${arC}` || h === `${b} — ${arC}.`)) return true;
  return false;
}

function buildWebsiteBundle(
  sector: SectorKey,
  brandName: string,
  description: string,
  country: string,
  isAr: boolean,
  handle?: string,
  followersLabel?: string
): SectorFallbackBundle {
  const arCountry = localizeCountryToArabic(country) || 'مصر';
  const cleanBio = description.trim();
  const isLegacyBoilerplate =
    /خدمات وحلول .* احترافية للعملاء في/.test(cleanBio) ||
    /delivers .* solutions for clients in/i.test(cleanBio);
  const hasRealBio = cleanBio.length >= 18 && !isLegacyBoilerplate;
  const officialTag =
    handle && followersLabel
      ? isAr
        ? `الصفحة الرسمية لـ @${handle} · ${followersLabel} متابع`
        : `Official website for @${handle} · ${followersLabel} followers`
      : '';

  if (sector === 'marketing_agency' || sector === 'tech_b2b') {
    const isTech = sector === 'tech_b2b';
    return {
      sectorKey: sector,
      heroImage: SERVICE_ASSET_IMAGES.agencyHero,
      aboutImage: SERVICE_ASSET_IMAGES.agencyWeb,
      galleryImages: [
        SERVICE_ASSET_IMAGES.agencyHero,
        SERVICE_ASSET_IMAGES.agencySocial,
        SERVICE_ASSET_IMAGES.agencyAds,
        SERVICE_ASSET_IMAGES.agencyBranding,
      ],
      heroHeadline: isAr
        ? isTech
          ? 'حلول رقمية وتقنية تساعد شركتك تكبر بثقة'
          : 'بنكبّر براندك ونضاعف مبيعاتك بحملات تسويق رقمي محسوبة'
        : isTech
          ? 'Digital systems built to scale your business operations'
          : 'Campaigns and digital strategy built to grow real revenue',
      heroSubheadline: hasRealBio
        ? cleanBio
        : isAr
          ? isTech
            ? `في ${brandName} بنبني مواقع ومنصات وحلول أتمتة مصممة على مقاس شغلك عشان توفر وقتك وتزوّد عملاءك في ${arCountry}.`
            : `في ${brandName} بنجمع بين الاستراتيجية، صناعة المحتوى، والإعلانات الممولة عشان نحوّل التفاعل لعملاء ومبيعات حقيقية في ${arCountry}.`
          : isTech
            ? `${brandName} designs websites, custom software, and automation workflows tailored for growing teams in ${country}.`
            : `${brandName} combines strategy, content production, and paid acquisition to turn attention into measurable clients in ${country}.`,
      heroCtaText: isAr ? 'احجز استشارة مجانية' : 'Book a Consultation',
      announcementText:
        officialTag ||
        (isAr
          ? `شريكك للنمو الرقمي في ${arCountry} · استشارة أولية مجانية`
          : `Digital growth partner in ${country} · Free discovery call`),
      aboutTitle: isAr ? `ليه الشركات بتشتغل مع ${brandName}؟` : `Why teams partner with ${brandName}`,
      aboutStory: hasRealBio
        ? cleanBio
        : isAr
          ? `بنشتغل معاك خطوة بخطوة من دراسة السوق والجمهور لحد إطلاق الحملات وتطوير الموقع — مع تقارير أرقام واضحة كل أسبوع.`
          : `We partner from positioning and creative direction through launch and weekly performance optimization.`,
      categories: isAr
        ? ['السوشيال ميديا', 'الإعلانات الممولة', 'الهوية البصرية', 'المواقع والمتاجر']
        : ['Social Media', 'Paid Ads', 'Brand Identity', 'Websites'],
      highlights: isAr
        ? [
            { title: 'خطة على مقاس نشاطك', desc: 'بندرس منافسينك وجمهورك في السوق المصري قبل أي جنيه يتصرف.' },
            { title: 'تنفيذ متكامل من مكان واحد', desc: 'محتوى، تصميم، إعلانات، وموقع بيخدموا نفس هدف البيع.' },
            { title: 'متابعة بالأرقام والنتائج', desc: 'تقارير بسيطة توضحلك تكلفة العميل والعائد على كل حملة.' },
          ]
        : [
            { title: 'Tailored strategy', desc: 'Audience and competitor research before spending ad budget.' },
            { title: 'One integrated team', desc: 'Content, design, media buying, and web aligned to one goal.' },
            { title: 'Clear reporting', desc: 'Straightforward metrics on leads, cost per acquisition, and ROI.' },
          ],
      items: isAr
        ? [
            {
              title: isTech ? 'تصميم المواقع والمنصات' : 'إدارة السوشيال ميديا والمحتوى',
              description: isTech
                ? 'مواقع سريعة ومتجاوبة مع الموبايل بتحوّل الزوار لعملاء.'
                : 'خطة محتوى شهرية، كتابة بوستات، وتصميمات تعبّر عن هوية براندك.',
              category: 'السوشيال ميديا',
              image: isTech ? SERVICE_ASSET_IMAGES.agencyWeb : SERVICE_ASSET_IMAGES.agencySocial,
              sku: 'SRV-01',
            },
            {
              title: isTech ? 'تطوير المتاجر الإلكترونية' : 'الإعلانات الممولة (Meta & Google)',
              description: isTech
                ? 'متاجر مربوطة بوسائل الدفع المصرية وشركات الشحن.'
                : 'حملات مدروسة بتستهدف العميل الصح وتقلّل تكلفة الرسالة والطلب.',
              category: 'الإعلانات الممولة',
              image: SERVICE_ASSET_IMAGES.agencyAds,
              sku: 'SRV-02',
            },
            {
              title: 'تصميم الهوية البصرية والبراندينج',
              description: 'لوجو، ألوان، وخطوط متناسقة تخلي براندك يبان محترف في كل مكان.',
              category: 'الهوية البصرية',
              image: SERVICE_ASSET_IMAGES.agencyBranding,
              sku: 'SRV-03',
            },
            {
              title: isTech ? 'أتمتة المبيعات والـ CRM' : 'بناء المواقع وصفحات الهبوط',
              description: isTech
                ? 'تنظيم بيانات العملاء والمتابعة التلقائية عشان مفيش عميل يضيع.'
                : 'مواقع سريعة وصفحات بيع مصممة لرفع معدل تحويل الإعلانات.',
              category: 'المواقع والمتاجر',
              image: SERVICE_ASSET_IMAGES.agencyWeb,
              sku: 'SRV-04',
            },
          ]
        : [
            {
              title: isTech ? 'Web Apps & Platforms' : 'Social Media & Content Management',
              description: isTech
                ? 'Fast, responsive web platforms engineered to convert visitors.'
                : 'Monthly content calendars, copywriting, and visual production.',
              category: 'Social Media',
              image: isTech ? SERVICE_ASSET_IMAGES.agencyWeb : SERVICE_ASSET_IMAGES.agencySocial,
              sku: 'SRV-01',
            },
            {
              title: isTech ? 'E-Commerce Development' : 'Paid Ads (Meta & Google)',
              description: isTech
                ? 'Full stores connected with local payments and shipping.'
                : 'Performance campaigns built to lower lead cost and grow sales.',
              category: 'Paid Ads',
              image: SERVICE_ASSET_IMAGES.agencyAds,
              sku: 'SRV-02',
            },
            {
              title: 'Brand Identity & Creative Direction',
              description: 'Logo systems, palettes, and guidelines for a cohesive presence.',
              category: 'Brand Identity',
              image: SERVICE_ASSET_IMAGES.agencyBranding,
              sku: 'SRV-03',
            },
            {
              title: isTech ? 'CRM & Workflow Automation' : 'Websites & Landing Pages',
              description: isTech
                ? 'Automated lead capture and pipeline tracking for sales teams.'
                : 'High-converting sites and landing pages tailored for ad traffic.',
              category: 'Websites',
              image: SERVICE_ASSET_IMAGES.agencyWeb,
              sku: 'SRV-04',
            },
          ],
      faq: isAr
        ? [
            {
              id: 'faq-1',
              question: 'إزاي نبدأ الشغل مع بعض؟',
              answer: 'احجز استشارة سريعة أو ابعتلنا على واتساب، هنراجع صفحتك ونحدد معاك أنسب خطة وميزانية.',
            },
            {
              id: 'faq-2',
              question: 'هل بتشتغلوا مع براندات جديدة ولا شركات كبيرة بس؟',
              answer: 'بنشتغل مع الاتنين — بنصمّم الباقة على حسب مرحلة شغلك وهدفك الحالي.',
            },
            {
              id: 'faq-3',
              question: 'إمتى بشوف نتائج وتقارير؟',
              answer: 'بتستلم خطة واضحة من أول أسبوع وتقارير أداء دورية بالأرقام والخطوات الجاية.',
            },
          ]
        : [
            {
              id: 'faq-1',
              question: 'How do we get started?',
              answer: 'Book a quick discovery call or message us on WhatsApp so we can review your goals and propose a clear plan.',
            },
            {
              id: 'faq-2',
              question: 'Do you work with growing brands or only large companies?',
              answer: 'Both — scope and monthly retainers are adapted to your stage and growth targets.',
            },
            {
              id: 'faq-3',
              question: 'How do you report performance?',
              answer: 'You receive clear periodic reports focused on qualified leads, conversion rates, and return on spend.',
            },
          ],
      keywords: isAr
        ? [brandName, 'تسويق رقمي', 'إدارة سوشيال ميديا', 'إعلانات ممولة', 'مصر']
        : [brandName.toLowerCase(), 'digital marketing', 'agency', 'branding', country.toLowerCase()],
    };
  }

  if (sector === 'clinic') {
    return {
      sectorKey: sector,
      heroImage: SERVICE_ASSET_IMAGES.clinicHero,
      aboutImage: SERVICE_ASSET_IMAGES.consultingHero,
      galleryImages: [
        SERVICE_ASSET_IMAGES.clinicHero,
        SERVICE_ASSET_IMAGES.consultingHero,
        SERVICE_ASSET_IMAGES.agencyBranding,
        SERVICE_ASSET_IMAGES.agencyHero,
      ],
      heroHeadline: isAr
        ? 'رعاية طبية دقيقة واهتمام شخصي براحتك'
        : 'Thoughtful clinical care designed around your comfort',
      heroSubheadline: hasRealBio
        ? cleanBio
        : isAr
          ? `فريق ${brandName} بيقدّم استشارات وعلاجات متخصصة بأحدث الأجهزة في بيئة هادية ومطمّنة في ${arCountry}.`
          : `${brandName} delivers modern, patient-first care with clear treatment plans and easy appointment booking in ${country}.`,
      heroCtaText: isAr ? 'احجز موعد كشف' : 'Book Appointment',
      announcementText:
        officialTag ||
        (isAr
          ? `حجز المواعيد متاح يوميًا · تواصل مباشر عبر واتساب`
          : `Appointments available daily · Direct WhatsApp booking`),
      aboutTitle: isAr ? `عن ${brandName}` : `About ${brandName}`,
      aboutStory: hasRealBio
        ? cleanBio
        : isAr
          ? 'بنلتزم بأعلى معايير التعقيم والمتابعة الدقيقة عشان كل مريض يحس بالثقة والراحة من أول زيارة.'
          : 'Every consultation combines clinical precision, clear communication, and calm modern hospitality.',
      categories: isAr ? ['الكشف والاستشارة', 'العلاجات التخصصية', 'المتابعة'] : ['Consultations', 'Treatments', 'Follow-up'],
      highlights: isAr
        ? [
            { title: 'تشخيص واضح من أول زيارة', desc: 'بنشرحلك خطة العلاج والمدة والتكلفة بشفافية كاملة.' },
            { title: 'أجهزة حديثة وتعقيم كامل', desc: 'معايير أمان وجودة عالمية في كل خطوة.' },
            { title: 'حجز سهل ومتابعة سريعة', desc: 'احجز موعدك عبر واتساب بدون انتظار.' },
          ]
        : [
            { title: 'Clear treatment plans', desc: 'Transparent options, timelines, and expectations up front.' },
            { title: 'Modern standards', desc: 'Up-to-date equipment and strict sterilization protocols.' },
            { title: 'Easy booking', desc: 'Confirm visits directly on WhatsApp or phone.' },
          ],
      items: isAr
        ? [
            {
              title: 'كشف وتشخيص شامل',
              description: 'تقييم طبي دقيق وتحديد خطة العلاج المناسبة لحالتك.',
              category: 'الكشف والاستشارة',
              image: SERVICE_ASSET_IMAGES.clinicHero,
              sku: 'CLN-01',
            },
            {
              title: 'جلسات علاجية متخصصة',
              description: 'بروتوكولات علاج حديثة بأقل قدر من الانزعاج وأفضل نتيجة.',
              category: 'العلاجات التخصصية',
              image: SERVICE_ASSET_IMAGES.consultingHero,
              sku: 'CLN-02',
            },
            {
              title: 'برامج متابعة ووقاية',
              description: 'متابعة دورية للحفاظ على النتائج وصحة مستدامة.',
              category: 'المتابعة',
              image: SERVICE_ASSET_IMAGES.clinicHero,
              sku: 'CLN-03',
            },
            {
              title: 'استشارة ومتابعة عبر واتساب',
              description: 'إجابات سريعة على استفساراتك قبل وبعد الزيارة.',
              category: 'الكشف والاستشارة',
              image: SERVICE_ASSET_IMAGES.agencyHero,
              sku: 'CLN-04',
            },
          ]
        : [
            {
              title: 'Comprehensive Consultation',
              description: 'Thorough evaluation and tailored care roadmap.',
              category: 'Consultations',
              image: SERVICE_ASSET_IMAGES.clinicHero,
              sku: 'CLN-01',
            },
            {
              title: 'Specialized Treatments',
              description: 'Evidence-based clinical procedures in a calm space.',
              category: 'Treatments',
              image: SERVICE_ASSET_IMAGES.consultingHero,
              sku: 'CLN-02',
            },
            {
              title: 'Preventive Care Plans',
              description: 'Scheduled check-ins to protect long-term outcomes.',
              category: 'Follow-up',
              image: SERVICE_ASSET_IMAGES.clinicHero,
              sku: 'CLN-03',
            },
            {
              title: 'Direct Patient Support',
              description: 'Fast appointment coordination via WhatsApp.',
              category: 'Consultations',
              image: SERVICE_ASSET_IMAGES.agencyHero,
              sku: 'CLN-04',
            },
          ],
      faq: isAr
        ? [
            {
              id: 'faq-1',
              question: 'إزاي أحجز موعد كشف؟',
              answer: 'اضغط على زر واتساب أو ابعت رقمك في النموذج وهنأكدلك أقرب ميعاد متاح فورًا.',
            },
          ]
        : [
            {
              id: 'faq-1',
              question: 'How do I book an appointment?',
              answer: 'Message us on WhatsApp or submit your number and our desk will confirm the earliest available slot.',
            },
          ],
      keywords: isAr ? [brandName, 'عيادة', 'حجز كشف', arCountry] : [brandName.toLowerCase(), 'clinic', 'appointment'],
    };
  }

  if (sector === 'real_estate') {
    return {
      sectorKey: sector,
      heroImage: SERVICE_ASSET_IMAGES.realEstateHero,
      aboutImage: SERVICE_ASSET_IMAGES.consultingHero,
      galleryImages: [
        SERVICE_ASSET_IMAGES.realEstateHero,
        SERVICE_ASSET_IMAGES.consultingHero,
        SERVICE_ASSET_IMAGES.clinicHero,
        SERVICE_ASSET_IMAGES.agencyBranding,
      ],
      heroHeadline: isAr
        ? 'اختار وحدتك السكنية أو الاستثمارية بثقة وشفافية'
        : 'Curated residential and investment properties across prime districts',
      heroSubheadline: hasRealBio
        ? cleanBio
        : isAr
          ? `فريق ${brandName} بيساعدك تقارن بين أفضل المشروعات وأنظمة السداد في ${arCountry} عشان توصل لقرار صح بدون تعقيد.`
          : `${brandName} guides buyers and investors through vetted developments, payment plans, and direct site visits in ${country}.`,
      heroCtaText: isAr ? 'اطلب استشارة عقارية' : 'Request Property Consultation',
      announcementText:
        officialTag ||
        (isAr
          ? `وحدات جاهزة ومشروعات تحت الإنشاء في ${arCountry}`
          : `Ready & off-plan properties across ${country}`),
      aboutTitle: isAr ? `عن ${brandName}` : `About ${brandName}`,
      aboutStory: hasRealBio
        ? cleanBio
        : isAr
          ? 'بنوفّر عليك وقت البحث بمقارنات حقيقية للأسعار والمواقع والمطورين قبل ما تاخد قرار الشراء.'
          : 'Independent market advice focused on location quality, developer reputation, and long-term value.',
      categories: isAr ? ['سكني', 'استثماري', 'استشارات'] : ['Residential', 'Investment', 'Advisory'],
      highlights: isAr
        ? [
            { title: 'مقارنات محايدة وموثوقة', desc: 'بنرشحلك الأنسب لميزانيتك وهدفك مش لأي مشروع وخلاص.' },
            { title: 'أنظمة سداد مرنة', desc: 'توضيح كامل للمقدم والأقساط ومواعيد الاستلام.' },
            { title: 'معاينات وجولات منظمة', desc: 'بنرتبلك معاينة الوحدات والمشروعات في الوقت اللي يناسبك.' },
          ]
        : [
            { title: 'Objective comparisons', desc: 'Clear pros, cons, and pricing across top developers.' },
            { title: 'Flexible payment terms', desc: 'Transparent breakdowns of down payments and schedules.' },
            { title: 'Private viewings', desc: 'Arranged tours tailored to your schedule.' },
          ],
      items: isAr
        ? [
            {
              title: 'وحدات سكنية فاخرة',
              description: 'شقق وفيلات في أرقى الكمبوندات مع أنظمة سداد مريحة.',
              category: 'سكني',
              image: SERVICE_ASSET_IMAGES.realEstateHero,
              sku: 'RE-01',
            },
            {
              title: 'فرص استثمار عقاري',
              description: 'وحدات إدارية وتجارية بعائد إيجاري ونمو رأسمالي مدروس.',
              category: 'استثماري',
              image: SERVICE_ASSET_IMAGES.consultingHero,
              sku: 'RE-02',
            },
            {
              title: 'استشارات مقارنة المشروعات',
              description: 'تقرير مقارن بين المطورين والمواقع والأسعار قبل التعاقد.',
              category: 'استشارات',
              image: SERVICE_ASSET_IMAGES.agencyAds,
              sku: 'RE-03',
            },
            {
              title: 'خدمة ما بعد البيع والريسيل',
              description: 'مساعدة في إعادة البيع أو التأجير بأفضل قيمة سوقية.',
              category: 'استثماري',
              image: SERVICE_ASSET_IMAGES.clinicHero,
              sku: 'RE-04',
            },
          ]
        : [
            {
              title: 'Prime Residential Homes',
              description: 'Vetted apartments and villas in leading communities.',
              category: 'Residential',
              image: SERVICE_ASSET_IMAGES.realEstateHero,
              sku: 'RE-01',
            },
            {
              title: 'Investment Opportunities',
              description: 'Commercial and rental assets selected for steady yield.',
              category: 'Investment',
              image: SERVICE_ASSET_IMAGES.consultingHero,
              sku: 'RE-02',
            },
            {
              title: 'Market & Project Advisory',
              description: 'Side-by-side developer and payment plan guidance.',
              category: 'Advisory',
              image: SERVICE_ASSET_IMAGES.agencyAds,
              sku: 'RE-03',
            },
            {
              title: 'Resale & Leasing Support',
              description: 'Dedicated assistance after handover.',
              category: 'Investment',
              image: SERVICE_ASSET_IMAGES.clinicHero,
              sku: 'RE-04',
            },
          ],
      faq: isAr
        ? [
            {
              id: 'faq-1',
              question: 'هل الاستشارة العقارية مجانية؟',
              answer: 'أيوه، بنقدّم جلسة استشارية أولية مجانًا لمراجعة ميزانيتك وترشيح أنسب المشروعات.',
            },
          ]
        : [
            {
              id: 'faq-1',
              question: 'Is the initial consultation free?',
              answer: 'Yes, we review your budget and requirements first before scheduling curated viewings.',
            },
          ],
      keywords: isAr ? [brandName, 'عقارات', 'استثمار عقاري', arCountry] : [brandName.toLowerCase(), 'real estate'],
    };
  }

  // Consulting, Coaching, Hospitality & general Company / Portfolio fallback
  const heroImg =
    sector === 'consulting' || sector === 'company'
      ? SERVICE_ASSET_IMAGES.consultingHero
      : sector === 'coaching'
        ? SERVICE_ASSET_IMAGES.agencyHero
        : SERVICE_ASSET_IMAGES.consultingHero;

  return {
    sectorKey: sector,
    heroImage: heroImg,
    aboutImage: SERVICE_ASSET_IMAGES.agencyBranding,
    galleryImages: [
      SERVICE_ASSET_IMAGES.consultingHero,
      SERVICE_ASSET_IMAGES.agencyHero,
      SERVICE_ASSET_IMAGES.agencyWeb,
      SERVICE_ASSET_IMAGES.agencyBranding,
    ],
    heroHeadline: isAr
      ? sector === 'coaching'
        ? 'برامج تدريبية عملية تنقلك لمستوى أعلى بسرعة'
        : 'خبرة عملية وحلول واضحة تبني نتائج حقيقية لعملك'
      : sector === 'coaching'
        ? 'Practical coaching and programs built for real-world results'
        : 'Clear advisory and tailored solutions built for lasting growth',
    heroSubheadline: hasRealBio
      ? cleanBio
      : isAr
        ? `في ${brandName} بنقدّم خدمات واستشارات احترافية مصممة لاحتياجات العملاء والشركات في ${arCountry} بخطوات بسيطة وتواصل مباشر.`
        : `${brandName} delivers focused services and direct guidance tailored to clients and teams across ${country}.`,
    heroCtaText: isAr ? 'احجز استشارة مجانية' : 'Book a Consultation',
    announcementText:
      officialTag ||
      (isAr
        ? `نخدم العملاء والشركات في ${arCountry} · تواصل مباشر عبر واتساب`
        : `Serving clients across ${country} · Direct WhatsApp inquiry`),
    aboutTitle: isAr ? `عن ${brandName}` : `About ${brandName}`,
    aboutStory: hasRealBio
      ? cleanBio
      : isAr
        ? 'نركز على الوضوح في الاتفاق، الجودة في التنفيذ، والمتابعة المستمرة عشان نضمنلك أفضل تجربة ونتيجة.'
        : 'Built on clear communication, reliable execution, and practical outcomes.',
    categories: isAr ? ['الخدمات الرئيسية', 'الاستشارات', 'أعمالنا'] : ['Core Services', 'Advisory', 'Portfolio'],
    highlights: isAr
      ? [
          { title: 'وضوح من البداية', desc: 'نطاق عمل، مدة تنفيذ، وتكلفة متفق عليها قبل البدء.' },
          { title: 'خبرة عملية في السوق', desc: 'حلول مجربة ومناسبة لطبيعة العملاء في مصر.' },
          { title: 'تواصل سريع ومباشر', desc: 'رد فوري عبر واتساب أو الهاتف لمتابعة كل التفاصيل.' },
        ]
      : [
          { title: 'Clear scope up front', desc: 'Defined deliverables and timelines before kickoff.' },
          { title: 'Hands-on expertise', desc: 'Practical solutions grounded in real market experience.' },
          { title: 'Direct communication', desc: 'Fast follow-up via WhatsApp or email.' },
        ],
    items: isAr
      ? [
          {
            title: sector === 'coaching' ? 'البرامج التدريبية العملية' : 'جلسة استشارة وتقييم',
            description:
              sector === 'coaching'
                ? 'محتوى تطبيقي مباشر تقدر تستخدمه في شغلك فورًا.'
                : 'مراجعة شاملة لوضعك الحالي وتحديد أهم خطوات التطوير.',
            category: 'الاستشارات',
            image: SERVICE_ASSET_IMAGES.consultingHero,
            sku: 'SVC-01',
          },
          {
            title: sector === 'coaching' ? 'تدريب فرق العمل والشركات' : 'تنفيذ وإدارة المشاريع',
            description:
              sector === 'coaching'
                ? 'ورش عمل مخصصة لرفع كفاءة الفريق وتحقيق الأهداف.'
                : 'إشراف كامل على التنفيذ من البداية حتى التسليم.',
            category: 'الخدمات الرئيسية',
            image: SERVICE_ASSET_IMAGES.agencyHero,
            sku: 'SVC-02',
          },
          {
            title: 'خطط التطوير والنمو',
            description: 'خارطة طريق واضحة بتقسيم المراحل والأولويات.',
            category: 'الخدمات الرئيسية',
            image: SERVICE_ASSET_IMAGES.agencyAds,
            sku: 'SVC-03',
          },
          {
            title: 'متابعة ودعم مستمر',
            description: 'تواصل مباشر ومراجعة دورية للنتائج لضمان الاستمرارية.',
            category: 'أعمالنا',
            image: SERVICE_ASSET_IMAGES.agencyWeb,
            sku: 'SVC-04',
          },
        ]
      : [
          {
            title: sector === 'coaching' ? 'Practical Training Programs' : 'Discovery & Strategy Session',
            description: 'Focused assessment and actionable next steps.',
            category: 'Advisory',
            image: SERVICE_ASSET_IMAGES.consultingHero,
            sku: 'SVC-01',
          },
          {
            title: sector === 'coaching' ? 'Corporate Team Workshops' : 'End-to-End Execution',
            description: 'Structured delivery aligned with your business goals.',
            category: 'Core Services',
            image: SERVICE_ASSET_IMAGES.agencyHero,
            sku: 'SVC-02',
          },
          {
            title: 'Growth & Roadmap Planning',
            description: 'Clear milestones, priorities, and measurable checkpoints.',
            category: 'Core Services',
            image: SERVICE_ASSET_IMAGES.agencyAds,
            sku: 'SVC-03',
          },
          {
            title: 'Ongoing Support & Review',
            description: 'Direct follow-through and continuous refinement.',
            category: 'Portfolio',
            image: SERVICE_ASSET_IMAGES.agencyWeb,
            sku: 'SVC-04',
          },
        ],
    faq: isAr
      ? [
          {
            id: 'faq-1',
            question: 'كيف يمكننا البدء بالعمل معًا؟',
            answer: 'أرسل استفسارك عبر واتساب أو نموذج التواصل وسنتفق معك على مكالمة سريعة لفهم احتياجاتك.',
          },
        ]
      : [
          {
            id: 'faq-1',
            question: 'How can we start working together?',
            answer: 'Reach out via WhatsApp or the inquiry form to schedule a quick intro call.',
          },
        ],
    keywords: isAr ? [brandName, 'خدمات', 'استشارات', arCountry] : [brandName.toLowerCase(), 'services'],
  };
}

export function getSectorFallbackBundle(input: {
  brandName: string;
  category: string;
  description?: string;
  country?: string;
  language?: string;
  siteType: SiteType;
  handle?: string;
  followersLabel?: string;
}): SectorFallbackBundle {
  const isAr = input.language === 'ar';
  const sector = detectSectorKey(input.category, input.siteType, input.description || '');
  if (input.siteType === 'business_website') {
    return buildWebsiteBundle(
      sector,
      input.brandName,
      input.description || '',
      input.country || 'Egypt',
      isAr,
      input.handle,
      input.followersLabel
    );
  }

  // Ecommerce sector fallback (keeps domain-matched retail imagery & clean copy)
  const arCountry = localizeCountryToArabic(input.country || 'Egypt') || 'مصر';
  const ecommerceImages: Record<string, string> = {
    fashion: '/src/assets/images/store_fashion_linen_1798451126075.jpg',
    beauty: '/src/assets/images/store_beauty_serum_1798451129379.jpg',
    accessories: '/src/assets/images/store_accessories_leather_1798451128543.jpg',
    home: '/src/assets/images/store_home_ceramic_1798451128402.jpg',
    retail: '/src/assets/images/store_retail_sneaker_1798451130013.jpg',
  };
  const img = ecommerceImages[sector] || ecommerceImages.retail;
  const arCat = localizeCategoryToArabic(input.category) || 'منتجات مميزة';
  const cleanBio = (input.description || '').trim();

  return {
    sectorKey: sector,
    heroImage: img,
    aboutImage: img,
    galleryImages: [img],
    heroHeadline: isAr
      ? `تشكيلة ${input.brandName} — جودة عالية وطلب سريع`
      : `${input.brandName} — curated essentials ready to order`,
    heroSubheadline:
      cleanBio ||
      (isAr
        ? `تصفّح أحدث منتجات ${arCat} من ${input.brandName} واطلب مباشرة عبر واتساب مع توصيل داخل ${arCountry}.`
        : `Explore the latest ${input.category || 'featured'} collection from ${input.brandName} with direct WhatsApp ordering across ${input.country || 'Egypt'}.`),
    heroCtaText: isAr ? 'تصفح المجموعة' : 'Shop Collection',
    announcementText: isAr ? `التوصيل متاح داخل ${arCountry} · دفع عند الاستلام` : `Delivery across ${input.country || 'Egypt'}`,
    aboutTitle: isAr ? `عن ${input.brandName}` : `About ${input.brandName}`,
    aboutStory:
      cleanBio ||
      (isAr
        ? `متجر ${input.brandName} يقدّم قطع مختارة بعناية مع خدمة عملاء سريعة عبر واتساب.`
        : `${input.brandName} offers carefully curated products with direct WhatsApp support.`),
    categories: isAr ? ['الأكثر مبيعًا', 'وصل حديثًا'] : ['Best Sellers', 'New Arrivals'],
    highlights: isAr
      ? [
          { title: 'شحن لجميع المحافظات', desc: 'توصيل سريع وآمن لباب البيت.' },
          { title: 'الدفع عند الاستلام', desc: 'عاين طلبك وادفع بسهولة أو عبر إنستاباي.' },
          { title: 'طلب فوري عبر واتساب', desc: 'تأكيد المقاسات والتفاصيل في دقايق.' },
        ]
      : [
          { title: 'Nationwide delivery', desc: 'Fast tracked shipping to your doorstep.' },
          { title: 'Cash on delivery', desc: 'Easy payment options on arrival.' },
          { title: 'WhatsApp ordering', desc: 'Instant sizing and stock confirmation.' },
        ],
    items: [
      {
        title: isAr ? `أحدث إصدار من ${input.brandName}` : `${input.brandName} Featured Selection`,
        description: isAr
          ? 'أضف صورتك الحقيقية والسعر من قسم إدارة المنتجات.'
          : 'Update with your real product photo and verified price in Products manager.',
        category: isAr ? 'الأكثر مبيعًا' : 'Best Sellers',
        image: img,
        sku: 'SKU-101',
      },
    ],
    faq: isAr
      ? [
          {
            id: 'faq-1',
            question: 'كيف يمكنني إتمام الطلب؟',
            answer: 'اختر المنتج واضغط على واتساب أو أضفه للسلة لتأكيد التوفر والتوصيل.',
          },
        ]
      : [
          {
            id: 'faq-1',
            question: 'How do I place an order?',
            answer: 'Browse products below and message us on WhatsApp to confirm stock and delivery.',
          },
        ],
    keywords: isAr ? [input.brandName, arCat] : [input.brandName.toLowerCase(), input.category.toLowerCase()],
  };
}

export function resolveWebsitePreviewData(
  project: StoreProject,
  siteType: SiteType,
  isAr: boolean
): {
  heroImage: string;
  aboutImage: string;
  headline: string;
  subheadline: string;
  aboutStory: string;
  items: Product[];
  galleryPhotos: string[];
  highlights: SectorHighlight[];
  usedSectorFallback: boolean;
} {
  const isWebsite = siteType === 'business_website';
  const bundle = getSectorFallbackBundle({
    brandName: project.analysis.brandName,
    category: project.analysis.businessCategory,
    description: project.analysis.description,
    country: project.pages.location || project.country,
    language: isAr ? 'ar' : 'en',
    siteType,
  });

  const rawHero = project.pages.heroImage?.trim() || '';
  const rawAbout = project.pages.aboutImage?.trim() || '';

  const badHero = isWebsite && (!rawHero || isLegacyEcommerceAsset(rawHero));
  const badAbout = isWebsite && (!rawAbout || isLegacyEcommerceAsset(rawAbout));
  const heroImage = badHero ? bundle.heroImage : rawHero || bundle.heroImage;
  const aboutImage = badAbout ? bundle.aboutImage : rawAbout || bundle.aboutImage;

  const rawProducts = project.products || [];
  const shouldReplaceItems =
    isWebsite &&
    (isGenericSignaturePlaceholder(rawProducts) ||
      rawProducts.every((p) => !p.images?.[0] || isLegacyEcommerceAsset(p.images[0])));

  const items: Product[] = shouldReplaceItems
    ? bundle.items.map((it, idx) => ({
        id: `sector-srv-${idx + 1}`,
        name: it.title,
        description: it.description,
        price: null,
        currency: project.currency as CurrencyCode,
        category: it.category,
        sku: it.sku,
        availability: 'in_stock',
        images: [it.image],
        variations: [],
      }))
    : rawProducts.map((p, idx) => ({
        ...p,
        images:
          isWebsite && (!p.images?.[0] || isLegacyEcommerceAsset(p.images[0]))
            ? [bundle.galleryImages[idx % bundle.galleryImages.length] || bundle.heroImage]
            : p.images,
      }));

  const rawHeadline = project.pages.heroHeadline || '';
  const needsHeadlineUpgrade =
    isWebsite &&
    (isRepetitiveHeadline(rawHeadline, project.analysis.brandName, project.analysis.businessCategory) ||
      (isAr && !/[\u0600-\u06FF]/.test(rawHeadline)));

  const headline = needsHeadlineUpgrade ? bundle.heroHeadline : rawHeadline || bundle.heroHeadline;

  const rawSub = project.pages.heroSubheadline || '';
  const needsSubUpgrade =
    isWebsite &&
    ((isAr && !/[\u0600-\u06FF]/.test(rawSub)) ||
      /خدمات وحلول .* احترافية للعملاء في/.test(rawSub) ||
      !rawSub.trim());

  const subheadline = needsSubUpgrade ? bundle.heroSubheadline : rawSub;

  const rawAboutStory = project.pages.aboutStory || '';
  const needsAboutUpgrade =
    isWebsite &&
    (!rawAboutStory.trim() ||
      (isAr && !/[\u0600-\u06FF]/.test(rawAboutStory)) ||
      /خدمات وحلول .* احترافية للعملاء في/.test(rawAboutStory));
  const aboutStory = needsAboutUpgrade ? bundle.aboutStory : rawAboutStory;

  const candidatePhotos = Array.from(
    new Set(
      [
        ...items.map((p) => p.images?.[0]),
        heroImage,
        aboutImage,
        ...(isWebsite ? bundle.galleryImages : []),
      ].filter((src): src is string => Boolean(src && src.trim() && !(isWebsite && isLegacyEcommerceAsset(src))))
    )
  );

  return {
    heroImage,
    aboutImage,
    headline,
    subheadline,
    aboutStory,
    items,
    galleryPhotos: candidatePhotos.slice(0, 6),
    highlights: bundle.highlights,
    usedSectorFallback: Boolean(badHero || shouldReplaceItems),
  };
}
