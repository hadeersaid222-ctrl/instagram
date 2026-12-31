import type { OrderStatus, SeasonalPackId } from '../types/store';

export type CompetitorPlatformId = 'shopify' | 'commission_platform' | 'custom_dev';

export interface SavingsInput {
  platform: CompetitorPlatformId;
  monthlySalesEgp: number;
  usdRate?: number;
}

export interface SavingsResult {
  currentAnnualEgp: number;
  swiftAnnualEgp: number;
  annualSavingsEgp: number;
  monthlySavingsEgp: number;
  recommendedPlanAr: string;
  recommendedPlanEn: string;
  breakdownCurrentAr: string;
  breakdownCurrentEn: string;
}

export function computePlatformSavings(input: SavingsInput): SavingsResult {
  const sales = Math.max(0, Math.min(5_000_000, Number(input.monthlySalesEgp) || 0));
  const usdRate = Math.max(1, Number(input.usdRate) || 50);

  // Recommend Growth (5,990 EGP/yr) for active brands up to 150k/mo, Scale (12,990 EGP/yr) above
  const useScale = sales > 150_000;
  const swiftAnnualEgp = useScale ? 12_990 : 5_990;
  const recommendedPlanAr = useScale ? 'باقة التوسّع (سنوي)' : 'باقة النمو (سنوي)';
  const recommendedPlanEn = useScale ? 'Scale Plan (Annual)' : 'Growth Plan (Annual)';

  let currentAnnualEgp = 0;
  let breakdownCurrentAr = '';
  let breakdownCurrentEn = '';

  if (input.platform === 'shopify') {
    // Typical Shopify Basic ($29) + essential apps ($25) = $54/mo + 1.5% third-party fee
    const monthlyUsdFee = 54 * usdRate;
    const transactionFee = sales * 0.015;
    currentAnnualEgp = Math.round((monthlyUsdFee + transactionFee) * 12);
    breakdownCurrentAr = 'اشتراك + تطبيقات (~54$/شهر) + عمولة دفع خارجي 1.5%';
    breakdownCurrentEn = 'Plan + apps (~$54/mo) + 1.5% external gateway fee';
  } else if (input.platform === 'commission_platform') {
    // Typical commission-based model: 299 EGP/mo + 3% commission per sale
    const monthlyBase = 299;
    const fee = sales * 0.03;
    currentAnnualEgp = Math.round((monthlyBase + fee) * 12);
    breakdownCurrentAr = 'اشتراك شهري (299 ج.م) + 3% عمولة على كل أوردر';
    breakdownCurrentEn = 'Monthly fee (299 EGP) + 3% sales commission';
  } else {
    // Custom freelancer/agency site: ~18,000 build + 700/mo hosting & maintenance
    currentAnnualEgp = 18_000 + 700 * 12;
    breakdownCurrentAr = 'تأسيس وتطوير (~18,000 ج.م) + استضافة وصيانة سنوية';
    breakdownCurrentEn = 'Upfront dev (~18,000 EGP) + annual hosting & maintenance';
  }

  const annualSavingsEgp = Math.max(0, currentAnnualEgp - swiftAnnualEgp);
  const monthlySavingsEgp = Math.round(annualSavingsEgp / 12);

  return {
    currentAnnualEgp,
    swiftAnnualEgp,
    annualSavingsEgp,
    monthlySavingsEgp,
    recommendedPlanAr,
    recommendedPlanEn,
    breakdownCurrentAr,
    breakdownCurrentEn,
  };
}

export interface ProfitabilityInput {
  productCost: number;
  packagingCost: number;
  shippingCost: number;
  adCostPerOrder: number;
  returnRatePercent: number;
  sellingPrice: number;
}

export interface ProfitabilityResult {
  totalDirectCost: number;
  returnLossPerOrder: number;
  netProfitPerOrder: number;
  profitMarginPercent: number;
  breakEvenPrice: number;
  suggestedPrice30Margin: number;
  isProfitable: boolean;
}

