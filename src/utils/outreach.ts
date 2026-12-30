import type { AppLanguage, StoreProject } from '../types/store';
import { resolveProjectSiteType } from './storeLogic.ts';

export type OutreachChannel = 'whatsapp' | 'instagram_dm' | 'followup';

export interface OutreachOptions {
  project: StoreProject;
  previewUrl: string;
  channel: OutreachChannel;
  lang: AppLanguage;
  agencyName: string;
}

export function normalizeWhatsAppDigits(raw?: string): string {
  const digits = String(raw || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('01') && digits.length === 11) {
    return `2${digits}`;
  }
  if (digits.startsWith('00')) {
    return digits.slice(2);
  }
  return digits;
}

export function buildWhatsAppOutreachUrl(phone: string | undefined, message: string): string | null {
  const digits = normalizeWhatsAppDigits(phone);
  if (digits.length < 10) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function formatLastViewed(
  iso: string | null | undefined,
  lang: AppLanguage
): string {
  if (!iso) {
    return lang === 'ar' ? 'لسه متفتحش' : 'Not viewed yet';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return lang === 'ar' ? 'لسه متفتحش' : 'Not viewed yet';
  }
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) {
    return lang === 'ar' ? 'دلوقتي' : 'Just now';
  }
  if (diffMins < 60) {
    return lang === 'ar' ? `من ${diffMins} دقيقة` : `${diffMins}m ago`;
  }
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) {
    return lang === 'ar' ? `من ${diffHours} ساعة` : `${diffHours}h ago`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays <= 7) {
    return lang === 'ar' ? `من ${diffDays} يوم` : `${diffDays}d ago`;
  }
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function generateOutreachMessage({
  project,
  previewUrl,
  channel,
  lang,
  agencyName,
}: OutreachOptions): string {
  const brand = project.analysis.brandName || 'البراند بتاعكم';
  const siteType = resolveProjectSiteType(project);
  const isWebsite = siteType === 'business_website';
  const hasViews = (project.preview.viewsCount || 0) > 0;
  const sender = agencyName.trim() || 'Swift Mynd';

  if (lang === 'ar') {
    const noun = isWebsite ? 'موقع تعريفي احترافي' : 'متجر إلكتروني متكامل';
    const benefit = isWebsite
      ? 'العملاء يشوفوا خدماتكم ويحجزوا استشارة أو يبعتوا على واتساب بضغطة واحدة بدل زحمة الرسايل.'
      : 'العملاء يتصفحوا المنتجات والأسعار ويطلبوا على طول بالدفع عند الاستلام أو إنستاباي أو واتساب.';

    if (channel === 'instagram_dm') {
      return `مساء الخير يا فريق ${brand} 👋\n\nشغل صفحتكم على إنستجرام عجبنا جداً، وعشان كده جهّزنالكم نموذج مبدئي حقيقي لـ ${noun} باسمكم وهويتكم — مجاناً للمعاينة:\n${previewUrl}\n\nبصوا عليه وقولولي أكتر تصميم عجبكم، ونقدر نعدّل أي لون أو قسم في لحظتها ✨`;
    }

    if (channel === 'followup') {
      const viewHook = hasViews
        ? `شفت إن رابط معاينة ${brand} اتفتح قبل كده (${project.preview.viewsCount} مرة)، حبيت أطمن إيه رأيكم في التصاميم؟`
        : `حبيت أتابع معاكم بخصوص رابط المعاينة المبدئي اللي جهّزناه لـ ${brand}:`;
      return `أهلاً بحضرتك يا فندم 👋\n\n${viewHook}\n${previewUrl}\n\nلو في أي تعديل في الألوان أو الأسعار أو الأقسام قولولي ونظبّطه فوراً، أو نرتّب مكالمة سريعة 10 دقايق عشان نطلق الموقع على الدومين بتاعكم 🚀\n— فريق ${sender}`;
    }

    return `أهلاً بحضرتك يا فريق ${brand} 👋\nأنا من فريق ${sender}.\n\nعجبنا شغلكم، فعملنالكم معاينة تفاعلية جاهزة لـ ${noun} بهويتكم وألوانكم عشان تتخيلوه على الحقيقة قبل أي التزام:\n${previewUrl}\n\nالفكرة بسيطة: ${benefit}\n\nلو عجبكم الشكل، ردوا عليا بكلمة «تمام» أو قولولي أنهي تصميم عجبكم أكتر ونظبط معاك باقة الإطلاق المناسبة (دفعة واحدة أو اشتراك شهري مريح) 🙏`;
  }

  const nounEn = isWebsite ? 'business website' : 'online store';
  const benefitEn = isWebsite
    ? 'so clients can browse your services, trust your portfolio, and book or message you on WhatsApp effortlessly.'
    : 'so shoppers can browse products, prices, and place orders directly via WhatsApp, COD, or InstaPay.';

  if (channel === 'instagram_dm') {
    return `Hi ${brand} team! 👋\n\nWe love your page and put together a live, interactive ${nounEn} preview styled specifically around your brand — free to explore:\n${previewUrl}\n\nLet us know which layout feels most like you and we can tweak any section live ✨`;
  }

  if (channel === 'followup') {
    const viewHookEn = hasViews
      ? `I noticed the ${brand} preview has been opened ${project.preview.viewsCount} time(s), so wanted to check what you thought:`
      : `Quick follow-up on the interactive ${nounEn} preview we built for ${brand}:`;
    return `Hi ${brand} team,\n\n${viewHookEn}\n${previewUrl}\n\nHappy to adjust colors, sections, or pricing on the spot — or jump on a 10-minute call to take it live on your own domain.\n— ${sender}`;
  }

  return `Hello ${brand} team! 👋\nThis is ${sender}.\n\nWe built a free interactive ${nounEn} preview using your brand identity so you can see how it feels before committing to anything:\n${previewUrl}\n\nThe goal is simple: ${benefitEn}\n\nTake a look and let me know which design direction you prefer — we offer both one-time launch and simple monthly retainer plans.`;
}
