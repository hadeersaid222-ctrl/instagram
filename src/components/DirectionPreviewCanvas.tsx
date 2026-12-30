import { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  Globe,
  Instagram,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Send,
  ShoppingBag,
  Star,
  X,
} from 'lucide-react';
import type { DesignDirection, FaqItem, SiteType, StoreProject } from '../types/store';
import { resolveProjectSiteType } from '../utils/storeLogic';
import {
  formatCurrencyPriceLocalized,
  isolateLtr,
  localizeCategoryToArabic,
  localizeCountryToArabic,
} from '../utils/arabicLocale';
import { resolveWebsitePreviewData } from '../utils/sectorContent';
import { normalizeWhatsAppDigits } from '../utils/outreach';
import { SafeImage } from './SafeImage';

interface DirectionPreviewCanvasProps {
  project: StoreProject;
  direction: DesignDirection;
  mode: 'card' | 'full';
  viewport?: 'desktop' | 'tablet' | 'mobile';
  siteTypeOverride?: SiteType;
}

type SectionKey = 'hero' | 'about' | 'services' | 'gallery' | 'faq' | 'contact';

function extractHandle(socialUrl?: string, explicitHandle?: string): string {
  const cleanExplicit = explicitHandle?.trim();
  if (cleanExplicit) {
    return cleanExplicit.startsWith('@') ? cleanExplicit : `@${cleanExplicit}`;
  }
  if (!socialUrl) return '';
  const match = socialUrl.match(/(?:instagram\.com|tiktok\.com|linktr\.ee)\/@?([a-zA-Z0-9._-]+)/i);
  if (match && match[1] && !['p', 'reel', 'reels', 'stories', 'explore'].includes(match[1].toLowerCase())) {
    return `@${match[1]}`;
  }
  return '';
}

function safeHttpsUrl(raw?: string): string {
  const trimmed = raw?.trim() || '';
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) return `https://${trimmed}`;
  return '';
}

function getBrandInitials(name: string): string {
  const cleaned = (name || 'B').replace(/[^\p{L}\p{N}\s]/gu, ' ').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    const first = Array.from(parts[0])[0] || '';
    const second = Array.from(parts[1])[0] || '';
    return `${first}${second}`.toUpperCase();
  }
  const chars = Array.from(cleaned);
  return chars.slice(0, 2).join('').toUpperCase() || 'B';
}

