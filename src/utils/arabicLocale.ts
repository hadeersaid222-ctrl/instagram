export const CATEGORY_TO_ARABIC: Record<string, string> = {
  'Digital Agency & Services': 'وكالة رقمية وخدمات تسويق',
  'Technology & B2B Services': 'التقنية وخدمات الأعمال',
  'Clinic & Healthcare': 'عيادة ورعاية صحية',
  'Consulting & Professional Services': 'استشارات وخدمات مهنية',
  'Coaching & Education': 'تدريب وتعليم',
  'Real Estate & Property': 'عقارات وتطوير عقاري',
  'Hospitality & Local Business': 'ضيافة وأعمال محلية',
  'Company & Services': 'شركة وخدمات',
  'Portfolio / Personal Brand': 'بورتفوليو وعلامة شخصية',
  'Creative Agency & Design': 'وكالة إبداع وتصميم',
  'Fashion & Apparel': 'أزياء وملابس',
  'Beauty & Skincare': 'تجميل وعناية بالبشرة',
  'Accessories & Leather Goods': 'إكسسوارات ومنتجات جلدية',
  'Home & Lifestyle': 'منزل وديكور',
  'General Retail & Footwear': 'متجر متنوع وأحذية',
};

export const COUNTRY_TO_ARABIC: Record<string, string> = {
  Egypt: 'مصر',
  'Saudi Arabia': 'السعودية',
  UAE: 'الإمارات',
  Kuwait: 'الكويت',
  'United Kingdom': 'المملكة المتحدة',
  'United States': 'الولايات المتحدة',
};

export const DIRECTION_NAME_AR: Record<string, { name: string; tagline: string }> = {
  'dir-w1': {
    name: 'التحرير المؤسسي',
    tagline: 'تصميم مضيء ومنظم يبرز الخدمات والهوية والموثوقية.',
  },
  'dir-w2': {
    name: 'الواجهة التنفيذية الداكنة',
    tagline: 'عرض داكن فخم مع شريط صور ونموذج طلب استشارة مدمج.',
  },
  'dir-w3': {
    name: 'الاستشاري الدافئ',
    tagline: 'خلفية كريمية هادئة مع بانر عميق وشبكة خدمات منظمة.',
  },
  'dir-w4': {
    name: 'الأزرق المعماري',
    tagline: 'تخطيط شبكي حديث مع أزرار تواصل واضحة وحادة.',
  },
  'dir-w5': {
    name: 'الأردوازي التراثي',
    tagline: 'درجات فحمية وزمردية داكنة مع لمسات نحاسية راقية.',
  },
  'dir-w6': {
    name: 'معرض الأعمال البسيط',
    tagline: 'واجهة هادئة تضع أعمالك وخدماتك ووسائل التواصل في الصدارة.',
  },
  'dir-d1': {
    name: 'النهاري الأنيق',
    tagline: 'خلفية فاتحة واضحة تبرز المنتجات بأسلوب متزن وهادئ.',
  },
  'dir-d2': {
    name: 'الفلاجشيب الداكن',
    tagline: 'عرض داكن جريء مع شريط صور ونموذج مساعدة في الطلب.',
  },
  'dir-d3': {
    name: 'الأتيليه الدافئ',
    tagline: 'ألوان رملية ودافئة مع بانر عميق وعرض منتجات 2×2.',
  },
  'dir-d4': {
    name: 'استوديو الكوبالت',
    tagline: 'تصميم معماري فاتح مع أزرار شراء واضحة وسريعة.',
  },
  'dir-d5': {
    name: 'الزمردي التراثي',
    tagline: 'خلفية زمردية داكنة مع تفاصيل ذهبية فاخرة.',
  },
  'dir-d6': {
    name: 'بوتيك الورد الناعم',
    tagline: 'أجواء ناعمة ومشرقة مثالية للعناية والعطور والهدايا.',
  },
};

export const HEADER_STYLE_AR: Record<string, string> = {
  light: 'هيدر فاتح',
  dark: 'هيدر داكن',
  tinted: 'هيدر ملون',
};

export const QUICK_EDIT_AR: Record<string, string> = {
  'Make the header darker': 'اجعل الهيدر أغمق',
  'Add our opening hours': 'أضف ساعات العمل',
  'Add client testimonials': 'أضف آراء العملاء',
  'Add pricing packages': 'أضف باقات الأسعار',
  'Warm cream background': 'خلفية كريمية دافئة',
  'Switch to serif headings': 'استخدم خطًا كلاسيكيًا',
  'Highlight WhatsApp ordering': 'أبرز الطلب عبر واتساب',
  'Highlight consultation booking': 'أبرز حجز الاستشارة',
  'Use emerald accent buttons': 'أزرار باللون الأخضر الزمردي',
  'Use violet accent buttons': 'أزرار باللون البنفسجي',
};

