import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Camera,
  Check,
  CheckCircle2,
  Globe,
  Info,
  Loader2,
  ScanLine,
  ShoppingBag,
  Upload,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  AppRoute,
  BrandAnalysis,
  CurrencyCode,
  Product,
  SiteType,
  SocialPlatform,
  StoreProject,
  TemplateId,
  VerticalMode,
} from '../types/store';
import { ASSET_IMAGES } from '../utils/seedData';
import {
  BUSINESS_CATEGORY_OPTIONS,
  TEMPLATE_META,
  detectSiteTypeFromProfile,
  extractContactDetailsFromText,
  recommendTemplateForCategory,
  validateSocialProfileUrl,
} from '../utils/storeLogic';
import {
  TEMPLATE_META_AR,
  isolateLtr,
  localizeCategoryToArabic,
  localizeCountryToArabic,
} from '../utils/arabicLocale';
import { getSectorFallbackBundle } from '../utils/sectorContent';
import { BrandLogo } from './BrandLogo';
import { SafeImage } from './SafeImage';

interface CreateStoreWizardProps {
  prefillUrl?: string;
  prefillPlatform?: SocialPlatform;
  prefillTemplate?: TemplateId;
  prefillSiteType?: SiteType;
  prefillVertical?: VerticalMode;
  prefillTemplateName?: string;
  prefillDirectionHint?: 'D1' | 'D2' | 'D3';
  lang?: AppLanguage;
  onToggleLang?: () => void;
  onNavigate: (route: AppRoute) => void;
  onProjectCreated: (project: StoreProject) => void;
}

const STEP_LABELS_EN = [
  'Social Profile',
  'Photos & OAuth',
  'Brand Details',
  'Locale & Currency',
  'Store Template',
  'Generate Store',
];

const STEP_LABELS_AR = [
  'لينك الصفحة',
  'الصور واللوجو',
  'بيانات البراند',
  'البلد واللغة',
  'شكل التصميم',
  'إنشاء الموقع',
];

const TEMPLATE_IMAGES: Record<TemplateId, string> = {
  fashion: ASSET_IMAGES.fashion,
  beauty: ASSET_IMAGES.beauty,
  accessories: ASSET_IMAGES.accessories,
  home: ASSET_IMAGES.home,
  retail: ASSET_IMAGES.retail,
};

interface WebsiteStyleChoice {
  id: string;
  code: string;
  name: string;
  nameAr: string;
  subtitle: string;
  subtitleAr: string;
  surface: string;
  primary: string;
  accent: string;
  text: string;
  headerBg: string;
  headerText: string;
  layout: 'split' | 'dark_strip' | 'warm_band' | 'clean_grid';
}

const WEBSITE_STYLE_CHOICES: WebsiteStyleChoice[] = [
  {
    id: 'dir-w1',
    code: 'D1',
    name: 'Agency Editorial',
    nameAr: 'التحرير المؤسسي',
    subtitle: 'Clean split hero, services showcase, and Instagram gallery strip.',
    subtitleAr: 'واجهة مقسومة شيك بتبرز خدماتك وشريط صور إنستجرام.',
    surface: '#F6F7FB',
    primary: '#0B1120',
    accent: '#4F46E5',
    text: '#0B1120',
    headerBg: '#0B1120',
    headerText: '#FFFFFF',
    layout: 'split',
  },
  {
    id: 'dir-w2',
    code: 'D2',
    name: 'Executive Noir',
    nameAr: 'الواجهة الداكنة الفخمة',
    subtitle: 'Deep dark showcase with 4-photo strip and consultation request form.',
    subtitleAr: 'تصميم غامق فخم مع شريط 4 صور وفورم طلب استشارة مدمج.',
    surface: '#0C0B12',
    primary: '#4F46E5',
    accent: '#93C5FD',
    text: '#F8FAFC',
    headerBg: '#09090F',
    headerText: '#FFFFFF',
    layout: 'dark_strip',
  },
  {
    id: 'dir-w3',
    code: 'D3',
    name: 'Consultancy Warm',
    nameAr: 'الاستشاري الدافي',
    subtitle: 'Warm cream canvas with deep emerald hero band and 2×2 services grid.',
    subtitleAr: 'خلفية كريمي هادية مع بانر أخضر غامق وشبكة خدمات منظمة.',
    surface: '#F6F2EA',
    primary: '#1E3A34',
    accent: '#9C7A54',
    text: '#1F1D1A',
    headerBg: '#FFFFFF',
    headerText: '#1F1D1A',
    layout: 'warm_band',
  },
  {
    id: 'dir-w4',
    code: 'D4',
    name: 'Architect Cobalt',
    nameAr: 'الأزرق المعماري',
    subtitle: 'Modern grid-driven company layout with bold cobalt inquiry CTAs.',
    subtitleAr: 'تصميم شبكي عصري مناسب للشركات مع أزرار تواصل واضحة.',
    surface: '#F8FAFC',
    primary: '#1E3A8A',
    accent: '#0EA5E9',
    text: '#0F172A',
    headerBg: '#FFFFFF',
    headerText: '#0F172A',
    layout: 'clean_grid',
  },
];