function getLuminance(hexColor: string): number {
  const hex = (hexColor || '').replace('#', '');
  if (hex.length !== 6) return 128;
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return 128;
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function getPlatformMeta(platform: StoreProject['platform'], isAr: boolean) {
  if (platform === 'tiktok') {
    return {
      label: isAr ? 'تيك توك' : 'TikTok',
      followCta: isAr ? 'تابعنا على تيك توك' : 'Follow on TikTok',
    };
  }
  if (platform === 'facebook') {
    return {
      label: isAr ? 'فيسبوك' : 'Facebook',
      followCta: isAr ? 'تابعنا على فيسبوك' : 'Follow on Facebook',
    };
  }
  if (platform === 'linktree') {
    return {
      label: isAr ? 'روابطنا' : 'Linktree',
      followCta: isAr ? 'كل روابط الصفحة' : 'All Page Links',
    };
  }
  return {
    label: isAr ? 'إنستجرام' : 'Instagram',
    followCta: isAr ? 'تابعنا على إنستجرام' : 'Follow on Instagram',
  };
}

export function DirectionPreviewCanvas({
  project,
  direction,
  mode,
  viewport = 'desktop',
  siteTypeOverride,
}: DirectionPreviewCanvasProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>('__all__');
  const [openFaqIdx, setOpenFaqIdx] = useState<number>(0);
  const [inquiryName, setInquiryName] = useState('');
  const [inquiryPhone, setInquiryPhone] = useState('');
  const [inquiryService, setInquiryService] = useState('');
  const [inquiryMessage, setInquiryMessage] = useState('');
  const [inquirySubmitted, setInquirySubmitted] = useState(false);

  const siteType = siteTypeOverride || resolveProjectSiteType(project);
  const isWebsite = siteType === 'business_website';
  const isAr = project.language === 'ar';
  const { colors, headerStyle, typography } = direction;

  const headingFontFamily = isAr
    ? '"IBM Plex Sans Arabic", "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif'
    : typography === 'luxury_serif'
      ? '"Playfair Display", "Cormorant Garamond", Georgia, serif'
      : '"Plus Jakarta Sans", "IBM Plex Sans Arabic", ui-sans-serif, system-ui, sans-serif';

  const variant: 'editorial' | 'flagship' | 'atelier' =
    direction.code === 'D2' || direction.code === 'D5'
      ? 'flagship'
      : direction.code === 'D3' || direction.code === 'D6'
        ? 'atelier'
        : 'editorial';

  const isDarkSurface = getLuminance(colors.surface) < 128;
  const isDarkPrimary = getLuminance(colors.primary) < 170;

  const pickReadableButton = (containerBg: string, preferredBg: string, accentHex: string) => {
    const bgLum = getLuminance(containerBg);
    const prefLum = getLuminance(preferredBg);
    const diff = Math.abs(bgLum - prefLum);
    let finalBg = preferredBg;
    if (diff < 45) {
      const accLum = getLuminance(accentHex);
      if (Math.abs(bgLum - accLum) >= 55) {
        finalBg = accentHex;
      } else {
        finalBg = bgLum < 128 ? '#6D28D9' : '#0B1120';
      }
    }
    const finalText = getLuminance(finalBg) >= 165 ? '#14171F' : '#FFFFFF';
    return { backgroundColor: finalBg, color: finalText };
  };

  const headerBg =
    headerStyle === 'dark'
      ? isDarkSurface
        ? '#090B10'
        : '#14171F'
      : headerStyle === 'tinted'
        ? colors.secondary
        : '#FFFFFF';
  const headerText = headerStyle === 'light' ? '#0B1120' : '#FFFFFF';
  const headerBorder = headerStyle === 'light' ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.12)';
  const subtleBorder = isDarkSurface ? 'rgba(255,255,255,0.13)' : 'rgba(0,0,0,0.085)';
  const softSectionBg = isDarkSurface ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.025)';
  const cardBg = isDarkSurface ? 'rgba(255,255,255,0.055)' : '#FFFFFF';

  const primaryBtnStyle = pickReadableButton(colors.surface, colors.primary, colors.accent || '#6D28D9');
  const headerBtnStyle = pickReadableButton(headerBg, colors.primary, colors.accent || '#6D28D9');
  const announcementBtnStyle = pickReadableButton('#FFFFFF', colors.primary, colors.accent || '#4F46E5');

  const atelierBandBg = isDarkPrimary ? colors.primary : '#312E81';
  const atelierBandAccent =
    colors.accent && getLuminance(colors.accent) > 130 ? colors.accent : '#E5B55C';
  const accentTextColor = isDarkSurface
    ? colors.accent && getLuminance(colors.accent) > 120
      ? colors.accent
      : '#93C5FD'
    : variant === 'atelier'
      ? atelierBandBg
      : getLuminance(colors.primary) < 165
        ? colors.primary
        : '#4F46E5';

  const displayCategory = isAr
    ? localizeCategoryToArabic(project.analysis.businessCategory)
    : project.analysis.businessCategory;
  const displayLocation = isAr
    ? localizeCountryToArabic(project.pages.location || project.country)
    : project.pages.location || project.country;

  const socialHandle = extractHandle(project.socialUrl, project.pages.instagramHandle);
  const safeSocialUrl = safeHttpsUrl(project.socialUrl);
  const platformMeta = getPlatformMeta(project.platform, isAr);

  const contactPhone = (project.pages.contactPhone || project.pages.whatsappNumber || '').trim();
  const whatsappRaw = (project.pages.whatsappNumber || project.pages.contactPhone || '').trim();
  const whatsappDigits = normalizeWhatsAppDigits(whatsappRaw);
  const contactEmail = (project.pages.contactEmail || '').trim();

  const whatsappHref = whatsappDigits
    ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
        isAr
          ? `أهلاً ${project.analysis.brandName}، شفت موقعكم وحابب أستفسر عن ${isWebsite ? 'خدماتكم' : 'منتجاتكم'}`
          : `Hello ${project.analysis.brandName}, I visited your website and would like to inquire.`
      )}`
    : '';

  const rawAnnouncement = direction.announcementText ?? project.pages.announcementText;
  const announcement =
    isAr && rawAnnouncement && !/[\u0600-\u06FF]/.test(rawAnnouncement)
      ? socialHandle
        ? `${isWebsite ? 'الموقع الرسمي' : 'المتجر الرسمي'} لـ ${isolateLtr(socialHandle)} · تواصل مباشر عبر واتساب`
        : `${isWebsite ? 'نخدم العملاء في' : 'شحن سريع لجميع محافظات'} ${displayLocation || 'مصر'} · رد فوري`
      : isAr && rawAnnouncement
        ? rawAnnouncement.replace(/@([a-zA-Z0-9._-]+)/g, (m) => isolateLtr(m))
        : rawAnnouncement ||
          (isAr
            ? `${isWebsite ? 'استشارة مبدئية مجانية في' : 'شحن سريع ودفع عند الاستلام في'} ${displayLocation || 'مصر'}`
            : `${isWebsite ? 'Free initial consultation in' : 'Fast delivery across'} ${displayLocation || 'Egypt'}`);

  const rawCta = direction.heroCtaText ?? project.pages.heroCtaText;
  const ctaLabel = isAr
    ? isWebsite
      ? /quote|عرض سعر/i.test(rawCta)
        ? 'اطلب عرض سعر'
        : 'احجز استشارة مجانية'
      : /whatsapp|واتساب/i.test(rawCta)
        ? 'اطلب عبر واتساب'
        : 'تسوّق المجموعة'
    : isWebsite && /shop|buy|cart|order now/i.test(rawCta)
      ? 'Book a Consultation'
      : !isWebsite && /consult|book|quote/i.test(rawCta)
        ? 'Shop Collection'
        : rawCta;

  const headerCtaLabel = isAr
    ? isWebsite
      ? /عرض سعر/i.test(ctaLabel)
        ? 'عرض سعر'
        : 'احجز الآن'
      : 'تسوّق الآن'
    : isWebsite
      ? /quote/i.test(ctaLabel)
        ? 'Get Quote'
        : 'Book Now'
      : 'Shop Now';

  const resolved = resolveWebsitePreviewData(project, siteType, isAr);
  const displayHeadline = resolved.headline;
  const displaySubheadline = resolved.subheadline;
  const heroImageUrl = resolved.heroImage;
  const aboutImageUrl = resolved.aboutImage || resolved.galleryPhotos[1] || heroImageUrl;
  const aboutStoryText =
    resolved.aboutStory ||
    project.pages.aboutStory ||
    project.analysis.description ||
    displaySubheadline;
  const aboutTitleText =
    project.pages.aboutTitle && (!isAr || /[\u0600-\u06FF]/.test(project.pages.aboutTitle))
      ? project.pages.aboutTitle
      : isAr
        ? `عن ${project.analysis.brandName}`
        : `About ${project.analysis.brandName}`;

  const logoLabel = project.analysis.logoText || project.analysis.brandName;
  const brandInitials = getBrandInitials(project.analysis.brandName);
  const isCompact = mode === 'card' || viewport === 'mobile';
  const ActionArrow = isAr ? ArrowLeft : ArrowUpRight;

  const galleryPhotos = resolved.galleryPhotos;
  const stripPhotos = galleryPhotos.slice(0, 4);
  const showcaseGallery = galleryPhotos.slice(0, mode === 'card' ? 4 : 6);

  // Extract unique categories for real interactive filter tabs in full mode
  const itemCategories = useMemo(() => {
    const rawCats = resolved.items.map((it) => it.category?.trim()).filter(Boolean) as string[];
    return Array.from(new Set(rawCats));
  }, [resolved.items]);

  const filteredItems = useMemo(() => {
    if (mode === 'card') return resolved.items.slice(0, 4);
    if (activeCategory === '__all__' || itemCategories.length < 2) return resolved.items;
    return resolved.items.filter((it) => it.category?.trim() === activeCategory);
  }, [activeCategory, itemCategories.length, mode, resolved.items]);

  // Real FAQ items from page data with clean domain-matched fallback
  const faqItems: FaqItem[] = useMemo(() => {
    const pageFaq = (project.pages.faq || []).filter((f) => f.question?.trim() && f.answer?.trim());
    const usable = isAr ? pageFaq.filter((f) => /[\u0600-\u06FF]/.test(f.question)) : pageFaq;
    if (usable.length >= 2) return usable;
    return isAr
      ? isWebsite
        ? [
            {
              id: 'fb-faq-1',
              question: `إزاي أبدأ الشغل مع ${project.analysis.brandName}؟`,
              answer: 'ابعتلنا رسالة عبر نموذج التواصل تحت أو على واتساب، وهنحدد معاك مكالمة سريعة لفهم هدفك وتقديم خطة واضحة.',
            },
            {
              id: 'fb-faq-2',
              question: 'إيه طرق الدفع المتاحة عندكم؟',
              answer: 'متاح الدفع عبر إنستاباي، فودافون كاش، أو تحويل بنكي رسمي مع فاتورة واضحة قبل بدء التنفيذ.',
            },
            {
              id: 'fb-faq-3',
              question: 'بتخدموا عملاء في محافظات إيه؟',
              answer: `بنشتغل مع عملاء في ${displayLocation || 'مصر'} وكل المحافظات أونلاين أو بمواعيد عمل مباشرة حسب الاتفاق.`,
            },
          ]
        : [
            {
              id: 'fb-faq-1',
              question: 'مدة التوصيل قد إيه؟',
              answer: 'داخل القاهرة والجيزة خلال ٢٤-٤٨ ساعة، وباقي محافظات مصر خلال ٢-٤ أيام عمل.',
            },
            {
              id: 'fb-faq-2',
              question: 'إيه طرق الدفع المتاحة؟',
              answer: 'الدفع عند الاستلام، إنستاباي، فودافون كاش، أو الدفع الإلكتروني حسب اللي يريحك.',
            },
            {
              id: 'fb-faq-3',
              question: 'هل متاح الاستبدال أو الاسترجاع؟',
              answer: 'أكيد، متاح المعاينة والاستبدال خلال ١٤ يوم طالما المنتج في حالته الأصلية.',
            },
          ]
      : [
          {
            id: 'fb-faq-1',
            question: `How do I get started with ${project.analysis.brandName}?`,
            answer: 'Send us a quick note using the contact form below or tap WhatsApp and our team will reply promptly.',
          },
          {
            id: 'fb-faq-2',
            question: 'What payment options do you accept?',
            answer: 'We support InstaPay, Vodafone Cash, bank transfer, and Cash on Delivery for eligible orders.',
          },
          {
            id: 'fb-faq-3',
            question: 'Where do you serve customers?',
            answer: `We serve clients across ${displayLocation || 'Egypt'} with fast online communication and support.`,
          },
        ];
  }, [displayLocation, isAr, isWebsite, project.analysis.brandName, project.pages.faq]);

  const rawCategories = (project.analysis.productCategories || []).filter(Boolean);
  const displayCategories = rawCategories.length > 0
    ? rawCategories.slice(0, 4).map((c) => (isAr ? localizeCategoryToArabic(c) : c))
    : itemCategories.slice(0, 4).map((c) => (isAr ? localizeCategoryToArabic(c) : c));

  const targetAudienceText =
    project.analysis.targetAudience && (!isAr || /[\u0600-\u06FF]/.test(project.analysis.targetAudience))
      ? project.analysis.targetAudience
      : isAr
        ? isWebsite
          ? 'أصحاب المشاريع والشركات الباحثين عن نتائج حقيقية وجودة عالية'
          : 'العملاء في مصر الباحثين عن خامات مميزة وسرعة في التوصيل'
        : isWebsite
          ? 'Founders and businesses looking for trusted execution and measurable growth'
          : 'Customers seeking curated quality and fast local delivery';

  const navItems: { key: SectionKey; label: string }[] = [
    { key: 'hero', label: isAr ? 'الرئيسية' : 'Home' },
    { key: 'about', label: isAr ? 'من نحن' : 'About' },
    { key: 'services', label: isAr ? (isWebsite ? 'الخدمات' : 'المنتجات') : isWebsite ? 'Services' : 'Shop' },
    { key: 'gallery', label: isAr ? 'المعرض' : 'Gallery' },
    { key: 'faq', label: isAr ? 'الأسئلة' : 'FAQ' },
    { key: 'contact', label: isAr ? 'تواصل معنا' : 'Contact' },
  ];

  const scrollToSection = (key: SectionKey) => {
    setMobileMenuOpen(false);
    const el = rootRef.current?.querySelector(`[data-sec="${key}"]`);
    if (el && 'scrollIntoView' in el) {
      (el as HTMLElement).scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const t = isAr
    ? {
        whatsapp: 'واتساب',
        servicesTitle: isWebsite ? 'خدماتنا وحلولنا' : 'المنتجات والتشكيلة',
        servicesSub: isWebsite
          ? `كل الخدمات مأخوذة وموزعة مباشرة من بيانات صفحة ${project.analysis.brandName}`
          : `منتجات وتصنيفات مستوردة وموزعة من صفحة ${project.analysis.brandName}`,
        allFilter: 'الكل',
        learnMore: isWebsite ? 'اطلب الخدمة' : 'اطلب المنتج',
        aboutKicker: 'تعرّف علينا',
        audienceLabel: 'لمن نقدم خدماتنا',
        categoriesLabel: isWebsite ? 'مجالات التخصص' : 'الأقسام المتوفرة',
        processTitle: isWebsite ? 'كيف نعمل معك؟' : 'تجربة شراء سهلة وسريعة',
        processSub: isWebsite
          ? '٣ خطوات واضحة من أول رسالة لحد استلام النتيجة'
          : 'اختار منتجاتك واستلم طلبك لحد باب البيت',
        galleryTitle: socialHandle ? `معرض الأعمال من ${isolateLtr(socialHandle)}` : `من داخل ${project.analysis.brandName}`,
        gallerySub: isWebsite ? 'مقتطفات حقيقية من الصفحة والهوية البصرية' : 'صور المنتجات والتشكيلة المحدثة باستمرار',
        photoWord: (n: number) => (n === 1 ? 'صورة' : 'صور'),
        faqTitle: 'الأسئلة الشائعة',
        faqSub: 'إجابات سريعة على أكتر أسئلة بتوصلنا على الصفحة',
        contactKicker: 'تواصل معنا والسوشيال ميديا',
        contactTitle: isWebsite ? 'خلّينا نبدأ مشروعك النهاردة' : 'جاهز تطلب أو عندك استفسار؟',
        contactSub: `تواصل معنا مباشرة عبر القنوات الرسمية أو سيب رسالتك وهنرد عليك في أسرع وقت.`,
        socialHubTitle: 'تابعنا على السوشيال ميديا',
        formName: 'الاسم بالكامل',
        formNamePh: 'مثال: أحمد محمد',
        formPhone: 'رقم الموبايل / واتساب',
        formService: isWebsite ? 'الخدمة المطلوبة' : 'المنتج أو القسم',
        formMsg: 'تفاصيل رسالتك',
        formMsgPh: isWebsite ? 'احكيلنا باختصار عن احتياجك...' : 'الكمية أو المقاس أو عنوان التوصيل...',
        formSubmit: isWebsite ? 'إرسال الرسالة الآن' : 'إرسال طلب الشراء / الاستفسار',
        formDoneTitle: 'تم تسجيل رسالتك بنجاح في المعاينة',
        formDoneNote: 'ده نموذج تفاعلي للمعاينة — في الموقع الحي رسالتك بتوصل فوراً على واتساب وإيميل صاحب الصفحة.',
        sendAnother: 'إرسال رسالة أخرى',
        footerQuick: 'روابط سريعة',
        footerCats: isWebsite ? 'الخدمات والأقسام' : 'أقسام المتجر',
        footerContact: 'تواصل معنا',
        trustPayments: 'الدفع عند الاستلام · إنستاباي · فودافون كاش',
      }
    : {
        whatsapp: 'WhatsApp',
        servicesTitle: isWebsite ? 'Our Services & Solutions' : 'Featured Products',
        servicesSub: isWebsite
          ? `Real services extracted and organized from ${project.analysis.brandName}'s page`
          : `Curated products organized from ${project.analysis.brandName}'s page`,
        allFilter: 'All',
        learnMore: isWebsite ? 'Inquire Now' : 'Order Item',
        aboutKicker: 'Our Story',
        audienceLabel: 'Who we serve',
        categoriesLabel: isWebsite ? 'Focus Areas' : 'Categories',
        processTitle: isWebsite ? 'How we work together' : 'Simple, trusted shopping',
        processSub: isWebsite
          ? '3 clear steps from first message to delivery'
          : 'Pick your items and get fast doorstep delivery',
        galleryTitle: socialHandle ? `Highlights from ${socialHandle}` : `Inside ${project.analysis.brandName}`,
        gallerySub: isWebsite ? 'Visual identity & work sourced from the page' : 'Fresh product shots from the brand catalog',
        photoWord: (n: number) => (n === 1 ? 'photo' : 'photos'),
        faqTitle: 'Frequently Asked Questions',
        faqSub: 'Quick answers to the questions we receive most',
        contactKicker: 'Contact & Social Media',
        contactTitle: isWebsite ? "Let's start your project today" : 'Ready to order or have a question?',
        contactSub: 'Reach out directly via our official channels or leave a message below.',
        socialHubTitle: 'Follow us on social media',
        formName: 'Full Name',
        formNamePh: 'e.g. Omar Hassan',
        formPhone: 'Phone / WhatsApp',
        formService: isWebsite ? 'Service of interest' : 'Product or category',
        formMsg: 'Your Message',
        formMsgPh: isWebsite ? 'Tell us briefly about what you need...' : 'Quantity, size, or delivery city...',
        formSubmit: isWebsite ? 'Send Inquiry' : 'Send Order / Inquiry',
        formDoneTitle: 'Inquiry captured in preview mode',
        formDoneNote: 'This interactive form previews the live experience — on the published site, messages route to WhatsApp and email.',
        sendAnother: 'Send another message',
        footerQuick: 'Quick Links',
        footerCats: isWebsite ? 'Services' : 'Categories',
        footerContact: 'Contact',
        trustPayments: 'Cash on Delivery · InstaPay · Vodafone Cash',
      };

  const processSteps = isAr
    ? isWebsite
      ? [
          { num: '٠١', title: 'احجز استشارة سريعة', desc: 'ابعتلنا تفاصيلك على واتساب أو من نموذج التواصل وهنرد عليك في نفس اليوم.' },
          { num: '٠٢', title: 'خطة وتنفيذ مخصص', desc: 'بنحدد النطاق، المواعيد، والتكلفة بوضوح ونبدأ التنفيذ فوراً.' },
          { num: '٠٣', title: 'متابعة ودعم مستمر', desc: 'تسليم بجودة عالية مع متابعة حقيقية لضمان أفضل نتيجة.' },
        ]
      : [
          { num: '٠١', title: 'اختار منتجاتك بسهولة', desc: 'تصفح الأقسام والأسعار واختار المقاسات أو الكميات المناسبة لك.' },
          { num: '٠٢', title: 'تأكيد سريع على واتساب', desc: 'بنأكد معاك الطلب والعنوان وتفاصيل الشحن في دقايق.' },
          { num: '٠٣', title: 'توصيل لباب البيت', desc: 'الدفع عند الاستلام أو إنستاباي أو فودافون كاش مع معاينة الطلب.' },
        ]
    : isWebsite
      ? [
          { num: '01', title: 'Quick Consultation', desc: 'Message us on WhatsApp or via the form and get a same-day response.' },
          { num: '02', title: 'Tailored Execution', desc: 'Clear scope, timeline, and pricing before work begins.' },
          { num: '03', title: 'Ongoing Support', desc: 'Reliable delivery with direct follow-up so results stick.' },
        ]
      : [
          { num: '01', title: 'Browse & Pick', desc: 'Explore categories, descriptions, and clear local pricing.' },
          { num: '02', title: 'Fast WhatsApp Confirm', desc: 'We confirm stock, address, and delivery window in minutes.' },
          { num: '03', title: 'Doorstep Delivery', desc: 'Pay via Cash on Delivery, InstaPay, or Vodafone Cash.' },
        ];

  const trustHighlights = useMemo(() => {
    const base: { value: string; label: string }[] = [
      {
        value: `${resolved.items.length}+`,
        label: isAr ? (isWebsite ? 'خدمة وحل متكامل' : 'منتج جاهز للطلب') : isWebsite ? 'Core Services' : 'Catalog Items',
      },
      {
        value: `${galleryPhotos.length}`,
        label: isAr ? 'صورة ومحتوى حقيقي' : 'Page Visuals',
      },
      {
        value: displayLocation || (isAr ? 'مصر' : 'Egypt'),
        label: isAr ? (isWebsite ? 'نطاق الخدمة' : 'التوصيل متاح') : isWebsite ? 'Service Area' : 'Shipping To',
      },
      {
        value: isAr ? 'رد سريع' : 'Fast Reply',
        label: isAr ? 'دعم مباشر واتساب' : 'Direct WhatsApp',
      },
    ];
    return base;
  }, [displayLocation, galleryPhotos.length, isAr, isWebsite, resolved.items.length]);

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setInquirySubmitted(true);
  };

  // Logo emblem + wordmark renderer
  const renderLogo = (opts?: { inverse?: boolean; size?: 'sm' | 'md' | 'lg' }) => {
    const size = opts?.size || (mode === 'card' ? 'sm' : 'md');
    const emblemBg = variant === 'atelier' && opts?.inverse
      ? atelierBandAccent
      : opts?.inverse
        ? primaryBtnStyle.backgroundColor
        : variant === 'atelier'
          ? atelierBandBg
          : primaryBtnStyle.backgroundColor;
    const emblemColor = getLuminance(emblemBg) >= 165 ? '#14171F' : '#FFFFFF';
    const imgSize = size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-10 h-10' : 'w-8 h-8';
    const textSize = size === 'sm' ? 'text-[10.5px]' : size === 'lg' ? 'text-lg' : 'text-sm';

    return (
      <button
        type="button"
        onClick={() => scrollToSection('hero')}
        className="flex items-center gap-2 min-w-0 text-start group"
      >
        {project.analysis.logoUrl ? (
          <SafeImage
            src={project.analysis.logoUrl}
            alt={`${project.analysis.brandName} logo`}
            className={`${imgSize} rounded-lg object-cover shrink-0 border border-white/20 shadow-xs`}
            fallbackTitle={project.analysis.brandName}
          />
        ) : (
          <span
            style={{ backgroundColor: emblemBg, color: emblemColor, fontFamily: headingFontFamily }}
            className={`${imgSize} rounded-lg shrink-0 inline-flex items-center justify-center font-extrabold shadow-xs ${
              size === 'sm' ? 'text-[8.5px]' : 'text-xs'
            }`}
            aria-hidden="true"
          >
            {brandInitials}
          </span>
        )}
        <span className="min-w-0 flex flex-col">
          <span
            style={{ fontFamily: headingFontFamily }}
            className={`font-extrabold leading-tight truncate ${textSize} ${
              !isAr && variant === 'atelier' ? 'tracking-[0.08em] uppercase' : ''
            }`}
          >
            {logoLabel}
          </span>
          {size !== 'sm' && displayCategory && (
            <span className="text-[10px] opacity-65 truncate leading-tight">
              {displayCategory}
            </span>
          )}
        </span>
      </button>
    );
  };

  // Interactive Header with real logo + real navigation menu
  const renderHeader = () => (
    <header
      style={{ backgroundColor: headerBg, color: headerText, borderColor: headerBorder }}
      className={`shrink-0 border-b ${mode === 'full' ? 'sticky top-0 z-20 backdrop-blur-md' : ''}`}
    >
      <div
        className={`flex items-center justify-between gap-2 ${
          mode === 'card' ? 'px-3 py-2' : 'px-5 lg:px-8 py-3 max-w-7xl mx-auto'
        }`}
      >
        {renderLogo({ inverse: headerStyle !== 'light', size: mode === 'card' ? 'sm' : 'md' })}

        {/* Desktop interactive menu (full mode, desktop only) */}
        {mode === 'full' && viewport === 'desktop' && (
          <nav
            aria-label={isAr ? 'القائمة الرئيسية' : 'Main navigation'}
            className="flex items-center gap-4 lg:gap-6 text-xs font-medium"
          >
            {navItems.map((nav) => (
              <button
                key={nav.key}
                type="button"
                onClick={() => scrollToSection(nav.key)}
                className="opacity-85 hover:opacity-100 transition-opacity whitespace-nowrap cursor-pointer"
              >
                {nav.label}
              </button>
            ))}
          </nav>
        )}

        <div className="flex items-center gap-2 shrink-0">
          {!(mode === 'full' && viewport === 'mobile') && (
            <button
              type="button"
              onClick={() => scrollToSection(isWebsite ? 'contact' : 'services')}
              style={
                variant === 'atelier'
                  ? { backgroundColor: atelierBandAccent, color: '#141A18' }
                  : headerBtnStyle
              }
              className={`font-bold whitespace-nowrap cursor-pointer transition-opacity hover:opacity-90 ${
                mode === 'card'
                  ? 'px-2.5 py-1 rounded text-[8.5px]'
                  : 'px-4 py-2 rounded-lg text-xs shadow-xs'
              }`}
            >
              {headerCtaLabel}
            </button>
          )}

          {!isWebsite && (
            <button
              type="button"
              onClick={() => scrollToSection('services')}
              aria-label={isAr ? 'عرض المنتجات' : 'Browse shop'}
              className="opacity-85 hover:opacity-100 cursor-pointer"
            >
              <ShoppingBag className={mode === 'card' ? 'w-3 h-3' : 'w-4 h-4'} />
            </button>
          )}

          {mode === 'full' && viewport === 'mobile' && (
            <button
              type="button"
              aria-label={mobileMenuOpen ? (isAr ? 'إغلاق القائمة' : 'Close menu') : isAr ? 'فتح القائمة' : 'Open menu'}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="p-1.5 rounded-lg border border-current/20"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Compact visible nav strip in card mode & tablet full mode so logo never collides with nav */}
      {(mode === 'card' || (mode === 'full' && viewport === 'tablet')) && (
        <nav
          aria-label={isAr ? 'روابط الموقع' : 'Site navigation'}
          style={{ borderColor: headerBorder }}
          className={`border-t px-3 flex items-center justify-center font-medium opacity-85 overflow-x-auto no-scrollbar ${
            mode === 'card' ? 'py-1 gap-2.5 text-[7.5px]' : 'py-2 gap-4 text-xs'
          }`}
        >
          {navItems.map((nav) => (
            <button
              key={nav.key}
              type="button"
              onClick={() => scrollToSection(nav.key)}
              className="whitespace-nowrap hover:opacity-100 cursor-pointer"
            >
              {nav.label}
            </button>
          ))}
        </nav>
      )}

      {/* Mobile collapsible menu drawer (full mode) */}
      {mode === 'full' && viewport === 'mobile' && mobileMenuOpen && (
        <nav
          style={{ backgroundColor: headerBg, borderColor: headerBorder }}
          className="border-t px-5 py-3 flex flex-col gap-2 text-sm font-medium"
        >
          {navItems.map((nav) => (
            <button
              key={nav.key}
              type="button"
              onClick={() => scrollToSection(nav.key)}
              className="py-1.5 text-start opacity-90 hover:opacity-100 border-b border-current/10 last:border-0"
            >
              {nav.label}
            </button>
          ))}
        </nav>
      )}
    </header>
  );

  // Highlights / Trust strip built from real page facts
  const renderTrustStrip = (darkBg?: boolean) => {
    const borderCol = darkBg ? 'rgba(255,255,255,0.12)' : subtleBorder;
    const stripBg = darkBg ? 'rgba(255,255,255,0.03)' : softSectionBg;
    return (
      <section
        style={{ backgroundColor: stripBg, borderColor: borderCol }}
        className={`shrink-0 border-y ${mode === 'card' ? 'px-3 py-2' : 'px-6 lg:px-8 py-5'}`}
      >
        <div
          className={`max-w-6xl mx-auto grid ${
            mode === 'card' ? 'grid-cols-4 gap-1.5' : viewport === 'mobile' ? 'grid-cols-2 gap-4' : 'grid-cols-4 gap-6'
          }`}
        >
          {trustHighlights.map((item) => (
            <div key={item.label} className="text-center min-w-0">
              <p
                style={{
                  fontFamily: headingFontFamily,
                  color: darkBg ? atelierBandAccent : accentTextColor,
                }}
                className={`font-extrabold truncate ${mode === 'card' ? 'text-[9.5px]' : 'text-xl'}`}
              >
                {item.value}
              </p>
              <p className={`opacity-70 truncate ${mode === 'card' ? 'text-[6.5px]' : 'text-xs mt-0.5'}`}>
                {item.label}
              </p>
            </div>
          ))}
        </div>
      </section>
    );
  };

  // About / Story section distributing real page bio, audience & categories
  const renderAboutSection = (darkBg?: boolean) => {
    const borderCol = darkBg ? 'rgba(255,255,255,0.12)' : subtleBorder;
    const chipBg = darkBg ? 'rgba(255,255,255,0.08)' : cardBg;
    return (
      <section
        data-sec="about"
        style={{ borderColor: borderCol }}
        className={`shrink-0 ${mode === 'card' ? 'px-3.5 py-3.5 scroll-mt-10' : 'px-6 lg:px-8 py-14 max-w-6xl mx-auto w-full scroll-mt-20'}`}
      >
        <div className={`grid ${isCompact ? 'grid-cols-1 gap-3' : 'grid-cols-12 gap-10 items-center'}`}>
          <div className={isCompact ? '' : 'col-span-5'}>
            <div
              style={{ borderColor: borderCol }}
              className={`overflow-hidden border bg-black/5 ${
                mode === 'card' ? 'aspect-[16/9] rounded-lg' : 'aspect-[4/3] rounded-2xl shadow-sm'
              }`}
            >
              <SafeImage
                src={aboutImageUrl}
                alt={aboutTitleText}
                className="w-full h-full object-cover"
                fallbackTitle={project.analysis.brandName}
              />
            </div>
          </div>

          <div className={isCompact ? 'space-y-1.5' : 'col-span-7 space-y-4'}>
            <p
              style={{ color: darkBg ? atelierBandAccent : accentTextColor }}
              className={`font-bold ${isAr ? '' : 'uppercase tracking-[0.14em]'} ${
                mode === 'card' ? 'text-[7px]' : 'text-xs'
              }`}
            >
              {t.aboutKicker}
            </p>
            <h2
              style={{ fontFamily: headingFontFamily }}
              className={`font-extrabold leading-tight ${mode === 'card' ? 'text-[12px]' : 'text-3xl'}`}
            >
              {aboutTitleText}
            </h2>
            <p className={`opacity-80 leading-relaxed ${mode === 'card' ? 'text-[8px] line-clamp-3' : 'text-sm'}`}>
              {aboutStoryText}
            </p>

            {mode === 'full' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div
                  style={{ backgroundColor: chipBg, borderColor: borderCol }}
                  className="p-3.5 rounded-xl border space-y-1"
                >
                  <p className="text-[11px] font-bold opacity-60">{t.audienceLabel}</p>
                  <p className="text-xs leading-relaxed opacity-90">{targetAudienceText}</p>
                </div>
                {displayCategories.length > 0 && (
                  <div
                    style={{ backgroundColor: chipBg, borderColor: borderCol }}
                    className="p-3.5 rounded-xl border space-y-1.5"
                  >
                    <p className="text-[11px] font-bold opacity-60">{t.categoriesLabel}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {displayCategories.map((cat) => (
                        <span
                          key={cat}
                          style={{ borderColor: borderCol }}
                          className="text-[11px] px-2 py-0.5 rounded-md border opacity-85"
                        >
                          {cat}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className={mode === 'card' ? 'pt-0.5' : 'pt-2 flex flex-wrap gap-3'}>
              <button
                type="button"
                onClick={() => scrollToSection('contact')}
                style={darkBg ? { backgroundColor: atelierBandAccent, color: '#14171F' } : primaryBtnStyle}
                className={`inline-flex items-center gap-1 font-bold cursor-pointer ${
                  mode === 'card' ? 'px-2.5 py-1 rounded text-[7.5px]' : 'px-5 py-2.5 rounded-xl text-xs'
                }`}
              >
                {isAr ? 'تواصل مع الفريق' : 'Talk to our team'}
                <ActionArrow className={mode === 'card' ? 'w-2 h-2' : 'w-3.5 h-3.5'} />
              </button>
              {mode === 'full' && safeSocialUrl && (
                <a
                  href={safeSocialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ borderColor: borderCol }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-xs font-semibold opacity-90 hover:opacity-100"
                >
                  <Instagram className="w-3.5 h-3.5" />
                  {platformMeta.followCta}
                </a>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  };

  // Complete Services / Products Catalog with interactive category filter tabs in full mode
  const renderCatalogSection = (darkBg?: boolean) => {
    const borderCol = darkBg ? 'rgba(255,255,255,0.12)' : subtleBorder;
    const itemBg = darkBg ? 'rgba(255,255,255,0.05)' : cardBg;
    const btnColor = darkBg ? atelierBandAccent : accentTextColor;

    return (
      <section
        data-sec="services"
        style={{
          borderColor: borderCol,
          backgroundColor: darkBg ? 'rgba(255,255,255,0.02)' : softSectionBg,
        }}
        className={`shrink-0 border-t ${mode === 'card' ? 'px-3.5 py-3.5 scroll-mt-10' : 'px-6 lg:px-8 py-14 scroll-mt-20'}`}
      >
        <div className="max-w-6xl mx-auto space-y-5">
          <div className={`flex ${mode === 'card' ? 'items-center justify-between gap-2' : 'flex-col md:flex-row md:items-end justify-between gap-4'}`}>
            <div>
              <h2
                style={{ fontFamily: headingFontFamily }}
                className={`font-extrabold ${mode === 'card' ? 'text-[11.5px]' : 'text-3xl'}`}
              >
                {t.servicesTitle}
              </h2>
              {mode === 'full' && (
                <p className="text-xs opacity-70 mt-1">{t.servicesSub}</p>
              )}
            </div>

            {mode === 'full' && itemCategories.length > 1 && (
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveCategory('__all__')}
                  style={
                    activeCategory === '__all__'
                      ? darkBg
                        ? { backgroundColor: atelierBandAccent, color: '#14171F' }
                        : primaryBtnStyle
                      : { borderColor: borderCol }
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                    activeCategory === '__all__' ? 'border-transparent' : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  {t.allFilter} ({resolved.items.length})
                </button>
                {itemCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    style={
                      activeCategory === cat
                        ? darkBg
                          ? { backgroundColor: atelierBandAccent, color: '#14171F' }
                          : primaryBtnStyle
                        : { borderColor: borderCol }
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                      activeCategory === cat ? 'border-transparent' : 'opacity-75 hover:opacity-100'
                    }`}
                  >
                    {isAr ? localizeCategoryToArabic(cat) : cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div
            className={`grid ${
              mode === 'card'
                ? 'grid-cols-2 gap-1.5'
                : viewport === 'mobile'
                  ? 'grid-cols-1 gap-4'
                  : variant === 'atelier'
                    ? 'grid-cols-2 gap-5'
                    : 'grid-cols-2 lg:grid-cols-3 gap-5'
            }`}
          >
            {filteredItems.map((prod) => (
              <article
                key={prod.id}
                style={{ backgroundColor: itemBg, borderColor: borderCol }}
                className={`border overflow-hidden flex ${
                  variant === 'atelier' && mode === 'full' && viewport !== 'mobile'
                    ? 'flex-row items-stretch rounded-xl'
                    : 'flex-col rounded-xl'
                } ${mode === 'card' ? 'p-1.5 rounded-lg' : ''}`}
              >
                <div
                  className={`overflow-hidden bg-black/10 shrink-0 ${
                    variant === 'atelier' && mode === 'full' && viewport !== 'mobile'
                      ? 'w-32 min-h-[120px]'
                      : mode === 'card'
                        ? 'aspect-[4/3] rounded'
                        : 'aspect-[4/3]'
                  }`}
                >
                  <SafeImage
                    src={prod.images[0] || heroImageUrl}
                    alt={prod.name}
                    className="w-full h-full object-cover"
                    fallbackTitle={prod.name}
                  />
                </div>
                <div className={`flex-1 flex flex-col justify-between min-w-0 ${mode === 'card' ? 'pt-1.5 gap-0.5' : 'p-4 gap-2'}`}>
                  <div className="space-y-1">
                    {mode === 'full' && prod.category && (
                      <p style={{ color: btnColor }} className="text-[10.5px] font-bold opacity-90">
                        {isAr ? localizeCategoryToArabic(prod.category) : prod.category}
                      </p>
                    )}
                    <h3 className={`font-bold leading-snug ${mode === 'card' ? 'text-[8.5px] truncate' : 'text-sm line-clamp-2'}`}>
                      {prod.name}
                    </h3>
                    {mode === 'full' && prod.description && (
                      <p className="text-xs opacity-70 line-clamp-2 leading-relaxed">{prod.description}</p>
                    )}
                  </div>

                  <div className={`flex items-center justify-between gap-2 ${mode === 'full' ? 'pt-2 border-t' : ''}`} style={{ borderColor: borderCol }}>
                    {!isWebsite ? (
                      <span style={{ color: btnColor }} className={`font-extrabold tabular-nums ${mode === 'card' ? 'text-[7.5px]' : 'text-sm'}`}>
                        {formatCurrencyPriceLocalized(prod.price, prod.currency, isAr)}
                      </span>
                    ) : (
                      <span className={`opacity-60 ${mode === 'card' ? 'text-[6.5px]' : 'text-[11px]'}`}>
                        {isAr ? 'متاح حسب الطلب' : 'Available now'}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setInquiryService(prod.name);
                        scrollToSection('contact');
                      }}
                      style={{ color: btnColor }}
                      className={`inline-flex items-center gap-0.5 font-bold cursor-pointer hover:underline ${
                        mode === 'card' ? 'text-[7px]' : 'text-xs'
                      }`}
                    >
                      {t.learnMore}
                      <ActionArrow className={mode === 'card' ? 'w-2 h-2' : 'w-3.5 h-3.5'} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    );
  };

  // How We Work / Why Choose Us (3 steps)
  const renderProcessStrip = (darkBg?: boolean) => {
    const borderCol = darkBg ? 'rgba(255,255,255,0.12)' : subtleBorder;
    const stepBg = darkBg ? 'rgba(255,255,255,0.045)' : cardBg;
    const numColor = darkBg ? atelierBandAccent : accentTextColor;

    return (
      <section
        style={{ borderColor: borderCol }}
        className={`shrink-0 border-t ${mode === 'card' ? 'px-3.5 py-3' : 'px-6 lg:px-8 py-12 max-w-6xl mx-auto w-full'}`}
      >
        <div className={mode === 'card' ? 'mb-2 text-center' : 'mb-7 text-center'}>
          <h2
            style={{ fontFamily: headingFontFamily }}
            className={`font-extrabold ${mode === 'card' ? 'text-[10.5px]' : 'text-2xl'}`}
          >
            {t.processTitle}
          </h2>
          {mode === 'full' && <p className="text-xs opacity-70 mt-1">{t.processSub}</p>}
        </div>
        <div className={`grid ${isCompact && mode === 'full' ? 'grid-cols-1 gap-3' : 'grid-cols-3 gap-2.5 lg:gap-5'}`}>
          {processSteps.map((st) => (
            <div
              key={st.num}
              style={{ backgroundColor: stepBg, borderColor: borderCol }}
              className={`border rounded-xl ${mode === 'card' ? 'p-2 space-y-0.5' : 'p-5 space-y-2'}`}
            >
              <span
                style={{ color: numColor, fontFamily: headingFontFamily }}
                className={`font-extrabold block ${mode === 'card' ? 'text-[9px]' : 'text-xl'}`}
              >
                {st.num}
              </span>
              <h3 className={`font-bold leading-snug ${mode === 'card' ? 'text-[7.5px]' : 'text-sm'}`}>
                {st.title}
              </h3>
              {mode === 'full' && (
                <p className="text-xs opacity-75 leading-relaxed">{st.desc}</p>
              )}
            </div>
          ))}
        </div>
      </section>
    );
  };

  // Social / Portfolio Gallery Strip
  const renderSocialGalleryStrip = (opts?: { edgeToEdge?: boolean; darkMode?: boolean }) => {
    if (showcaseGallery.length === 0) return null;
    const edgeToEdge = Boolean(opts?.edgeToEdge);
    const dark = Boolean(opts?.darkMode || isDarkSurface);
    const borderCol = dark ? 'rgba(255,255,255,0.12)' : subtleBorder;

    return (
      <section
        data-sec={edgeToEdge ? undefined : 'gallery'}
        style={{ borderColor: borderCol }}
        className={`shrink-0 ${
          edgeToEdge
            ? ''
            : mode === 'card'
              ? 'border-t px-3.5 py-3 scroll-mt-10'
              : 'border-t px-6 lg:px-8 py-12 max-w-6xl mx-auto w-full scroll-mt-20'
        }`}
      >
        {!edgeToEdge && (
          <div className={`flex ${mode === 'card' ? 'items-center justify-between mb-2' : 'flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6'}`}>
            <div>
              <h2
                style={{ fontFamily: headingFontFamily }}
                className={`font-extrabold flex items-center gap-1.5 ${mode === 'card' ? 'text-[10px]' : 'text-2xl'}`}
              >
                <Instagram className={mode === 'card' ? 'w-3 h-3 opacity-75' : 'w-5 h-5 opacity-75'} />
                {t.galleryTitle}
              </h2>
              {mode === 'full' && <p className="text-xs opacity-70 mt-1">{t.gallerySub}</p>}
            </div>
            {safeSocialUrl ? (
              <a
                href={safeSocialUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ borderColor: borderCol, color: dark ? atelierBandAccent : accentTextColor }}
                className={`inline-flex items-center gap-1 font-bold shrink-0 ${
                  mode === 'card' ? 'text-[7px]' : 'px-4 py-2 rounded-xl border text-xs'
                }`}
              >
                {platformMeta.followCta}
                <ExternalLink className={mode === 'card' ? 'w-2 h-2' : 'w-3.5 h-3.5'} />
              </a>
            ) : (
              <span className={`opacity-60 ${mode === 'card' ? 'text-[7px]' : 'text-xs'}`}>
                {galleryPhotos.length} {t.photoWord(galleryPhotos.length)}
              </span>
            )}
          </div>
        )}
        <div
          className={`grid ${
            edgeToEdge
              ? stripPhotos.length <= 2
                ? 'grid-cols-2'
                : stripPhotos.length === 3
                  ? 'grid-cols-3'
                  : 'grid-cols-4'
              : mode === 'card'
                ? 'grid-cols-4 gap-1.5'
                : viewport === 'mobile'
                  ? 'grid-cols-2 gap-3'
                  : 'grid-cols-3 gap-4'
          } ${edgeToEdge ? 'gap-0.5' : ''}`}
        >
          {(edgeToEdge ? stripPhotos : showcaseGallery).map((imgUrl, idx) => (
            <div
              key={`${imgUrl}-${idx}`}
              style={{ borderColor: borderCol }}
              className={`overflow-hidden bg-black/10 ${
                edgeToEdge
                  ? mode === 'card'
                    ? 'h-[70px]'
                    : 'aspect-[4/3]'
                  : mode === 'card'
                    ? 'h-[50px] rounded border'
                    : 'aspect-square rounded-xl border'
              }`}
            >
              <SafeImage
                src={imgUrl}
                alt={`${project.analysis.brandName} gallery ${idx + 1}`}
                className="w-full h-full object-cover"
                fallbackTitle={project.analysis.brandName}
              />
            </div>
          ))}
        </div>
      </section>
    );
  };

  // Optional dynamic sections (testimonials, pricing, hours) toggled via quick edits
  const renderOptionalSections = (darkBg?: boolean) => {
    if (!direction.showTestimonials && !direction.showPricing && !direction.showHours) {
      return null;
    }
    const secBorder = darkBg ? 'rgba(255,255,255,0.12)' : subtleBorder;
    const secCardBg = darkBg ? 'rgba(255,255,255,0.06)' : cardBg;
    const accentColor = darkBg ? atelierBandAccent : accentTextColor;

    return (
      <section
        data-sec="optional-edits"
        style={{ borderColor: secBorder }}
        className={`shrink-0 border-t ${mode === 'card' ? 'px-3.5 py-2.5 space-y-2' : 'px-6 lg:px-8 py-12 max-w-6xl mx-auto w-full space-y-8'}`}
      >
        {direction.showTestimonials && (
          <div className={mode === 'card' ? 'space-y-1.5' : 'space-y-4'}>
            <div className="flex items-center justify-between gap-2">
              <p style={{ fontFamily: headingFontFamily }} className={`font-extrabold ${mode === 'card' ? 'text-[10px]' : 'text-2xl'}`}>
                {isAr ? 'آراء العملاء' : 'Client Testimonials'}
              </p>
              <span className={`inline-flex items-center gap-0.5 text-amber-500 ${mode === 'card' ? 'text-[8px]' : 'text-xs font-bold'}`}>
                <Star className={mode === 'card' ? 'w-2.5 h-2.5 fill-current' : 'w-4 h-4 fill-current'} />
                4.9 / 5
              </span>
            </div>
            <div className={`grid ${mode === 'card' ? 'grid-cols-2 gap-1.5' : viewport === 'mobile' ? 'grid-cols-1 gap-3' : 'grid-cols-3 gap-4'}`}>
              {(isAr
                ? isWebsite
                  ? [
                      { name: 'مريم طارق', role: 'مديرة تسويق', text: 'التزام ممتاز في المواعيد ونتائج واضحة من أول شهر.' },
                      { name: 'كريم عادل', role: 'مؤسس شركة', text: 'تواصل سريع وشغل احترافي فرق جداً في صورة البراند.' },
                      { name: 'ندى حسن', role: 'صاحبة بيزنس', text: 'بصراحة أفضل فريق اشتغلت معاه في مصر.' },
                    ]
                  : [
                      { name: 'سارة محمد', role: 'القاهرة', text: 'الخامة تحفة والتغليف شيك جداً، والأوردر وصل تاني يوم.' },
                      { name: 'أحمد سمير', role: 'إسكندرية', text: 'تجربة شراء سهلة والخدمة على واتساب سريعة ومحترمة.' },
                      { name: 'ياسمين علي', role: 'الجيزة', text: 'نفس الصور بالظبط ومش آخر مرة أطلب منهم.' },
                    ]
                : [
                    { name: 'Mariam T.', role: 'Cairo', text: 'Fast response, great quality, and very professional team.' },
                    { name: 'Karim A.', role: 'Alexandria', text: 'Smooth experience from first message to final delivery.' },
                    { name: 'Nour H.', role: 'Giza', text: 'Highly recommended — exceeded every expectation.' },
                  ]
              )
                .slice(0, mode === 'card' ? 2 : 3)
                .map((item) => (
                  <div
                    key={item.name}
                    style={{ backgroundColor: secCardBg, borderColor: secBorder }}
                    className={`border rounded-xl ${mode === 'card' ? 'p-1.5' : 'p-5 space-y-2'}`}
                  >
                    <p className={`opacity-80 leading-relaxed ${mode === 'card' ? 'text-[7px] line-clamp-2' : 'text-xs'}`}>
                      “{item.text}”
                    </p>
                    <p className={`font-bold ${mode === 'card' ? 'text-[6.5px] mt-1' : 'text-xs'}`}>
                      {item.name} <span className="opacity-55 font-normal">· {item.role}</span>
                    </p>
                  </div>
                ))}
            </div>
          </div>
        )}

        {direction.showPricing && (
          <div className={mode === 'card' ? 'space-y-1.5' : 'space-y-4'}>
            <p style={{ fontFamily: headingFontFamily }} className={`font-extrabold ${mode === 'card' ? 'text-[10px]' : 'text-2xl'}`}>
              {isAr ? (isWebsite ? 'باقات الخدمات المقترحة' : 'الباقات والعروض') : 'Packages & Pricing'}
            </p>
            <div className={`grid ${mode === 'card' ? 'grid-cols-2 gap-1.5' : viewport === 'mobile' ? 'grid-cols-1 gap-3' : 'grid-cols-3 gap-4'}`}>
              {(isAr
                ? isWebsite
                  ? [
                      { title: 'باقة البداية', price: 'حسب الاتفاق', note: 'استشارة + خطة عملية واضحة.' },
                      { title: 'باقة النمو', price: 'الأكثر طلباً', note: 'تنفيذ متكامل ومتابعة شهرية.' },
                      { title: 'باقة مخصصة', price: 'عرض سعر', note: 'مصممة على مقاس أهداف شركتك.' },
                    ]
                  : [
                      { title: 'قطعة واحدة', price: 'سعر الكتالوج', note: 'شحن سريع لجميع المحافظات.' },
                      { title: 'عرض الباندل', price: 'خصم 15%', note: 'قطعتين أو أكتر مع شحن مخفّض.' },
                      { title: 'طلبات الجملة', price: 'عرض خاص', note: 'تواصل معنا على واتساب مباشرة.' },
                    ]
                : [
                    { title: 'Starter', price: 'Popular', note: 'Clear scope and fast turnaround.' },
                    { title: 'Growth', price: 'Best Value', note: 'Full setup & ongoing support.' },
                    { title: 'Custom', price: 'Quote', note: 'Tailored to your exact goals.' },
                  ]
              )
                .slice(0, mode === 'card' ? 2 : 3)
                .map((tier, idx) => (
                  <div
                    key={tier.title}
                    style={{
                      backgroundColor: secCardBg,
                      borderColor: idx === 1 ? accentColor : secBorder,
                    }}
                    className={`border rounded-xl ${mode === 'card' ? 'p-1.5' : 'p-5 space-y-2'}`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <p className={`font-bold ${mode === 'card' ? 'text-[8px]' : 'text-sm'}`}>{tier.title}</p>
                      <span style={{ color: accentColor }} className={`font-bold ${mode === 'card' ? 'text-[7px]' : 'text-xs'}`}>
                        {tier.price}
                      </span>
                    </div>
                    <p className={`opacity-75 flex items-center gap-1 ${mode === 'card' ? 'text-[6.5px] mt-0.5 truncate' : 'text-xs'}`}>
                      <Check className={mode === 'card' ? 'w-2 h-2 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
                      {tier.note}
                    </p>
                  </div>
                ))}
            </div>
          </div>
        )}

        {direction.showHours && (
          <div
            style={{ backgroundColor: secCardBg, borderColor: secBorder }}
            className={`border rounded-xl flex items-center justify-between gap-2 ${
              mode === 'card' ? 'px-2 py-1.5 text-[7px]' : 'px-5 py-4 text-xs'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 font-bold">
              <Clock className={mode === 'card' ? 'w-2.5 h-2.5' : 'w-4 h-4'} style={{ color: accentColor }} />
              {isAr ? 'مواعيد العمل:' : 'Opening Hours:'}
            </span>
            <span className="opacity-75">
              {isAr ? 'يومياً من 10 ص لـ 10 م · رد فوري على واتساب' : 'Daily 10:00 AM – 10:00 PM · Fast WhatsApp reply'}
            </span>
          </div>
        )}
      </section>
    );
  };

  // Interactive FAQ Accordion
  const renderFaqSection = (darkBg?: boolean) => {
    const borderCol = darkBg ? 'rgba(255,255,255,0.12)' : subtleBorder;
    const itemBg = darkBg ? 'rgba(255,255,255,0.045)' : cardBg;
    const itemsToShow = mode === 'card' ? faqItems.slice(0, 2) : faqItems;

    return (
      <section
        data-sec="faq"
        style={{
          borderColor: borderCol,
          backgroundColor: darkBg ? 'rgba(255,255,255,0.02)' : softSectionBg,
        }}
        className={`shrink-0 border-t ${mode === 'card' ? 'px-3.5 py-3 scroll-mt-10' : 'px-6 lg:px-8 py-12 scroll-mt-20'}`}
      >
        <div className="max-w-4xl mx-auto">
          <div className={mode === 'card' ? 'mb-2 text-center' : 'mb-7 text-center'}>
            <h2
              style={{ fontFamily: headingFontFamily }}
              className={`font-extrabold ${mode === 'card' ? 'text-[10.5px]' : 'text-2xl'}`}
            >
              {t.faqTitle}
            </h2>
            {mode === 'full' && <p className="text-xs opacity-70 mt-1">{t.faqSub}</p>}
          </div>
          <div className={mode === 'card' ? 'space-y-1.5' : 'space-y-3'}>
            {itemsToShow.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div
                  key={item.id || idx}
                  style={{ backgroundColor: itemBg, borderColor: borderCol }}
                  className="border rounded-xl overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                    className={`w-full flex items-center justify-between gap-2 text-start font-bold cursor-pointer ${
                      mode === 'card' ? 'px-2.5 py-1.5 text-[8px]' : 'px-5 py-4 text-sm'
                    }`}
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''} ${
                        mode === 'card' ? 'w-2.5 h-2.5 opacity-60' : 'w-4 h-4 opacity-60'
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p
                      className={`opacity-80 leading-relaxed ${
                        mode === 'card' ? 'px-2.5 pb-1.5 text-[7.5px]' : 'px-5 pb-4 text-xs'
                      }`}
                    >
                      {item.answer}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    );
  };

  // Full Contact Us & Social Media Hub + Interactive Inquiry Form
  const renderContactAndSocialSection = (darkBg?: boolean) => {
    const borderCol = darkBg ? 'rgba(255,255,255,0.14)' : subtleBorder;
    const cardSurface = darkBg ? 'rgba(255,255,255,0.055)' : cardBg;
    const inputBg = darkBg ? 'rgba(0,0,0,0.28)' : '#FFFFFF';
    const accentCol = darkBg ? atelierBandAccent : accentTextColor;

    return (
      <section
        data-sec="contact"
        style={{ borderColor: borderCol }}
        className={`shrink-0 border-t ${mode === 'card' ? 'px-3.5 py-3.5 scroll-mt-10' : 'px-6 lg:px-8 py-14 max-w-6xl mx-auto w-full scroll-mt-20'}`}
      >
        <div className={`grid ${isCompact ? 'grid-cols-1 gap-3' : 'grid-cols-12 gap-8 items-start'}`}>
          {/* Direct Channels & Social Media Hub */}
          <div className={isCompact ? 'space-y-2' : 'col-span-5 space-y-5'}>
            <div className={mode === 'card' ? 'space-y-1' : 'space-y-2'}>
              <p
                style={{ color: accentCol }}
                className={`font-bold ${isAr ? '' : 'uppercase tracking-[0.14em]'} ${
                  mode === 'card' ? 'text-[7px]' : 'text-xs'
                }`}
              >
                {t.contactKicker}
              </p>
              <h2
                style={{ fontFamily: headingFontFamily }}
                className={`font-extrabold leading-tight ${mode === 'card' ? 'text-[12px]' : 'text-3xl'}`}
              >
                {t.contactTitle}
              </h2>
              <p className={`opacity-75 leading-relaxed ${mode === 'card' ? 'text-[7.5px]' : 'text-xs'}`}>
                {t.contactSub}
              </p>
            </div>

            <div className={`grid ${mode === 'card' ? 'grid-cols-2 gap-1.5' : 'grid-cols-1 gap-2.5'}`}>
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ backgroundColor: '#16A34A', color: '#FFFFFF' }}
                  className={`flex items-center gap-2 font-bold rounded-xl transition-opacity hover:opacity-90 ${
                    mode === 'card' ? 'px-2 py-1.5 text-[7.5px]' : 'px-4 py-3 text-xs'
                  }`}
                >
                  <MessageCircle className={mode === 'card' ? 'w-3 h-3 shrink-0' : 'w-4 h-4 shrink-0'} />
                  <span className="truncate">
                    {isAr ? 'راسلنا على واتساب' : 'Chat on WhatsApp'}
                  </span>
                </a>
              )}

              {contactPhone && (
                <a
                  href={`tel:${contactPhone.replace(/[^\d+]/g, '')}`}
                  style={{ backgroundColor: cardSurface, borderColor: borderCol }}
                  className={`flex items-center gap-2 border rounded-xl hover:opacity-90 ${
                    mode === 'card' ? 'px-2 py-1.5 text-[7px]' : 'px-4 py-3 text-xs'
                  }`}
                >
                  <Phone className={mode === 'card' ? 'w-2.5 h-2.5 shrink-0' : 'w-4 h-4 shrink-0'} style={{ color: accentCol }} />
                  <span dir="ltr" className="truncate font-semibold">{contactPhone}</span>
                </a>
              )}

              {contactEmail && (
                <a
                  href={`mailto:${contactEmail}`}
                  style={{ backgroundColor: cardSurface, borderColor: borderCol }}
                  className={`flex items-center gap-2 border rounded-xl hover:opacity-90 ${
                    mode === 'card' ? 'px-2 py-1.5 text-[7px]' : 'px-4 py-3 text-xs'
                  }`}
                >
                  <Mail className={mode === 'card' ? 'w-2.5 h-2.5 shrink-0' : 'w-4 h-4 shrink-0'} style={{ color: accentCol }} />
                  <span dir="ltr" className="truncate font-semibold">{contactEmail}</span>
                </a>
              )}

              {displayLocation && (
                <div
                  style={{ backgroundColor: cardSurface, borderColor: borderCol }}
                  className={`flex items-center gap-2 border rounded-xl ${
                    mode === 'card' ? 'px-2 py-1.5 text-[7px]' : 'px-4 py-3 text-xs'
                  }`}
                >
                  <MapPin className={mode === 'card' ? 'w-2.5 h-2.5 shrink-0' : 'w-4 h-4 shrink-0'} style={{ color: accentCol }} />
                  <span className="truncate opacity-90">{displayLocation}</span>
                </div>
              )}
            </div>

            {/* Social Media Hub */}
            <div className={mode === 'card' ? 'pt-0.5 space-y-1' : 'pt-1 space-y-2.5'}>
              <p className={`font-bold opacity-75 ${mode === 'card' ? 'text-[7px]' : 'text-xs'}`}>
                {t.socialHubTitle}
              </p>
              <div className="flex flex-wrap gap-2">
                {safeSocialUrl && (
                  <a
                    href={safeSocialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ backgroundColor: cardSurface, borderColor: borderCol }}
                    className={`inline-flex items-center gap-1.5 border rounded-xl font-bold hover:opacity-90 ${
                      mode === 'card' ? 'px-2 py-1 text-[7px]' : 'px-3.5 py-2 text-xs'
                    }`}
                  >
                    <Instagram className={mode === 'card' ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5'} style={{ color: accentCol }} />
                    <span>{platformMeta.label}</span>
                    {socialHandle && (
                      <span dir="ltr" className="opacity-65 font-medium">{socialHandle}</span>
                    )}
                  </a>
                )}
                {!safeSocialUrl && socialHandle && (
                  <span
                    style={{ backgroundColor: cardSurface, borderColor: borderCol }}
                    className={`inline-flex items-center gap-1.5 border rounded-xl font-bold ${
                      mode === 'card' ? 'px-2 py-1 text-[7px]' : 'px-3.5 py-2 text-xs'
                    }`}
                  >
                    <Instagram className={mode === 'card' ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5'} style={{ color: accentCol }} />
                    <span dir="ltr">{socialHandle}</span>
                  </span>
                )}
                {whatsappHref && (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ backgroundColor: cardSurface, borderColor: borderCol }}
                    className={`inline-flex items-center gap-1.5 border rounded-xl font-bold hover:opacity-90 ${
                      mode === 'card' ? 'px-2 py-1 text-[7px]' : 'px-3.5 py-2 text-xs'
                    }`}
                  >
                    <MessageCircle className={mode === 'card' ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5'} style={{ color: '#16A34A' }} />
                    {t.whatsapp}
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => scrollToSection('hero')}
                  style={{ backgroundColor: cardSurface, borderColor: borderCol }}
                  className={`inline-flex items-center gap-1.5 border rounded-xl font-bold hover:opacity-90 cursor-pointer ${
                    mode === 'card' ? 'px-2 py-1 text-[7px]' : 'px-3.5 py-2 text-xs'
                  }`}
                >
                  <Globe className={mode === 'card' ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5'} style={{ color: accentCol }} />
                  {isAr ? 'الموقع الرسمي' : 'Official Site'}
                </button>
              </div>
            </div>
          </div>

          {/* Interactive Inquiry Form */}
          <div
            style={{ backgroundColor: cardSurface, borderColor: borderCol }}
            className={`${isCompact ? 'p-2.5 rounded-xl' : 'col-span-7 p-6 lg:p-7 rounded-2xl'} border shadow-xs`}
          >
            {inquirySubmitted ? (
              <div className="py-6 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
                <p style={{ fontFamily: headingFontFamily }} className="text-base font-extrabold">
                  {t.formDoneTitle}
                </p>
                <p className="text-xs opacity-75 max-w-md mx-auto leading-relaxed">
                  {t.formDoneNote}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setInquirySubmitted(false);
                    setInquiryMessage('');
                  }}
                  style={darkBg ? { backgroundColor: atelierBandAccent, color: '#14171F' } : primaryBtnStyle}
                  className="px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  {t.sendAnother}
                </button>
              </div>
            ) : (
              <form onSubmit={handleInquirySubmit} className={mode === 'card' ? 'space-y-1.5' : 'space-y-3.5'}>
                <div className={`grid ${mode === 'card' ? 'grid-cols-2 gap-1.5' : 'grid-cols-1 sm:grid-cols-2 gap-3'}`}>
                  <div>
                    <label className={`block font-semibold opacity-75 mb-1 ${mode === 'card' ? 'text-[7px]' : 'text-xs'}`}>
                      {t.formName}
                    </label>
                    <input
                      type="text"
                      required
                      value={inquiryName}
                      onChange={(e) => setInquiryName(e.target.value)}
                      placeholder={t.formNamePh}
                      style={{ backgroundColor: inputBg, borderColor: borderCol }}
                      className={`w-full border rounded-lg focus:outline-none ${
                        mode === 'card' ? 'px-2 py-1 text-[7.5px]' : 'px-3 py-2 text-xs'
                      }`}
                    />
                  </div>
                  <div>
                    <label className={`block font-semibold opacity-75 mb-1 ${mode === 'card' ? 'text-[7px]' : 'text-xs'}`}>
                      {t.formPhone}
                    </label>
                    <input
                      type="tel"
                      dir="ltr"
                      required
                      value={inquiryPhone}
                      onChange={(e) => setInquiryPhone(e.target.value)}
                      placeholder={contactPhone || '+20 100 000 0000'}
                      style={{ backgroundColor: inputBg, borderColor: borderCol }}
                      className={`w-full border rounded-lg focus:outline-none ${isAr ? 'text-right' : ''} ${
                        mode === 'card' ? 'px-2 py-1 text-[7.5px]' : 'px-3 py-2 text-xs'
                      }`}
                    />
                  </div>
                </div>

                <div>
                  <label className={`block font-semibold opacity-75 mb-1 ${mode === 'card' ? 'text-[7px]' : 'text-xs'}`}>
                    {t.formService}
                  </label>
                  <select
                    value={inquiryService || resolved.items[0]?.name || ''}
                    onChange={(e) => setInquiryService(e.target.value)}
                    style={{ backgroundColor: inputBg, borderColor: borderCol }}
                    className={`w-full border rounded-lg focus:outline-none ${
                      mode === 'card' ? 'px-2 py-1 text-[7.5px]' : 'px-3 py-2 text-xs'
                    }`}
                  >
                    {resolved.items.map((it) => (
                      <option key={it.id} value={it.name}>
                        {it.name}
                      </option>
                    ))}
                    {resolved.items.length === 0 && (
                      <option value={displayCategory || project.analysis.brandName}>
                        {displayCategory || project.analysis.brandName}
                      </option>
                    )}
                  </select>
                </div>

                {mode === 'full' && (
                  <div>
                    <label className="block text-xs font-semibold opacity-75 mb-1">{t.formMsg}</label>
                    <textarea
                      rows={3}
                      value={inquiryMessage}
                      onChange={(e) => setInquiryMessage(e.target.value)}
                      placeholder={t.formMsgPh}
                      style={{ backgroundColor: inputBg, borderColor: borderCol }}
                      className="w-full px-3 py-2 text-xs border rounded-lg focus:outline-none resize-none"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  style={darkBg ? { backgroundColor: atelierBandAccent, color: '#14171F' } : primaryBtnStyle}
                  className={`w-full rounded-xl font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-opacity hover:opacity-90 ${
                    mode === 'card' ? 'py-1.5 text-[8px]' : 'py-3 text-xs'
                  }`}
                >
                  <Send className={mode === 'card' ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5'} />
                  {t.formSubmit}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    );
  };

  // Rich Multi-Column Website Footer
  const renderBrandFooter = (darkBg?: boolean) => {
    const fBg = darkBg ? '#070A0F' : isDarkSurface ? '#090C12' : '#0B1120';
    const fText = '#F8FAFC';
    const fBorder = 'rgba(255,255,255,0.12)';
    const footerBio = (project.analysis.description || aboutStoryText || '').slice(0, 120);

    return (
      <footer
        style={{ backgroundColor: fBg, color: fText, borderColor: fBorder }}
        className={`shrink-0 border-t ${mode === 'card' ? 'px-3.5 py-3.5' : 'px-6 lg:px-8 pt-12 pb-6 rounded-b-xl'}`}
      >
        <div
          className={`max-w-6xl mx-auto grid ${
            mode === 'card'
              ? 'grid-cols-2 gap-3'
              : viewport === 'mobile'
                ? 'grid-cols-1 gap-7'
                : 'grid-cols-12 gap-8'
          }`}
        >
          {/* Brand column */}
          <div className={mode === 'card' ? 'col-span-2 space-y-1' : 'col-span-4 space-y-3'}>
            {renderLogo({ inverse: true, size: mode === 'card' ? 'sm' : 'md' })}
            <p className={`opacity-70 leading-relaxed ${mode === 'card' ? 'text-[7px] line-clamp-2' : 'text-xs'}`}>
              {footerBio}
            </p>
            <div className="flex items-center gap-2 pt-1">
              {safeSocialUrl && (
                <a
                  href={safeSocialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={platformMeta.label}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
                >
                  <Instagram className={mode === 'card' ? 'w-2.5 h-2.5' : 'w-4 h-4'} />
                </a>
              )}
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t.whatsapp}
                  className="p-1.5 rounded-lg bg-emerald-600/80 hover:bg-emerald-600 transition-colors"
                >
                  <MessageCircle className={mode === 'card' ? 'w-2.5 h-2.5' : 'w-4 h-4'} />
                </a>
              )}
              {contactEmail && (
                <a
                  href={`mailto:${contactEmail}`}
                  aria-label="Email"
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
                >
                  <Mail className={mode === 'card' ? 'w-2.5 h-2.5' : 'w-4 h-4'} />
                </a>
              )}
            </div>
          </div>

          {/* Quick links column */}
          <div className={mode === 'card' ? 'space-y-1' : 'col-span-2 space-y-2.5'}>
            <p className={`font-bold ${mode === 'card' ? 'text-[8px]' : 'text-xs'}`}>{t.footerQuick}</p>
            <ul className={`space-y-1 opacity-75 ${mode === 'card' ? 'text-[7px]' : 'text-xs space-y-2'}`}>
              {navItems.slice(0, mode === 'card' ? 4 : 6).map((nav) => (
                <li key={nav.key}>
                  <button
                    type="button"
                    onClick={() => scrollToSection(nav.key)}
                    className="hover:opacity-100 hover:underline cursor-pointer"
                  >
                    {nav.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Categories / Services column */}
          {mode === 'full' && (
            <div className="col-span-3 space-y-2.5">
              <p className="text-xs font-bold">{t.footerCats}</p>
              <ul className="space-y-2 text-xs opacity-75">
                {(displayCategories.length > 0 ? displayCategories : resolved.items.slice(0, 4).map((i) => i.name)).map((label) => (
                  <li key={label}>
                    <button
                      type="button"
                      onClick={() => scrollToSection('services')}
                      className="hover:opacity-100 hover:underline text-start cursor-pointer line-clamp-1"
                    >
                      {label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Contact column */}
          <div className={mode === 'card' ? 'space-y-1' : 'col-span-3 space-y-2.5'}>
            <p className={`font-bold ${mode === 'card' ? 'text-[8px]' : 'text-xs'}`}>{t.footerContact}</p>
            <div className={`space-y-1.5 opacity-75 ${mode === 'card' ? 'text-[7px]' : 'text-xs'}`}>
              {displayLocation && (
                <p className="flex items-center gap-1.5">
                  <MapPin className={mode === 'card' ? 'w-2 h-2 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
                  <span className="truncate">{displayLocation}</span>
                </p>
              )}
              {contactPhone && (
                <p className="flex items-center gap-1.5" dir="ltr">
                  <Phone className={mode === 'card' ? 'w-2 h-2 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
                  <span className="truncate">{contactPhone}</span>
                </p>
              )}
              {contactEmail && (
                <p className="flex items-center gap-1.5" dir="ltr">
                  <Mail className={mode === 'card' ? 'w-2 h-2 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
                  <span className="truncate">{contactEmail}</span>
                </p>
              )}
              {socialHandle && (
                <p className="flex items-center gap-1.5" dir="ltr">
                  <Instagram className={mode === 'card' ? 'w-2 h-2 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
                  <span className="truncate">{socialHandle}</span>
                </p>
              )}
            </div>
            {!isWebsite && mode === 'full' && (
              <p className="text-[10.5px] opacity-60 pt-2 border-t border-white/10">
                {t.trustPayments}
              </p>
            )}
          </div>
        </div>

        <div
          style={{ borderColor: fBorder }}
          className={`max-w-6xl mx-auto border-t opacity-55 flex flex-wrap items-center justify-between gap-2 ${
            mode === 'card' ? 'mt-2.5 pt-1.5 text-[6.5px]' : 'mt-8 pt-4 text-[11px]'
          }`}
        >
          <span>© {new Date().getFullYear()} {project.analysis.brandName}</span>
          <span>{isAr ? 'جميع الحقوق محفوظة' : 'All rights reserved'}</span>
        </div>
      </footer>
    );
  };

  return (
    <div
      ref={rootRef}
      dir={isAr ? 'rtl' : 'ltr'}
      style={{
        backgroundColor: colors.surface,
        color: colors.text,
        fontFamily: isAr ? '"IBM Plex Sans Arabic", ui-sans-serif, system-ui, sans-serif' : undefined,
      }}
      className={
        mode === 'card'
          ? 'w-full h-[500px] overflow-y-auto overflow-x-hidden flex flex-col text-[11px]'
          : 'w-full flex flex-col rounded-xl'
      }
    >
      {/* Top Announcement Bar */}
      {announcement && (
        <div
          style={{
            backgroundColor: variant === 'atelier' ? atelierBandBg : announcementBtnStyle.backgroundColor,
            color: variant === 'atelier' ? '#FFFFFF' : announcementBtnStyle.color,
          }}
          className={
            mode === 'card'
              ? 'shrink-0 px-3 py-1 text-[8px] leading-tight font-semibold text-center truncate'
              : 'shrink-0 px-4 py-2 text-xs font-semibold text-center rounded-t-xl'
          }
        >
          {announcement}
        </div>
      )}

      {/* Real Header with Logo + Interactive Menu */}
      {renderHeader()}

      {/* ========================= VARIANT 2: FLAGSHIP (D2 / D5) ========================= */}
      {variant === 'flagship' ? (
        <>
          <div data-sec="hero">
            {renderSocialGalleryStrip({ edgeToEdge: true, darkMode: true })}
            <div
              className={`shrink-0 ${
                isCompact
                  ? 'px-4 py-4 space-y-2 text-center'
                  : 'px-8 py-14 max-w-5xl mx-auto w-full text-center space-y-5'
              }`}
            >
              {displayCategory && (
                <p
                  style={{ color: atelierBandAccent }}
                  className={`font-semibold ${isAr ? '' : 'uppercase tracking-[0.14em]'} ${
                    mode === 'card' ? 'text-[7.5px]' : 'text-xs'
                  }`}
                >
                  {displayCategory}
                </p>
              )}
              <h1
                style={{ fontFamily: headingFontFamily }}
                className={`font-extrabold leading-[1.2] ${
                  mode === 'card' ? 'text-[16px] line-clamp-2' : viewport === 'mobile' ? 'text-2xl' : viewport === 'tablet' ? 'text-3xl' : 'text-4xl lg:text-5xl'
                }`}
              >
                {displayHeadline}
              </h1>
              <p className={mode === 'card' ? 'text-[8.5px] opacity-75 line-clamp-2 leading-relaxed' : 'text-sm opacity-80 leading-relaxed max-w-2xl mx-auto'}>
                {displaySubheadline}
              </p>
              <div className={`flex flex-wrap items-center justify-center ${mode === 'card' ? 'gap-1.5 pt-0.5' : 'gap-3 pt-2'}`}>
                <button
                  type="button"
                  onClick={() => scrollToSection(isWebsite ? 'contact' : 'services')}
                  style={primaryBtnStyle}
                  className={`font-bold rounded-full cursor-pointer ${
                    mode === 'card' ? 'px-3 py-1 text-[8px]' : 'px-6 py-3 text-xs'
                  }`}
                >
                  {ctaLabel}
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('contact')}
                  style={{ borderColor: subtleBorder }}
                  className={`border inline-flex items-center gap-1 rounded-full font-semibold cursor-pointer ${
                    mode === 'card' ? 'px-2.5 py-1 text-[8px]' : 'px-5 py-3 text-xs'
                  }`}
                >
                  <MessageCircle className={mode === 'card' ? 'w-2.5 h-2.5' : 'w-4 h-4'} />
                  {t.whatsapp}
                </button>
              </div>
            </div>
          </div>

          {renderTrustStrip(true)}
          {renderAboutSection(true)}
          {renderCatalogSection(true)}
          {renderProcessStrip(true)}
          {renderSocialGalleryStrip({ darkMode: true })}
          {renderOptionalSections(true)}
          {renderFaqSection(true)}
          {renderContactAndSocialSection(true)}
          {renderBrandFooter(true)}
        </>
      ) : variant === 'atelier' ? (
        /* ========================= VARIANT 3: ATELIER (D3 / D6) ========================= */
        <>
          <section
            data-sec="hero"
            style={{ backgroundColor: atelierBandBg, color: '#FFFFFF' }}
            className={`shrink-0 ${
              isCompact ? 'px-4 py-4 space-y-3' : 'px-8 py-16'
            }`}
          >
            <div className={isCompact ? 'space-y-3' : 'max-w-6xl mx-auto grid grid-cols-12 gap-10 items-center'}>
              <div className={isCompact ? 'space-y-1.5 text-center' : 'col-span-6 space-y-4'}>
                <p
                  style={{ color: atelierBandAccent }}
                  className={`font-bold ${isAr ? '' : 'uppercase tracking-[0.16em]'} ${
                    mode === 'card' ? 'text-[7px]' : 'text-xs'
                  }`}
                >
                  {displayCategory}{displayLocation ? ` · ${displayLocation}` : ''}
                </p>
                <h1
                  style={{ fontFamily: headingFontFamily }}
                  className={`font-extrabold leading-[1.2] ${
                    mode === 'card' ? 'text-[16px] line-clamp-2' : viewport === 'mobile' ? 'text-2xl' : viewport === 'tablet' ? 'text-3xl' : 'text-4xl lg:text-5xl'
                  }`}
                >
                  {displayHeadline}
                </h1>
                <p className={mode === 'card' ? 'text-[8.5px] opacity-85 line-clamp-2 leading-relaxed' : 'text-sm opacity-85 leading-relaxed max-w-lg'}>
                  {displaySubheadline}
                </p>
                <div className={`flex flex-wrap items-center ${isCompact ? 'justify-center gap-1.5 pt-0.5' : 'gap-3 pt-2'}`}>
                  <button
                    type="button"
                    onClick={() => scrollToSection(isWebsite ? 'contact' : 'services')}
                    style={{ backgroundColor: atelierBandAccent, color: '#141A18' }}
                    className={`font-extrabold rounded-lg cursor-pointer ${
                      mode === 'card' ? 'px-3 py-1 text-[8px]' : 'px-6 py-3 text-xs'
                    }`}
                  >
                    {ctaLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('about')}
                    className={`border border-white/30 text-white rounded-lg font-semibold cursor-pointer ${
                      mode === 'card' ? 'px-2.5 py-1 text-[8px]' : 'px-5 py-3 text-xs'
                    }`}
                  >
                    {isAr ? 'اكتشف قصتنا' : 'Our Story'}
                  </button>
                </div>
              </div>

              <div className={isCompact ? '' : 'col-span-6'}>
                <div
                  className={`overflow-hidden border border-white/20 bg-white/10 ${
                    mode === 'card' ? 'aspect-[16/10] rounded-lg p-1' : 'aspect-[4/3] rounded-2xl p-2 shadow-xl'
                  }`}
                >
                  <SafeImage
                    src={heroImageUrl}
                    alt={project.analysis.brandName}
                    className="w-full h-full object-cover rounded-xl"
                    fallbackTitle={project.analysis.brandName}
                  />
                </div>
              </div>
            </div>
          </section>

          {renderTrustStrip(false)}
          {renderCatalogSection(false)}
          {renderAboutSection(false)}
          {renderProcessStrip(false)}
          {renderSocialGalleryStrip({ darkMode: false })}
          {renderOptionalSections(false)}
          {renderFaqSection(false)}
          {renderContactAndSocialSection(false)}
          {renderBrandFooter(false)}
        </>
      ) : (
        /* ========================= VARIANT 1: EDITORIAL (D1 / D4) ========================= */
        <>
          <section
            data-sec="hero"
            className={`shrink-0 ${
              isCompact ? 'px-4 py-4 space-y-3' : 'px-8 py-14 max-w-6xl mx-auto w-full'
            }`}
          >
            <div className={isCompact ? 'space-y-3' : 'grid grid-cols-12 gap-10 items-center'}>
              <div className={isCompact ? 'space-y-1.5' : 'col-span-6 space-y-5'}>
                <p
                  style={{ color: accentTextColor }}
                  className={`font-bold ${isAr ? '' : 'uppercase tracking-[0.14em]'} ${
                    mode === 'card' ? 'text-[7px]' : 'text-xs'
                  }`}
                >
                  {displayCategory}{displayLocation ? ` · ${displayLocation}` : ''}
                </p>
                <h1
                  style={{ fontFamily: headingFontFamily }}
                  className={`font-extrabold leading-[1.2] ${
                    mode === 'card' ? 'text-[16px] line-clamp-2' : viewport === 'mobile' ? 'text-2xl' : viewport === 'tablet' ? 'text-3xl' : 'text-4xl lg:text-5xl'
                  }`}
                >
                  {displayHeadline}
                </h1>
                <p className={mode === 'card' ? 'text-[8.5px] opacity-80 line-clamp-2 leading-relaxed' : 'text-sm opacity-80 leading-relaxed max-w-lg'}>
                  {displaySubheadline}
                </p>
                <div className={`flex flex-wrap items-center ${mode === 'card' ? 'gap-1.5 pt-0.5' : 'gap-3 pt-1'}`}>
                  <button
                    type="button"
                    onClick={() => scrollToSection(isWebsite ? 'contact' : 'services')}
                    style={primaryBtnStyle}
                    className={`font-bold rounded-xl cursor-pointer shadow-xs ${
                      mode === 'card' ? 'px-3 py-1 text-[8px]' : 'px-6 py-3 text-xs'
                    }`}
                  >
                    {ctaLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('contact')}
                    style={{ borderColor: subtleBorder }}
                    className={`border inline-flex items-center gap-1 rounded-xl font-semibold cursor-pointer ${
                      mode === 'card' ? 'px-2.5 py-1 text-[8px]' : 'px-5 py-3 text-xs'
                    }`}
                  >
                    <MessageCircle className={mode === 'card' ? 'w-2.5 h-2.5' : 'w-4 h-4'} />
                    {t.whatsapp}
                  </button>
                </div>
              </div>

              <div className={isCompact ? '' : 'col-span-6'}>
                <div
                  style={{ borderColor: subtleBorder }}
                  className={`overflow-hidden border bg-black/5 ${
                    mode === 'card' ? 'aspect-[16/10] rounded-xl' : 'aspect-[4/3] rounded-2xl shadow-md'
                  }`}
                >
                  <SafeImage
                    src={heroImageUrl}
                    alt={project.analysis.brandName}
                    className="w-full h-full object-cover"
                    fallbackTitle={project.analysis.brandName}
                  />
                </div>
              </div>
            </div>
          </section>

          {renderTrustStrip(false)}
          {renderAboutSection(false)}
          {renderCatalogSection(false)}
          {renderProcessStrip(false)}
          {renderSocialGalleryStrip({ darkMode: false })}
          {renderOptionalSections(false)}
          {renderFaqSection(false)}
          {renderContactAndSocialSection(false)}
          {renderBrandFooter(false)}
        </>
      )}
    </div>
  );
}