export function computeProductProfitability(input: ProfitabilityInput): ProfitabilityResult {
  const cost = Math.max(0, Number(input.productCost) || 0);
  const pack = Math.max(0, Number(input.packagingCost) || 0);
  const ship = Math.max(0, Number(input.shippingCost) || 0);
  const ad = Math.max(0, Number(input.adCostPerOrder) || 0);
  const returnRate = Math.min(80, Math.max(0, Number(input.returnRatePercent) || 0)) / 100;
  const price = Math.max(0, Number(input.sellingPrice) || 0);

  const totalDirectCost = cost + pack + ship + ad;
  // Returned orders typically cost round-trip shipping + wasted ad spend
  const returnLossPerOrder = Math.round(returnRate * (ship + ad));
  const effectiveCost = totalDirectCost + returnLossPerOrder;
  const netProfitPerOrder = Math.round(price - effectiveCost);
  const profitMarginPercent = price > 0 ? Math.round((netProfitPerOrder / price) * 1000) / 10 : 0;
  const breakEvenPrice = Math.ceil(effectiveCost);
  const suggestedPrice30Margin = Math.ceil(effectiveCost / 0.7 / 5) * 5;

  return {
    totalDirectCost: Math.round(totalDirectCost),
    returnLossPerOrder,
    netProfitPerOrder,
    profitMarginPercent,
    breakEvenPrice,
    suggestedPrice30Margin,
    isProfitable: netProfitPerOrder > 0,
  };
}

export interface LaunchPlanDay {
  day: number;
  id: string;
  titleAr: string;
  titleEn: string;
  actionAr: string;
  actionEn: string;
  copyTextAr: string;
  copyTextEn: string;
}

export function buildSevenDayLaunchPlan(input: {
  brandName: string;
  storeUrl: string;
  couponCode?: string;
}): LaunchPlanDay[] {
  const brand = input.brandName.trim() || 'براندك';
  const url = input.storeUrl.trim() || 'https://yourbrand.swiftstore.site';
  const coupon = (input.couponCode || 'FIRST10').trim().toUpperCase();

  return [
    {
      day: 1,
      id: 'day-1-bio',
      titleAr: 'تحديث رابط البايو وإعلان الافتتاح',
      titleEn: 'Update Bio Link & Soft Launch',
      actionAr: 'حط رابط متجرك في بايو إنستجرام وفيسبوك وتيك توك، ونزّل أول ستوري تعريفية.',
      actionEn: 'Add your store link to Instagram, Facebook & TikTok bios and post a launch story.',
      copyTextAr: `أخيرًا متجر ${brand} الإلكتروني بقى لايف 🎉\nتصفّح كل المنتجات والأسعار والمقاسات واطلب في ثواني من اللينك في البايو:\n${url}`,
      copyTextEn: `${brand}'s official online store is now LIVE 🎉\nBrowse prices, sizes & order in seconds from our bio link:\n${url}`,
    },
    {
      day: 2,
      id: 'day-2-reel',
      titleAr: 'بوست / ريل «إزاي تطلب في 30 ثانية»',
      titleEn: 'Post "How to Order in 30s" Reel',
      actionAr: 'صوّر شاشة موبايلك وإنت بتفتح المتجر وتختار منتج وتبعت أوردر في أقل من دقيقة.',
      actionEn: 'Screen-record opening your store, adding an item to cart, and completing checkout.',
      copyTextAr: `من غير انتظار رد في الرسايل! دلوقتي تقدر تختار مقاسك وتعرف سعر الشحن لمحافظتك وتأكد طلبك من ${brand} في 30 ثانية بس.\nرابط المتجر: ${url}`,
      copyTextEn: `No more waiting in DMs! Pick your size, see shipping to your city, and confirm your ${brand} order in 30 seconds.\nShop now: ${url}`,
    },
    {
      day: 3,
      id: 'day-3-broadcast',
      titleAr: 'رسالة واتساب لعملائك القدام',
      titleEn: 'WhatsApp Broadcast to Past Buyers',
      actionAr: 'ابعت رسالة ودودة لآخر 30 عميل اشتروا منك وادّيهم كود خصم لأول أوردر من المتجر.',
      actionEn: 'Message your last 30 buyers with an exclusive first-order store coupon.',
      copyTextAr: `أهلاً بيك! عشانك من عملاء ${brand} المميزين، فتحنا متجرنا الجديد عشان تطلب أسرع وأسهل ✨\nاستخدم كود ${coupon} لخصم 10% على أول أوردر:\n${url}`,
      copyTextEn: `Hey! As a VIP ${brand} customer, enjoy early access to our new store ✨\nUse code ${coupon} for 10% off your first online order:\n${url}`,
    },
    {
      day: 4,
      id: 'day-4-bestseller',
      titleAr: 'تسليط الضوء على أكثر منتج مبيعًا',
      titleEn: 'Spotlight Your Bestseller',
      actionAr: 'انزل صورة واضحة لأكتر قطعة مطلوبة مع السعر المباشر ورابط صفحة المنتج.',
      actionEn: 'Share crisp photos of your #1 product with visible price and direct link.',
      copyTextAr: `أكتر قطعة اتطلبت من ${brand} الأسبوع ده رجعت متوفرة بكمية محدودة 🔥\nاطلبها دلوقتي قبل نفاذ المقاسات:\n${url}`,
      copyTextEn: `Our #1 bestseller at ${brand} is back in limited stock 🔥\nOrder directly before your size sells out:\n${url}`,
    },
    {
      day: 5,
      id: 'day-5-proof',
      titleAr: 'مشاركة تقييم عميل حقيقي (Social Proof)',
      titleEn: 'Share Customer Review / Proof',
      actionAr: 'نزّل سكرين شوت لرأي عميل أو فيديو فتح أوردر وحط ستيكر الرابط المباشر.',
      actionEn: 'Post a real buyer review or unboxing clip with a link sticker to your store.',
      copyTextAr: `رأي عميلتنا في أوردر ${brand} 💚\nشكراً لثقتكم دايمًا — تقدر تطلب نفس القطعة دلوقتي بالدفع عند الاستلام أو إنستاباي:\n${url}`,
      copyTextEn: `Real love from a ${brand} buyer 💚\nOrder yours now with Cash on Delivery or InstaPay:\n${url}`,
    },
    {
      day: 6,
      id: 'day-6-bundle',
      titleAr: 'عرض باكدج أو شحن مجاني للويك إند',
      titleEn: 'Weekend Bundle / Free Shipping Offer',
      actionAr: 'اعمل عرض بسيط يرفع قيمة الأوردر (مثلًا شحن مجاني فوق مبلغ معين).',
      actionEn: 'Launch a simple weekend offer to lift average order value.',
      copyTextAr: `عرض الويك إند من ${brand} 🎁\nاطلب قطعتين أو أكتر واستمتع بخصم خاص وشحن سريع لكل المحافظات:\n${url}`,
      copyTextEn: `Weekend special at ${brand} 🎁\nBundle 2+ items for instant savings and fast shipping nationwide:\n${url}`,
    },
    {
      day: 7,
      id: 'day-7-lastcall',
      titleAr: 'تذكير أخير بانتهاء كود الافتتاح',
      titleEn: 'Last Call for Launch Coupon',
      actionAr: 'ذكّر المتابعين إن كود الخصم هيخلص النهارده بالليل لتحفيز الأوردرات المترددة.',
      actionEn: 'Remind followers your launch discount expires tonight to convert fence-sitters.',
      copyTextAr: `آخر فرصة! كود ${coupon} لخصم 10% على متجر ${brand} هيخلص النهارده الساعة 12 بالليل ⏰\nالحق أوردرك:\n${url}`,
      copyTextEn: `Last call! Code ${coupon} for 10% off ${brand} expires at midnight tonight ⏰\nShop now:\n${url}`,
    },
  ];
}