function recommendWebsiteDirectionForCategory(category: string): string {
  const lower = category.toLowerCase();
  if (/clinic|health|medical|consult|law|real estate|property|interior|hospitality/.test(lower)) {
    return 'dir-w3';
  }
  if (/coach|training|course|education|mentor/.test(lower)) {
    return 'dir-w2';
  }
  if (/tech|saas|b2b|software|engineering|architect/.test(lower)) {
    return 'dir-w4';
  }
  return 'dir-w1';
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export function CreateStoreWizard({
  prefillUrl = '',
  prefillPlatform = 'instagram',
  prefillTemplate,
  prefillSiteType,
  prefillVertical,
  prefillTemplateName,
  prefillDirectionHint,
  lang = 'ar',
  onToggleLang,
  onNavigate,
  onProjectCreated,
}: CreateStoreWizardProps) {
  const isAr = lang === 'ar';
  const stepLabels = isAr ? STEP_LABELS_AR : STEP_LABELS_EN;
  const initialTemplate: TemplateId = prefillTemplate || 'beauty';
  const [step, setStep] = useState(0);
  const [platform, setPlatform] = useState<SocialPlatform>(prefillPlatform);
  const [socialUrl, setSocialUrl] = useState(prefillUrl);
  const [profileHandle, setProfileHandle] = useState('');
  const [profileNotice, setProfileNotice] = useState('');
  const [profileError, setProfileError] = useState('');
  const [checkingProfile, setCheckingProfile] = useState(false);
  const [importedSources, setImportedSources] = useState<Array<{ url: string; title?: string }>>([]);
  const [importedProductHints, setImportedProductHints] = useState<string[]>([]);
  const [importedPosts, setImportedPosts] = useState<
    Array<{
      id: string;
      shortcode: string;
      imageUrl: string;
      caption: string;
      likes: number | null;
      isVideo: boolean;
      postUrl: string;
    }>
  >([]);
  const [importedStats, setImportedStats] = useState<{
    followersCount: number | null;
    postsCount: number | null;
    isVerified: boolean;
  } | null>(null);
  const [isEmptyProfile, setIsEmptyProfile] = useState(false);
  const [wasImported, setWasImported] = useState(false);
  const [importSourceLabel, setImportSourceLabel] = useState('');

  const [logoUrl, setLogoUrl] = useState<string | undefined>(undefined);
  const [uploadedPhotos, setUploadedPhotos] = useState<Array<{ name: string; dataUrl: string }>>([]);

  const [brandName, setBrandName] = useState('');
  const [businessCategory, setBusinessCategory] = useState(
    prefillTemplate ? TEMPLATE_META[prefillTemplate].name : ''
  );
  const [categoryAutoDetected, setCategoryAutoDetected] = useState(false);
  const [bioExtractNotice, setBioExtractNotice] = useState('');
  const [brandDescription, setBrandDescription] = useState('');
  const [country, setCountry] = useState('Egypt');
  const [language, setLanguage] = useState<AppLanguage>(lang);
  const [currency, setCurrency] = useState<CurrencyCode>('EGP');
  const [templateId, setTemplateId] = useState<TemplateId>(initialTemplate);
  const [selectedDirectionId, setSelectedDirectionId] = useState<string>(
    prefillDirectionHint ? `dir-${prefillDirectionHint.toLowerCase()}` : ''
  );
  const [siteType, setSiteType] = useState<SiteType>(prefillSiteType || 'ecommerce');
  const [siteTypeReason, setSiteTypeReason] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [contactEmail, setContactEmail] = useState('');

  const [generating, setGenerating] = useState(false);
  const [genStatus, setGenStatus] = useState('');
  const [genError, setGenError] = useState('');

  const [screenshotBusy, setScreenshotBusy] = useState(false);
  const [screenshotError, setScreenshotError] = useState('');
  const [screenshotSuccess, setScreenshotSuccess] = useState('');

  const logoInputRef = useRef<HTMLInputElement>(null);
  const photosInputRef = useRef<HTMLInputElement>(null);
  const screenshotInputRef = useRef<HTMLInputElement>(null);
  const autoCheckedRef = useRef(false);

  const handleAnalyzeScreenshot = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScreenshotError('');
    setScreenshotSuccess('');

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setScreenshotError(
        isAr
          ? 'ارفع صورة PNG أو JPG أو WebP لو سمحت.'
          : 'Please upload a PNG, JPG, or WebP screenshot.'
      );
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setScreenshotError(
        isAr
          ? 'حجم الصورة أكبر من 4 ميجابايت. اختار سكرين شوت أصغر.'
          : 'Screenshot is larger than 4 MB. Please pick a smaller image.'
      );
      return;
    }

    setScreenshotBusy(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('read_failed'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/ai/analyze-screenshot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageDataUrl: dataUrl, language: isAr ? 'ar' : 'en' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setScreenshotError(
          data.error ||
            (isAr
              ? 'ما قدرناش نقرا السكرين شوت دلوقتي. كمّل البيانات يدوياً.'
              : 'Could not read the screenshot right now. Please enter details manually.')
        );
        return;
      }

      const ex = data.extracted || {};
      if (ex.brandName) setBrandName(ex.brandName);
      if (ex.handle) {
        setProfileHandle(ex.handle);
        if (!socialUrl.trim()) {
          const base =
            ex.platform === 'tiktok'
              ? `https://www.tiktok.com/@${ex.handle}`
              : ex.platform === 'facebook'
                ? `https://www.facebook.com/${ex.handle}`
                : ex.platform === 'linktree'
                  ? `https://linktr.ee/${ex.handle}`
                  : `https://www.instagram.com/${ex.handle}`;
          setSocialUrl(base);
        }
      }
      if (
        ex.platform === 'instagram' ||
        ex.platform === 'facebook' ||
        ex.platform === 'tiktok' ||
        ex.platform === 'linktree'
      ) {
        setPlatform(ex.platform);
      }
      if (ex.businessCategory) {
        setBusinessCategory(ex.businessCategory);
        setCategoryAutoDetected(true);
      }
      if (ex.description) setBrandDescription(ex.description);
      if (ex.contactEmail) setContactEmail(ex.contactEmail);
      if (ex.whatsappNumber) setWhatsappNumber(ex.whatsappNumber);
      if (ex.siteType === 'business_website' || ex.siteType === 'ecommerce') {
        setSiteType(ex.siteType);
        setSiteTypeReason(
          isAr
            ? ex.siteType === 'business_website'
              ? 'اتحدد من السكرين شوت كصفحة خدمات / موقع تعريفي'
              : 'اتحدد من السكرين شوت كمتجر منتجات'
            : `Detected from screenshot as ${ex.siteType === 'business_website' ? 'a business website' : 'an online store'}`
        );
      }
      if (Array.isArray(ex.itemHints) && ex.itemHints.length > 0) {
        setImportedProductHints(ex.itemHints);
      }
      setWasImported(true);
      setImportSourceLabel(isAr ? 'قراءة سكرين شوت' : 'Screenshot scan');
      setProfileNotice(
        isAr
          ? `قرينا بيانات «${ex.brandName || 'الصفحة'}» من السكرين شوت! راجعها وعدّل لو في حاجة أو ارفع صورك.`
          : `Extracted details for "${ex.brandName || 'your profile'}" from the screenshot! Review below or add photos.`
      );
      setScreenshotSuccess(
        isAr
          ? 'تمت قراءة السكرين شوت وتعبئة البيانات بنجاح.'
          : 'Screenshot read successfully and fields populated.'
      );
    } catch {
      setScreenshotError(
        isAr
          ? 'حصلت مشكلة في الاتصال وقت قراءة السكرين شوت.'
          : 'Connection error while reading screenshot.'
      );
    } finally {
      setScreenshotBusy(false);
      if (screenshotInputRef.current) screenshotInputRef.current.value = '';
    }
  };

  const formatCompactCount = (n: number): string => {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(n >= 10_000 ? 0 : 1)}K`;
    return String(n);
  };

  const handleCheckProfile = async (overrideUrl?: string, overridePlatform?: SocialPlatform) => {
    const targetUrl = overrideUrl ?? socialUrl;
    const targetPlatform = overridePlatform ?? platform;
    setProfileError('');
    setProfileNotice('');
    setImportedSources([]);
    setImportedProductHints([]);
    setImportedPosts([]);
    setImportedStats(null);
    setIsEmptyProfile(false);
    setWasImported(false);
    setImportSourceLabel('');
    const localCheck = validateSocialProfileUrl(targetUrl, targetPlatform);
    if (!localCheck.valid) {
      setProfileError(
        isAr
          ? 'حط لينك حساب صحيح (مثلاً https://www.instagram.com/اسم_صفحتك).'
          : localCheck.error || 'Enter a valid profile URL.'
      );
      return;
    }

    setCheckingProfile(true);
    try {
      const res = await fetch('/api/social/check-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platform: targetPlatform, url: targetUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileError(
          data.error || (isAr ? 'مقدرناش نقرا بيانات الصفحة دي، جرّب تاني أو ارفع الصور بإيدك.' : 'Could not validate this profile.')
        );
        return;
      }
      setSocialUrl(data.normalizedUrl);
      setProfileHandle(data.handle);
      setIsEmptyProfile(Boolean(data.emptyProfile));

      const fallbackBrand = data.handle
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (c: string) => c.toUpperCase());

      if (data.siteType === 'business_website' || data.siteType === 'ecommerce') {
        setSiteType(data.siteType);
      }
      if (typeof data.siteTypeReason === 'string') {
        setSiteTypeReason(data.siteTypeReason);
      }

      if (data.imported && data.profile) {
        const p = data.profile;
        setWasImported(true);
        setImportSourceLabel(
          data.importSource === 'instagram_embed'
            ? isAr
              ? 'معاينة إنستجرام العامة'
              : 'Instagram public preview'
            : data.importSource === 'google_search'
              ? isAr
                ? 'بحث جوجل'
                : 'Google Search'
              : data.importSource === 'oembed'
                ? isAr
                  ? 'تيك توك'
                  : 'TikTok oEmbed'
                : isAr
                  ? 'لينك تري'
                  : 'Linktree OpenGraph'
        );
        setBrandName(p.brandName || fallbackBrand);
        if (p.businessCategory) {
          setBusinessCategory(p.businessCategory);
          setCategoryAutoDetected(true);
          setTemplateId(recommendTemplateForCategory(p.businessCategory));
        } else {
          setBusinessCategory('');
          setCategoryAutoDetected(false);
        }
        if (p.description) setBrandDescription(p.description);
        if (p.country) setCountry(p.country);
        else if (p.location) setCountry(p.location);
        if (p.contactEmail) setContactEmail(p.contactEmail);
        if (p.whatsappNumber) setWhatsappNumber(p.whatsappNumber);
        if (p.imageUrl) setLogoUrl(p.imageUrl);
        if (Array.isArray(p.productHints)) setImportedProductHints(p.productHints);
        if (Array.isArray(p.posts)) setImportedPosts(p.posts);
        if (typeof p.followersCount === 'number' || typeof p.postsCount === 'number') {
          setImportedStats({
            followersCount: typeof p.followersCount === 'number' ? p.followersCount : null,
            postsCount: typeof p.postsCount === 'number' ? p.postsCount : null,
            isVerified: Boolean(p.isVerified),
          });
        }
        if (Array.isArray(data.sources)) setImportedSources(data.sources);
      } else {
        if (!brandName) setBrandName(fallbackBrand);
        if (!prefillTemplate) {
          setBusinessCategory('');
          setCategoryAutoDetected(false);
        }
      }

      setProfileNotice(
        isAr
          ? data.emptyProfile
            ? `صفحة ${isolateLtr(`@${data.handle}`)} مفيهاش بوستات أو لوجو عام لسه — ارفع صورك في الخطوة الجاية وكمّل عادي.`
            : data.imported
              ? `تمام! سحبنا بيانات وصور ${isolateLtr(`@${data.handle}`)} بنجاح. تقدر تعدّل النوع أو التفاصيل قبل ما نعمل التصاميم.`
              : `اتأكدنا من لينك ${isolateLtr(`@${data.handle}`)}. تقدر تكمّل وترفع اللوجو والصور بإيدك.`
          : data.message
      );
    } catch {
      setProfileError(isAr ? 'حصل مشكلة في النت وإحنا بنقرا اللينك، جرّب تاني.' : 'Network error while checking profile URL.');
    } finally {
      setCheckingProfile(false);
    }
  };

  const applyBioAutoDetect = (rawText: string, force = false) => {
    const text = rawText.trim();
    if (!text) return;
    const foundParts: string[] = [];
    const contacts = extractContactDetailsFromText(text);
    if (contacts.email && (force || !contactEmail)) {
      setContactEmail(contacts.email);
      foundParts.push(`email (${contacts.email})`);
    }
    if ((contacts.whatsapp || contacts.phone) && (force || !whatsappNumber)) {
      const num = contacts.whatsapp || contacts.phone;
      setWhatsappNumber(num);
      foundParts.push(`WhatsApp (${num})`);
    }
    if (contacts.location && (force || !country || country === 'Egypt')) {
      setCountry(contacts.location);
      foundParts.push(`location (${contacts.location})`);
    }
    const detection = detectSiteTypeFromProfile({
      brandName,
      description: text,
      handle: profileHandle,
      existingSiteType: siteType,
    });
    if (detection.detectedCategory && (force || !businessCategory || categoryAutoDetected)) {
      setBusinessCategory(detection.detectedCategory);
      setCategoryAutoDetected(true);
      setTemplateId(recommendTemplateForCategory(detection.detectedCategory));
      foundParts.push(`category (${detection.detectedCategory})`);
    }
    if (detection.websiteScore > 0 || detection.storeScore > 0) {
      setSiteType(detection.siteType);
      setSiteTypeReason(detection.reason);
      foundParts.push(
        `type (${detection.siteType === 'business_website' ? 'Business Website' : 'Online Store'})`
      );
    }
    if (foundParts.length > 0) {
      setBioExtractNotice(
        isAr
          ? `استخرجنا من البايو: ${foundParts.join(' · ')}`
          : `Extracted from bio: ${foundParts.join(' · ')}`
      );
    } else if (force) {
      setBioExtractNotice(
        isAr
          ? 'ملقيناش إيميل أو رقم تليفون أو مجال واضح في البايو لسه.'
          : 'No email, phone, or clear category found in the bio text yet.'
      );
    }
  };

  useEffect(() => {
    if (autoCheckedRef.current) return;
    if (prefillUrl.trim()) {
      autoCheckedRef.current = true;
      void handleCheckProfile(prefillUrl, prefillPlatform);
    }
  }, [prefillUrl, prefillPlatform]);

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2_500_000) {
      setProfileError(isAr ? 'حجم اللوجو لازم يكون أصغر من 2.5 ميجا.' : 'Logo image must be smaller than 2.5 MB.');
      return;
    }
    const url = await fileToDataUrl(file);
    setLogoUrl(url);
  };

  const handlePhotosUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 10 - uploadedPhotos.length);
    const results: Array<{ name: string; dataUrl: string }> = [];
    for (const file of files) {
      if (file.size <= 2_500_000) {
        const dataUrl = await fileToDataUrl(file);
        results.push({ name: file.name.replace(/\.[^.]+$/, ''), dataUrl });
      }
    }
    setUploadedPhotos((prev) => [...prev, ...results]);
    e.target.value = '';
  };

  const createProjectPayload = async (useAi: boolean) => {
    setGenError('');
    const effectiveBrand = brandName.trim() || profileHandle || 'New Brand';
    setGenerating(true);

    try {
      let analysis: BrandAnalysis;
      let generatedContent: {
        heroHeadline: string;
        heroSubheadline: string;
        heroCtaText: string;
        announcementText: string;
        aboutTitle: string;
        aboutStory: string;
        faq: Array<{ id: string; question: string; answer: string }>;
        seo: { title: string; metaDescription: string; keywords: string[]; heroAltText: string };
      };

      const resolvedSiteType: SiteType = siteType;
      const isWebsite = resolvedSiteType === 'business_website';

      const buildLocalFallback = (): {
        analysis: BrandAnalysis;
        generatedContent: {
          heroHeadline: string;
          heroSubheadline: string;
          heroCtaText: string;
          announcementText: string;
          aboutTitle: string;
          aboutStory: string;
          faq: Array<{ id: string; question: string; answer: string }>;
          seo: { title: string; metaDescription: string; keywords: string[]; heroAltText: string };
        };
      } => {
        const isAr = language === 'ar';
        const effectiveCategory =
          businessCategory ||
          detectSiteTypeFromProfile({
            brandName: effectiveBrand,
            description: brandDescription,
            handle: profileHandle,
            existingSiteType: resolvedSiteType,
          }).detectedCategory ||
          (isWebsite ? 'Digital Agency & Services' : 'General Retail & Footwear');
        const arCategory = localizeCategoryToArabic(effectiveCategory);
        const arCountry = localizeCountryToArabic(country);
        const followersLabel =
          importedStats?.followersCount && importedStats.followersCount > 0
            ? formatCompactCount(importedStats.followersCount)
            : undefined;
        const sectorBundle = getSectorFallbackBundle({
          brandName: effectiveBrand,
          category: effectiveCategory,
          description: brandDescription,
          country,
          language,
          siteType: resolvedSiteType,
          handle: profileHandle || undefined,
          followersLabel,
        });
        const localAnalysis: BrandAnalysis = {
          brandName: effectiveBrand,
          businessCategory: effectiveCategory,
          description: sectorBundle.heroSubheadline,
          visualIdentity: isAr
            ? isWebsite
              ? 'هوية رقمية واضحة ومنظمة تعكس خدمات البراند وتجربة العملاء.'
              : 'هوية متجر عصرية ومتناسقة مبنية حول صور منتجاتك.'
            : isWebsite
              ? 'Clear, authoritative company presentation built around your services and identity.'
              : 'Clean, contemporary storefront palette built around your photos.',
          colors: {
            primary: isWebsite ? '#4F46E5' : '#0B1120',
            secondary: '#F1F5F9',
            accent: '#6D28D9',
            surface: '#FFFFFF',
            text: '#0F172A',
          },
          logoText: effectiveBrand.toUpperCase().slice(0, 18),
          logoUrl,
          typography: isWebsite || templateId === 'beauty' || templateId === 'home' ? 'luxury_serif' : 'modern_sans',
          targetAudience: isAr
            ? isWebsite
              ? `الشركات والعملاء في ${arCountry} الباحثون عن ${arCategory}.`
              : `المتسوقون في ${arCountry} الباحثون عن ${arCategory}.`
            : isWebsite
              ? `Businesses and clients in ${country} looking for ${effectiveCategory.toLowerCase()}.`
              : `Shoppers in ${country} looking for quality ${effectiveCategory.toLowerCase()}.`,
          brandTone: isAr
            ? isWebsite
              ? 'واضح، عملي، ومقنع.'
              : 'عصري، مباشر، وودود.'
            : isWebsite
              ? 'Confident, clear, consultative.'
              : 'Clean, direct, approachable.',
          productCategories: sectorBundle.categories,
          recommendedTemplate: templateId,
          siteType: resolvedSiteType,
          siteTypeReason: siteTypeReason || undefined,
          sourceMode: wasImported ? 'public_import' : 'manual',
          analyzedAt: new Date().toISOString(),
        };
        return {
          analysis: localAnalysis,
          generatedContent: {
            heroHeadline: sectorBundle.heroHeadline,
            heroSubheadline: sectorBundle.heroSubheadline,
            heroCtaText: sectorBundle.heroCtaText,
            announcementText: sectorBundle.announcementText,
            aboutTitle: sectorBundle.aboutTitle,
            aboutStory: sectorBundle.aboutStory,
            faq: sectorBundle.faq.map((item, idx) => ({
              ...item,
              id: `faq-${Date.now()}-${idx + 1}`,
            })),
            seo: {
              title: isAr
                ? `${effectiveBrand} — ${isWebsite ? 'الموقع الرسمي' : 'المتجر الرسمي'}`
                : `${effectiveBrand} — ${isWebsite ? 'Official Website' : 'Official Online Store'}`,
              metaDescription: sectorBundle.heroSubheadline.slice(0, 155),
              keywords: sectorBundle.keywords,
              heroAltText: isAr
                ? `${effectiveBrand} ${isWebsite ? 'صورة رئيسية للموقع' : 'صورة رئيسية للمتجر'}`
                : `${effectiveBrand} ${isWebsite ? 'website' : 'storefront'} hero image`,
            },
          },
        };
      };

      if (useAi) {
        try {
          setGenStatus(
            isAr
              ? 'بنحلل هوية البراند بالذكاء الاصطناعي...'
              : 'Analyzing brand identity with Gemini AI...'
          );
          const brandRes = await fetch('/api/ai/analyze-brand', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: AbortSignal.timeout(6500),
            body: JSON.stringify({
              brandName: effectiveBrand,
              businessCategory,
              description: brandDescription,
              handle: profileHandle,
              platform,
              country,
              language,
            }),
          });
          if (!brandRes.ok) throw new Error('AI_QUOTA_OR_UNAVAILABLE');
          const brandData = await brandRes.json();
          analysis = {
            ...brandData.analysis,
            logoUrl,
            siteType: resolvedSiteType,
            siteTypeReason: siteTypeReason || brandData.analysis.siteTypeReason,
          };

          setGenStatus(
            isAr
              ? isWebsite
                ? 'بنجهّز صفحات الموقع والـ SEO بالمصري...'
                : 'بنجهّز صفحات المتجر والـ SEO بالمصري...'
              : isWebsite
                ? 'Generating website pages and SEO metadata...'
                : 'Generating storefront pages and SEO metadata...'
          );
          const siteRes = await fetch('/api/ai/generate-website', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: AbortSignal.timeout(6500),
            body: JSON.stringify({
              brandName: analysis.brandName,
              category: analysis.businessCategory,
              description: analysis.description,
              tone: analysis.brandTone,
              location: country,
              language,
              siteType: resolvedSiteType,
              products:
                uploadedPhotos.length > 0
                  ? uploadedPhotos.map((ph) => ({ name: ph.name }))
                  : importedProductHints.map((name) => ({ name })),
            }),
          });
          if (!siteRes.ok) throw new Error('AI_QUOTA_OR_UNAVAILABLE');
          const siteData = await siteRes.json();
          generatedContent = siteData.content;
        } catch {
          // Graceful free fallback using real imported profile data when AI quota is temporarily exhausted
          setGenStatus(
            isAr
              ? isWebsite
                ? 'بنبنيلك 3 تصاميم لموقعك من بياناتك المستوردة...'
                : 'بنبنيلك 3 تصاميم لمتجرك من بياناتك المستوردة...'
              : isWebsite
                ? 'Building 3 website designs from your imported profile...'
                : 'Building 3 storefront designs from your imported profile...'
          );
          const fallback = buildLocalFallback();
          analysis = fallback.analysis;
          generatedContent = fallback.generatedContent;
        }
      } else {
        setGenStatus(
          isAr
            ? isWebsite
              ? 'بنجهّز مسودة الموقع بتاعتك...'
              : 'بنجهّز مسودة المتجر بتاعك...'
            : isWebsite
              ? 'Creating manual website workspace draft...'
              : 'Creating manual store workspace draft...'
        );
        const fallback = buildLocalFallback();
        analysis = fallback.analysis;
        generatedContent = fallback.generatedContent;
      }

      const finalSectorBundle = getSectorFallbackBundle({
        brandName: effectiveBrand,
        category: analysis.businessCategory,
        description: analysis.description,
        country,
        language,
        siteType: resolvedSiteType,
        handle: profileHandle || undefined,
      });

      const defaultHero =
        uploadedPhotos[0]?.dataUrl ||
        importedPosts[0]?.imageUrl ||
        (isWebsite ? finalSectorBundle.heroImage : TEMPLATE_IMAGES[templateId]);
      const defaultAboutImg =
        uploadedPhotos[1]?.dataUrl ||
        importedPosts[1]?.imageUrl ||
        importedPosts[0]?.imageUrl ||
        (isWebsite ? finalSectorBundle.aboutImage : TEMPLATE_IMAGES[templateId]);

      const products: Product[] =
        uploadedPhotos.length > 0
          ? uploadedPhotos.map((ph, idx) => ({
              id: `prod-${Date.now()}-${idx}`,
              name: ph.name.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) || `Item ${idx + 1}`,
              description: isAr
                ? `عنصر مرفوع لبراند ${effectiveBrand}. تقدر تعدّل الوصف والتفاصيل من قسم الإدارة.`
                : `Uploaded item for ${effectiveBrand}. Edit details anytime in the Products studio.`,
              price: null,
              currency,
              category: analysis.productCategories[0] || finalSectorBundle.categories[0] || 'Featured',
              sku: `SKU-${idx + 101}`,
              availability: 'in_stock',
              images: [ph.dataUrl],
              variations: [],
            }))
          : importedPosts.length > 0
            ? importedPosts.map((post, idx) => ({
                id: `prod-${Date.now()}-${idx}`,
                name: importedProductHints[idx] || `${effectiveBrand} ${isWebsite ? 'مشروع' : 'Feature'} ${idx + 1}`,
                description:
                  post.caption ||
                  (isAr
                    ? `مستورد من @${profileHandle || effectiveBrand} على إنستجرام.`
                    : `Imported from @${profileHandle || effectiveBrand} on Instagram.`),
                price: null,
                currency,
                category: analysis.productCategories[0] || finalSectorBundle.categories[0] || 'Featured',
                sku: `IG-${post.shortcode.slice(0, 6).toUpperCase()}`,
                availability: 'in_stock',
                images: [post.imageUrl],
                variations: [],
              }))
            : importedProductHints.length > 0
              ? importedProductHints.map((hint, idx) => ({
                  id: `prod-${Date.now()}-${idx}`,
                  name: hint,
                  description: isAr
                    ? `خدمة أو منتج من ${effectiveBrand}. تقدر تعدّل الصورة والتفاصيل من لوحة التحكم.`
                    : `Publicly listed offering for ${effectiveBrand}. Edit photo and details anytime.`,
                  price: null,
                  currency,
                  category: analysis.productCategories[0] || finalSectorBundle.categories[0] || 'Featured',
                  sku: `SKU-${idx + 101}`,
                  availability: 'in_stock',
                  images: [
                    isWebsite
                      ? finalSectorBundle.galleryImages[idx % finalSectorBundle.galleryImages.length]
                      : TEMPLATE_IMAGES[templateId],
                  ],
                  variations: [],
                }))
              : finalSectorBundle.items.map((item, idx) => ({
                  id: `prod-${Date.now()}-${idx + 1}`,
                  name: item.title,
                  description: item.description,
                  price: null,
                  currency,
                  category: item.category,
                  sku: item.sku,
                  availability: 'in_stock',
                  images: [item.image],
                  variations: [],
                }));

      setGenStatus(isAr ? 'بنحفظ المشروع بتاعك...' : 'Saving independent store project...');
      const saveRes = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform,
          socialUrl,
          country,
          language,
          currency,
          templateId,
          siteType: resolvedSiteType,
          selectedDirectionId: isWebsite
            ? selectedDirectionId || recommendWebsiteDirectionForCategory(analysis.businessCategory)
            : selectedDirectionId || undefined,
          commerce: prefillVertical ? { verticalMode: prefillVertical } : undefined,
          status: 'generated',
          ownerName: effectiveBrand,
          ownerEmail: contactEmail.trim(),
          analysis: {
            ...analysis,
            siteType: resolvedSiteType,
            siteTypeReason: siteTypeReason || undefined,
          },
          products,
          pages: {
            heroHeadline: generatedContent.heroHeadline,
            heroSubheadline: generatedContent.heroSubheadline,
            heroCtaText: generatedContent.heroCtaText,
            heroImage: defaultHero,
            announcementText: generatedContent.announcementText,
            aboutTitle: generatedContent.aboutTitle,
            aboutStory: generatedContent.aboutStory,
            aboutImage: defaultAboutImg,
            contactEmail: contactEmail.trim(),
            contactPhone: whatsappNumber.trim(),
            whatsappNumber: whatsappNumber.trim(),
            instagramHandle: profileHandle || effectiveBrand.toLowerCase().replace(/[^a-z0-9]/g, ''),
            location: country,
            faq: generatedContent.faq,
          },
          seo: generatedContent.seo,
        }),
      });
      const saved = await saveRes.json();
      if (!saveRes.ok) {
        setGenError(saved.error || (isAr ? 'مقدرناش نحفظ المشروع، جرّب تاني.' : 'Could not save project.'));
        setGenerating(false);
        return;
      }
      onProjectCreated(saved.project);
    } catch {
      setGenError(
        isAr
          ? 'حصلت مشكلة في الاتصال وإحنا بنجهّز المشروع. جرّب تاني.'
          : 'Network error while generating store. Please try again.'
      );
    } finally {
      setGenerating(false);
      setGenStatus('');
    }
  };

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="min-h-screen bg-[#F6F7FB] text-[#0B1120] flex flex-col">
      {/* Slim minimalist header matching the clean onboarding screenshot aesthetic */}
      <header className="border-b border-[#E2E8F0] bg-white">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => (step === 0 ? onNavigate({ page: 'landing' }) : setStep(step - 1))}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#334155] hover:text-[#0B1120] transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            {step === 0 ? (isAr ? 'رجوع' : 'Back') : isAr ? 'الخطوة اللي فاتت' : 'Previous step'}
          </button>

          <BrandLogo tone="light" size="sm" />

          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-[#64748B] tabular-nums whitespace-nowrap">
              {isAr
                ? `خطوة ${step + 1} من ${stepLabels.length}`
                : `Step ${step + 1} of ${stepLabels.length}`}
            </span>
            {onToggleLang && (
              <button
                type="button"
                onClick={onToggleLang}
                className="text-xs font-semibold text-[#4F46E5] hover:text-[#3730A3] whitespace-nowrap"
              >
                {isAr ? 'EN' : 'عربي'}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Progress bar */}
      <div className="h-1 bg-[#E2E8F0]">
        <div
          className="h-full bg-[#4F46E5] transition-all duration-300"
          style={{ width: `${((step + 1) / stepLabels.length) * 100}%` }}
        />
      </div>

      <main className="flex-1 flex flex-col items-center px-6 py-7 lg:py-9">
        <div className="w-full max-w-2xl bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 shadow-[0_12px_36px_rgba(27,16,35,0.05)]">
          {/* STEP 1 — Mondovo-inspired social profile entry */}
          {step === 0 && (
            <div className="space-y-5">
              {prefillTemplateName && (
                <div className="p-3.5 rounded-xl bg-[#EEF2FF] border border-[#C7D2FE] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <BadgeCheck className="w-5 h-5 text-[#4F46E5] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-[#4F46E5]">
                        {isAr ? 'القالب المختار' : 'Selected Template'}
                        {prefillDirectionHint ? ` · ${prefillDirectionHint}` : ''}
                      </p>
                      <p className="text-sm font-bold text-[#0B1120] truncate">{prefillTemplateName}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'landing' })}
                    className="text-xs font-bold text-[#4F46E5] hover:underline shrink-0"
                  >
                    {isAr ? 'تغيير القالب' : 'Change template'}
                  </button>
                </div>
              )}
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1120]">
                  {isAr
                    ? 'ابدأ من لينك إنستجرام أو فيسبوك أو تيك توك أو لينك تري'
                    : 'Start from your Instagram, Facebook, TikTok or Linktree'}
                </h1>
                <p className="mt-2 text-sm sm:text-base text-[#334155] leading-relaxed">
                  {isAr
                    ? 'حط لينك صفحتك العامة، وهنسحب اللوجو والإحصائيات وآخر الصور مجانًا ونعملك 3 تصاميم مخصوصة لموقعك أو متجرك.'
                    : 'Paste your public business profile. We read your profile photo, stats, and recent posts for free and build 3 custom website or store designs around them.'}
                </p>
              </div>

              <div>
                <p className="text-sm font-semibold text-[#0B1120] mb-2">
                  {isAr ? 'حسابك على إيه؟' : 'Which one?'}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-w-xl" role="tablist" aria-label={isAr ? 'اختر المنصة' : 'Choose social platform'}>
                  {(['instagram', 'facebook', 'tiktok', 'linktree'] as SocialPlatform[]).map((p) => {
                    const active = platform === p;
                    return (
                      <button
                        key={p}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          setPlatform(p);
                          setProfileError('');
                          setProfileNotice('');
                        }}
                        className={`py-3 px-4 rounded-xl text-sm font-semibold border transition-colors whitespace-nowrap ${
                          active
                            ? 'border-[#4F46E5] text-[#4F46E5] bg-[#EEF2FF] ring-1 ring-[#4F46E5]/20'
                            : 'border-[#E2E8F0] text-[#0B1120] bg-white hover:border-[#4F46E5]/50'
                        }`}
                      >
                        {p === 'instagram'
                          ? isAr ? 'إنستجرام' : 'Instagram'
                          : p === 'facebook'
                            ? isAr ? 'فيسبوك' : 'Facebook'
                            : p === 'tiktok'
                              ? isAr ? 'تيك توك' : 'TikTok'
                              : isAr ? 'لينك تري' : 'Linktree'}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="wizard-social-url" className="block text-sm font-semibold text-slate-900 mb-2">
                  {platform === 'instagram'
                    ? isAr ? 'لينك صفحة إنستجرام' : 'Instagram profile'
                    : platform === 'facebook'
                      ? isAr ? 'لينك صفحة فيسبوك' : 'Facebook page'
                      : platform === 'tiktok'
                        ? isAr ? 'لينك حساب تيك توك' : 'TikTok profile'
                        : isAr ? 'لينك Linktree' : 'Linktree URL'}
                </label>
                <input
                  id="wizard-social-url"
                  type="text"
                  dir="ltr"
                  value={socialUrl}
                  onChange={(e) => {
                    setSocialUrl(e.target.value);
                    setProfileError('');
                    setProfileNotice('');
                    setProfileHandle('');
                    setWasImported(false);
                    setIsEmptyProfile(false);
                    setImportedSources([]);
                    setImportedProductHints([]);
                    setImportedPosts([]);
                    setImportedStats(null);
                  }}
                  placeholder={
                    platform === 'instagram'
                      ? 'https://www.instagram.com/yourbrand'
                      : platform === 'facebook'
                        ? 'https://www.facebook.com/yourbrand'
                        : platform === 'tiktok'
                          ? 'https://www.tiktok.com/@yourbrand'
                          : 'https://linktr.ee/yourbrand'
                  }
                  className="w-full px-4 py-3.5 text-base border border-[#CBD5E1] rounded-xl bg-[#F9FAFC] text-[#0B1120] placeholder:text-[#64748B] text-left focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5]"
                />

                {profileError && (
                  <p className="mt-2.5 text-sm font-medium text-red-600">{profileError}</p>
                )}

                {checkingProfile && (
                  <div className="mt-3 p-4 rounded-xl bg-[#EEF2FF] border border-[#C7D2FE] text-sm text-[#3730A3]">
                    {isAr
                      ? 'بنقرا بيانات الصفحة والصور وآخر البوستات مجانًا...'
                      : 'Reading public profile, photos, and recent posts for free...'}
                  </div>
                )}

                {profileNotice && (
                  <div
                    className={`mt-3 p-4 rounded-xl border text-sm leading-relaxed space-y-3 ${
                      isEmptyProfile
                        ? 'bg-amber-50 border-amber-200 text-amber-900'
                        : 'bg-[#EEF2FF] border-[#C7D2FE] text-[#3730A3]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {wasImported && logoUrl ? (
                        <SafeImage
                          src={logoUrl}
                          alt={brandName || profileHandle}
                          className="w-12 h-12 rounded-full object-cover border border-[#C7D2FE] shrink-0 bg-white"
                        />
                      ) : isEmptyProfile ? (
                        <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                      ) : (
                        <CheckCircle2 className="w-5 h-5 text-[#4F46E5] shrink-0 mt-0.5" />
                      )}
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-semibold text-[#0B1120]">
                            {wasImported
                              ? `${brandName || isolateLtr(`@${profileHandle}`)}`
                              : isEmptyProfile
                                ? isAr
                                  ? `صفحة ${isolateLtr(`@${profileHandle}`)} مفيهاش بوستات عامة لسه`
                                  : `@${profileHandle} has no public posts yet`
                                : isAr
                                  ? `تم تأكيد ${isolateLtr(`@${profileHandle}`)} — جاهز للخطوة الجاية`
                                  : `@${profileHandle} validated — ready for next step`}
                          </p>
                          {wasImported && importedStats?.isVerified && (
                            <BadgeCheck className="w-4 h-4 text-[#4F46E5] shrink-0" />
                          )}
                          {wasImported && importSourceLabel && (
                            <span className="text-[11px] font-medium text-[#4F46E5]">
                              · {importSourceLabel}
                            </span>
                          )}
                        </div>
                        {wasImported && importedStats && (
                          <p className="text-xs font-medium text-[#334155] tabular-nums">
                            {importedStats.followersCount !== null
                              ? `${formatCompactCount(importedStats.followersCount)} ${isAr ? 'متابع' : 'followers'}`
                              : ''}
                            {importedStats.followersCount !== null && importedStats.postsCount !== null ? ' · ' : ''}
                            {importedStats.postsCount !== null
                              ? `${importedStats.postsCount.toLocaleString()} ${isAr ? 'بوست' : 'posts'}`
                              : ''}
                          </p>
                        )}
                        <p className="text-xs sm:text-sm text-[#334155]">{profileNotice}</p>
                      </div>
                    </div>

                    {wasImported && importedPosts.length > 0 && (
                      <div className="pt-3 border-t border-[#C7D2FE] grid grid-cols-3 sm:grid-cols-6 gap-2">
                        {importedPosts.map((post) => (
                          <a
                            key={post.id}
                            href={post.postUrl}
                            target="_blank"
                            rel="noreferrer"
                            title={post.caption || post.shortcode}
                            className="group relative aspect-square rounded-lg overflow-hidden bg-white border border-[#C7D2FE]"
                          >
                            <SafeImage
                              src={post.imageUrl}
                              alt={post.caption || `${brandName} post`}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          </a>
                        ))}
                      </div>
                    )}

                    {wasImported && (brandDescription || importedProductHints.length > 0 || contactEmail || whatsappNumber || businessCategory) && (
                      <div className="pt-3 border-t border-[#C7D2FE] space-y-1.5 text-xs text-[#0B1120]">
                        {businessCategory && (
                          <p>
                            <span className="font-semibold text-[#334155]">{isAr ? 'المجال: ' : 'Category: '}</span>
                            {isAr ? localizeCategoryToArabic(businessCategory) : businessCategory}
                            {country ? ` · ${isAr ? localizeCountryToArabic(country) : country}` : ''}
                          </p>
                        )}
                        {(contactEmail || whatsappNumber) && (
                          <p className="flex flex-wrap gap-x-3 gap-y-0.5 text-[#334155]">
                            {contactEmail && (
                              <span>
                                <strong className="text-[#0B1120]">{isAr ? 'الإيميل:' : 'Email:'}</strong>{' '}
                                <span dir="ltr">{contactEmail}</span>
                              </span>
                            )}
                            {whatsappNumber && (
                              <span>
                                <strong className="text-[#0B1120]">{isAr ? 'موبايل / واتساب:' : 'Phone/WA:'}</strong>{' '}
                                <span dir="ltr">{whatsappNumber}</span>
                              </span>
                            )}
                          </p>
                        )}
                        {brandDescription && (
                          <p className="text-[#334155] leading-relaxed line-clamp-2">{brandDescription}</p>
                        )}
                      </div>
                    )}

                    {importedSources.length > 0 && (
                      <div className="pt-2 border-t border-[#C7D2FE] flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#64748B]">
                        <span className="font-semibold">{isAr ? 'المصادر:' : 'Sources:'}</span>
                        {importedSources.map((src) => (
                          <a
                            key={src.url}
                            href={src.url}
                            target="_blank"
                            rel="noreferrer"
                            dir="ltr"
                            className="text-[#4F46E5] hover:underline truncate max-w-[240px]"
                          >
                            {src.title || src.url.replace(/^https?:\/\//, '')}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Detected site type selector — user can verify or switch before generating */}
                {(profileNotice || wasImported) && (
                  <div className="mt-3 p-3.5 rounded-xl bg-[#F6F7FB] border border-[#E2E8F0] space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#0B1120]">
                        {isAr ? 'نوع الصفحة اللي حددناه' : 'Detected page type'}
                      </p>
                      {!isAr && siteTypeReason && (
                        <p className="text-[11px] text-[#64748B]">{siteTypeReason}</p>
                      )}
                      {isAr && (
                        <p className="text-[11px] text-[#64748B]">
                          {siteType === 'business_website'
                            ? 'تقدر تبدّلها لمتجر في أي وقت'
                            : 'تقدر تبدّلها لموقع تعريفي في أي وقت'}
                        </p>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={isAr ? 'اختيار نوع الموقع' : 'Choose page type'}>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={siteType === 'business_website'}
                        onClick={() => setSiteType('business_website')}
                        className={`px-3 py-2.5 rounded-lg border text-start transition-colors flex items-center gap-2 ${
                          siteType === 'business_website'
                            ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#0B1120]'
                            : 'border-[#E2E8F0] bg-white text-[#334155] hover:border-[#4F46E5]/40'
                        }`}
                      >
                        <Globe className={`w-4 h-4 shrink-0 ${siteType === 'business_website' ? 'text-[#4F46E5]' : 'text-[#64748B]'}`} />
                        <div className="min-w-0">
                          <p className="text-xs font-bold leading-tight">
                            {isAr ? 'موقع تعريفي / بورتفوليو' : 'Business Website'}
                          </p>
                          <p className="text-[10.5px] text-[#64748B] truncate">
                            {isAr ? 'خدمات، أعمال، وطلب استشارة' : 'Services, portfolio & leads'}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={siteType === 'ecommerce'}
                        onClick={() => setSiteType('ecommerce')}
                        className={`px-3 py-2.5 rounded-lg border text-start transition-colors flex items-center gap-2 ${
                          siteType === 'ecommerce'
                            ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#0B1120]'
                            : 'border-[#E2E8F0] bg-white text-[#334155] hover:border-[#4F46E5]/40'
                        }`}
                      >
                        <ShoppingBag className={`w-4 h-4 shrink-0 ${siteType === 'ecommerce' ? 'text-[#4F46E5]' : 'text-[#64748B]'}`} />
                        <div className="min-w-0">
                          <p className="text-xs font-bold leading-tight">
                            {isAr ? 'متجر إلكتروني' : 'Online Store'}
                          </p>
                          <p className="text-[10.5px] text-[#64748B] truncate">
                            {isAr ? 'منتجات، سلة، ودفع عند الاستلام' : 'Products, cart & COD'}
                          </p>
                        </div>
                      </button>
                    </div>
                  </div>
                )}

                {genError && (
                  <p className="mt-2.5 text-sm font-medium text-red-600">{genError}</p>
                )}

                {/* Screenshot profile analyzer option */}
                <div className="mt-4 p-4 rounded-xl border border-dashed border-[#A5B4FC] bg-[#F6F7FB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center shrink-0">
                      <Camera className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-[#0B1120] inline-flex items-center gap-1.5">
                        {isAr ? 'أو ارفع سكرين شوت لصفحتك' : 'Or upload a profile screenshot'}
                        <ScanLine className="w-3.5 h-3.5 text-[#4F46E5]" />
                      </p>
                      <p className="text-xs text-[#64748B] mt-0.5 leading-relaxed">
                        {isAr
                          ? 'لو الحساب خاص أو اللينك مش بيفتح، ارفع سكرين شوت للبايو وهنقرا الاسم والمجال والرقم تلقائياً.'
                          : 'Private profile or blocked link? Upload a screenshot of the bio and we will pull the visible brand details.'}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0">
                    <input
                      ref={screenshotInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleAnalyzeScreenshot}
                      className="hidden"
                      aria-label={isAr ? 'رفع سكرين شوت لصفحتك' : 'Upload profile screenshot'}
                    />
                    <button
                      type="button"
                      disabled={screenshotBusy}
                      onClick={() => screenshotInputRef.current?.click()}
                      className="px-3.5 py-2 text-xs font-semibold text-[#4F46E5] bg-white border border-[#A5B4FC] hover:border-[#4F46E5] hover:bg-[#EEF2FF] rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60 transition-colors"
                    >
                      {screenshotBusy ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          {isAr ? 'بنقرا الصورة...' : 'Reading...'}
                        </>
                      ) : (
                        <>
                          <Upload className="w-3.5 h-3.5" />
                          {isAr ? 'اختيار سكرين شوت' : 'Upload screenshot'}
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {screenshotError && (
                  <p className="mt-2 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    {screenshotError}
                  </p>
                )}
                {screenshotSuccess && (
                  <p className="mt-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                    {screenshotSuccess}
                  </p>
                )}
              </div>

              <div className="pt-5 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-sm font-medium text-[#334155] hover:text-[#0B1120] underline underline-offset-4 text-start"
                >
                  {wasImported
                    ? isAr ? 'عدّل التفاصيل وارفع صور زيادة' : 'Edit details & upload photos'
                    : isAr ? 'معندكش صفحة عامة؟ اكتب بياناتك بإيدك' : 'No public profile? Describe the business instead'}
                </button>

                <div className="flex flex-wrap items-center gap-2.5">
                  {wasImported ? (
                    <button
                      type="button"
                      disabled={generating}
                      onClick={() => createProjectPayload(true)}
                      className="px-6 py-3 text-sm font-semibold text-white bg-[#4F46E5] hover:bg-[#3730A3] disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap inline-flex items-center gap-2"
                    >
                      {generating
                        ? genStatus || (isAr ? 'بنجهّز...' : 'Generating...')
                        : siteType === 'business_website'
                          ? isAr ? 'اعملي 3 تصاميم للموقع' : 'Generate 3 website designs'
                          : isAr ? 'اعملي 3 تصاميم للمتجر' : 'Generate 3 store designs'}
                      <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                    </button>
                  ) : profileNotice ? (
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="px-6 py-3 text-sm font-semibold text-white bg-[#4F46E5] hover:bg-[#3730A3] rounded-xl transition-colors whitespace-nowrap inline-flex items-center gap-2"
                    >
                      {isAr ? `كمّل بـ ${isolateLtr(`@${profileHandle}`)}` : `Continue with @${profileHandle}`}
                      <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={checkingProfile}
                      onClick={() => void handleCheckProfile()}
                      className="px-6 py-3 text-sm font-semibold text-white bg-[#0B1120] hover:bg-[#4F46E5] disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap"
                    >
                      {checkingProfile
                        ? isAr ? 'جاري الاستيراد...' : 'Importing...'
                        : isAr ? 'اسحب بيانات الصفحة' : 'Read & import profile'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2 — Connect Official Meta OAuth OR Upload Photos Manually */}
          {step === 1 && (
            <div className="space-y-7">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                  {isAr ? 'اربط حسابك أو ارفع صورك بإيدك' : 'Connect your account or upload photos'}
                </h1>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {isAr
                    ? siteType === 'business_website'
                      ? 'ارفع اللوجو وصور شغلك وخدماتك (لحد 10 صور) عشان يطلع التصميم على مقاس براندك.'
                      : 'ارفع اللوجو وصور منتجاتك (لحد 10 صور) عشان نبنيلك كتالوج حقيقي جاهز.'
                    : 'Upload your logo and up to 10 product images directly, or connect through official Meta permissions once configured.'}
                </p>
              </div>

              {wasImported ? (
                <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/70 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="text-sm text-emerald-900">
                    <p className="font-semibold">
                      {isAr
                        ? `تم السحب من ${isolateLtr(`@${profileHandle || 'profile'}`)}`
                        : `Imported from @${profileHandle || 'profile'}`}
                    </p>
                    <p className="mt-1 text-xs text-emerald-800 leading-relaxed">
                      {isAr
                        ? `${logoUrl ? 'اللوجو' : 'ملقيناش لوجو عام'}${
                            importedPosts.length > 0
                              ? ` و${importedPosts.length} صورة من آخر البوستات اتسحبوا بنجاح.`
                              : ' — تقدر ترفع صور شغلك أو منتجاتك تحت.'
                          } تقدر تغيّر اللوجو أو تزوّد صور زيادة براحتك.`
                        : `${logoUrl ? 'Your logo' : 'No public logo found'}${
                            importedPosts.length > 0
                              ? ` and ${importedPosts.length} recent photo${importedPosts.length === 1 ? '' : 's'} were pulled from the public preview.`
                              : ' — add product or work photos below.'
                          } You can keep them, replace the logo, or upload extra images below.`}
                    </p>
                  </div>
                </div>
              ) : isEmptyProfile && profileHandle ? (
                <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/70 flex items-start gap-3">
                  <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div className="text-sm text-amber-950">
                    <p className="font-semibold">
                      {isAr
                        ? `صفحة ${isolateLtr(`@${profileHandle}`)} مفيهاش لوجو أو بوستات عامة لسه`
                        : `@${profileHandle} has no public logo or posts yet`}
                    </p>
                    <p className="mt-1 text-xs text-amber-900 leading-relaxed">
                      {isAr
                        ? 'إنستجرام بيقول إن الصفحة مفيهاش بوستات ولا صورة بروفايل مرفوعة، عشان كده مسحبناش صور وهمية. ارفع اللوجو والصور تحت وكمّل عادي.'
                        : 'Instagram reports 0 public posts and no uploaded profile photo for this account, so nothing could be pulled automatically. Upload your logo and images below to build right away.'}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF]/60 flex items-start gap-3">
                  <Info className="w-5 h-5 text-[#4F46E5] shrink-0 mt-0.5" />
                  <div className="text-sm text-[#334155]">
                    <p className="font-semibold text-[#0B1120]">
                      {isAr ? 'ربط Meta الرسمي (اختياري)' : 'Official Meta Instagram API (Optional)'}
                    </p>
                    <p className="mt-1 text-xs text-[#334155] leading-relaxed">
                      {isAr
                        ? 'الربط المباشر عبر OAuth محتاج صلاحيات Meta Business، بس تقدر تحط أي لينك عام في الخطوة الأولى أو ترفع اللوجو والصور بإيدك تحت فورًا.'
                        : 'Direct OAuth extraction requires a verified Meta Business/Creator App ID and granted permissions. You can paste a public profile in Step 1 or upload your logo and photos manually below.'}
                    </p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="border border-dashed border-slate-300 rounded-xl p-5 flex flex-col items-center justify-center text-center gap-3">
                  {logoUrl ? (
                    <div className="relative">
                      <SafeImage
                        src={logoUrl}
                        alt={`${brandName || profileHandle || 'Brand'} logo`}
                        className="w-20 h-20 object-contain rounded-xl border border-slate-200 bg-white p-1"
                        fallbackTitle={brandName || profileHandle || 'Logo'}
                      />
                      <button
                        type="button"
                        aria-label={isAr ? 'مسح اللوجو' : 'Remove logo'}
                        onClick={() => setLogoUrl(undefined)}
                        className="absolute -top-2 -end-2 p-1 bg-slate-900 text-white rounded-full hover:bg-red-600 transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <Upload className="w-6 h-6 text-slate-400" />
                  )}
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {isAr
                        ? `لوجو البراند ${logoUrl && wasImported ? '(اتسحب)' : '(اختياري)'}`
                        : `Brand Logo ${logoUrl && wasImported ? '(Imported)' : '(Optional)'}`}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {isAr
                        ? logoUrl && wasImported
                          ? `اتسحب من ${isolateLtr(`@${profileHandle}`)} · تقدر تغيّره في أي وقت`
                          : profileHandle && isEmptyProfile
                            ? `مفيش صورة بروفايل على ${isolateLtr(`@${profileHandle}`)}`
                            : 'PNG أو JPG أو WebP لحد 2.5 ميجا'
                        : logoUrl && wasImported
                          ? `Pulled from @${profileHandle} · replace anytime`
                          : profileHandle && isEmptyProfile
                            ? `No public profile photo on @${profileHandle}`
                            : 'PNG, JPG, or WebP up to 2.5 MB'}
                    </p>
                  </div>
                  <input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="px-4 py-2 text-xs font-semibold text-slate-900 border border-slate-300 rounded-lg hover:bg-slate-50"
                  >
                    {logoUrl ? (isAr ? 'غيّر اللوجو' : 'Replace Logo') : isAr ? 'ارفع اللوجو' : 'Upload Logo'}
                  </button>
                </div>

                <div className="border border-dashed border-slate-300 rounded-xl p-5 flex flex-col items-center justify-center text-center gap-3">
                  <Upload className="w-6 h-6 text-slate-400" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {isAr
                        ? `${siteType === 'business_website' ? 'صور الأعمال والخدمات' : 'صور المنتجات'} (${importedPosts.length + uploadedPhotos.length}/10)`
                        : `${siteType === 'business_website' ? 'Work & Service Photos' : 'Product Photos'} (${importedPosts.length + uploadedPhotos.length}/10)`}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {isAr
                        ? importedPosts.length > 0
                          ? `${importedPosts.length} متسحبة من ${isolateLtr(`@${profileHandle}`)} · ${uploadedPhotos.length} مرفوعة`
                          : 'اسم كل صورة بيبقى عنوان مبدئي ليها'
                        : importedPosts.length > 0
                          ? `${importedPosts.length} imported from @${profileHandle} · ${uploadedPhotos.length} uploaded`
                          : 'Filenames become initial titles'}
                    </p>
                  </div>
                  <input
                    ref={photosInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={handlePhotosUpload}
                  />
                  <button
                    type="button"
                    onClick={() => photosInputRef.current?.click()}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1220] hover:bg-slate-800 rounded-lg"
                  >
                    {siteType === 'business_website'
                      ? isAr ? 'زوّد صور زيادة' : 'Add More Photos'
                      : isAr ? 'اختار صور المنتجات' : 'Select Product Images'}
                  </button>
                </div>
              </div>

              {(importedPosts.length > 0 || uploadedPhotos.length > 0) && (
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-slate-700">
                    {isAr
                      ? `الصور المختارة (${importedPosts.length + uploadedPhotos.length})`
                      : `Selected photos (${importedPosts.length + uploadedPhotos.length})`}
                  </p>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                    {importedPosts.map((post) => (
                      <div key={post.id} className="relative group aspect-square rounded-lg overflow-hidden border border-[#C7D2FE] bg-white">
                        <SafeImage
                          src={post.imageUrl}
                          alt={post.caption || post.shortcode}
                          className="w-full h-full object-cover"
                          fallbackTitle={brandName || post.shortcode}
                        />
                        <button
                          type="button"
                          aria-label={isAr ? `مسح الصورة ${post.shortcode}` : `Remove imported photo ${post.shortcode}`}
                          onClick={() => setImportedPosts((prev) => prev.filter((p) => p.id !== post.id))}
                          className="absolute top-1 end-1 p-1 bg-slate-900/80 text-white rounded-full opacity-90 hover:opacity-100"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                    {uploadedPhotos.map((ph, idx) => (
                      <div key={`${ph.name}-${idx}`} className="relative group aspect-square rounded-lg overflow-hidden border border-slate-200">
                        <img src={ph.dataUrl} alt={ph.name} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          aria-label={isAr ? `مسح ${ph.name}` : `Remove ${ph.name}`}
                          onClick={() => setUploadedPhotos((prev) => prev.filter((_, i) => i !== idx))}
                          className="absolute top-1 end-1 p-1 bg-slate-900/80 text-white rounded-full opacity-90 hover:opacity-100"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-5 border-t border-slate-200 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="text-sm font-medium text-slate-600 hover:text-slate-900"
                >
                  {isAr ? 'تخطي رفع الصور دلوقتي' : 'Skip uploads for now'}
                </button>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-6 py-2.5 text-sm font-semibold text-white bg-[#0B1220] hover:bg-slate-800 rounded-xl inline-flex items-center gap-2"
                >
                  {isAr ? 'التالي: بيانات البراند' : 'Next: Brand Details'}
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3 — Brand Name & Activity */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                  {isAr ? 'كلّمنا أكتر عن البراند' : 'Tell us about the brand'}
                </h1>
                <p className="mt-2 text-sm text-slate-600">
                  {isAr
                    ? `التفاصيل دي بتساعدنا نكتب كلام الموقع أو المتجر بأسلوب لايق على مجالك في مصر.`
                    : `These details guide Gemini AI when generating your brand identity, tone, and ${siteType === 'business_website' ? 'website' : 'storefront'} copy.`}
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label htmlFor="wiz-brand-name" className="block text-sm font-medium text-slate-800 mb-1.5">
                    {isAr ? 'اسم البراند أو الشركة *' : 'Brand Name *'}
                  </label>
                  <input
                    id="wiz-brand-name"
                    type="text"
                    required
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    placeholder={isAr ? 'مثال: نورا للعناية الطبيعية' : 'e.g. Noura Botanicals'}
                    className="w-full px-4 py-3 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label htmlFor="wiz-category" className="block text-sm font-medium text-slate-800 mb-1.5">
                    {isAr ? 'مجال البيزنس' : 'Business Category'}
                  </label>
                  <select
                    id="wiz-category"
                    value={businessCategory}
                    onChange={(e) => {
                      const val = e.target.value;
                      setBusinessCategory(val);
                      setCategoryAutoDetected(false);
                      if (val) {
                        setTemplateId(recommendTemplateForCategory(val));
                        if (BUSINESS_CATEGORY_OPTIONS.website.includes(val)) {
                          setSiteType('business_website');
                        } else if (BUSINESS_CATEGORY_OPTIONS.ecommerce.includes(val)) {
                          setSiteType('ecommerce');
                        }
                      }
                    }}
                    className="w-full px-4 py-3 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="">
                      {isAr ? 'اختار المجال أو سيبه يتعرف من البايو...' : 'Select or auto-detect from bio...'}
                    </option>
                    {businessCategory &&
                      !BUSINESS_CATEGORY_OPTIONS.website.includes(businessCategory) &&
                      !BUSINESS_CATEGORY_OPTIONS.ecommerce.includes(businessCategory) && (
                        <option value={businessCategory}>
                          {isAr
                            ? `${localizeCategoryToArabic(businessCategory)} (تم اكتشافه)`
                            : `${businessCategory} (Detected)`}
                        </option>
                      )}
                    <optgroup label={isAr ? 'موقع تعريفي وخدمات' : 'Business Website & Services'}>
                      {BUSINESS_CATEGORY_OPTIONS.website.map((cat) => (
                        <option key={cat} value={cat}>
                          {isAr ? localizeCategoryToArabic(cat) : cat}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label={isAr ? 'متجر إلكتروني ومنتجات' : 'Online Store & Retail'}>
                      {BUSINESS_CATEGORY_OPTIONS.ecommerce.map((cat) => (
                        <option key={cat} value={cat}>
                          {isAr ? localizeCategoryToArabic(cat) : cat}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                  <p className="mt-1 text-xs text-slate-500">
                    {categoryAutoDetected && businessCategory
                      ? isAr
                        ? `اتعرف لوحده إنه «${localizeCategoryToArabic(businessCategory)}» من بيانات الصفحة — تقدر تغيّره في أي وقت.`
                        : `Auto-detected as "${businessCategory}" from the page details. You can change it anytime.`
                      : isAr
                        ? 'انسخ بايو إنستجرام تحت وإحنا هنطلع منه المجال والإيميل والواتساب لوحدنا.'
                        : 'Paste the Instagram bio below to auto-detect the exact category, email, and phone/WhatsApp.'}
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label htmlFor="wiz-desc" className="block text-sm font-medium text-slate-800">
                      {isAr ? 'البايو أو وصف البراند' : 'Brand Bio / Description'}
                    </label>
                    <button
                      type="button"
                      onClick={() => applyBioAutoDetect(brandDescription, true)}
                      disabled={!brandDescription.trim()}
                      className="text-xs font-semibold text-[#4F46E5] hover:text-[#3730A3] disabled:text-slate-400"
                    >
                      {isAr ? 'استخراج تلقائي من البايو' : 'Auto-fill from bio'}
                    </button>
                  </div>
                  <textarea
                    id="wiz-desc"
                    rows={4}
                    value={brandDescription}
                    onChange={(e) => {
                      const val = e.target.value;
                      setBrandDescription(val);
                      applyBioAutoDetect(val, false);
                    }}
                    placeholder={
                      isAr
                        ? 'الصق بايو صفحتك هنا (المجال، الإيميل، رقم الواتساب، المحافظة) وإحنا هنعبي البيانات لوحدنا...'
                        : 'Paste the Instagram bio here (field, email, WhatsApp, city) — we auto-detect category, email & phone...'
                    }
                    className="w-full px-4 py-3 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 resize-none"
                  />
                  {bioExtractNotice && (
                    <p className="mt-1.5 text-xs font-medium text-[#4F46E5]">{bioExtractNotice}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="wiz-email" className="block text-sm font-medium text-slate-800 mb-1.5">
                      {isAr ? 'إيميل التواصل' : 'Contact Email'}
                    </label>
                    <input
                      id="wiz-email"
                      type="email"
                      dir="ltr"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="hello@brand.com"
                      className="w-full px-4 py-2.5 text-sm border border-slate-300 rounded-xl text-left focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <div>
                    <label htmlFor="wiz-whatsapp" className="block text-sm font-medium text-slate-800 mb-1.5">
                      {isAr ? 'رقم الواتساب' : 'WhatsApp Number'}
                    </label>
                    <input
                      id="wiz-whatsapp"
                      type="tel"
                      dir="ltr"
                      value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      placeholder="+20 100 555 0192"
                      className="w-full px-4 py-2.5 text-sm border border-slate-300 rounded-xl text-left focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-5 border-t border-slate-200 flex justify-end">
                <button
                  type="button"
                  disabled={!brandName.trim()}
                  onClick={() => setStep(3)}
                  className="px-6 py-2.5 text-sm font-semibold text-white bg-[#0B1220] hover:bg-slate-800 disabled:opacity-50 rounded-xl inline-flex items-center gap-2"
                >
                  {isAr ? 'التالي: البلد واللغة' : 'Next: Country & Currency'}
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4 — Country, Language, Currency */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                  {siteType === 'business_website'
                    ? isAr ? 'إعدادات البلد واللغة للموقع' : 'Regional website settings'
                    : isAr ? 'إعدادات البلد واللغة للمتجر' : 'Regional store settings'}
                </h1>
                <p className="mt-2 text-sm text-slate-600">
                  {siteType === 'business_website'
                    ? isAr
                      ? 'اختار البلد الأساسية ولغة الموقع التعريفي والعملة.'
                      : 'Choose the primary country, website language, and reference currency.'
                    : isAr
                      ? 'اختار البلد الأساسية ولغة المتجر والعملة اللي هتظهر للعميل.'
                      : 'Choose the primary country, storefront language, and display currency.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="wiz-country" className="block text-sm font-medium text-slate-800 mb-1.5">
                    {isAr ? 'البلد' : 'Country'}
                  </label>
                  <select
                    id="wiz-country"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full px-3 py-3 text-sm border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="Egypt">{isAr ? 'مصر' : 'Egypt'}</option>
                    <option value="Saudi Arabia">{isAr ? 'السعودية' : 'Saudi Arabia'}</option>
                    <option value="UAE">{isAr ? 'الإمارات' : 'UAE'}</option>
                    <option value="Kuwait">{isAr ? 'الكويت' : 'Kuwait'}</option>
                    <option value="United Kingdom">{isAr ? 'المملكة المتحدة' : 'United Kingdom'}</option>
                    <option value="United States">{isAr ? 'أمريكا' : 'United States'}</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="wiz-language" className="block text-sm font-medium text-slate-800 mb-1.5">
                    {siteType === 'business_website'
                      ? isAr ? 'لغة الموقع' : 'Website Language'
                      : isAr ? 'لغة المتجر' : 'Store Language'}
                  </label>
                  <select
                    id="wiz-language"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as AppLanguage)}
                    className="w-full px-3 py-3 text-sm border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="ar">العربية (مصر)</option>
                    <option value="en">English</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="wiz-currency" className="block text-sm font-medium text-slate-800 mb-1.5">
                    {isAr ? 'العملة' : 'Currency'}
                  </label>
                  <select
                    id="wiz-currency"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                    className="w-full px-3 py-3 text-sm border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="EGP">{isAr ? 'ج.م — جنيه مصري' : 'EGP'}</option>
                    <option value="SAR">{isAr ? 'ر.س — ريال سعودي' : 'SAR'}</option>
                    <option value="AED">{isAr ? 'د.إ — درهم إماراتي' : 'AED'}</option>
                    <option value="USD">{isAr ? '$ — دولار' : 'USD'}</option>
                    <option value="EUR">{isAr ? '€ — يورو' : 'EUR'}</option>
                  </select>
                </div>
              </div>

              <div className="pt-5 border-t border-slate-200 flex justify-end">
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="px-6 py-2.5 text-sm font-semibold text-white bg-[#0B1220] hover:bg-slate-800 rounded-xl inline-flex items-center gap-2"
                >
                  {siteType === 'business_website'
                    ? isAr ? 'التالي: اختار ستايل الموقع' : 'Next: Choose Design Style'
                    : isAr ? 'التالي: اختار قالب المتجر' : 'Next: Choose Template'}
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 5 — Website Style OR Store Template Picker */}
          {step === 4 && (
            <div className="space-y-6">
              {siteType === 'business_website' ? (
                <>
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                      {isAr ? 'اختار ستايل موقعك التعريفي' : 'Select a website design style'}
                    </h1>
                    <p className="mt-2 text-sm text-slate-600">
                      {isAr ? (
                        <>
                          مفصّل لمجال <strong>{localizeCategoryToArabic(businessCategory) || 'شركتك'}</strong> — خدمات، أعمال، وطلب استشارة (بدون سلة تسوق). وتقدر تبدّل في أي وقت جوه معرض التصاميم.
                        </>
                      ) : (
                        <>
                          Tailored for <strong>{businessCategory || 'your business'}</strong> — services, portfolio &amp; inquiry CTAs (no shopping cart). Switch anytime in the 3-Design Gallery.
                        </>
                      )}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {(() => {
                      const recId = recommendWebsiteDirectionForCategory(businessCategory);
                      const activeId = selectedDirectionId || recId;
                      const ordered = [
                        ...WEBSITE_STYLE_CHOICES.filter((c) => c.id === recId),
                        ...WEBSITE_STYLE_CHOICES.filter((c) => c.id !== recId),
                      ];
                      return ordered.map((choice) => {
                        const selected = activeId === choice.id;
                        const isRec = choice.id === recId;
                        return (
                          <button
                            key={choice.id}
                            type="button"
                            onClick={() => setSelectedDirectionId(choice.id)}
                            className={`text-start rounded-xl border overflow-hidden transition-colors ${
                              selected
                                ? 'border-[#4F46E5] ring-2 ring-[#4F46E5]/20'
                                : 'border-[#E2E8F0] hover:border-[#4F46E5]/50'
                            }`}
                          >
                            {/* Mini live styled wireframe preview using real brand name & logo */}
                            <div
                              style={{ backgroundColor: choice.surface, color: choice.text }}
                              className="aspect-[16/9] relative flex flex-col overflow-hidden border-b border-black/5"
                            >
                              <div
                                style={{ backgroundColor: choice.headerBg, color: choice.headerText }}
                                className="px-3 py-2 flex items-center justify-between text-[9px] font-bold"
                              >
                                <div className="flex items-center gap-1.5 min-w-0">
                                  {logoUrl && (
                                    <SafeImage
                                      src={logoUrl}
                                      alt="Logo preview"
                                      className="w-3.5 h-3.5 rounded-full object-cover shrink-0"
                                      fallbackTitle={brandName || 'Logo'}
                                    />
                                  )}
                                  <span className="truncate">{brandName || profileHandle || (isAr ? 'شركتك' : 'Your Company')}</span>
                                </div>
                                <span
                                  style={{ backgroundColor: choice.accent, color: '#FFFFFF' }}
                                  className="px-1.5 py-0.5 rounded text-[7.5px] font-semibold whitespace-nowrap"
                                >
                                  {isAr ? 'احجز مكالمة' : 'Book Call'}
                                </span>
                              </div>
                              <div className="flex-1 p-3 flex flex-col justify-center gap-2">
                                {choice.layout === 'warm_band' ? (
                                  <div
                                    style={{ backgroundColor: choice.primary, color: '#FFFFFF' }}
                                    className="p-2.5 rounded-lg grid grid-cols-3 gap-2 items-center"
                                  >
                                    <div className="col-span-2 space-y-1">
                                      <p className="text-[8px] opacity-75">
                                        {isAr ? localizeCategoryToArabic(businessCategory) || 'الخدمات' : businessCategory || 'Services'}
                                      </p>
                                      <p className="text-[11px] font-bold leading-tight truncate">
                                        {brandName || (isAr ? 'براندك' : 'Your Brand')}
                                      </p>
                                      <span
                                        style={{ backgroundColor: choice.accent }}
                                        className="inline-block px-1.5 py-0.5 rounded text-[7px] font-semibold"
                                      >
                                        {isAr ? 'استشارة' : 'Consultation'}
                                      </span>
                                    </div>
                                    <div className="h-10 rounded bg-white/15 overflow-hidden">
                                      <SafeImage
                                        src={
                                          importedPosts[0]?.imageUrl ||
                                          uploadedPhotos[0]?.dataUrl ||
                                          getSectorFallbackBundle({
                                            brandName: brandName || 'Brand',
                                            category: businessCategory || 'Digital Agency & Services',
                                            siteType: 'business_website',
                                            language: isAr ? 'ar' : 'en',
                                          }).heroImage
                                        }
                                        alt=""
                                        className="w-full h-full object-cover"
                                      />
                                    </div>
                                  </div>
                                ) : choice.layout === 'dark_strip' ? (
                                  <div className="space-y-2">
                                    <p className="text-[11px] font-bold text-center truncate">
                                      {brandName || (isAr ? 'براندك' : 'Your Brand')} — {isAr ? localizeCategoryToArabic(businessCategory) || 'خدمات' : businessCategory || 'Services'}
                                    </p>
                                    <div className="grid grid-cols-4 gap-1">
                                      {[0, 1, 2, 3].map((i) => {
                                        const fallbackGallery = getSectorFallbackBundle({
                                          brandName: brandName || 'Brand',
                                          category: businessCategory || 'Digital Agency & Services',
                                          siteType: 'business_website',
                                          language: isAr ? 'ar' : 'en',
                                        }).galleryImages;
                                        const img =
                                          importedPosts[i]?.imageUrl ||
                                          uploadedPhotos[i]?.dataUrl ||
                                          fallbackGallery[i % fallbackGallery.length];
                                        return (
                                          <div key={i} className="h-9 rounded bg-white/10 overflow-hidden">
                                            <SafeImage src={img} alt="" className="w-full h-full object-cover" />
                                          </div>
                                        );
                                      })}
                                    </div>
                                    <div className="h-4 rounded bg-white/10 flex items-center px-2 text-[7px] opacity-75">
                                      {isAr ? 'فورم استشارة · واتساب · إيميل' : 'Consultation Form · WhatsApp · Email'}
                                    </div>
                                  </div>
                                ) : (
                                  <div className="grid grid-cols-5 gap-2 items-center">
                                    <div className="col-span-3 space-y-1.5">
                                      <p className="text-[7.5px] opacity-65 truncate">
                                        {isAr ? localizeCategoryToArabic(businessCategory) || 'شركة وخدمات' : businessCategory || 'Company & Services'}
                                      </p>
                                      <p className="text-[11px] font-bold leading-tight truncate">
                                        {brandName || (isAr ? 'براندك' : 'Your Brand')}
                                      </p>
                                      <div className="flex gap-1">
                                        <span
                                          style={{ backgroundColor: choice.primary, color: '#FFFFFF' }}
                                          className="px-2 py-0.5 rounded text-[7px] font-semibold"
                                        >
                                          {isAr ? 'احجز مكالمة' : 'Book Call'}
                                        </span>
                                        <span className="px-1.5 py-0.5 rounded border border-current/20 text-[7px]">
                                          {isAr ? 'الخدمات' : 'Services'}
                                        </span>
                                      </div>
                                    </div>
                                    <div className="col-span-2 h-14 rounded-lg overflow-hidden bg-black/5">
                                      <SafeImage
                                        src={
                                          importedPosts[0]?.imageUrl ||
                                          uploadedPhotos[0]?.dataUrl ||
                                          getSectorFallbackBundle({
                                            brandName: brandName || 'Brand',
                                            category: businessCategory || 'Digital Agency & Services',
                                            siteType: 'business_website',
                                            language: isAr ? 'ar' : 'en',
                                          }).heroImage
                                        }
                                        alt=""
                                        className="w-full h-full object-cover"
                                      />
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="p-4">
                              <div className="flex items-center justify-between gap-2">
                                <h3 className="text-sm font-semibold text-slate-900 truncate">
                                  {choice.code} · {isAr ? choice.nameAr : choice.name}
                                </h3>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  {isRec && (
                                    <span className="text-[11px] font-semibold text-[#4F46E5]">
                                      {isAr ? 'مُوصى به' : 'Recommended'}
                                    </span>
                                  )}
                                  {selected && (
                                    <span className="w-5 h-5 rounded-full bg-[#4F46E5] text-white flex items-center justify-center shadow-xs">
                                      <Check className="w-3 h-3" />
                                    </span>
                                  )}
                                </div>
                              </div>
                              <p className="text-xs text-slate-600 mt-1">
                                {isAr ? choice.subtitleAr : choice.subtitle}
                              </p>
                            </div>
                          </button>
                        );
                      });
                    })()}
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                      {isAr ? 'اختار قالب متجرك' : 'Select a storefront template'}
                    </h1>
                    <p className="mt-2 text-sm text-slate-600">
                      {businessCategory ? (
                        isAr ? (
                          <>
                            رشّحنالك <strong>{TEMPLATE_META_AR[recommendTemplateForCategory(businessCategory)]?.name || TEMPLATE_META[recommendTemplateForCategory(businessCategory)].name}</strong>{' '}
                            عشان مجالك <strong>{localizeCategoryToArabic(businessCategory)}</strong> — وتقدر تغيّره في أي وقت جوه معرض التصاميم.
                          </>
                        ) : (
                          <>
                            We recommended{' '}
                            <strong>{TEMPLATE_META[recommendTemplateForCategory(businessCategory)].name}</strong>{' '}
                            for <strong>{businessCategory}</strong>. You can switch anytime in the 3-Design Gallery.
                          </>
                        )
                      ) : isAr ? (
                        'اختار أقرب شكل لمنتجاتك — وتقدر تبدّل في أي وقت جوه معرض التصاميم.'
                      ) : (
                        'Choose the closest storefront style for your products — or switch anytime in the 3-Design Gallery.'
                      )}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {(() => {
                      const recTpl = businessCategory ? recommendTemplateForCategory(businessCategory) : null;
                      const ids = Object.keys(TEMPLATE_META) as TemplateId[];
                      const ordered = recTpl
                        ? [recTpl, ...ids.filter((id) => id !== recTpl)]
                        : ids;
                      return ordered.map((id) => {
                        const meta = TEMPLATE_META[id];
                        const metaAr = TEMPLATE_META_AR[id];
                        const selected = templateId === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setTemplateId(id)}
                            className={`text-start rounded-xl border overflow-hidden transition-colors ${
                              selected
                                ? 'border-[#4F46E5] ring-2 ring-[#4F46E5]/20'
                                : 'border-[#E2E8F0] hover:border-[#4F46E5]/50'
                            }`}
                          >
                            <div className="aspect-[16/9] bg-[#EEF2F7] relative">
                              <SafeImage
                                src={TEMPLATE_IMAGES[id]}
                                alt={isAr ? metaAr?.name || meta.name : meta.name}
                                className="w-full h-full object-cover"
                                fallbackTitle={isAr ? metaAr?.name || meta.name : meta.name}
                              />
                              {selected && (
                                <span className="absolute top-2 end-2 w-6 h-6 rounded-full bg-[#4F46E5] text-white flex items-center justify-center">
                                  <Check className="w-3.5 h-3.5" />
                                </span>
                              )}
                            </div>
                            <div className="p-4">
                              <div className="flex items-center justify-between gap-2">
                                <h3 className="text-sm font-semibold text-slate-900">
                                  {isAr ? metaAr?.name || meta.name : meta.name}
                                </h3>
                                {recTpl === id && (
                                  <span className="text-[11px] font-semibold text-[#4F46E5]">
                                    {isAr ? 'مُوصى به' : 'Recommended'}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-600 mt-1">
                                {isAr ? metaAr?.subtitle || meta.subtitle : meta.subtitle}
                              </p>
                            </div>
                          </button>
                        );
                      });
                    })()}
                  </div>
                </>
              )}

              <div className="pt-5 border-t border-slate-200 flex justify-end">
                <button
                  type="button"
                  onClick={() => setStep(5)}
                  className="px-6 py-2.5 text-sm font-semibold text-white bg-[#0B1220] hover:bg-slate-800 rounded-xl inline-flex items-center gap-2"
                >
                  {isAr ? 'المراجعة والإنشاء' : 'Review & Generate'}
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 6 — Generate Website */}
          {step === 5 && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                  {isAr
                    ? `جاهزين نعمل ${brandName || (siteType === 'business_website' ? 'موقعك' : 'متجرك')}!`
                    : `Ready to generate ${brandName || (siteType === 'business_website' ? 'your website' : 'your store')}`}
                </h1>
                <p className="mt-2 text-sm text-slate-600">
                  {isAr
                    ? 'هنبني هوية البراند ونصوص الصفحات والأسئلة الشائعة والـ SEO في معاينة كاملة جاهزة للمشاركة.'
                    : `Gemini AI will structure your brand identity, ${siteType === 'business_website' ? 'website' : 'storefront'} copy, FAQ, and SEO metadata into an independent multi-page preview.`}
                </p>
              </div>

              <div className="border border-slate-200 rounded-xl divide-y divide-slate-200 bg-slate-50/50 text-sm">
                <div className="px-5 py-3 flex justify-between gap-4">
                  <span className="text-slate-500">{isAr ? 'اسم البراند' : 'Brand Name'}</span>
                  <span className="font-semibold text-slate-900">{brandName || profileHandle || (isAr ? 'براند جديد' : 'New Brand')}</span>
                </div>
                <div className="px-5 py-3 flex justify-between gap-4">
                  <span className="text-slate-500">{isAr ? 'المجال' : 'Category'}</span>
                  <span className="font-medium text-slate-900">
                    {isAr
                      ? localizeCategoryToArabic(businessCategory) || (siteType === 'business_website' ? 'شركة وخدمات' : 'متجر متنوع')
                      : businessCategory || (siteType === 'business_website' ? 'Company & Services' : 'General Retail & Footwear')}
                  </span>
                </div>
                <div className="px-5 py-3 flex justify-between gap-4">
                  <span className="text-slate-500">
                    {siteType === 'business_website'
                      ? isAr ? 'ستايل التصميم' : 'Design Style'
                      : isAr ? 'القالب' : 'Template'}
                  </span>
                  <span className="font-medium text-slate-900">
                    {siteType === 'business_website'
                      ? (() => {
                          const found = WEBSITE_STYLE_CHOICES.find(
                            (c) => c.id === (selectedDirectionId || recommendWebsiteDirectionForCategory(businessCategory))
                          );
                          return isAr ? found?.nameAr || 'التحرير المؤسسي' : found?.name || 'Agency Editorial';
                        })()
                      : isAr
                        ? TEMPLATE_META_AR[templateId]?.name || TEMPLATE_META[templateId].name
                        : TEMPLATE_META[templateId].name}
                  </span>
                </div>
                <div className="px-5 py-3 flex justify-between gap-4">
                  <span className="text-slate-500">{isAr ? 'البلد واللغة والعملة' : 'Locale & Currency'}</span>
                  <span className="font-medium text-slate-900">
                    {isAr
                      ? `${localizeCountryToArabic(country)} · ${language === 'ar' ? 'العربية' : 'English'} · ${currency}`
                      : `${country} · ${language === 'ar' ? 'Arabic' : 'English'} · ${currency}`}
                  </span>
                </div>
                <div className="px-5 py-3 flex justify-between gap-4">
                  <span className="text-slate-500">{isAr ? 'الصور المتاحة' : 'Uploaded Photos'}</span>
                  <span className="font-medium text-slate-900 tabular-nums">
                    {isAr
                      ? `${importedPosts.length + uploadedPhotos.length} صورة`
                      : `${importedPosts.length + uploadedPhotos.length} images`}
                  </span>
                </div>
              </div>

              {genError && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
                  {genError}
                </div>
              )}

              {generating && (
                <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-sm font-medium text-blue-800">
                  {genStatus ||
                    (isAr
                      ? siteType === 'business_website'
                        ? 'بنجهّز موقعك...'
                        : 'بنجهّز متجرك...'
                      : siteType === 'business_website'
                        ? 'Generating your website...'
                        : 'Generating your store...')}
                </div>
              )}

              <div className="pt-4 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={generating}
                  onClick={() => createProjectPayload(false)}
                  className="px-5 py-3 text-sm font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-xl transition-colors"
                >
                  {isAr ? 'إنشاء مسودة سريعة (بدون AI)' : 'Create Manual Draft (Skip AI)'}
                </button>
                <button
                  type="button"
                  disabled={generating}
                  onClick={() => createProjectPayload(true)}
                  className="px-7 py-3 text-sm font-semibold text-white bg-[#0B1220] hover:bg-slate-800 disabled:opacity-60 rounded-xl transition-colors"
                >
                  {generating
                    ? isAr
                      ? siteType === 'business_website'
                        ? 'بنبنيلك الموقع...'
                        : 'بنبنيلك المتجر...'
                      : siteType === 'business_website'
                        ? 'Generating Website...'
                        : 'Generating Store...'
                    : isAr
                      ? siteType === 'business_website'
                        ? 'إنشاء الموقع بالذكاء الاصطناعي'
                        : 'إنشاء المتجر بالذكاء الاصطناعي'
                      : siteType === 'business_website'
                        ? 'Generate Website with AI'
                        : 'Generate Store with AI'}
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
