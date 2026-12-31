import type { StoreOrder, StoreProject } from '../types/store';

export interface SalesGuideStep {
  id: string;
  text: string;
  autoCompleted?: boolean;
  actionLabel?: string;
  targetTab?: string;
}

export interface SalesGuideSection {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  actionLabel: string;
  targetTab: string;
  accent: 'emerald' | 'blue' | 'amber' | 'violet' | 'rose' | 'teal';
  steps: SalesGuideStep[];
  readyCopyTitle?: string;
  readyCopyText?: string;
}

export interface SalesGuideDiagnostics {
  viewsCount: number;
  ordersCount: number;
  productsCount: number;
  productsWithImagesCount: number;
  landingPagesCount: number;
  couponsCount: number;
  hasMetaPixel: boolean;
  hasTiktokPixel: boolean;
  hasSeoMeta: boolean;
  hasStorePages: boolean;
  hasWhatsapp: boolean;
  hasVariants: boolean;
  hasCustomDesign: boolean;
  hasFreeShipping: boolean;
  trafficStatusText: string;
  trafficHeadline: string;
}

export function computeSalesGuideDiagnostics(
  project: StoreProject,
  orders: StoreOrder[]
): SalesGuideDiagnostics {
  const commerce = project.commerce;
  const viewsCount = Math.max(0, Number(project.preview?.viewsCount || 0));
  const ordersCount = orders.filter((o) => o.status !== 'cancelled').length;
  const products = project.products || [];
  const productsCount = products.length;
  const productsWithImagesCount = products.filter((p) => (p.images || []).length > 0).length;
  const landingPagesCount = (commerce?.landingPages || []).length;
  const couponsCount = (commerce?.coupons || []).length;
  const hasMetaPixel = Boolean(commerce?.metaPixelId?.trim());
  const hasTiktokPixel = Boolean(commerce?.tiktokPixelId?.trim());
  const hasSeoMeta = Boolean(project.seo?.title?.trim() && project.seo?.metaDescription?.trim());
  const hasStorePages = (commerce?.storePages || []).filter((p) => p.visible).length >= 3;
  const hasWhatsapp = Boolean((project.pages?.whatsappNumber || '').replace(/\D/g, '').length >= 8);
  const hasVariants = (commerce?.variantOptions || []).length > 0 || products.some((p) => (p.variations || []).length > 0);
  const hasCustomDesign = Boolean(commerce?.storeDesign);
  const hasFreeShipping = Number(commerce?.freeShippingThreshold || 0) > 0;

  let trafficHeadline = 'أقل من زائر في اليوم يعني أن العملاء لم يعرفوا متجرك بعد.';
  let trafficStatusText = 'ابدأ اليوم بوضع رابط متجرك في البايو، ونشر فيديو قصير لمنتجك الرئيسي مع رابط صفحة هبوط واضحة.';
  if (viewsCount > 0 && viewsCount < 30) {
    trafficHeadline = `بداية كويسة! وصلت لـ ${viewsCount} زيارة لحد دلوقتي.`;
    trafficStatusText = 'اربط بيكسل فيسبوك وتيك توك واطلق أول إعلان لمنتج واحد قوي عشان تضاعف الزيارات وتبدأ تستقبل طلبات يومية.';
  } else if (viewsCount >= 30 && viewsCount < 200) {
    trafficHeadline = `متجرك بدأ يتحرك — ${viewsCount} زيارة مسجّلة.`;
    trafficStatusText = 'دلوقتي وقت تحسين صفحة الهبوط والصور وإطلاق إعادة استهداف لكل اللي زاروا المتجر ومكملوش الطلب.';
  } else if (viewsCount >= 200) {
    trafficHeadline = `ممتاز! متجرك حقق ${viewsCount} زيارة.`;
    trafficStatusText = 'ركز على رفع متوسط قيمة الطلب (شحن مجاني فوق مبلغ معين + عروض باقات) وبناء جمهور مشابه لعملائك.';
  }

  return {
    viewsCount,
    ordersCount,
    productsCount,
    productsWithImagesCount,
    landingPagesCount,
    couponsCount,
    hasMetaPixel,
    hasTiktokPixel,
    hasSeoMeta,
    hasStorePages,
    hasWhatsapp,
    hasVariants,
    hasCustomDesign,
    hasFreeShipping,
    trafficHeadline,
    trafficStatusText,
  };
}