export interface EgyptianSeasonSpec {
  id: SeasonalPackId;
  nameAr: string;
  nameEn: string;
  timingAr: string;
  timingEn: string;
  couponCode: string;
  discountPercent: number;
  announcementAr: string;
  announcementEn: string;
  badgeColor: string;
}

export const EGYPT_SEASONAL_CALENDAR: EgyptianSeasonSpec[] = [
  {
    id: 'ramadan',
    nameAr: 'موسم رمضان والعيد',
    nameEn: 'Ramadan & Eid',
    timingAr: 'أعلى موسم هدايا وملابس في مصر',
    timingEn: 'Peak gifting & fashion season',
    couponCode: 'RAMADAN15',
    discountPercent: 15,
    announcementAr: '🌙 عروض رمضان والعيد: خصم 15% بكود RAMADAN15 وشحن سريع لكل المحافظات!',
    announcementEn: '🌙 Ramadan & Eid Sale: 15% off with code RAMADAN15 — fast nationwide delivery!',
    badgeColor: 'bg-emerald-50 border-emerald-200 text-emerald-800',
  },
  {
    id: 'mothers_day',
    nameAr: 'عيد الأم والهدايا',
    nameEn: "Mother's Day & Gifts",
    timingAr: 'مارس · تغليف هدايا جاهز',
    timingEn: 'March · Gift-ready bundles',
    couponCode: 'GIFT10',
    discountPercent: 10,
    announcementAr: '🎁 هدايا عيد الأم: خصم 10% بكود GIFT10 + تغليف هدية مميز مع كل أوردر!',
    announcementEn: "🎁 Mother's Day Gifts: 10% off with code GIFT10 + complimentary gift wrap!",
    badgeColor: 'bg-rose-50 border-rose-200 text-rose-800',
  },
  {
    id: 'summer_sale',
    nameAr: 'تخفيضات الصيف والسفر',
    nameEn: 'Summer Sale',
    timingAr: 'يونيو – أغسطس · تصفية الموسم',
    timingEn: 'June – August · Seasonal drop',
    couponCode: 'SUMMER20',
    discountPercent: 20,
    announcementAr: '☀️ تخفيضات الصيف: خصم حتى 20% بكود SUMMER20 لفترة محدودة!',
    announcementEn: '☀️ Summer Sale: Save 20% with code SUMMER20 for a limited time!',
    badgeColor: 'bg-amber-50 border-amber-200 text-amber-800',
  },
  {
    id: 'black_friday',
    nameAr: 'الجمعة البيضاء (Black Friday)',
    nameEn: 'Black Friday / White Friday',
    timingAr: 'نوفمبر · أعلى تحويل إعلانات في السنة',
    timingEn: 'November · Highest ad conversion week',
    couponCode: 'WHITE25',
    discountPercent: 25,
    announcementAr: '🔥 أقوى عروض السنة: خصم 25% بكود WHITE25 حتى نفاذ الكمية!',
    announcementEn: '🔥 Biggest Sale of the Year: 25% off with code WHITE25 while stock lasts!',
    badgeColor: 'bg-slate-900 border-slate-800 text-white',
  },
];