export function isolateLtr(value: string): string {
  return `\u2066${value}\u2069`;
}

export function localizeCategoryToArabic(category?: string): string {
  const clean = (category || '').trim();
  if (!clean) return '';
  if (CATEGORY_TO_ARABIC[clean]) return CATEGORY_TO_ARABIC[clean];
  // Already contains Arabic characters
  if (/[\u0600-\u06FF]/.test(clean)) return clean;
  return clean;
}

export function localizeCountryToArabic(country?: string): string {
  const clean = (country || '').trim();
  if (!clean) return '';
  return COUNTRY_TO_ARABIC[clean] || clean;
}

export function formatCurrencyPriceLocalized(
  price: number | null,
  currency: string,
  isAr: boolean
): string {
  if (price === null || price === undefined || Number.isNaN(price)) {
    return isAr ? 'السعر عند الطلب' : 'Price on request';
  }
  const formatted = new Intl.NumberFormat(isAr ? 'ar-EG' : 'en-US', {
    maximumFractionDigits: 2,
  }).format(price);
  if (isAr) {
    const unit =
      currency === 'EGP'
        ? 'ج.م'
        : currency === 'SAR'
          ? 'ر.س'
          : currency === 'AED'
            ? 'د.إ'
            : currency === 'USD'
              ? '$'
              : currency === 'EUR'
                ? '€'
                : currency;
    return `${formatted} ${unit}`;
  }
  return `${currency} ${formatted}`;
}

export function containsArabic(text?: string): boolean {
  return Boolean(text && /[\u0600-\u06FF]/.test(text));
}

export const TEMPLATE_META_AR: Record<string, { name: string; subtitle: string; idealFor: string }> = {
  fashion: {
    name: 'متجر أزياء وملابس',
    subtitle: 'شبكة صور شيك بتبرز اللوك والمقاسات والمجموعات الجديدة',
    idealFor: 'براندات الملابس، العبايات، الكاجوال، والفساتين',
  },
  beauty: {
    name: 'العناية والتجميل',
    subtitle: 'تصميم هادي وأنيق بيبرز تفاصيل المنتجات والمكونات',
    idealFor: 'السيروم، العطور، العناية بالبشرة والميكب',
  },
  accessories: {
    name: 'إكسسوارات ومنتجات جلدية',
    subtitle: 'تباين راقي مناسب للشنط، الساعات، الفضة والهدايا',
    idealFor: 'الشنط الجلد، الساعات، الإكسسوارات، والنظارات',
  },
  home: {
    name: 'المنزل والديكور',
    subtitle: 'مساحات دافئة وهادية للسيراميك والأنتيكات والمفروشات',
    idealFor: 'الديكور المنزلي، الشموع، المفروشات والأدوات',
  },
  retail: {
    name: 'متجر متنوع',
    subtitle: 'واجهة عملية سريعة بتستوعب أقسام وكتالوجات كبيرة',
    idealFor: 'الأحذية، الرياضة، الإلكترونيات، والمتاجر المتعددة',
  },
};

export const PROJECT_STATUS_AR: Record<string, string> = {
  draft: 'مسودة',
  generated: 'تم الإنشاء',
  published: 'منشور',
};

export const LEAD_STATUS_AR: Record<string, string> = {
  new: 'جديد',
  contacted: 'تم التواصل',
  qualified: 'مؤهل',
  proposal_sent: 'تم إرسال العرض',
  won: 'تم الاتفاق',
  lost: 'غير مهتم',
};

export const AVAILABILITY_AR: Record<string, string> = {
  in_stock: 'متوفر',
  low_stock: 'كمية محدودة',
  preorder: 'حجز مسبق',
  out_of_stock: 'خلص من المخزون',
};