export function buildSalesGuideSections(
  project: StoreProject,
  orders: StoreOrder[],
  subdomainUrl: string
): SalesGuideSection[] {
  const d = computeSalesGuideDiagnostics(project, orders);
  const brand = project.analysis?.brandName || 'متجرك';

  return [
    {
      id: 'home',
      badge: '1',
      title: 'اجعل صفحتك الرئيسية تبيع',
      subtitle: 'أول 3 ثوانٍ يراها العميل تحدد هيكمّل ولا هيقفل. رتّب أقسام متجرك واختر ألوانًا تناسب نشاطك.',
      actionLabel: 'فتح تصميم المتجر',
      targetTab: 'design',
      accent: 'emerald',
      steps: [
        {
          id: 'home-storefront',
          text: 'أضف أقسام واضحة في «واجهة المتجر»: غلاف قوي، الأكثر مبيعًا، آراء العملاء، وأسئلة شائعة.',
          autoCompleted: d.hasCustomDesign,
          actionLabel: 'واجهة المتجر',
          targetTab: 'storefront',
        },
        {
          id: 'home-brand-colors',
          text: 'اختر لون متجرك وخط عربي واضح (Cairo أو Tajawal أو IBM Plex) يناسب فئة عملائك.',
          autoCompleted: d.hasCustomDesign,
          actionLabel: 'تصميم المتجر',
          targetTab: 'design',
        },
        {
          id: 'home-cover-msg',
          text: 'اكتب في رسالة أعلى المتجر ميزة سريعة زي: «الدفع عند الاستلام • الشحن لكل محافظات مصر».',
        },
      ],
    },
    {
      id: 'products',
      badge: '2',
      title: 'منتجات تقنع العميل',
      subtitle: 'العميل أونلاين مش بيلمس المنتج، فالصور الواضحة والوصف المقنع والمقاسات الدقيقة هما البائع الحقيقي.',
      actionLabel: 'إدارة المنتجات',
      targetTab: 'products',
      accent: 'blue',
      steps: [
        {
          id: 'prod-images',
          text: 'أضف 3 إلى 5 صور واضحة لكل منتج (صورة أمامية، تفاصيل الخامة، صورة استخدام حقيقي).',
          autoCompleted: d.productsCount > 0 && d.productsWithImagesCount === d.productsCount,
          actionLabel: 'المنتجات',
          targetTab: 'products',
        },
        {
          id: 'prod-variants',
          text: 'اضبط المقاسات والألوان مسبقًا حتى يختار العميل مقاسه ولونه بدقة فتقل المرتجعات.',
          autoCompleted: d.hasVariants,
          actionLabel: 'المقاسات والألوان',
          targetTab: 'variants',
        },
        {
          id: 'prod-benefit',
          text: 'اكتب الفائدة قبل المواصفات: ليه العميل يشتري المنتج ده منك دلوقتي؟ وحط سعر قبل وبعد لو عليه خصم.',
        },
        {
          id: 'prod-best',
          text: 'رتّب أقوى 4 منتجات مبيعًا في أول الصفحة عشان تسهل قرار الشراء.',
        },
      ],
    },
    {
      id: 'organic',
      badge: '3',
      title: 'اجلب زوارًا كل يوم مجانًا',
      subtitle: 'المتاجر اللي بتبيع باستمرار بتنشر محتوى يومي وتحط رابط متجرها في كل نقطة تواصل مع العميل.',
      actionLabel: 'تحسين الظهور في جوجل',
      targetTab: 'seo',
      accent: 'teal',
      steps: [
        {
          id: 'org-bio',
          text: 'ضع رابط متجرك في بايو إنستجرام، تيك توك، وصفحة فيسبوك وفي رسالة الترحيب التلقائية.',
        },
        {
          id: 'org-reels',
          text: 'انشر ريلز أو ستوري يوميًا: فتح علبة (Unboxing)، تجربة عميل، أو مقارنة سريعة للمنتج.',
        },
        {
          id: 'org-seo',
          text: 'املأ عنوان ووصف «الظهور في جوجل» واربط Search Console عشان يجي لك عملاء مجانيين من البحث.',
          autoCompleted: d.hasSeoMeta,
          actionLabel: 'الظهور في جوجل',
          targetTab: 'seo',
        },
        {
          id: 'org-wa-status',
          text: 'شارك رابط المنتج على حالات واتساب 3 مرات أسبوعيًا — عملاؤك الحاليين أسرع ناس تطلب.',
        },
      ],
      readyCopyTitle: 'نص جاهز لبايو إنستجرام وتيك توك',
      readyCopyText: `✨ ${brand} — اطلب أونلاين في دقيقة!\n🚚 شحن لكل محافظات مصر | 💵 الدفع عند الاستلام\n👇 تصفح الكولكشن واطلب الآن:\n${subdomainUrl}`,
    },
    {
      id: 'ads',
      badge: '4',
      title: 'إعلانات تصل للمهتمين فعلًا',
      subtitle: 'الإعلان الناجح يُعرض على اللي محتاج منتجك فعلًا، ويحوله لصفحة هبوط سريعة بدون تشتيت.',
      actionLabel: 'ربط البيكسل',
      targetTab: 'pixels',
      accent: 'amber',
      steps: [
        {
          id: 'ads-pixel',
          text: 'قبل أي إعلان: اربط بيكسل فيسبوك وتيك توك حتى يتعلم الإعلان من يشتري منك ويعرض إعلانك لأمثاله.',
          autoCompleted: d.hasMetaPixel || d.hasTiktokPixel,
          actionLabel: 'البيكسل والتحليلات',
          targetTab: 'pixels',
        },
        {
          id: 'ads-single',
          text: 'أعلن عن منتج واحد قوي أو عرض واضح (باقة قطعتين / خصم محدد)، وليس عن المتجر كله.',
        },
        {
          id: 'ads-landing',
          text: 'ضع في الإعلان رابط «صفحة هبوط» للمنتج: صفحة له وحده فيها صوره وعروضه ونموذج الطلب، بلا قوائم تشتت العميل.',
          autoCompleted: d.landingPagesCount > 0,
          actionLabel: 'صفحات الهبوط',
          targetTab: 'landing',
        },
        {
          id: 'ads-objective',
          text: 'اختر هدف «المبيعات» واربطه ببيكسل متجرك، وابدأ بميزانية يومية صغيرة تتحملها لأسبوع كامل.',
        },
        {
          id: 'ads-3creatives',
          text: 'جرّب ثلاثة إعلانات مختلفة (فيديو، صور، عرض). بعد 3 أو 4 أيام أوقف الأضعف وزد ميزانية الأفضل.',
        },
        {
          id: 'ads-targeting',
          text: 'الاستهداف: المحافظات التي تشحن إليها، والعمر والنوع المناسبين لمنتجك، واهتمامات قريبة منه. لا تضيّق الجمهور أكثر من اللازم.',
        },
        {
          id: 'ads-retarget',
          text: 'أعد الاستهداف: أعلن لمن زار متجرك أو تفاعل مع صفحتك؛ هؤلاء أرخص وأقرب للشراء.',
        },
        {
          id: 'ads-lookalike',
          text: 'بعد أول مئة عميل: أنشئ جمهورًا مشابهًا لعملائك (Lookalike)، فيصل إعلانك لناس يشبهونهم.',
        },
        {
          id: 'ads-hook',
          text: 'أول 3 ثوانٍ من الفيديو تحسم كل شيء: المنتج والسعر أو العرض. واكتب «الدفع عند الاستلام» و«الشحن لكل المحافظات».',
        },
        {
          id: 'ads-reply',
          text: 'رد على كل تعليق ورسالة بسرعة؛ كل سؤال بلا رد عميل ضائع.',
        },
        {
          id: 'ads-cpa',
          text: 'احسب تكلفة الطلب من الإعلان: يجب أن تكون أقل من ربحك الصافي في المنتج، وإلا غيّر الإعلان أو الجمهور.',
        },
      ],
      readyCopyTitle: 'سكريبت إعلان فيديو (أول 3 ثواني)',
      readyCopyText: `لو بتدور على [اسم المنتج] بخامة مضمونة وسعر ممتاز… شوفت العرض ده من ${brand}؟\nالشحن لكل محافظات مصر + الدفع عند الاستلام والمعاينة قبل الدفع.\nاضغط «اطلب الآن» وكمّل طلبك في 30 ثانية من غير انتظار رسائل!`,
    },
    {
      id: 'trust',
      badge: '5',
      title: 'اكسب ثقة العميل',
      subtitle: 'العميل الجديد لا يعرفك؛ كل تفصيلة واضحة بتطمّنه وتحوّل التردد إلى طلب مؤكد.',
      actionLabel: 'صفحات المتجر',
      targetTab: 'pages',
      accent: 'violet',
      steps: [
        {
          id: 'trust-policies',
          text: 'تأكد من ظهور صفحات: سياسة الشحن، الاستبدال والاسترجاع، الخصوصية، ومن نحن في أسفل المتجر.',
          autoCompleted: d.hasStorePages,
          actionLabel: 'صفحات المتجر',
          targetTab: 'pages',
        },
        {
          id: 'trust-whatsapp',
          text: 'اربط رقم واتساب فعّال يرد على استفسارات العملاء ويؤكد الطلبات بسرعة.',
          autoCompleted: d.hasWhatsapp,
          actionLabel: 'الإعدادات',
          targetTab: 'settings',
        },
        {
          id: 'trust-cod',
          text: 'وضّح للعميل: الدفع عند الاستلام متاح، مدة التوصيل لكل محافظة، وإمكانية المعاينة أو الاستبدال.',
        },
        {
          id: 'trust-reviews',
          text: 'اعرض آراء وصور عملاء حقيقيين داخل صفحات الهبوط وصفحة المنتج — دي أقوى وسيلة لرفع المبيعات في مصر.',
        },
      ],
    },
    {
      id: 'retention',
      badge: '6',
      title: 'اجعل العميل يعود',
      subtitle: 'البيع لعميل سابق أسهل وأرخص 5 مرات من جلب عميل جديد من الإعلانات.',
      actionLabel: 'إدارة الكوبونات',
      targetTab: 'coupons',
      accent: 'rose',
      steps: [
        {
          id: 'ret-coupon',
          text: 'أنشئ كوبون خصم حصري لعملائك السابقين (مثل WELCOME10 أو VIP15) وأرسله بعد استلام الطلب بـ 3 أيام.',
          autoCompleted: d.couponsCount > 0,
          actionLabel: 'الكوبونات',
          targetTab: 'coupons',
        },
        {
          id: 'ret-followup',
          text: 'ابعت رسالة واتساب بعد التوصيل تسأل عن رأي العميل وتطلب منه تقييم أو صورة للمنتج.',
        },
        {
          id: 'ret-seasons',
          text: 'استغل مواسم مصر القوية (رمضان، العيد، العودة للمدارس، الجمعة البيضاء، عيد الأم) بعروض مخصصة.',
          actionLabel: 'العروض',
          targetTab: 'offers',
        },
        {
          id: 'ret-customers',
          text: 'راجع قائمة عملائك شهريًا وأطلق عرض عودة لمن لم يطلب منذ 45 يومًا.',
          actionLabel: 'العملاء',
          targetTab: 'customers',
        },
      ],
      readyCopyTitle: 'رسالة واتساب للعميل بعد الاستلام',
      readyCopyText: `أهلاً بحضرتك من ${brand} 🌟\nنتمنى يكون طلبك وصلك بحالة ممتازة وعجبك!\nولو حابب تطلب تاني ليك أو لحد من أصحابك، استخدم كود الخصم ده للطلب القادم: THANKYOU10 🎁\nتحت أمرك في أي وقت!`,
    },
    {
      id: 'aov',
      badge: '7',
      title: 'ارفع متوسط قيمة الطلب (AOV)',
      subtitle: 'نفس العميل ونفس تكلفة الإعلان — بس لو اشتري قطعتين بدل قطعة ربحك بيتضاعف!',
      actionLabel: 'الإضافات والعروض',
      targetTab: 'addons',
      accent: 'teal',
      steps: [
        {
          id: 'aov-freeship',
          text: 'فعّل «شحن مجاني فوق مبلغ معين» أعلى بقليل من متوسط سلة الشراء (مثلاً لو المنتج 450 ج خلي الشحن المجاني فوق 800 ج).',
          autoCompleted: d.hasFreeShipping,
          actionLabel: 'الإعدادات',
          targetTab: 'settings',
        },
        {
          id: 'aov-bundles',
          text: 'قدّم عرض باقة داخل صفحة الهبوط: قطعة بـ X، قطعتين بخصم 15%، 3 قطع + شحن مجاني.',
          actionLabel: 'العروض',
          targetTab: 'offers',
        },
        {
          id: 'aov-upsell',
          text: 'أضف منتج مكمّل بسعر مناسب قبل تأكيد الطلب (مثلاً جراب مع موبايل، أو شنطة هدايا).',
          actionLabel: 'الإضافات',
          targetTab: 'addons',
        },
      ],
    },
  ];
}

export function calculateAdProfitability(input: {
  sellingPrice: number;
  productCost: number;
  shippingAndReturnBuffer: number;
  cpa: number;
}): {
  grossMargin: number;
  netProfitPerOrder: number;
  breakEvenCpa: number;
  profitable: boolean;
  roasNeeded: number;
} {
  const sellingPrice = Math.max(0, Number(input.sellingPrice) || 0);
  const productCost = Math.max(0, Number(input.productCost) || 0);
  const shippingAndReturnBuffer = Math.max(0, Number(input.shippingAndReturnBuffer) || 0);
  const cpa = Math.max(0, Number(input.cpa) || 0);

  const grossMargin = sellingPrice - productCost - shippingAndReturnBuffer;
  const netProfitPerOrder = grossMargin - cpa;
  const breakEvenCpa = Math.max(0, grossMargin);
  const roasNeeded = breakEvenCpa > 0 ? Number((sellingPrice / breakEvenCpa).toFixed(2)) : 0;

  return {
    grossMargin,
    netProfitPerOrder,
    breakEvenCpa,
    profitable: netProfitPerOrder > 0,
    roasNeeded,
  };
}