export function buildOrderStatusWhatsAppMessage(input: {
  orderCode: string;
  customerName: string;
  brandName: string;
  status: OrderStatus;
  totalFormatted: string;
  storeUrl: string;
  lang: 'ar' | 'en';
}): string {
  const name = input.customerName.trim() || (input.lang === 'ar' ? 'عميلنا العزيز' : 'Valued Customer');
  const code = input.orderCode;
  const brand = input.brandName;
  const total = input.totalFormatted;
  const track = input.storeUrl ? `\n${input.storeUrl}` : '';

  if (input.lang === 'ar') {
    switch (input.status) {
      case 'confirmed':
        return `أهلاً ${name}، تم تأكيد طلبك رقم #${code} من متجر ${brand} بنجاح ✅\nالإجمالي: ${total}\nجاري تجهيز الأوردر للشحن وهنبلغك أول ما يخرج مع المندوب.${track}`;
      case 'shipped':
        return `خبر حلو يا ${name}! طلبك رقم #${code} من ${brand} خرج للشحن الآن 🚚\nالمبلغ المطلوب عند الاستلام: ${total}\nخليك متاح على الموبايل عشان المندوب هيتواصل معاك.${track}`;
      case 'delivered':
        return `شكرًا لثقتك في ${brand} يا ${name} 💚\nتم تسليم طلبك #${code} بنجاح. نتمنى يعجبك، ولو احتجت أي استبدال أو مساعدة إحنا موجودين دايمًا!`;
      case 'cancelled':
        return `أهلاً ${name}، بخصوص طلبك رقم #${code} من ${brand}: تم إلغاء الطلب بناءً على التواصل. لو حابب تعيد الطلب في أي وقت يسعدنا خدمتك.${track}`;
      default:
        return `أهلاً ${name}، وصلنا طلبك الجديد رقم #${code} من متجر ${brand} 🛍️\nالإجمالي: ${total}\nهل نؤكد الشحن ونبدأ التجهيز فورًا؟${track}`;
    }
  }

  switch (input.status) {
    case 'confirmed':
      return `Hi ${name}, your order #${code} from ${brand} is confirmed ✅\nTotal: ${total}\nWe're preparing it for dispatch now.${track}`;
    case 'shipped':
      return `Great news ${name}! Your ${brand} order #${code} is out for delivery 🚚\nAmount due: ${total}${track}`;
    case 'delivered':
      return `Thank you for shopping with ${brand}, ${name} 💚 Order #${code} has been delivered. Enjoy!`;
    case 'cancelled':
      return `Hi ${name}, your ${brand} order #${code} has been cancelled. Reach out anytime if you'd like to reorder.${track}`;
    default:
      return `Hi ${name}, we received your order #${code} at ${brand} 🛍️\nTotal: ${total}\nPlease reply to confirm dispatch.${track}`;
  }
}

export function buildOrderStatusWhatsAppHref(phone: string, message: string): string | null {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length < 8) return null;
  let normalized = digits;
  if (digits.startsWith('01') && digits.length === 11) {
    normalized = `20${digits.slice(1)}`;
  } else if (digits.startsWith('00')) {
    normalized = digits.slice(2);
  }
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