export const PLAN_PAGE_AR: Record<string, { label: string; desc: string }> = {
  home: { label: 'الصفحة الرئيسية', desc: 'واجهة جذابة، أبرز الحاجات، وزرار تواصل واضح.' },
  shop: { label: 'صفحة المتجر', desc: 'أقسام منظمة وفلاتر سهلة عشان العميل يلاقي طلبه بسرعة.' },
  product: { label: 'صفحة المنتج', desc: 'صور، مقاسات، سعر واضح، وزرار طلب على واتساب.' },
  services: { label: 'الخدمات والخبرات', desc: 'شرح بسيط وواضح لكل خدمة بتقدمها وإيه اللي العميل هياخده.' },
  portfolio: { label: 'سابقة الأعمال', desc: 'اعرض شغلك ومشاريعك الحقيقية والنتائج اللي حققتها.' },
  about: { label: 'عن البراند / الفريق', desc: 'حكاية شغلك، خبرتك، ولييه العملاء يثقوا فيك.' },
  contact: { label: 'تواصل معنا', desc: 'فورم طلب سريع مع رقم الواتساب والتليفون والعنوان.' },
  booking: { label: 'حجز استشارة', desc: 'العميل يحجز مكالمة أو ميعاد على طول أو يكلمك واتساب.' },
  faq: { label: 'الأسئلة الشائعة', desc: 'ردود جاهزة على الشحن، الاستبدال، والمقاسات أو خطوات الشغل.' },
  policies: { label: 'سياسات المتجر', desc: 'الخصوصية، الاسترجاع، والاستبدال عشان تطمّن العميل.' },
  track: { label: 'تتبع الأوردر', desc: 'صفحة بسيطة العميل يشوف بيها حالة الأوردر بتاعه.' },
  blog: { label: 'المقالات / الأخبار', desc: 'مقالات بتساعدك تظهر في جوجل وتبني ثقة مع عملائك.' },
};

export const PLAN_FEATURE_AR: Record<string, { label: string; desc: string }> = {
  whatsapp_orders: { label: 'الطلب المباشر عبر واتساب', desc: 'السلة تتبعت على طول برسالة مرتبة على واتساب الشغل.' },
  cod: { label: 'الدفع عند الاستلام (COD)', desc: 'بيانات الشحن لجميع محافظات مصر مع حساب مصاريف الشحن.' },
  online_payments: { label: 'الدفع أونلاين', desc: 'تجهيز ربط Paymob أو Fawry أو Kashier أو كروت بنكية.' },
  shipping_api: { label: 'الربط مع شركات الشحن', desc: 'جاهز للربط مع بوسطة أو أرامكس أو مناديبك في مصر.' },
  whatsapp_direct: { label: 'محادثة واتساب فورية', desc: 'زرار واتساب واضح في كل قسم عشان العميل يكلمك بضغطة.' },
  quote_form: { label: 'فورم طلب عرض سعر', desc: 'تجميع بيانات العملاء الجادين مباشرة جوه لوحة التحكم.' },
  booking_calendar: { label: 'جدولة المواعيد', desc: 'خلي العميل يختار معاد الاستشارة بسهولة من الموقع.' },
  bilingual_rtl: { label: 'عربي وإنجليزي (RTL)', desc: 'تبديل سلس بين العربي المصري والإنجليزي.' },
  seo_domain: { label: 'دومين خاص وتهيئة جوجل', desc: 'ربط دومين باسم براندك مع إعدادات SEO وخريطة الموقع.' },
  pixel_analytics: { label: 'ميتا بيكسل والإحصائيات', desc: 'تابع مبيعاتك وعملائك من إعلانات إنستجرام وتيك توك وجوجل.' },
  woocommerce_sync: { label: 'تسليم ووكومرس جاهز', desc: 'كتالوج مرتب وجاهز للإطلاق على ووردبريس ووكومرس.' },
  crm_leads: { label: 'إدارة طلبات العملاء', desc: 'رتّب كل استفسار حسب حالته وموعد المتابعة.' },
  cms_updates: { label: 'تعديل المحتوى بسهولة', desc: 'عدّل الصور والخدمات والأرقام بنفسك في أي وقت.' },
};

export const PACKAGE_AR: Record<
  string,
  { name: string; tagline: string; priceEgp: string; delivery: string; highlights: string[] }
> = {
  'store:Free Preview': {
    name: 'معاينة مجانية',
    tagline: 'جرّب وعدّل وشارك رابط المعاينة مع فريقك أو عملائك ببلاش.',
    priceEgp: '0 ج.م',
    delivery: 'فوري',
    highlights: ['رابط معاينة تفاعلي', '3 تصاميم مختلفة', 'تعديل المنتجات بإيدك'],
  },
  'store:Starter Store': {
    name: 'باقة البداية للمتجر',
    tagline: 'ابدأ بيع بسرعة في مصر مع الدفع عند الاستلام وطلبات واتساب.',
    priceEgp: '12,000 ج.م',
    delivery: '7–10 أيام',
    highlights: ['ربط دومين خاص بيك', 'رفع لحد 30 منتج', 'دفع عند الاستلام + واتساب'],
  },
  'store:Growth WooCommerce': {
    name: 'باقة النمو المتكاملة',
    tagline: 'متجر إلكتروني كامل بدفع أونلاين وشحن لجميع المحافظات.',
    priceEgp: '22,000 ج.م',
    delivery: '14–21 يوم',
    highlights: ['ربط Paymob / فوري', 'عربي وإنجليزي RTL', 'إعداد ميتا بيكسل و SEO'],
  },
  'store:Agency Custom': {
    name: 'باقة خاصة للشركات',
    tagline: 'تصميم مفصّل بالكامل مع ربط الأنظمة ودعم مخصص للإطلاق.',
    priceEgp: 'عرض سعر مخصص',
    delivery: '3–5 أسابيع',
    highlights: ['واجهة وأنيميشن مخصوص', 'ربط ERP وشركات الشحن', 'مدير مشروع مخصص'],
  },
  'website:Free Preview': {
    name: 'معاينة مجانية',
    tagline: 'عدّل وشارك معاينة موقعك التعريفي مع شركتك أو عملائك ببلاش.',
    priceEgp: '0 ج.م',
    delivery: 'فوري',
    highlights: ['رابط معاينة تفاعلي', '3 تصاميم للموقع', 'تعديل النصوص والصور'],
  },
  'website:Starter Store': {
    name: 'باقة الموقع التعريفي',
    tagline: 'موقع شركة أو بورتفوليو أنيق مع فورم تواصل وزرار واتساب.',
    priceEgp: '9,500 ج.م',
    delivery: '5–7 أيام',
    highlights: ['دومين خاص وشهادة أمان', 'لحد 5 صفحات أساسية', 'فورم عملاء + واتساب'],
  },
  'website:Growth WooCommerce': {
    name: 'باقة الأعمال المتقدمة',
    tagline: 'موقع متكامل بسابقة أعمال وحجز مواعيد وتهيئة لمحركات البحث.',
    priceEgp: '18,000 ج.م',
    delivery: '10–14 يوم',
    highlights: ['معرض أعمال ونظام حجز', 'عربي وإنجليزي RTL', 'ميتا بيكسل و SEO'],
  },
  'website:Agency Custom': {
    name: 'باقة خاصة للشركات',
    tagline: 'موقع مؤسسي متفصّل على مقاسك مع ربط CRM ودعم كامل.',
    priceEgp: 'عرض سعر مخصص',
    delivery: '3–5 أسابيع',
    highlights: ['تصميم وحركة مخصوصة', 'ربط أنظمة CRM والحجز', 'مدير مشروع مخصص'],
  },
};

export const STORE_JOURNEY_AR = [
  {
    num: '1',
    title: 'طلب الأوردر',
    desc: 'العميل بيتصفح متجرك اللي اتعمل من إنستجرام، بيضيف للسلة أو بيبعت طلبه في ثواني.',
  },
  {
    num: '2',
    title: 'لوحة التحكم بتاعتك',
    desc: 'كل طلب أو استفسار بيوصلك فورًا جوه مساحة عملك بكل تفاصيل المنتج والتصميم.',
  },
  {
    num: '3',
    title: 'واتساب وإيميل',
    desc: 'تتابع مع العميل على واتساب أو الإيميل لتأكيد العنوان وطريقة الدفع والشحن.',
  },
  {
    num: '4',
    title: 'تأكيد الأوردر',
    desc: 'الحالة بتتحدث لـ «تم الاتفاق» والأوردر يبقى جاهز على الشحن والتنفيذ.',
  },
];

export const WEBSITE_JOURNEY_AR = [
  {
    num: '1',
    title: 'طلب استشارة أو عرض سعر',
    desc: 'الزائر بيشوف خدماتك وسابقة أعمالك ويبعتلك استفساره من الموقع بسهولة.',
  },
  {
    num: '2',
    title: 'لوحة التحكم بتاعتك',
    desc: 'كل عميل محتمل بيوصلك فورًا جوه لوحتك بكل تفاصيل الخدمة وبيانات التواصل.',
  },
  {
    num: '3',
    title: 'واتساب وإيميل',
    desc: 'تكلم العميل على واتساب أو الإيميل وتحجز معاه مكالمة التعارف والاتفاق.',
  },
  {
    num: '4',
    title: 'تأكيد المشروع',
    desc: 'بتحوّل حالة العميل لـ «تم الاتفاق» وتبدأ تنفيذ الشغل على طول.',
  },
];

