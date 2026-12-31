import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Gift,
  Handshake,
  Heart,
  Home,
  Instagram,
  Layers,
  MessageCircle,
  Mic,
  MicOff,
  Monitor,
  Package,
  Radio,
  Ruler,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Square,
  Star,
  Tablet,
  Tag,
  Truck,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type {
  AppLanguage,
  AppRoute,
  MarketRegion,
  OrderPaymentMethod,
  Product,
  StoreOrder,
  StoreProject,
} from '../types/store';
import {
  buildWhatsAppHref,
  isPreviewAccessible,
  resolveProjectSiteType,
  sanitizeExternalHref,
} from '../utils/storeLogic';
import {
  AVAILABILITY_AR,
  formatCurrencyPriceLocalized,
  localizeCategoryToArabic,
  localizeCountryToArabic,
} from '../utils/arabicLocale';
import { resolveWebsitePreviewData } from '../utils/sectorContent';
import {
  buildWhatsAppOrderUrl,
  calculateOrderTotals,
  EGYPT_GOVERNORATES,
  getEffectiveCommerceConfig,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
  resolveShippingZone,
  validateCoupon,
} from '../utils/commerce';
import { evaluateAutomaticOffers } from '../utils/automaticOffers';
import {
  calculatePartialCod,
  detectVerticalMode,
  pickUpsellProduct,
  VERTICAL_MODE_META,
} from '../utils/growthSuite';
import {
  calculateTieredBundlePrice,
  convertPriceForMarket,
  DEFAULT_TIERED_BUNDLES,
  getStockBadge,
  MARKET_REGIONS,
  SEASONAL_PACKS,
} from '../utils/salesBoosters';
import {
  calculateGroupBuyPrice,
  calculateOutfitBundle,
  evaluateOffer,
  findProductByLiveCode,
  formatLiveTimer,
  sanitizeAffiliateCode,
  type BuyerTrustEvaluation,
  type OfferEvaluation,
} from '../utils/brandOs';
import {
  calculateCustomBoxTotal,
  calculateFreeGiftProgress,
  calculateInstallmentSplit,
  formatGiftCardValue,
  recommendProductFromQuiz,
} from '../utils/platformSuite';
import {
  buildStructuredWhatsAppOrderText,
  computeFlashDropRemaining,
  generateStorePolicies,
  getDefaultBookingDays,
  getDefaultBookingSlots,
  pickComparePair,
  recommendClothingSize,
  toggleCompareSelection,
  toggleWishlistId,
  type FitPreference,
} from '../utils/growthToolkit';
import {
  buildStoreStructuredDataJsonLd,
  extractGoogleVerificationToken,
} from '../utils/seoToolkit';
import {
  deriveBrandColorTokens,
  getFontFamilyCss,
  getRadiusPx,
  sanitizeCustomCss,
  STORE_MOOD_OPTIONS,
} from '../utils/storeDesign';
import { SafeImage } from './SafeImage';

interface StorePreviewProps {
  lang?: AppLanguage;
  slug: string;
  initialProject?: StoreProject;
  agencyName?: string;
  previewDomain?: string;
  onNavigate: (route: AppRoute) => void;
  onOpenLeadModal: (brandName: string, projectId: string) => void;
}

type StorePage = 'home' | 'shop' | 'product' | 'funnel' | 'track' | 'about' | 'contact' | 'faq';
type ViewportMode = 'desktop' | 'tablet' | 'mobile';

interface BagItem {
  product: Product;
  variant: string;
  qty: number;
}

export function StorePreview({
  lang = 'ar',
  slug,
  initialProject,
  agencyName = 'Swift Mynd',
  previewDomain = 'preview.swiftmynd.com',
  onNavigate,
  onOpenLeadModal,
}: StorePreviewProps) {
  const isUiAr = lang === 'ar';
  const [project, setProject] = useState<StoreProject | null>(initialProject ?? null);
  const [loading, setLoading] = useState(!initialProject);
  const [error, setError] = useState('');

  const [viewport, setViewport] = useState<ViewportMode>('desktop');
  const [storePage, setStorePage] = useState<StorePage>('home');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedVariant, setSelectedVariant] = useState('');
  const [funnelQty, setFunnelQty] = useState(1);
  const [shopCategory, setShopCategory] = useState('All');
  const [bagOpen, setBagOpen] = useState(false);
  const [bagStep, setBagStep] = useState<'bag' | 'checkout' | 'done'>('bag');
  const [bag, setBag] = useState<BagItem[]>([]);
  const [copied, setCopied] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [contactSent, setContactSent] = useState(false);

  // Checkout state (shared cleanly between Bag Checkout & Single-Product Funnel)
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custGov, setCustGov] = useState(EGYPT_GOVERNORATES[0].ar);
  const [custAddress, setCustAddress] = useState('');
  const [custNotes, setCustNotes] = useState('');
  const [custPayment, setCustPayment] = useState<OrderPaymentMethod>('cod');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [orderBusy, setOrderBusy] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<StoreOrder | null>(null);
  const [bioMode, setBioMode] = useState(() => new URLSearchParams(window.location.search).get('bio') === '1');
  const [upsellAdded, setUpsellAdded] = useState(false);
  const [giftMessage, setGiftMessage] = useState('');
  const [bookingSlot, setBookingSlot] = useState('غدًا 5:00 مساءً');
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [abandonedSentPhone, setAbandonedSentPhone] = useState('');

  // Order tracking state
  const [trackPhone, setTrackPhone] = useState('');
  const [trackBusy, setTrackBusy] = useState(false);
  const [trackError, setTrackError] = useState('');
  const [trackResults, setTrackResults] = useState<StoreOrder[] | null>(null);
  const [loyaltyInfo, setLoyaltyInfo] = useState<{ pointsEarned: number; creditValue: number } | null>(null);

  // Market switcher, Tiered Bundles & PWA install prompt
  const [activeMarket, setActiveMarket] = useState<MarketRegion>('EG');
  const [selectedBundleQty, setSelectedBundleQty] = useState<number>(1);
  const [installPromptEvent, setInstallPromptEvent] = useState<{ prompt: () => Promise<void> } | null>(null);
  const [pwaInstalled, setPwaInstalled] = useState(false);

  // Brand OS interactive modes & state
  const [liveMode, setLiveMode] = useState(() => new URLSearchParams(window.location.search).get('live') === '1');
  const [liveCodeInput, setLiveCodeInput] = useState('');
  const [liveSecondsLeft, setLiveSecondsLeft] = useState(300);
  const [affiliateCode] = useState(() =>
    sanitizeAffiliateCode(new URLSearchParams(window.location.search).get('aff') || '')
  );
  const [isGroupBuy, setIsGroupBuy] = useState(() => Boolean(new URLSearchParams(window.location.search).get('group')));
  const [offerOpen, setOfferOpen] = useState(false);
  const [offerInput, setOfferInput] = useState('');
  const [offerResult, setOfferResult] = useState<OfferEvaluation | null>(null);
  const [acceptedOfferPrice, setAcceptedOfferPrice] = useState<number | null>(null);
  const [customEngravingText, setCustomEngravingText] = useState('');
  const [trustCheck, setTrustCheck] = useState<BuyerTrustEvaluation | null>(null);

  // Voice Note Checkout state (MediaRecorder with text fallback)
  const [isRecording, setIsRecording] = useState(false);
  const [voiceDurationSec, setVoiceDurationSec] = useState(0);
  const [voiceDataUrl, setVoiceDataUrl] = useState('');
  const [voiceSummary, setVoiceSummary] = useState('');
  const [voiceUnsupported, setVoiceUnsupported] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const voiceChunksRef = useRef<BlobPart[]>([]);
  const voiceTimerRef = useRef<number | null>(null);

  // Complete Platform Suite interactive state
  const [quizBudget, setQuizBudget] = useState<'low' | 'mid' | 'high'>('mid');
  const [quizGoal, setQuizGoal] = useState<'gift' | 'daily' | 'premium'>('daily');
  const [quizDone, setQuizDone] = useState(false);
  const [boxSelectedIds, setBoxSelectedIds] = useState<string[]>([]);
  const [gcBuyerRecipient, setGcBuyerRecipient] = useState('');
  const [gcBuyerValue, setGcBuyerValue] = useState(500);
  const [gcIssuedCode, setGcIssuedCode] = useState('');
  const [gcIssuing, setGcIssuing] = useState(false);
  const [stockAlertPhone, setStockAlertPhone] = useState('');
  const [stockAlertSaved, setStockAlertSaved] = useState(false);
  const [scratchOpen, setScratchOpen] = useState(false);
  const [scratchRevealed, setScratchRevealed] = useState(false);

  // Growth Toolkit (+12) interactive storefront state
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(`swift_wl_${slug}`);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [policyModalTab, setPolicyModalTab] = useState<'return' | 'shipping' | 'privacy' | null>(null);
  const [sliderPos, setSliderPos] = useState(50);
  const [sizeFinderOpen, setSizeFinderOpen] = useState(false);
  const [sizeHeight, setSizeHeight] = useState(172);
  const [sizeWeight, setSizeWeight] = useState(72);
  const [sizeFit, setSizeFit] = useState<FitPreference>('regular');
  const [contactBookingDay, setContactBookingDay] = useState(() => getDefaultBookingDays()[0]);
  const [contactBookingTime, setContactBookingTime] = useState(() => getDefaultBookingSlots()[3]);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPromptEvent(e as unknown as { prompt: () => Promise<void> });
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(!initialProject);
    fetch(`/api/preview/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error || (isUiAr ? 'رابط المعاينة مش موجود.' : 'Store preview not found.'));
          setProject(null);
        } else {
          setProject(data.project);
        }
      })
      .catch(() => {
        if (active && !initialProject) {
          setError(isUiAr ? 'ما قدرناش نحمّل المعاينة دلوقتي.' : 'Could not load store preview.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  // Inject real SEO meta tags, OpenGraph, Search Console verification & Schema.org JSON-LD
  useEffect(() => {
    if (!project) return;
    const prevTitle = document.title;
    const brand = project.analysis.brandName || 'Swift Store';
    const title = project.seo?.title?.trim() || `${brand} | ${project.analysis.businessCategory || 'Store'}`;
    const desc =
      project.seo?.metaDescription?.trim() ||
      project.pages.heroSubheadline?.trim() ||
      `تسوق منتجات ${brand} أونلاين.`;
    const ogImg = project.seo?.ogImage || project.pages.heroImage || project.products[0]?.images[0] || '';
    const keywords = (project.seo?.keywords || []).filter(Boolean).join(', ');
    const verifyToken = extractGoogleVerificationToken(project.seo?.googleVerificationCode || '');
    const robots = project.seo?.allowIndexing === false ? 'noindex, nofollow' : 'index, follow';
    const canonicalUrl = `${window.location.origin}/?preview=${encodeURIComponent(project.preview.slug)}`;

    document.title = title;

    const managedNodes: Element[] = [];
    const setMeta = (attr: 'name' | 'property', key: string, content: string) => {
      if (!content) return;
      const el = document.createElement('meta');
      el.setAttribute(attr, key);
      el.setAttribute('content', content);
      el.setAttribute('data-swift-seo', 'true');
      document.head.appendChild(el);
      managedNodes.push(el);
    };

    setMeta('name', 'description', desc);
    if (keywords) setMeta('name', 'keywords', keywords);
    setMeta('name', 'robots', robots);
    if (verifyToken) setMeta('name', 'google-site-verification', verifyToken);
    setMeta('property', 'og:type', 'website');
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', desc);
    setMeta('property', 'og:url', canonicalUrl);
    if (ogImg && !ogImg.startsWith('data:')) setMeta('property', 'og:image', ogImg);
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', desc);

    const canonical = document.createElement('link');
    canonical.rel = 'canonical';
    canonical.href = canonicalUrl;
    canonical.setAttribute('data-swift-seo', 'true');
    document.head.appendChild(canonical);
    managedNodes.push(canonical);

    const ldScript = document.createElement('script');
    ldScript.type = 'application/ld+json';
    ldScript.setAttribute('data-swift-seo', 'true');
    ldScript.textContent = JSON.stringify(buildStoreStructuredDataJsonLd(project, canonicalUrl));
    document.head.appendChild(ldScript);
    managedNodes.push(ldScript);

    return () => {
      document.title = prevTitle;
      for (const node of managedNodes) {
        node.remove();
      }
    };
  }, [project]);

  const commerce = useMemo(() => getEffectiveCommerceConfig(project), [project]);
  const verticalMode = useMemo(() => detectVerticalMode(project), [project]);

  // Support ?buy=<productId> or ?group=<productId> deep-links
  useEffect(() => {
    if (!project) return;
    const params = new URLSearchParams(window.location.search);
    const targetId = params.get('buy') || params.get('group');
    if (targetId) {
      const target = project.products.find((p) => p.id === targetId);
      if (target) {
        setSelectedProduct(target);
        setSelectedVariant(target.variations[0] || '');
        setStorePage('funnel');
        setBioMode(false);
        setLiveMode(false);
        if (params.get('group')) setIsGroupBuy(true);
      }
    }
  }, [project?.id]);

  // Live Commerce 5-minute reservation countdown timer
  useEffect(() => {
    if (!liveMode) return;
    const id = window.setInterval(() => {
      setLiveSecondsLeft((prev) => (prev > 0 ? prev - 1 : 300));
    }, 1000);
    return () => window.clearInterval(id);
  }, [liveMode]);

  // Persist wishlist per storefront slug in localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(`swift_wl_${slug}`, JSON.stringify(wishlistIds));
    } catch {
      // ignore storage quota errors
    }
  }, [slug, wishlistIds]);

  // Ticking clock for Flash Drop countdown banner
  useEffect(() => {
    if (!commerce.flashDropEnabled || !commerce.flashDropEndsAt) return;
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [commerce.flashDropEnabled, commerce.flashDropEndsAt]);

  // Debounced Cross-Store Buyer Trust Score check inside checkout
  useEffect(() => {
    if (commerce.buyerTrustShieldEnabled === false) {
      setTrustCheck(null);
      return;
    }
    const digits = custPhone.replace(/[^\d]/g, '');
    if (digits.length < 10) {
      setTrustCheck(null);
      return;
    }
    const timer = window.setTimeout(() => {
      fetch(`/api/trust-score?phone=${encodeURIComponent(custPhone)}`)
        .then((r) => r.json())
        .then((d: BuyerTrustEvaluation) => {
          if (d && typeof d.score === 'number') setTrustCheck(d);
        })
        .catch(() => {});
    }, 550);
    return () => window.clearTimeout(timer);
  }, [custPhone, commerce.buyerTrustShieldEnabled]);

  // Quietly capture abandoned checkout drafts when shopper types a valid phone
  useEffect(() => {
    if (!project) return;
    const digits = custPhone.replace(/[^\d]/g, '');
    if (digits.length < 10 || digits === abandonedSentPhone || confirmedOrder) return;
    const timer = setTimeout(() => {
      const summary = bag.length > 0
        ? bag.map((i) => `${i.product.name} ×${i.qty}`).join('، ')
        : selectedProduct?.name || project.analysis.brandName;
      const est = bag.length > 0
        ? bag.reduce((s, i) => s + (i.product.price || 0) * i.qty, 0)
        : selectedProduct?.price || 0;
      setAbandonedSentPhone(digits);
      fetch('/api/orders/abandoned', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: project.id,
          storeSlug: project.preview.slug,
          customerName: custName,
          customerPhone: custPhone,
          itemsSummary: summary,
          estimatedTotal: est,
        }),
      }).catch(() => {});
    }, 1500);
    return () => clearTimeout(timer);
  }, [custPhone, custName, bag, selectedProduct, project, abandonedSentPhone, confirmedOrder]);

  const handleCopyLink = async () => {
    const shareUrl = `${window.location.origin}/?preview=${encodeURIComponent(slug)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  if (loading) {
    return (
      <div dir={isUiAr ? 'rtl' : 'ltr'} className="min-h-screen bg-[#F6F7FB] flex items-center justify-center p-6">
        <p className="text-sm font-medium text-[#334155]">
          {isUiAr ? 'جاري تحميل المعاينة...' : 'Loading store preview...'}
        </p>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div dir={isUiAr ? 'rtl' : 'ltr'} className="min-h-screen bg-[#F6F7FB] flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-2xl font-bold text-[#0B1120]">
          {isUiAr ? 'المعاينة مش متاحة' : 'Preview Unavailable'}
        </h1>
        <p className="mt-2 text-sm text-[#334155]">
          {error || (isUiAr ? 'رابط المعاينة ده مش موجود.' : 'This storefront link does not exist.')}
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'landing' })}
          className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B1120] hover:bg-[#4F46E5] rounded-lg transition-colors"
        >
          {isUiAr ? 'رجوع للصفحة الرئيسية' : 'Back to Swift Store'}
        </button>
      </div>
    );
  }

  const isSiteAr = project.language === 'ar' || isUiAr;
  const isWebsite = resolveProjectSiteType(project) === 'business_website';

  const access = isPreviewAccessible(project.preview);
  if (!access.accessible) {
    return (
      <div dir={isUiAr ? 'rtl' : 'ltr'} className="min-h-screen bg-[#F6F7FB] flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-2xl font-bold text-[#0B1120]">
          {isUiAr
            ? access.reason === 'expired'
              ? 'انتهت صلاحية رابط المعاينة'
              : 'رابط المعاينة متوقف'
            : access.reason === 'expired'
              ? 'Preview Link Expired'
              : 'Preview Link Disabled'}
        </h1>
        <p className="mt-2 text-sm text-[#334155] max-w-md">
          {isUiAr ? (
            <>
              معاينة <strong>{project.analysis.brandName}</strong> حالياً{' '}
              {access.reason === 'expired' ? 'منتهية الصلاحية' : 'متوقفة'}. تواصل مع {agencyName} لتفعيل الرابط أو إطلاق الموقع بالكامل.
            </>
          ) : (
            <>
              The preview for <strong>{project.analysis.brandName}</strong> is currently {access.reason}. Contact {agencyName} to reactivate this preview link or launch the full store.
            </>
          )}
        </p>
        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={() => onOpenLeadModal(project.analysis.brandName, project.id)}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#4F46E5] hover:bg-[#3730A3] rounded-lg"
          >
            {isUiAr ? (isWebsite ? 'اطلب تنفيذ موقعي' : 'اطلب تنفيذ متجري') : 'Build My Online Store'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'landing' })}
            className="px-5 py-2.5 text-sm font-medium text-[#0B1120] border border-[#CBD5E1] rounded-lg bg-white"
          >
            {isUiAr ? 'الرئيسية' : 'Home'}
          </button>
        </div>
      </div>
    );
  }

  const colors = project.analysis.colors;
  const headingFont =
    isSiteAr
      ? 'font-sans'
      : project.analysis.typography === 'luxury_serif'
        ? 'font-serif'
        : 'font-display';

  const navItems: Array<{ id: StorePage; label: string }> = isWebsite
    ? [
        { id: 'home', label: isSiteAr ? 'الرئيسية' : 'Home' },
        { id: 'shop', label: isSiteAr ? 'الخدمات والأعمال' : 'Services' },
        { id: 'about', label: isSiteAr ? 'من نحن' : 'About' },
        { id: 'contact', label: isSiteAr ? 'تواصل معنا' : 'Contact' },
        { id: 'faq', label: isSiteAr ? 'الأسئلة الشائعة' : 'FAQ' },
      ]
    : [
        { id: 'home', label: isSiteAr ? 'الرئيسية' : 'Home' },
        { id: 'shop', label: isSiteAr ? 'المتجر' : 'Shop' },
        { id: 'track', label: isSiteAr ? 'تتبع طلبك' : 'Track Order' },
        { id: 'about', label: isSiteAr ? 'من نحن' : 'About' },
        { id: 'contact', label: isSiteAr ? 'تواصل معنا' : 'Contact' },
      ];

  const resolvedSiteType = resolveProjectSiteType(project);
  const resolvedPreview = resolveWebsitePreviewData(project, resolvedSiteType, isSiteAr);
  const displayLocation = isSiteAr
    ? localizeCountryToArabic(project.pages.location)
    : project.pages.location;
  const previewItems = resolvedPreview.items;
  const categories = ['All', ...Array.from(new Set(previewItems.map((p) => p.category)))];
  const filteredProducts = previewItems.filter(
    (p) => shopCategory === 'All' || p.category === shopCategory
  );

  const openProduct = (p: Product, asFunnel = false) => {
    setSelectedProduct(p);
    setSelectedVariant(p.variations[0] || '');
    setFunnelQty(1);
    setSelectedBundleQty(1);
    setConfirmedOrder(null);
    setOrderError('');
    setOfferOpen(false);
    setOfferResult(null);
    setAcceptedOfferPrice(null);
    setOfferInput('');
    setCustomEngravingText('');
    setStorePage(asFunnel ? 'funnel' : 'product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const addToBag = (p: Product, variant: string, openDrawer = true) => {
    setBag((prev) => {
      const idx = prev.findIndex((item) => item.product.id === p.id && item.variant === variant);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [...prev, { product: p, variant, qty: 1 }];
    });
    setBagStep('bag');
    if (openDrawer) setBagOpen(true);
  };

  const updateBagQty = (idx: number, delta: number) => {
    setBag((prev) =>
      prev
        .map((item, i) => (i === idx ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const bagCount = bag.reduce((sum, i) => sum + i.qty, 0);
  const bagSubtotal = bag.reduce((sum, i) => sum + (i.product.price || 0) * i.qty, 0);
  const currentZone = resolveShippingZone(custGov);
  const rawBagTotals = calculateOrderTotals({
    config: commerce,
    zone: currentZone,
    subtotal: bagSubtotal,
    couponCode: appliedCoupon,
  });
  const bagAutoOffer = evaluateAutomaticOffers(
    commerce.automaticOffers || [],
    bag.map((i) => ({
      productId: i.product.id,
      category: i.product.category,
      unitPrice: i.product.price || 0,
      qty: i.qty,
    })),
    bagSubtotal
  );
  const useBagAutoDiscount = bagAutoOffer.discountAmount > rawBagTotals.discountAmount;
  const bagDiscountAmount = useBagAutoDiscount
    ? bagAutoOffer.discountAmount
    : rawBagTotals.discountAmount;
  const bagShippingFee = bagAutoOffer.freeShippingUnlocked ? 0 : rawBagTotals.shippingFee;
  const bagTotals = {
    ...rawBagTotals,
    discountAmount: bagDiscountAmount,
    shippingFee: bagShippingFee,
    appliedCoupon: useBagAutoDiscount
      ? bagAutoOffer.appliedOfferTitles[0] || (isSiteAr ? 'عرض تلقائي' : 'Auto Offer')
      : rawBagTotals.appliedCoupon,
    total: Math.max(0, bagSubtotal - bagDiscountAmount + bagShippingFee),
  };

  const activeBundles =
    commerce.tieredBundles && commerce.tieredBundles.length > 0
      ? commerce.tieredBundles
      : DEFAULT_TIERED_BUNDLES;
  const activeBundleOption =
    activeBundles.find((b) => b.qty === selectedBundleQty) || activeBundles[0];
  const funnelUnitPrice = selectedProduct?.price || 0;
  const bundleCalc =
    commerce.bundlesEnabled !== false && activeBundleOption
      ? calculateTieredBundlePrice(funnelUnitPrice, activeBundleOption)
      : {
          regularTotal: funnelUnitPrice * funnelQty,
          finalTotal: funnelUnitPrice * funnelQty,
          savings: 0,
          effectiveUnitPrice: funnelUnitPrice,
        };
  const rawFunnelSubtotal =
    commerce.bundlesEnabled !== false ? bundleCalc.finalTotal : funnelUnitPrice * funnelQty;
  const groupBuyCalc = calculateGroupBuyPrice(
    rawFunnelSubtotal,
    commerce.groupBuyDiscountPercent ?? 20
  );
  const funnelSubtotal = isGroupBuy && commerce.groupBuyEnabled !== false
    ? groupBuyCalc.groupPrice
    : acceptedOfferPrice !== null
      ? acceptedOfferPrice
      : rawFunnelSubtotal;
  const rawFunnelTotals = calculateOrderTotals({
    config: commerce,
    zone: currentZone,
    subtotal: funnelSubtotal,
    couponCode: appliedCoupon,
  });
  const funnelTotals =
    verticalMode === 'digital_courses'
      ? {
          ...rawFunnelTotals,
          shippingFee: 0,
          total: Math.max(0, rawFunnelTotals.subtotal - rawFunnelTotals.discountAmount),
        }
      : rawFunnelTotals;

  const formatMarketPrice = (amount: number | null, sourceCurrency = project.currency) => {
    const converted = convertPriceForMarket(amount, sourceCurrency, activeMarket);
    return formatCurrencyPriceLocalized(converted.amount, converted.currency, isSiteAr);
  };

  const handleApplyCoupon = (subtotal: number) => {
    const res = validateCoupon(commerce, couponInput, subtotal);
    if (res.valid && res.coupon) {
      setAppliedCoupon(res.coupon.code);
      setCouponFeedback({
        ok: true,
        msg: isSiteAr
          ? `تم تطبيق كود ${res.coupon.code} (خصم ${res.coupon.type === 'percent' ? `${res.coupon.value}%` : formatCurrencyPriceLocalized(res.coupon.value, project.currency, true)})`
          : `Coupon ${res.coupon.code} applied!`,
      });
    } else {
      setAppliedCoupon('');
      setCouponFeedback({
        ok: false,
        msg: isSiteAr
          ? res.reason === 'min_order'
            ? `الحد الأدنى لتفعيل الكود ${formatCurrencyPriceLocalized(res.coupon?.minOrder || 0, project.currency, true)}`
            : 'كود الخصم غير صحيح أو غير مفعّل.'
          : res.reason === 'min_order'
            ? `Minimum order is ${formatCurrencyPriceLocalized(res.coupon?.minOrder || 0, project.currency, false)}`
            : 'Coupon code is invalid or inactive.',
      });
    }
  };

  const submitOrder = async (
    items: Array<{ productId: string; name: string; variant: string; qty: number; unitPrice: number }>,
    mode: 'bag' | 'funnel'
  ) => {
    setOrderError('');
    setOrderBusy(true);
    try {
      const excludedIds = items.map((i) => i.productId);
      const bump = commerce.upsellEnabled
        ? pickUpsellProduct(project.products, excludedIds, commerce.upsellDiscountPercent ?? 15)
        : null;
      const finalItems =
        upsellAdded && bump
          ? [
              ...items,
              {
                productId: bump.product.id,
                name: bump.product.name,
                variant: bump.product.variations[0] || '',
                qty: 1,
                unitPrice: bump.discountedPrice,
              },
            ]
          : items;

      const resp = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          storeSlug: project.preview.slug,
          projectId: project.id,
          customerName: custName,
          customerPhone: custPhone,
          governorate: custGov,
          address: custAddress,
          paymentMethod: custPayment,
          couponCode: appliedCoupon,
          notes: custNotes,
          giftMessage: giftMessage.trim() || undefined,
          bookingSlot: verticalMode === 'clinic_booking' ? bookingSlot : undefined,
          upsellAdded: Boolean(upsellAdded && bump),
          affiliateCode: affiliateCode || undefined,
          groupBuy: mode === 'funnel' && isGroupBuy && commerce.groupBuyEnabled !== false,
          offerPrice: mode === 'funnel' && acceptedOfferPrice !== null ? acceptedOfferPrice : undefined,
          customEngravingText: customEngravingText.trim() || undefined,
          voiceNoteSummary: voiceSummary.trim() || undefined,
          voiceNoteDurationSec: voiceDurationSec > 0 ? voiceDurationSec : undefined,
          voiceNoteDataUrl: voiceDataUrl || undefined,
          items: finalItems,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setOrderError(data.error || (isSiteAr ? 'راجع بيانات الطلب وحاول تاني.' : 'Please check your order details.'));
        return;
      }
      setConfirmedOrder(data.order);
      if (mode === 'bag') {
        setBag([]);
        setBagStep('done');
      }
    } catch {
      setOrderError(isSiteAr ? 'تعذر إرسال الطلب دلوقتي.' : 'Could not submit your order right now.');
    } finally {
      setOrderBusy(false);
    }
  };

  const handleTrackSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTrackError('');
    setTrackBusy(true);
    try {
      const resp = await fetch(
        `/api/orders/track?slug=${encodeURIComponent(project.preview.slug)}&phone=${encodeURIComponent(trackPhone)}`
      );
      const data = await resp.json();
      if (!resp.ok) {
        setTrackError(data.error || (isSiteAr ? 'اكتب رقم موبايل صحيح.' : 'Enter a valid phone number.'));
        setTrackResults(null);
        setLoyaltyInfo(null);
        return;
      }
      setTrackResults(data.orders || []);
      setLoyaltyInfo(data.loyalty || null);
    } catch {
      setTrackError(isSiteAr ? 'حصل خطأ في البحث عن الطلب.' : 'Could not search orders right now.');
    } finally {
      setTrackBusy(false);
    }
  };

  const whatsAppHref = buildWhatsAppHref(
    project.pages.whatsappNumber,
    isSiteAr
      ? `أهلاً ${project.analysis.brandName}، شفت معاينة موقعكم وعايز أستفسر عن ${isWebsite ? 'خدماتكم' : 'منتجاتكم'}.`
      : `Hi ${project.analysis.brandName}, I viewed your store preview and would like to ask about your ${isWebsite ? 'services' : 'products'}.`
  );
  const instagramHref = sanitizeExternalHref(
    project.pages.instagramHandle
      ? `https://www.instagram.com/${project.pages.instagramHandle.replace(/^@/, '')}`
      : project.socialUrl
  );

  const handleContactSubmit = (e: FormEvent) => {
    e.preventDefault();
    setContactSent(true);
  };

  const frameWidthClass =
    viewport === 'mobile'
      ? 'max-w-[390px] mx-auto shadow-2xl rounded-2xl border border-slate-300 my-6 overflow-hidden'
      : viewport === 'tablet'
        ? 'max-w-[768px] mx-auto shadow-xl rounded-xl border border-slate-300 my-6 overflow-hidden'
        : 'w-full';

  const ctaBtnLabel = isUiAr
    ? isWebsite
      ? 'اطلب تنفيذ موقعي'
      : 'اطلب تنفيذ متجري'
    : 'Build My Online Store';

  const renderOrderConfirmationCard = (order: StoreOrder, onReset?: () => void) => {
    const waUrl = buildWhatsAppOrderUrl(
      project.pages.whatsappNumber || project.pages.contactPhone,
      order,
      project.analysis.brandName,
      isSiteAr
    );
    const structuredText = buildStructuredWhatsAppOrderText({
      brandName: project.analysis.brandName,
      orderCode: order.orderCode,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      governorate: order.governorate,
      address: order.address,
      items: order.items.map((it) => ({
        name: it.name,
        qty: it.qty,
        unitPrice: it.unitPrice,
        variation: it.variant,
      })),
      subtotal: order.subtotal,
      shippingFee: order.shippingFee,
      discountAmount: order.discountAmount,
      total: order.total,
      currency: order.currency,
      bookingSlot: `${contactBookingDay} — ${contactBookingTime}`,
      notes: order.notes,
    });
    const cleanWaDigits = (project.pages.whatsappNumber || project.pages.contactPhone || '').replace(/[^\d]/g, '');
    const structuredWaUrl = cleanWaDigits
      ? `https://wa.me/${cleanWaDigits}?text=${encodeURIComponent(structuredText)}`
      : waUrl;
    return (
      <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 space-y-3 text-center">
        <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
        <p className="text-base font-extrabold">
          {isSiteAr ? `تم استلام طلبك بنجاح!` : `Order received!`}
        </p>
        <p className="text-xs opacity-80">
          {isSiteAr ? 'رقم الطلب الخاص بك للمتابعة:' : 'Your tracking order code:'}
        </p>
        <p dir="ltr" className="font-mono text-xl font-black text-emerald-800 tracking-wider">
          #{order.orderCode}
        </p>
        <div className="text-xs bg-white/80 rounded-xl p-3 text-start space-y-1 border border-emerald-200/70">
          <div className="flex justify-between">
            <span>{isSiteAr ? 'الإجمالي:' : 'Total:'}</span>
            <strong className="font-mono">
              {formatCurrencyPriceLocalized(order.total, order.currency, isSiteAr)}
            </strong>
          </div>
          <div className="flex justify-between">
            <span>{isSiteAr ? 'الدفع:' : 'Payment:'}</span>
            <strong>{PAYMENT_METHOD_LABELS[order.paymentMethod][isSiteAr ? 'ar' : 'en']}</strong>
          </div>
          <div className="flex justify-between">
            <span>{isSiteAr ? 'المحافظة:' : 'Governorate:'}</span>
            <strong>{order.governorate}</strong>
          </div>
        </div>
        {(structuredWaUrl || waUrl) && (
          <a
            href={structuredWaUrl || waUrl || undefined}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2.5 px-4 text-xs font-bold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-xl inline-flex items-center justify-center gap-1.5"
          >
            <MessageCircle className="w-4 h-4" />
            {isSiteAr ? 'ابعت ملخص الأوردر المنظم على واتساب' : 'Send structured order on WhatsApp'}
          </a>
        )}
        <button
          type="button"
          onClick={() => {
            setTrackPhone(order.customerPhone);
            setBagOpen(false);
            setStorePage('track');
          }}
          className="w-full py-2 text-xs font-semibold text-emerald-800 hover:underline"
        >
          {isSiteAr ? 'تتبع حالة طلبك ←' : 'Track your order →'}
        </button>
        {onReset && (
          <button type="button" onClick={onReset} className="text-xs text-slate-600 underline">
            {isSiteAr ? 'طلب جديد' : 'Place another order'}
          </button>
        )}
      </div>
    );
  };

  const renderCheckoutFormFields = (
    subtotal: number,
    totals: ReturnType<typeof calculateOrderTotals>,
    submitLabel: string,
    onSubmit: () => void
  ) => {
    const bump =
      commerce.upsellEnabled !== false
        ? pickUpsellProduct(
            project.products,
            bag.length > 0 ? bag.map((i) => i.product.id) : selectedProduct ? [selectedProduct.id] : [],
            commerce.upsellDiscountPercent ?? 15
          )
        : null;
    const effectiveSubtotal = upsellAdded && bump ? subtotal + bump.discountedPrice : subtotal;
    const effectiveTotals =
      upsellAdded && bump
        ? calculateOrderTotals({
            config: commerce,
            zone: resolveShippingZone(custGov),
            subtotal: effectiveSubtotal,
            couponCode: appliedCoupon,
          })
        : totals;
    const remainingFree =
      commerce.freeShippingThreshold > 0
        ? Math.max(0, commerce.freeShippingThreshold - Math.max(0, effectiveSubtotal - effectiveTotals.discountAmount))
        : 0;
    const paymentMethods: OrderPaymentMethod[] =
      commerce.partialCodEnabled !== false
        ? ['cod', 'partial_cod', 'instapay', 'vodafone_cash']
        : ['cod', 'instapay', 'vodafone_cash'];
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
        className="space-y-3"
      >
        {commerce.freeShippingThreshold > 0 && (
          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-medium text-emerald-800 flex items-center gap-1.5">
            <Truck className="w-3.5 h-3.5 shrink-0" />
            {remainingFree === 0
              ? isSiteAr
                ? 'مبروك! حصلت على شحن مجاني على الطلب ده.'
                : 'You unlocked free shipping!'
              : isSiteAr
                ? `زوّد ${formatMarketPrice(remainingFree)} عشان تاخد شحن مجاني`
                : `Add ${formatMarketPrice(remainingFree)} more for free shipping`}
          </div>
        )}

        {/* Free Gift Progress Bar */}
        {commerce.freeGiftEnabled !== false && (() => {
          const giftProg = calculateFreeGiftProgress(
            Math.max(0, effectiveSubtotal - effectiveTotals.discountAmount),
            commerce.freeGiftThreshold ?? 1200
          );
          return (
            <div className="p-2.5 rounded-xl bg-[#F5F3FF] border border-[#DDD6FE] space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#4C1D95]">
                <span className="inline-flex items-center gap-1">
                  <Gift className="w-3.5 h-3.5" />
                  {giftProg.unlocked
                    ? isSiteAr
                      ? `مبروك! هديتك المجانية (${commerce.freeGiftLabel}) اتفعّلت`
                      : `Unlocked free gift: ${commerce.freeGiftLabel}`
                    : isSiteAr
                      ? `باقي ${formatMarketPrice(giftProg.remaining)} وتاخد ${commerce.freeGiftLabel}`
                      : `Add ${formatMarketPrice(giftProg.remaining)} for a free gift`}
                </span>
                <span className="tabular-nums">{giftProg.percent}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-white overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-[#2563EB] to-[#6D28D9] transition-all"
                  style={{ width: `${giftProg.percent}%` }}
                />
              </div>
            </div>
          );
        })()}

        {orderError && (
          <p className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {orderError}
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold mb-1">
              {isSiteAr ? 'الاسم بالكامل' : 'Full Name'}
            </label>
            <input
              type="text"
              required
              value={custName}
              onChange={(e) => setCustName(e.target.value)}
              placeholder={isSiteAr ? 'أحمد محمد' : 'Omar Hassan'}
              className="w-full px-3 py-2 text-xs border border-black/15 rounded-lg bg-white text-slate-900"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold mb-1">
              {isSiteAr ? 'رقم الموبايل / واتساب' : 'Phone / WhatsApp'}
            </label>
            <input
              type="tel"
              dir="ltr"
              required
              value={custPhone}
              onChange={(e) => setCustPhone(e.target.value)}
              placeholder="01001234567"
              className={`w-full px-3 py-2 text-xs border border-black/15 rounded-lg bg-white text-slate-900 ${isSiteAr ? 'text-right' : ''}`}
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold mb-1">
            {isSiteAr ? 'المحافظة' : 'Governorate'}
          </label>
          <select
            value={custGov}
            onChange={(e) => setCustGov(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-black/15 rounded-lg bg-white text-slate-900"
          >
            {EGYPT_GOVERNORATES.map((g) => (
              <option key={g.id} value={isSiteAr ? g.ar : g.en}>
                {isSiteAr ? g.ar : g.en} ({formatCurrencyPriceLocalized(commerce.shippingRates[g.zone], project.currency, isSiteAr)})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold mb-1">
            {isSiteAr ? 'العنوان بالتفصيل' : 'Delivery Address'}
          </label>
          <input
            type="text"
            required
            value={custAddress}
            onChange={(e) => setCustAddress(e.target.value)}
            placeholder={isSiteAr ? 'الشارع، رقم العمارة، الدور، الشقة' : 'Street, building, floor, apartment'}
            className="w-full px-3 py-2 text-xs border border-black/15 rounded-lg bg-white text-slate-900"
          />
        </div>

        {/* Coupon code input */}
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold">
            {isSiteAr ? 'كود الخصم (اختياري)' : 'Coupon code (optional)'}
          </label>
          <div className="flex gap-1.5">
            <input
              type="text"
              dir="ltr"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              placeholder={commerce.coupons[0]?.code || 'WELCOME10'}
              className="flex-1 px-3 py-2 text-xs font-mono border border-black/15 rounded-lg bg-white text-slate-900 uppercase"
            />
            <button
              type="button"
              onClick={() => handleApplyCoupon(subtotal)}
              className="px-3 py-2 text-xs font-bold rounded-lg bg-slate-900 text-white hover:bg-slate-700 inline-flex items-center gap-1"
            >
              <Tag className="w-3 h-3" />
              {isSiteAr ? 'تطبيق' : 'Apply'}
            </button>
          </div>
          {couponFeedback && (
            <p className={`text-[11px] font-medium ${couponFeedback.ok ? 'text-emerald-700' : 'text-rose-600'}`}>
              {couponFeedback.msg}
            </p>
          )}
        </div>

        {/* Payment method (including Partial COD shipping deposit!) */}
        <div>
          <p className="text-[11px] font-semibold mb-1.5">
            {isSiteAr ? 'طريقة الدفع' : 'Payment Method'}
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {paymentMethods.map((pm) => (
              <button
                key={pm}
                type="button"
                onClick={() => setCustPayment(pm)}
                className={`px-2 py-2 text-[10.5px] font-bold rounded-lg border transition-colors ${
                  custPayment === pm
                    ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5]'
                    : 'border-black/15 bg-white text-slate-700'
                }`}
              >
                {PAYMENT_METHOD_LABELS[pm][isSiteAr ? 'ar' : 'en']}
              </button>
            ))}
          </div>
          {custPayment === 'partial_cod' && (() => {
            const split = calculatePartialCod(effectiveTotals.total, effectiveTotals.shippingFee);
            return (
              <div className="mt-2 p-2.5 rounded-lg bg-[#EEF2FF] border border-[#C7D2FE] text-[11px] text-[#312E81] flex justify-between gap-2">
                <span>
                  {isSiteAr ? 'تحويل الآن (عربون الشحن):' : 'Pay deposit now:'}{' '}
                  <strong>{formatCurrencyPriceLocalized(split.depositNow, project.currency, isSiteAr)}</strong>
                </span>
                <span>
                  {isSiteAr ? 'عند الاستلام:' : 'On delivery:'}{' '}
                  <strong>{formatCurrencyPriceLocalized(split.remainingOnDelivery, project.currency, isSiteAr)}</strong>
                </span>
              </div>
            );
          })()}
        </div>

        {/* Cross-Store Buyer Trust Warning / Verified Badge */}
        {commerce.buyerTrustShieldEnabled !== false && trustCheck && (
          <div
            className={`p-2.5 rounded-xl border text-[11px] flex items-start justify-between gap-2 ${
              trustCheck.requireDeposit
                ? 'bg-amber-50 border-amber-300 text-amber-900'
                : trustCheck.tier === 'trusted'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-[#EEF2FF] border-[#C7D2FE] text-[#1E1B4B]'
            }`}
          >
            <div className="flex items-start gap-2">
              {trustCheck.requireDeposit ? (
                <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5">
                <p className="font-bold">
                  {isSiteAr
                    ? `تقييم الاستلام: ${trustCheck.score}/100`
                    : `Delivery Trust Score: ${trustCheck.score}/100`}
                </p>
                <p className="opacity-90">{isSiteAr ? trustCheck.messageAr : trustCheck.messageEn}</p>
              </div>
            </div>
            {trustCheck.requireDeposit && custPayment !== 'partial_cod' && (
              <button
                type="button"
                onClick={() => setCustPayment('partial_cod')}
                className="px-2 py-1 rounded bg-amber-600 text-white text-[10px] font-bold shrink-0"
              >
                {isSiteAr ? 'تفعيل العربون' : 'Use Deposit'}
              </button>
            )}
          </div>
        )}

        {/* Voice Note Checkout (MediaRecorder with clean text fallback) */}
        {commerce.voiceCheckoutEnabled !== false && (
          <div className="p-2.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0B1120]">
                <Mic className="w-3.5 h-3.5 text-[#4F46E5]" />
                {isSiteAr ? 'اشرح طلبك أو عنوانك بفويس نوت (اختياري)' : 'Record Voice Note (optional)'}
              </span>
              {!isRecording ? (
                <button
                  type="button"
                  onClick={async () => {
                    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
                      setVoiceUnsupported(true);
                      return;
                    }
                    try {
                      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                      const recorder = new MediaRecorder(stream);
                      voiceChunksRef.current = [];
                      recorder.ondataavailable = (ev) => {
                        if (ev.data.size > 0) voiceChunksRef.current.push(ev.data);
                      };
                      recorder.onstop = () => {
                        stream.getTracks().forEach((t) => t.stop());
                        const blob = new Blob(voiceChunksRef.current, { type: 'audio/webm' });
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          if (typeof reader.result === 'string') setVoiceDataUrl(reader.result);
                        };
                        reader.readAsDataURL(blob);
                      };
                      mediaRecorderRef.current = recorder;
                      recorder.start();
                      setVoiceDurationSec(0);
                      setIsRecording(true);
                      voiceTimerRef.current = window.setInterval(() => {
                        setVoiceDurationSec((s) => s + 1);
                      }, 1000);
                    } catch {
                      setVoiceUnsupported(true);
                    }
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#4F46E5] text-white text-[10.5px] font-bold inline-flex items-center gap-1"
                >
                  <Mic className="w-3 h-3" />
                  {voiceDataUrl
                    ? isSiteAr ? 'إعادة التسجيل' : 'Re-record'
                    : isSiteAr ? 'سجّل صوتك' : 'Record'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    mediaRecorderRef.current?.stop();
                    setIsRecording(false);
                    if (voiceTimerRef.current) window.clearInterval(voiceTimerRef.current);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[10.5px] font-bold inline-flex items-center gap-1"
                >
                  <Square className="w-3 h-3" />
                  {formatLiveTimer(voiceDurationSec)} · {isSiteAr ? 'إيقاف' : 'Stop'}
                </button>
              )}
            </div>
            {voiceDataUrl && (
              <div className="flex items-center justify-between gap-2 text-[10.5px] text-emerald-700 font-semibold">
                <span>
                  {isSiteAr
                    ? `تم تسجيل رسالة صوتية (${formatLiveTimer(voiceDurationSec)})`
                    : `Voice note attached (${formatLiveTimer(voiceDurationSec)})`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setVoiceDataUrl('');
                    setVoiceDurationSec(0);
                  }}
                  className="text-rose-600 underline"
                >
                  {isSiteAr ? 'حذف' : 'Remove'}
                </button>
              </div>
            )}
            {(voiceUnsupported || voiceSummary) && (
              <div className="space-y-1">
                {voiceUnsupported && (
                  <p className="text-[10px] text-slate-500 inline-flex items-center gap-1">
                    <MicOff className="w-3 h-3" />
                    {isSiteAr
                      ? 'المايك غير متاح هنا — اكتب وصفك الصوتي السريع وهنوصله للمندوب.'
                      : 'Microphone unavailable — type a quick voice note summary instead.'}
                  </p>
                )}
                <input
                  type="text"
                  value={voiceSummary}
                  onChange={(e) => setVoiceSummary(e.target.value)}
                  placeholder={isSiteAr ? 'مثال: العنوان جنب صيدلية كذا والاتصال بعد 6 مساءً' : 'e.g. Call after 6 PM near main gate'}
                  className="w-full px-2.5 py-1.5 text-[11px] border border-black/15 rounded-lg bg-white text-slate-900"
                />
              </div>
            )}
          </div>
        )}

        {/* Vertical-Smart Checkout Widgets */}
        {(verticalMode === 'gift_store' || commerce.giftWrapEnabled) && (
          <div className="p-2.5 rounded-xl bg-[#F5F3FF] border border-[#DDD6FE] space-y-1.5">
            <label className="flex items-center gap-1.5 text-[11px] font-bold text-[#4C1D95]">
              <Gift className="w-3.5 h-3.5" />
              {isSiteAr ? 'رسالة كارت الإهداء والتغليف (اختياري)' : 'Gift Card Message (optional)'}
            </label>
            <input
              type="text"
              value={giftMessage}
              onChange={(e) => setGiftMessage(e.target.value)}
              placeholder={isSiteAr ? 'اكتب رسالتك هنا...' : 'Write your gift note...'}
              className="w-full px-3 py-1.5 text-xs border border-[#C4B5FD] rounded-lg bg-white text-slate-900"
            />
          </div>
        )}

        {verticalMode === 'clinic_booking' && (
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold">
              {isSiteAr ? 'اختر الموعد المناسب' : 'Preferred Appointment Slot'}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(isSiteAr
                ? ['غدًا 5:00 مساءً', 'غدًا 7:00 مساءً', 'بعد غد 3:00 مساءً']
                : ['Tomorrow 5 PM', 'Tomorrow 7 PM', 'In 2 days 3 PM']
              ).map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setBookingSlot(slot)}
                  className={`px-2.5 py-1.5 text-[10.5px] font-bold rounded-lg border ${
                    bookingSlot === slot
                      ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5]'
                      : 'border-black/15 bg-white text-slate-700'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Smart Upsell / Order Bump */}
        {commerce.upsellEnabled !== false && (() => {
          const bump = pickUpsellProduct(
            project.products,
            bag.length > 0 ? bag.map((i) => i.product.id) : selectedProduct ? [selectedProduct.id] : [],
            commerce.upsellDiscountPercent ?? 15
          );
          if (!bump) return null;
          return (
            <label className="flex items-start gap-2.5 p-3 rounded-xl border-2 border-dashed border-[#6D28D9]/45 bg-[#F5F3FF] cursor-pointer">
              <input
                type="checkbox"
                checked={upsellAdded}
                onChange={(e) => setUpsellAdded(e.target.checked)}
                className="mt-0.5 accent-[#6D28D9]"
              />
              <div className="text-[11px] leading-relaxed">
                <p className="font-bold text-[#312E81]">
                  {isSiteAr
                    ? `عرض خاص: أضف «${bump.product.name}» بخصم ${commerce.upsellDiscountPercent ?? 15}%`
                    : `Special offer: Add ${bump.product.name} (${commerce.upsellDiscountPercent ?? 15}% off)`}
                </p>
                <p className="text-[#475569]">
                  <span className="line-through opacity-70 me-1">
                    {formatCurrencyPriceLocalized(bump.originalPrice, project.currency, isSiteAr)}
                  </span>
                  <strong className="text-[#4F46E5]">
                    {formatCurrencyPriceLocalized(bump.discountedPrice, project.currency, isSiteAr)}
                  </strong>
                </p>
              </div>
            </label>
          );
        })()}

        <div>
          <input
            type="text"
            value={custNotes}
            onChange={(e) => setCustNotes(e.target.value)}
            placeholder={
              verticalMode === 'restaurant_qr'
                ? isSiteAr ? 'رقم الترابيزة أو ملاحظات الطلب' : 'Table # or kitchen notes'
                : isSiteAr ? 'ملاحظات للمندوب (اختياري)' : 'Delivery notes (optional)'
            }
            className="w-full px-3 py-2 text-xs border border-black/15 rounded-lg bg-white text-slate-900"
          />
        </div>

        {/* Totals breakdown */}
        <div className="p-3 rounded-xl bg-black/[0.03] border border-black/10 text-xs space-y-1.5">
          <div className="flex justify-between">
            <span className="opacity-75">{isSiteAr ? 'قيمة المنتجات' : 'Subtotal'}</span>
            <span className="font-mono tabular-nums">
              {formatCurrencyPriceLocalized(effectiveTotals.subtotal, project.currency, isSiteAr)}
            </span>
          </div>
          {effectiveTotals.discountAmount > 0 && (
            <div className="flex justify-between text-emerald-700 font-semibold">
              <span>
                {effectiveTotals.appliedCoupon
                  ? isSiteAr
                    ? `خصم (${effectiveTotals.appliedCoupon})`
                    : `Discount (${effectiveTotals.appliedCoupon})`
                  : isSiteAr
                    ? 'خصم تلقائي'
                    : 'Auto Discount'}
              </span>
              <span className="font-mono tabular-nums">
                -{formatCurrencyPriceLocalized(effectiveTotals.discountAmount, project.currency, isSiteAr)}
              </span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="opacity-75">{isSiteAr ? 'مصاريف الشحن' : 'Shipping'}</span>
            <span className="font-mono tabular-nums">
              {effectiveTotals.shippingFee === 0
                ? isSiteAr
                  ? 'مجاني'
                  : 'Free'
                : formatCurrencyPriceLocalized(effectiveTotals.shippingFee, project.currency, isSiteAr)}
            </span>
          </div>
          <div className="flex justify-between pt-1.5 border-t border-black/10 text-sm font-extrabold">
            <span>{isSiteAr ? 'الإجمالي النهائي' : 'Total'}</span>
            <span className="font-mono tabular-nums">
              {formatCurrencyPriceLocalized(effectiveTotals.total, project.currency, isSiteAr)}
            </span>
          </div>
        </div>

        <button
          type="submit"
          disabled={orderBusy}
          style={{ backgroundColor: colors.primary }}
          className="w-full py-3 px-4 text-xs sm:text-sm font-bold text-white rounded-xl hover:opacity-90 disabled:opacity-60 transition-opacity"
        >
          {orderBusy ? (isSiteAr ? 'جاري تسجيل الطلب...' : 'Placing order...') : submitLabel}
        </button>
      </form>
    );
  };

  return (
    <div
      dir={isUiAr ? 'rtl' : 'ltr'}
      data-meta-pixel={commerce.metaPixelId || undefined}
      data-tiktok-pixel={commerce.tiktokPixelId || undefined}
      className="min-h-screen bg-[#E2E8F0] flex flex-col"
    >
      {/* Sticky Agency Preview Chrome */}
      <div className="sticky top-0 z-40 bg-[#0B1120] text-white border-b border-[#1E293B] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'landing' })}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white whitespace-nowrap transition-colors"
          >
            <Home className="w-3.5 h-3.5 shrink-0" />
            {isUiAr ? 'العودة للمنصة' : 'Back to Platform'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'website-builder', projectId: project.id })}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#CBD5E1] hover:text-white whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
            {isUiAr ? 'المحرر' : 'Editor'}
          </button>
          <span className="text-[#334155] hidden sm:inline">|</span>
          <span dir="ltr" className="font-mono text-xs text-[#CBD5E1] truncate max-w-[200px] sm:max-w-xs inline-block">
            {commerce.customDomain || `${previewDomain}/${project.preview.slug}`}
          </span>
          <button
            type="button"
            onClick={handleCopyLink}
            aria-label={isUiAr ? 'نسخ رابط المعاينة' : 'Copy preview link'}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#93C5FD] hover:text-white whitespace-nowrap"
          >
            {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            {isUiAr ? (copied ? 'تم النسخ' : 'نسخ اللينك') : copied ? 'Copied' : 'Copy link'}
          </button>
        </div>

        <div
          className="hidden md:flex items-center gap-1 bg-[#111827] p-1 rounded-lg border border-[#334155]"
          role="group"
          aria-label={isUiAr ? 'حجم الشاشة' : 'Preview viewport'}
        >
          {([
            { id: 'desktop', icon: Monitor, label: isUiAr ? 'كمبيوتر' : 'Desktop' },
            { id: 'tablet', icon: Tablet, label: isUiAr ? 'تابلت' : 'Tablet' },
            { id: 'mobile', icon: Smartphone, label: isUiAr ? 'موبايل' : 'Mobile' },
          ] as const).map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setViewport(id)}
              aria-label={label}
              className={`px-2.5 py-1 rounded text-xs inline-flex items-center gap-1 transition-colors ${
                viewport === id ? 'bg-[#4F46E5] text-white' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">{label}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setBioMode((prev) => !prev);
              setLiveMode(false);
            }}
            className={`px-3 py-1 rounded text-xs font-semibold transition-colors ${
              bioMode
                ? 'bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-white'
                : 'text-[#CBD5E1] hover:text-white border border-[#334155]'
            }`}
          >
            {isUiAr ? 'Bio Link' : 'Bio Link'}
          </button>
          {!isWebsite && commerce.liveModeEnabled !== false && (
            <button
              type="button"
              onClick={() => {
                setLiveMode((prev) => !prev);
                setBioMode(false);
              }}
              className={`px-3 py-1 rounded text-xs font-semibold transition-colors inline-flex items-center gap-1 ${
                liveMode
                  ? 'bg-rose-600 text-white'
                  : 'text-[#FDA4AF] hover:text-white border border-rose-500/40'
              }`}
            >
              <Radio className="w-3 h-3" />
              {isUiAr ? 'لايف' : 'Live'}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isWebsite && (commerce.enabledMarkets || ['EG', 'SA', 'AE']).length > 1 && (
            <div className="hidden sm:flex items-center gap-0.5 bg-[#111827] p-0.5 rounded-lg border border-[#334155]">
              {(commerce.enabledMarkets || ['EG', 'SA', 'AE']).map((mId) => {
                const m = MARKET_REGIONS[mId];
                return (
                  <button
                    key={mId}
                    type="button"
                    onClick={() => setActiveMarket(mId)}
                    className={`px-2 py-1 rounded text-[11px] font-bold transition-colors ${
                      activeMarket === mId ? 'bg-[#4F46E5] text-white' : 'text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    {m.flag} {mId}
                  </button>
                );
              })}
            </div>
          )}

          {commerce.pwaEnabled !== false && !pwaInstalled && (
            <button
              type="button"
              onClick={async () => {
                if (installPromptEvent) {
                  await installPromptEvent.prompt();
                  setPwaInstalled(true);
                } else {
                  setPwaInstalled(true);
                }
              }}
              className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold text-[#93C5FD] border border-[#334155] hover:border-[#4F46E5] rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3 h-3" />
              {isUiAr ? 'تثبيت التطبيق' : 'Install App'}
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenLeadModal(project.analysis.brandName, project.id)}
            className="px-4 py-1.5 text-xs font-semibold text-[#0B1120] bg-white hover:bg-[#EEF2FF] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {ctaBtnLabel}
          </button>
        </div>
      </div>

      {/* Shoppable Link-in-Bio Mode (Instagram/TikTok Mobile-First Grid!) */}
      {bioMode && (
        <div dir={isSiteAr ? 'rtl' : 'ltr'} className="flex-1 bg-gradient-to-b from-[#0B1120] via-[#111827] to-[#1E1B4B] py-10 px-4">
          <div className="max-w-md mx-auto space-y-5">
            <div className="text-center text-white space-y-2">
              <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-l from-[#2563EB] to-[#6D28D9] flex items-center justify-center text-2xl font-extrabold shadow-xl">
                {project.analysis.brandName.slice(0, 2).toUpperCase()}
              </div>
              <h1 className="text-xl font-extrabold">{project.analysis.brandName}</h1>
              <p className="text-xs text-[#CBD5E1]">{project.analysis.businessCategory}</p>
              <span className="inline-block px-2.5 py-0.5 text-[11px] font-bold rounded bg-white/10 text-[#93C5FD]">
                {VERTICAL_MODE_META[verticalMode][isSiteAr ? 'arBadge' : 'enBadge']}
              </span>
              <div className="flex justify-center gap-2 pt-2">
                {whatsAppHref && (
                  <a
                    href={whatsAppHref}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 text-xs font-bold rounded-full bg-[#16A34A] text-white inline-flex items-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    {isSiteAr ? 'واتساب' : 'WhatsApp'}
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setBioMode(false)}
                  className="px-4 py-2 text-xs font-bold rounded-full bg-white text-[#0B1120]"
                >
                  {isSiteAr ? 'افتح المتجر الكامل' : 'Full Store'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {project.products.map((prod, idx) => {
                const spanFull = project.products.length % 2 === 1 && idx === project.products.length - 1;
                return (
                  <div
                    key={prod.id}
                    className={`bg-white rounded-2xl overflow-hidden shadow-lg flex flex-col ${spanFull ? 'col-span-2' : ''}`}
                  >
                    <div className={`${spanFull ? 'aspect-[16/9]' : 'aspect-square'} relative bg-slate-100`}>
                      <SafeImage src={prod.images[0] || project.pages.heroImage} alt={prod.name} className="w-full h-full object-cover" />
                      {!isWebsite && (
                        <span className="absolute bottom-2 start-2 px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-[#0B1120]/85 text-white">
                          {formatCurrencyPriceLocalized(prod.price, prod.currency, isSiteAr)}
                        </span>
                      )}
                    </div>
                    <div className="p-3 flex flex-col gap-2 flex-1">
                      <p dir="auto" className="text-xs font-bold text-[#0B1120] line-clamp-2">{prod.name}</p>
                      <button
                        type="button"
                        onClick={() => {
                          setBioMode(false);
                          openProduct(prod, !isWebsite);
                        }}
                        className="mt-auto w-full py-2 text-[11px] font-bold text-white bg-gradient-to-l from-[#2563EB] to-[#6D28D9] rounded-lg"
                      >
                        {isWebsite ? (isSiteAr ? 'التفاصيل' : 'Details') : isSiteAr ? 'اطلب الآن' : 'Buy Now'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Live Commerce Mode (TikTok / Instagram Live numbered codes & 5-minute reservation countdown!) */}
      {liveMode && !isWebsite && (
        <div dir={isSiteAr ? 'rtl' : 'ltr'} className="flex-1 bg-[#0B1120] text-white py-8 px-4 sm:px-6">
          <div className="max-w-5xl mx-auto space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-l from-[#1E1B4B] to-[#0F172A] border border-white/10">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 text-xs font-bold text-rose-300">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                  {isSiteAr ? `بث مباشر — ${project.analysis.brandName}` : `LIVE DROP — ${project.analysis.brandName}`}
                </div>
                <h1 className="text-xl sm:text-2xl font-extrabold">
                  {isSiteAr ? 'اكتب كود القطعة أو اضغط عليها للحجز السريع' : 'Enter a drop code or tap an item to claim'}
                </h1>
              </div>

              <div className="flex items-center gap-3">
                <div className="px-4 py-2 rounded-xl bg-black/40 border border-rose-400/40 text-center">
                  <p className="text-[10px] text-rose-200 flex items-center justify-center gap-1">
                    <Clock className="w-3 h-3" />
                    {isSiteAr ? 'مؤقت الحجز' : 'Hold timer'}
                  </p>
                  <p className="text-xl font-black tabular-nums text-white">{formatLiveTimer(liveSecondsLeft)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setLiveMode(false)}
                  className="px-3.5 py-2 rounded-xl bg-white text-[#0B1120] text-xs font-bold"
                >
                  {isSiteAr ? 'المتجر الكامل' : 'Full Store'}
                </button>
              </div>
            </div>

            {/* Fast Code Lookup */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const match = findProductByLiveCode(project.products, liveCodeInput);
                if (match) {
                  setLiveMode(false);
                  openProduct(match.product, true);
                }
              }}
              className="flex flex-wrap items-center gap-2.5 p-3 rounded-2xl bg-[#111827] border border-white/10"
            >
              <input
                type="text"
                dir="auto"
                value={liveCodeInput}
                onChange={(e) => setLiveCodeInput(e.target.value)}
                placeholder={isSiteAr ? 'اكتب الكود (#1، #2...)' : 'Type code (#1, #2...)'}
                className="flex-1 min-w-[180px] px-4 py-2.5 rounded-xl bg-[#0B1120] border border-[#334155] text-sm text-white text-start focus:outline-none focus:border-[#6D28D9]"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-white text-xs font-bold"
              >
                {isSiteAr ? 'احجز الكود فوراً' : 'Claim Code Now'}
              </button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {project.products.map((prod, idx) => (
                <div
                  key={prod.id}
                  className="rounded-2xl bg-[#111827] border border-white/10 overflow-hidden flex flex-col"
                >
                  <div className="aspect-[4/3] relative bg-slate-900">
                    <SafeImage
                      src={prod.images[0] || project.pages.heroImage}
                      alt={prod.name}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2.5 start-2.5 px-3 py-1 rounded-full text-xs font-black bg-rose-600 text-white shadow-lg">
                      #{idx + 1}
                    </span>
                    <span className="absolute bottom-2.5 end-2.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#0B1120]/85 text-white tabular-nums">
                      {formatMarketPrice(prod.price, prod.currency)}
                    </span>
                  </div>
                  <div className="p-4 flex flex-col gap-3 flex-1">
                    <p dir="auto" className="text-sm font-bold text-white line-clamp-2">{prod.name}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setLiveMode(false);
                        openProduct(prod, true);
                      }}
                      className="mt-auto w-full py-2.5 rounded-xl text-xs font-bold bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-white hover:opacity-95"
                    >
                      {isSiteAr ? `اطلب كود #${idx + 1} الآن` : `Claim #${idx + 1} Now`}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Rendered Independent Storefront / Website */}
      <div className={`flex-1 ${bioMode || liveMode ? 'hidden' : ''}`}>
        {affiliateCode && !isWebsite && (
          <div className="bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-white text-center py-2 px-4 text-xs font-bold">
            {isSiteAr
              ? `أنت تتسوق عبر متجر صانع المحتوى بكود: ${affiliateCode}`
              : `Shopping via creator store code: ${affiliateCode}`}
          </div>
        )}
        <div
          dir={isSiteAr ? 'rtl' : 'ltr'}
          data-swift-store-design="true"
          style={(() => {
            const sd = commerce.storeDesign;
            const moodObj = sd
              ? STORE_MOOD_OPTIONS.find((m) => m.id === sd.storeMood)
              : undefined;
            const tokens = sd ? deriveBrandColorTokens(sd.primaryColor) : null;
            const bg = sd
              ? moodObj?.isDark
                ? moodObj.bgHint
                : sd.pageBg === 'brand_tint' && tokens
                  ? tokens.tint
                  : sd.storeMood !== 'default' && moodObj
                    ? moodObj.bgHint
                    : colors.surface
              : colors.surface;
            const fg = moodObj?.isDark ? '#F8FAFC' : colors.text;
            const font = sd
              ? getFontFamilyCss(sd.bodyFont)
              : commerce.diyFontFamily
                ? `"${commerce.diyFontFamily}", "IBM Plex Sans Arabic", ui-sans-serif, system-ui, sans-serif`
                : isSiteAr
                  ? '"IBM Plex Sans Arabic", "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif'
                  : undefined;
            return {
              backgroundColor: bg,
              color: fg,
              fontFamily: font,
              '--swift-brand-primary': tokens?.primary || colors.primary,
              '--swift-brand-radius': sd ? `${getRadiusPx(sd.radiusPreset)}px` : '14px',
            } as React.CSSProperties;
          })()}
          className={`min-h-[calc(100vh-52px)] flex flex-col transition-all duration-200 ${frameWidthClass}`}
        >
          {commerce.storeDesign?.customCss && bagStep !== 'checkout' && (
            <style>{sanitizeCustomCss(commerce.storeDesign.customCss)}</style>
          )}
          {/* Timed Flash Drop Countdown Banner */}
          {commerce.flashDropEnabled && (() => {
            const flash = computeFlashDropRemaining(commerce.flashDropEndsAt, nowTick);
            if (!flash.active) return null;
            return (
              <div className="bg-[#0B1120] text-white px-4 py-2 flex flex-wrap items-center justify-center gap-3 text-xs font-bold border-b border-white/10">
                <span className="inline-flex items-center gap-1.5 text-amber-300">
                  <Clock className="w-3.5 h-3.5" />
                  <span dir="auto">{commerce.flashDropTitle || (isSiteAr ? 'عرض محدود الوقت' : 'Flash Drop')}</span>
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-400 text-[#0B1120] text-[10.5px] font-extrabold">
                  {isSiteAr ? `خصم ${commerce.flashDropDiscountPercent ?? 20}%` : `${commerce.flashDropDiscountPercent ?? 20}% OFF`}
                </span>
                <span dir="ltr" className="font-mono tabular-nums px-2 py-0.5 rounded bg-white/10 text-emerald-300 tracking-wider">
                  {flash.label}
                </span>
              </div>
            );
          })()}

          {/* Seasonal Campaign Banner */}
          {commerce.seasonalPack && commerce.seasonalPack !== 'none' && (() => {
            const season = SEASONAL_PACKS[commerce.seasonalPack];
            return (
              <div className={`bg-gradient-to-l ${season.bgClass} text-white px-4 py-2.5 flex flex-wrap items-center justify-center gap-3 text-xs font-bold`}>
                <span className="px-2 py-0.5 rounded bg-white/20 text-[10.5px]">
                  {isSiteAr ? season.badgeAr : season.badgeEn}
                </span>
                <span>{isSiteAr ? season.bannerAr : season.bannerEn}</span>
                <span className="px-2 py-0.5 rounded-full bg-black/25 text-[10.5px]">
                  {isSiteAr ? `متبقي ${season.countdownHours}:00:00` : `${season.countdownHours}h left`}
                </span>
              </div>
            );
          })()}

          {/* Announcement */}
          {(project.pages.announcementText || (!isWebsite && commerce.coupons.some((c) => c.active))) && (
            <div
              style={{ backgroundColor: colors.primary }}
              className="text-white text-xs text-center py-2 px-4 font-medium"
            >
              <span dir="auto">{project.pages.announcementText}</span>
              {!isWebsite && commerce.coupons.some((c) => c.active) && (
                <span className="ms-2 opacity-90">
                  · {isSiteAr ? `كود خصم ${commerce.coupons.find((c) => c.active)?.code}` : `Use code ${commerce.coupons.find((c) => c.active)?.code}`}
                </span>
              )}
            </div>
          )}

          {/* Storefront Header */}
          <header
            style={{
              backgroundColor:
                commerce.diyHeaderStyle === 'dark'
                  ? '#0B1120'
                  : commerce.diyHeaderStyle === 'tinted'
                    ? '#EEF2FF'
                    : undefined,
              color: commerce.diyHeaderStyle === 'dark' ? '#FFFFFF' : undefined,
            }}
            className="border-b border-black/10 px-6 py-4 flex items-center justify-between gap-4"
          >
            <button
              type="button"
              onClick={() => setStorePage('home')}
              className={`text-base sm:text-lg font-bold whitespace-nowrap ${isSiteAr ? '' : 'tracking-[0.12em] uppercase'} ${headingFont}`}
            >
              {project.analysis.logoText}
            </button>

            <nav className={`${viewport === 'mobile' ? 'hidden' : 'hidden sm:flex'} items-center gap-6 text-sm`}>
              {navItems.map((pg) => (
                <button
                  key={pg.id}
                  type="button"
                  onClick={() => setStorePage(pg.id)}
                  className={`whitespace-nowrap transition-opacity ${
                    storePage === pg.id ? 'font-semibold underline underline-offset-4 opacity-100' : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  {pg.label}
                </button>
              ))}
            </nav>

            {isWebsite ? (
              <button
                type="button"
                onClick={() => setStorePage('contact')}
                style={{ backgroundColor: colors.primary }}
                className="px-3.5 py-1.5 text-xs font-semibold text-white rounded-md whitespace-nowrap hover:opacity-90"
              >
                {isSiteAr ? 'تواصل معنا' : 'Contact Us'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setBagStep('bag');
                  setBagOpen(true);
                }}
                aria-label={isSiteAr ? `افتح سلة التسوق (${bagCount})` : `Open shopping bag with ${bagCount} items`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap px-3 py-1.5 rounded-lg border border-black/15 hover:bg-black/5"
              >
                <ShoppingBag className="w-4 h-4" />
                <span className="font-mono text-xs tabular-nums">{bagCount}</span>
              </button>
            )}
          </header>

          {/* Mobile navigation strip */}
          <nav
            aria-label={isSiteAr ? 'صفحات الموقع' : 'Storefront pages'}
            className={`${viewport === 'mobile' ? 'flex' : 'flex sm:hidden'} items-center gap-5 px-6 py-2.5 border-b border-black/10 text-xs overflow-x-auto`}
          >
            {navItems.map((pg) => (
              <button
                key={pg.id}
                type="button"
                onClick={() => setStorePage(pg.id)}
                className={`whitespace-nowrap shrink-0 ${
                  storePage === pg.id ? 'font-semibold underline underline-offset-4 opacity-100' : 'opacity-70'
                }`}
              >
                {pg.label}
              </button>
            ))}
          </nav>

          {/* Store Page Content */}
          <div className="flex-1">
            {storePage === 'home' && (
              <>
                <section
                  className={`max-w-6xl mx-auto px-6 ${
                    viewport === 'mobile'
                      ? 'py-8 grid grid-cols-1 gap-6 items-start'
                      : 'py-12 lg:py-16 grid grid-cols-1 md:grid-cols-2 gap-10 items-center'
                  }`}
                >
                  <div className="space-y-4">
                    <p className="text-xs opacity-65 tracking-wide">
                      {isSiteAr
                        ? localizeCategoryToArabic(project.analysis.businessCategory)
                        : project.analysis.businessCategory}{' '}
                      · {displayLocation}
                    </p>
                    <h1
                      dir="auto"
                      className={`${
                        viewport === 'mobile' ? 'text-2xl' : 'text-3xl sm:text-5xl'
                      } font-bold leading-[1.2] text-balance ${headingFont}`}
                    >
                      {resolvedPreview.headline}
                    </h1>
                    <p dir="auto" className="text-sm sm:text-base opacity-75 leading-relaxed max-w-md">
                      {resolvedPreview.subheadline}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setStorePage(isWebsite ? 'contact' : 'shop')}
                        style={{ backgroundColor: colors.primary }}
                        className="px-6 py-3 text-sm font-semibold text-white rounded-md hover:opacity-90 transition-opacity"
                      >
                        {project.pages.heroCtaText}
                      </button>
                      {!isWebsite && (
                        <button
                          type="button"
                          onClick={() => setStorePage('track')}
                          className="px-4 py-3 text-sm font-medium border border-black/20 rounded-md hover:bg-black/5 inline-flex items-center gap-1.5"
                        >
                          <Package className="w-4 h-4" />
                          {isSiteAr ? 'تتبع طلبك' : 'Track Order'}
                        </button>
                      )}
                      {whatsAppHref && (
                        <a
                          href={whatsAppHref}
                          target="_blank"
                          rel="noreferrer"
                          className="px-5 py-3 text-sm font-medium border border-black/20 rounded-md hover:bg-black/5 inline-flex items-center gap-1.5"
                        >
                          <MessageCircle className="w-4 h-4" />
                          {isSiteAr ? 'واتساب' : 'WhatsApp'}
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="aspect-[4/3] rounded-lg overflow-hidden bg-black/5">
                    <SafeImage
                      src={resolvedPreview.heroImage}
                      alt={project.seo.heroAltText || project.analysis.brandName}
                      className="w-full h-full object-cover"
                      fallbackTitle={project.analysis.brandName}
                    />
                  </div>
                </section>

                <section className="max-w-6xl mx-auto px-6 py-12 border-t border-black/10">
                  <div className="flex items-end justify-between mb-8">
                    <h2 className={`text-2xl font-bold ${headingFont}`}>
                      {isSiteAr ? (isWebsite ? 'أبرز الأعمال والخدمات' : 'مختارات مميزة') : isWebsite ? 'Featured Highlights' : 'Featured Collection'}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setStorePage('shop')}
                      className="text-sm font-medium underline underline-offset-4 opacity-80 hover:opacity-100"
                    >
                      {isSiteAr ? 'عرض الكل' : 'View all'}
                    </button>
                  </div>
                  <div
                    className={
                      viewport === 'mobile'
                        ? 'grid grid-cols-1 gap-6'
                        : viewport === 'tablet'
                          ? 'grid grid-cols-2 gap-6'
                          : previewItems.length === 4
                            ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6'
                            : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7'
                    }
                  >
                    {previewItems.slice(0, 4).map((p) => {
                      const inWish = wishlistIds.includes(p.id);
                      const inCmp = compareIds.includes(p.id);
                      return (
                        <div key={p.id} className="group flex flex-col">
                          <div
                            style={{ borderRadius: commerce.cardRadius || '16px' }}
                            className="relative aspect-[4/3] overflow-hidden bg-black/5 mb-3"
                          >
                            <button
                              type="button"
                              onClick={() => openProduct(p)}
                              className="w-full h-full block text-start"
                            >
                              <SafeImage
                                src={p.images[0]}
                                alt={p.name}
                                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                                fallbackTitle={p.name}
                              />
                            </button>
                            {!isWebsite && commerce.wishlistCompareEnabled !== false && (
                              <div className="absolute top-2 end-2 flex flex-col gap-1.5">
                                <button
                                  type="button"
                                  aria-label={isSiteAr ? 'أضف للمفضلة' : 'Save to wishlist'}
                                  onClick={() => setWishlistIds((prev) => toggleWishlistId(prev, p.id))}
                                  className={`w-8 h-8 rounded-full flex items-center justify-center shadow-sm border transition-colors ${
                                    inWish
                                      ? 'bg-rose-500 border-rose-500 text-white'
                                      : 'bg-white/95 border-slate-200 text-slate-700 hover:text-rose-500'
                                  }`}
                                >
                                  <Heart className={`w-3.5 h-3.5 ${inWish ? 'fill-current' : ''}`} />
                                </button>
                                <button
                                  type="button"
                                  aria-label={isSiteAr ? 'قارن المنتج' : 'Compare product'}
                                  onClick={() => {
                                    const next = toggleCompareSelection(compareIds, p.id);
                                    setCompareIds(next);
                                    if (next.length === 2) setCompareOpen(true);
                                  }}
                                  className={`w-8 h-8 rounded-full flex items-center justify-center shadow-sm border transition-colors ${
                                    inCmp
                                      ? 'bg-[#4F46E5] border-[#4F46E5] text-white'
                                      : 'bg-white/95 border-slate-200 text-slate-700 hover:text-[#4F46E5]'
                                  }`}
                                >
                                  <Scale className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                          <p className="text-xs opacity-60">{p.category}</p>
                          <button
                            type="button"
                            dir="auto"
                            onClick={() => openProduct(p)}
                            className="text-start text-base font-semibold mt-0.5 hover:underline"
                          >
                            {p.name}
                          </button>
                          {!isWebsite && (
                            <>
                              <p className={`text-sm tabular-nums mt-1 opacity-80 ${isSiteAr ? '' : 'font-mono'}`}>
                                {formatCurrencyPriceLocalized(p.price, p.currency, isSiteAr)}
                              </p>
                              <div className="flex gap-2 mt-3">
                                <button
                                  type="button"
                                  onClick={() => addToBag(p, p.variations[0] || '')}
                                  className="flex-1 py-2 text-xs font-semibold border border-black/20 rounded-lg hover:bg-black/5"
                                >
                                  {isSiteAr ? 'أضف للسلة' : 'Add to bag'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openProduct(p, true)}
                                  style={{ backgroundColor: colors.primary }}
                                  className="px-3 py-2 text-xs font-bold text-white rounded-lg hover:opacity-90 inline-flex items-center gap-1"
                                >
                                  <Zap className="w-3 h-3" />
                                  {isSiteAr ? 'اطلب فوراً' : 'Buy now'}
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Interactive Before & After Comparison Slider */}
                {commerce.beforeAfterEnabled !== false && (
                  <section className="max-w-6xl mx-auto px-6 py-10 border-t border-black/10">
                    <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
                      <div>
                        <p className="text-xs font-bold text-[#4F46E5]">
                          {isSiteAr ? 'مقارنة تفاعلية' : 'Interactive Result'}
                        </p>
                        <h2 className={`text-xl sm:text-2xl font-bold ${headingFont}`}>
                          {isSiteAr ? 'اسحب وشوف الفرق بنفسك' : 'Drag to Compare Before & After'}
                        </h2>
                      </div>
                      <span className="text-xs opacity-65">
                        {commerce.beforeLabelAr || (isSiteAr ? 'قبل' : 'Before')} ↔ {commerce.afterLabelAr || (isSiteAr ? 'بعد' : 'After')}
                      </span>
                    </div>
                    <div
                      dir="ltr"
                      style={{ borderRadius: commerce.cardRadius || '16px' }}
                      className="relative aspect-[16/7] max-h-[380px] w-full overflow-hidden bg-slate-900 select-none border border-black/10"
                    >
                      <SafeImage
                        src={commerce.afterImage || resolvedPreview.heroImage || previewItems[0]?.images[0]}
                        alt={commerce.afterLabelAr || 'After'}
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                      <div
                        style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                        className="absolute inset-0 w-full h-full"
                      >
                        <SafeImage
                          src={commerce.beforeImage || resolvedPreview.heroImage || previewItems[0]?.images[0]}
                          alt={commerce.beforeLabelAr || 'Before'}
                          className="w-full h-full object-cover grayscale contrast-90"
                        />
                      </div>
                      <div
                        style={{ left: `${sliderPos}%` }}
                        className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-lg"
                      >
                        <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white text-[#0B1120] shadow-md flex items-center justify-center text-xs font-black">
                          ↔
                        </span>
                      </div>
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#0B1120]/75 text-white text-[11px] font-bold">
                        {commerce.beforeLabelAr || (isSiteAr ? 'قبل الاستخدام' : 'Before')}
                      </span>
                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-[#2563EB]/90 text-white text-[11px] font-bold">
                        {commerce.afterLabelAr || (isSiteAr ? 'بعد النتيجة' : 'After')}
                      </span>
                      <input
                        type="range"
                        min={5}
                        max={95}
                        value={sliderPos}
                        aria-label={isSiteAr ? 'شريط مقارنة قبل وبعد' : 'Before and after comparison slider'}
                        onChange={(e) => setSliderPos(Number(e.target.value))}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
                      />
                    </div>
                  </section>
                )}

                <section
                  style={{ backgroundColor: colors.secondary }}
                  className="py-14 px-6 border-y border-black/5"
                >
                  <div
                    className={`max-w-6xl mx-auto ${
                      viewport === 'mobile'
                        ? 'grid grid-cols-1 gap-6'
                        : 'grid grid-cols-1 md:grid-cols-2 gap-10 items-center'
                    }`}
                  >
                    <div className="aspect-[16/10] rounded-lg overflow-hidden bg-black/5">
                      <SafeImage
                        src={resolvedPreview.aboutImage}
                        alt={project.pages.aboutTitle}
                        className="w-full h-full object-cover"
                        fallbackTitle={project.analysis.brandName}
                      />
                    </div>
                    <div className="space-y-4">
                      <p className="text-xs opacity-60">{isSiteAr ? 'حكايتنا' : 'Our Story'}</p>
                      <h2 dir="auto" className={`text-3xl font-bold ${headingFont}`}>{project.pages.aboutTitle}</h2>
                      <p dir="auto" className="text-sm leading-relaxed opacity-80">{resolvedPreview.aboutStory}</p>
                      <button
                        type="button"
                        onClick={() => setStorePage('about')}
                        className="text-sm font-semibold underline underline-offset-4"
                      >
                        {isSiteAr
                          ? `اعرف أكتر عن ${project.analysis.brandName}`
                          : `Read more about ${project.analysis.brandName}`}
                      </button>
                    </div>
                  </div>
                </section>

                {/* Verified Customer Reviews */}
                {commerce.reviews && commerce.reviews.length > 0 && (
                  <section className="max-w-6xl mx-auto px-6 py-12 space-y-6">
                    <div className="flex items-end justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold opacity-60">
                          {isSiteAr ? 'آراء عملائنا الحقيقيين' : 'Customer Reviews'}
                        </p>
                        <h2 className={`text-2xl font-bold ${headingFont}`}>
                          {isSiteAr ? 'ماذا يقول المشترون؟' : 'What Buyers Say'}
                        </h2>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      {commerce.reviews.slice(0, 6).map((rev) => (
                        <div
                          key={rev.id}
                          className="p-5 rounded-2xl bg-white border border-black/10 space-y-2.5 text-slate-900"
                        >
                          <div className="flex items-center gap-0.5 text-amber-500">
                            {Array.from({ length: Math.max(1, Math.min(5, rev.rating)) }).map((_, i) => (
                              <Star key={i} className="w-3.5 h-3.5 fill-amber-500" />
                            ))}
                          </div>
                          <p className="text-xs leading-relaxed text-slate-700">{rev.comment}</p>
                          <p className="text-[11px] font-bold text-slate-900">
                            {rev.authorName} · <span className="font-normal text-slate-500">{rev.city}</span>
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
                {/* Build Your Own Box (BYOB) */}
                {!isWebsite && commerce.byobEnabled !== false && previewItems.length >= 2 && (() => {
                  const boxSize = commerce.byobSize ?? 3;
                  const boxDiscount = commerce.byobDiscountPercent ?? 20;
                  const chosenItems = previewItems.filter((p) => boxSelectedIds.includes(p.id));
                  const calc = calculateCustomBoxTotal(chosenItems, boxSize, boxDiscount);
                  return (
                    <section className="max-w-6xl mx-auto px-6 pb-12">
                      <div className="rounded-3xl bg-[#F5F3FF] border border-[#DDD6FE] p-6 sm:p-8 space-y-5">
                        <div className="flex flex-wrap items-end justify-between gap-4">
                          <div className="space-y-1">
                            <p className="text-xs font-bold text-[#6D28D9]">
                              {isSiteAr ? `خصم ${boxDiscount}% فوري عند اكتمال البوكس` : `Instant ${boxDiscount}% off when box is full`}
                            </p>
                            <h2 className={`text-2xl font-extrabold text-[#0B1120] ${headingFont}`}>
                              {isSiteAr ? `اصنع بوكسك بنفسك (${chosenItems.length}/${boxSize})` : `Build Your Own Box (${chosenItems.length}/${boxSize})`}
                            </h2>
                          </div>
                          <button
                            type="button"
                            disabled={!calc.unlocked}
                            onClick={() => {
                              chosenItems.forEach((item, i) => addToBag(item, item.variations[0] || '', i === chosenItems.length - 1));
                            }}
                            className="px-5 py-2.5 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-white text-xs font-extrabold disabled:opacity-45"
                          >
                            {calc.unlocked
                              ? isSiteAr
                                ? `أضف البوكس للسلة — ${formatMarketPrice(calc.finalTotal)}`
                                : `Add Box to Bag — ${formatMarketPrice(calc.finalTotal)}`
                              : isSiteAr
                                ? `اختار ${calc.remainingItems} قطعة كمان`
                                : `Pick ${calc.remainingItems} more`}
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          {previewItems.slice(0, 6).map((item) => {
                            const picked = boxSelectedIds.includes(item.id);
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => {
                                  setBoxSelectedIds((prev) =>
                                    prev.includes(item.id)
                                      ? prev.filter((id) => id !== item.id)
                                      : prev.length < boxSize
                                        ? [...prev, item.id]
                                        : prev
                                  );
                                }}
                                className={`p-3 rounded-2xl border text-start flex items-center gap-3 transition-all ${
                                  picked
                                    ? 'bg-white border-[#6D28D9] ring-2 ring-[#6D28D9]/25'
                                    : 'bg-white/75 border-[#DDD6FE] hover:border-[#6D28D9]'
                                }`}
                              >
                                <SafeImage src={item.images[0] || project.pages.heroImage} alt={item.name} className="w-14 h-14 rounded-xl object-cover shrink-0" />
                                <div className="min-w-0 flex-1">
                                  <p dir="auto" className="text-xs font-bold text-[#0B1120] truncate">{item.name}</p>
                                  <p className="text-[11px] font-bold text-[#4F46E5]">{formatMarketPrice(item.price, item.currency)}</p>
                                </div>
                                <span className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${picked ? 'bg-[#6D28D9] text-white' : 'bg-[#EEF2FF] text-[#4F46E5]'}`}>
                                  {picked ? <Check className="w-3.5 h-3.5" /> : '+'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </section>
                  );
                })()}

                {/* Quick Product Finder Quiz + Digital Gift Cards */}
                {!isWebsite && (commerce.finderQuizEnabled !== false || commerce.giftCardsEnabled !== false) && (
                  <section className="max-w-6xl mx-auto px-6 pb-12 grid grid-cols-1 lg:grid-cols-2 gap-5">
                    {commerce.finderQuizEnabled !== false && previewItems.length > 0 && (() => {
                      const rec = recommendProductFromQuiz(previewItems, { budget: quizBudget, goal: quizGoal });
                      return (
                        <div className="rounded-3xl bg-white border border-black/10 p-6 space-y-4 text-[#0B1120]">
                          <div>
                            <p className="text-xs font-bold text-[#4F46E5]">
                              {isSiteAr ? 'اختبار ترشيح سريع' : 'Quick Product Finder'}
                            </p>
                            <h3 className={`text-xl font-extrabold ${headingFont}`}>
                              {isSiteAr ? 'مش عارف تختار إيه؟ نرشّحلك فوراً' : 'Not sure? Let us match you'}
                            </h3>
                          </div>
                          <div className="space-y-2">
                            <p className="text-[11px] font-bold text-slate-600">{isSiteAr ? 'الميزانية:' : 'Budget:'}</p>
                            <div className="grid grid-cols-3 gap-2">
                              {([
                                { id: 'low', ar: 'اقتصادية', en: 'Saver' },
                                { id: 'mid', ar: 'متوسطة', en: 'Balanced' },
                                { id: 'high', ar: 'فاخرة', en: 'Premium' },
                              ] as const).map((b) => (
                                <button
                                  key={b.id}
                                  type="button"
                                  onClick={() => { setQuizBudget(b.id); setQuizDone(true); }}
                                  className={`py-2 rounded-xl text-xs font-bold border ${quizBudget === b.id ? 'bg-[#EEF2FF] border-[#4F46E5] text-[#4F46E5]' : 'border-slate-200 text-slate-700'}`}
                                >
                                  {isSiteAr ? b.ar : b.en}
                                </button>
                              ))}
                            </div>
                            <p className="text-[11px] font-bold text-slate-600 pt-1">{isSiteAr ? 'الهدف:' : 'Goal:'}</p>
                            <div className="grid grid-cols-3 gap-2">
                              {([
                                { id: 'daily', ar: 'يومي', en: 'Daily' },
                                { id: 'gift', ar: 'هدية', en: 'Gift' },
                                { id: 'premium', ar: 'أعلى أداء', en: 'Best' },
                              ] as const).map((g) => (
                                <button
                                  key={g.id}
                                  type="button"
                                  onClick={() => { setQuizGoal(g.id); setQuizDone(true); }}
                                  className={`py-2 rounded-xl text-xs font-bold border ${quizGoal === g.id ? 'bg-[#EEF2FF] border-[#4F46E5] text-[#4F46E5]' : 'border-slate-200 text-slate-700'}`}
                                >
                                  {isSiteAr ? g.ar : g.en}
                                </button>
                              ))}
                            </div>
                          </div>
                          {quizDone && rec && (
                            <div className="p-3 rounded-2xl bg-[#EEF2FF] border border-[#C7D2FE] flex items-center justify-between gap-3">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <SafeImage src={rec.images[0] || project.pages.heroImage} alt={rec.name} className="w-12 h-12 rounded-xl object-cover shrink-0" />
                                <div className="min-w-0">
                                  <p dir="auto" className="text-xs font-bold truncate">{rec.name}</p>
                                  <p className="text-[11px] font-extrabold text-[#4F46E5]">{formatMarketPrice(rec.price, rec.currency)}</p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => openProduct(rec, true)}
                                className="px-3 py-2 rounded-xl bg-[#4F46E5] text-white text-[11px] font-bold shrink-0"
                              >
                                {isSiteAr ? 'اطلب الترشيح' : 'Buy Match'}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {commerce.giftCardsEnabled !== false && (
                      <div className="rounded-3xl bg-gradient-to-br from-[#0B1120] to-[#1E1B4B] text-white p-6 space-y-4">
                        <div>
                          <p className="text-xs font-bold text-[#93C5FD]">{isSiteAr ? 'كارت هدية رقمي فوري' : 'Instant Digital Gift Card'}</p>
                          <h3 className={`text-xl font-extrabold ${headingFont}`}>
                            {isSiteAr ? 'ابعت هدية بكود صرف مباشر في ثواني' : 'Send instant store credit in seconds'}
                          </h3>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          {[250, 500, 1000].map((v) => (
                            <button
                              key={v}
                              type="button"
                              onClick={() => setGcBuyerValue(v)}
                              className={`py-2 rounded-xl text-xs font-bold border ${gcBuyerValue === v ? 'bg-white text-[#0B1120] border-white' : 'bg-white/10 text-white border-white/20'}`}
                            >
                              {formatGiftCardValue(v, project.currency, isSiteAr)}
                            </button>
                          ))}
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={gcBuyerRecipient}
                            onChange={(e) => setGcBuyerRecipient(e.target.value)}
                            placeholder={isSiteAr ? 'اسم صديقك / المُهدى إليه' : 'Recipient name'}
                            className="flex-1 px-3 py-2 rounded-xl bg-white/10 border border-white/20 text-xs text-white placeholder:text-slate-300"
                          />
                          <button
                            type="button"
                            disabled={gcIssuing || !gcBuyerRecipient.trim()}
                            onClick={async () => {
                              setGcIssuing(true);
                              try {
                                const r = await fetch(`/api/projects/${encodeURIComponent(project.id)}/gift-cards`, {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ recipientName: gcBuyerRecipient.trim(), value: gcBuyerValue }),
                                });
                                const d = await r.json();
                                if (r.ok && d.card) {
                                  setGcIssuedCode(d.card.code);
                                  setGcBuyerRecipient('');
                                }
                              } finally {
                                setGcIssuing(false);
                              }
                            }}
                            className="px-4 py-2 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-white text-xs font-bold disabled:opacity-50"
                          >
                            {isSiteAr ? 'أصدر الكود' : 'Get Code'}
                          </button>
                        </div>
                        {gcIssuedCode && (
                          <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-between gap-2 text-xs">
                            <span>
                              {isSiteAr ? 'تم إصدار كود الهدية:' : 'Gift card code:'}{' '}
                              <strong className="font-extrabold text-emerald-200">{gcIssuedCode}</strong>
                            </span>
                            <button
                              type="button"
                              onClick={() => setCouponInput(gcIssuedCode)}
                              className="px-2.5 py-1 rounded bg-white text-[#0B1120] text-[10.5px] font-bold"
                            >
                              {isSiteAr ? 'نسخ للسلة' : 'Use'}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                )}

                {/* Complete the Look / Outfit Builder (Brand OS) */}
                {!isWebsite && commerce.outfitBuilderEnabled !== false && previewItems.length >= 2 && (() => {
                  const bundleItems = previewItems.slice(0, 3);
                  const calc = calculateOutfitBundle(
                    bundleItems,
                    commerce.outfitDiscountPercent ?? 15
                  );
                  return (
                    <section className="max-w-6xl mx-auto px-6 pb-14">
                      <div className="rounded-3xl bg-[#0B1120] text-white p-6 sm:p-8 space-y-6 border border-white/10">
                        <div className="flex flex-wrap items-end justify-between gap-4">
                          <div className="space-y-1">
                            <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#93C5FD]">
                              <Layers className="w-4 h-4" />
                              {isSiteAr
                                ? `وفّر ${commerce.outfitDiscountPercent ?? 15}% مع اللوك الكامل`
                                : `Save ${commerce.outfitDiscountPercent ?? 15}% on the Complete Look`}
                            </p>
                            <h2 className={`text-2xl font-extrabold ${headingFont}`}>
                              {isSiteAr ? 'نسّق اللوك الكامل بضغطة واحدة' : 'Complete the Look'}
                            </h2>
                          </div>
                          <div className="flex flex-wrap items-center gap-4">
                            <div className="text-end">
                              <p className="text-xs line-through text-slate-400 tabular-nums">
                                {formatMarketPrice(calc.regularTotal)}
                              </p>
                              <p className="text-2xl font-black text-white tabular-nums">
                                {formatMarketPrice(calc.finalTotal)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                bundleItems.forEach((item, i) => {
                                  addToBag(item, item.variations[0] || '', i === bundleItems.length - 1);
                                });
                              }}
                              className="px-5 py-3 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-white text-xs font-extrabold hover:opacity-95 whitespace-nowrap"
                            >
                              {isSiteAr ? 'أضف اللوك كامل للسلة' : 'Add Full Look to Bag'}
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          {bundleItems.map((it) => (
                            <div
                              key={it.id}
                              className="rounded-2xl bg-white/5 border border-white/10 overflow-hidden flex items-center gap-3 p-3"
                            >
                              <SafeImage
                                src={it.images[0] || project.pages.heroImage}
                                alt={it.name}
                                className="w-16 h-16 rounded-xl object-cover shrink-0"
                              />
                              <div className="min-w-0">
                                <p dir="auto" className="text-xs font-bold text-white truncate">{it.name}</p>
                                <p className="text-[11px] font-semibold text-[#93C5FD] tabular-nums">
                                  {formatMarketPrice(it.price, it.currency)}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </section>
                  );
                })()}
              </>
            )}

            {storePage === 'shop' && (
              <section className="max-w-6xl mx-auto px-6 py-12">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                  <h1 className={`text-3xl font-bold ${headingFont}`}>
                    {isSiteAr
                      ? isWebsite
                        ? 'الخدمات والأعمال'
                        : 'تسوّق المنتجات'
                      : isWebsite
                        ? 'Services & Work'
                        : 'Shop Collection'}
                  </h1>
                  <div className="flex flex-wrap gap-2">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setShopCategory(cat)}
                        style={
                          shopCategory === cat
                            ? { backgroundColor: colors.primary, color: '#ffffff' }
                            : undefined
                        }
                        className={`px-3.5 py-1.5 text-xs font-medium rounded-md border ${
                          shopCategory === cat ? 'border-transparent' : 'border-black/15 opacity-75 hover:opacity-100'
                        }`}
                      >
                        {cat === 'All' && isSiteAr ? 'الكل' : cat}
                      </button>
                    ))}
                  </div>
                  {verticalMode === 'fashion_sizing' && (
                    <button
                      type="button"
                      onClick={() => setSizeGuideOpen((prev) => !prev)}
                      className="text-xs font-bold text-[#4F46E5] underline underline-offset-4"
                    >
                      {isSiteAr ? 'جدول المقاسات' : 'Size Guide'}
                    </button>
                  )}
                  {verticalMode === 'restaurant_qr' && (
                    <span className="px-2.5 py-1 text-[11px] font-bold rounded-full bg-[#EEF2FF] text-[#4F46E5]">
                      {isSiteAr ? 'منيو QR سريع' : 'QR Menu Ready'}
                    </span>
                  )}
                </div>
                {sizeGuideOpen && verticalMode === 'fashion_sizing' && (
                  <div className="p-4 rounded-xl bg-white border border-[#CBD5E1] text-xs overflow-x-auto">
                    <table className="w-full text-start">
                      <thead>
                        <tr className="border-b border-[#E2E8F0] text-[#475569]">
                          <th className="py-1.5 text-start">{isSiteAr ? 'المقاس' : 'Size'}</th>
                          <th className="py-1.5 text-start">{isSiteAr ? 'الوزن (كجم)' : 'Weight (kg)'}</th>
                          <th className="py-1.5 text-start">{isSiteAr ? 'الطول (سم)' : 'Length (cm)'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0]">
                        <tr><td className="py-1.5 font-bold">M</td><td>55 – 70</td><td>68</td></tr>
                        <tr><td className="py-1.5 font-bold">L</td><td>70 – 85</td><td>71</td></tr>
                        <tr><td className="py-1.5 font-bold">XL</td><td>85 – 100</td><td>74</td></tr>
                        <tr><td className="py-1.5 font-bold">XXL</td><td>100 – 115</td><td>77</td></tr>
                      </tbody>
                    </table>
                  </div>
                )}
                <div
                  className={
                    viewport === 'mobile'
                      ? 'grid grid-cols-1 gap-6'
                      : viewport === 'tablet'
                        ? 'grid grid-cols-2 gap-6'
                        : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7'
                  }
                >
                  {filteredProducts.map((p) => {
                    const inWish = wishlistIds.includes(p.id);
                    const inCmp = compareIds.includes(p.id);
                    return (
                    <article key={p.id} className="flex flex-col">
                      <div
                        style={{ borderRadius: commerce.cardRadius || '16px' }}
                        className="relative aspect-[4/3] overflow-hidden bg-black/5 mb-3"
                      >
                        <button
                          type="button"
                          onClick={() => openProduct(p)}
                          className="w-full h-full block"
                        >
                          <SafeImage src={p.images[0]} alt={p.name} className="w-full h-full object-cover" fallbackTitle={p.name} />
                        </button>
                        {!isWebsite && commerce.wishlistCompareEnabled !== false && (
                          <div className="absolute top-2 end-2 flex flex-col gap-1.5">
                            <button
                              type="button"
                              aria-label={isSiteAr ? 'أضف للمفضلة' : 'Save to wishlist'}
                              onClick={() => setWishlistIds((prev) => toggleWishlistId(prev, p.id))}
                              className={`w-8 h-8 rounded-full flex items-center justify-center shadow-sm border ${
                                inWish ? 'bg-rose-500 border-rose-500 text-white' : 'bg-white/95 border-slate-200 text-slate-700'
                              }`}
                            >
                              <Heart className={`w-3.5 h-3.5 ${inWish ? 'fill-current' : ''}`} />
                            </button>
                            <button
                              type="button"
                              aria-label={isSiteAr ? 'قارن المنتج' : 'Compare product'}
                              onClick={() => {
                                const next = toggleCompareSelection(compareIds, p.id);
                                setCompareIds(next);
                                if (next.length === 2) setCompareOpen(true);
                              }}
                              className={`w-8 h-8 rounded-full flex items-center justify-center shadow-sm border ${
                                inCmp ? 'bg-[#4F46E5] border-[#4F46E5] text-white' : 'bg-white/95 border-slate-200 text-slate-700'
                              }`}
                            >
                              <Scale className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                      <p className="text-xs opacity-60">
                        {p.category}
                        {!isWebsite && (
                          <> · {isSiteAr ? AVAILABILITY_AR[p.availability] || p.availability : p.availability.replace('_', ' ')}</>
                        )}
                      </p>
                      <h2 dir="auto" className="text-base font-semibold mt-0.5">{p.name}</h2>
                      {!isWebsite && (() => {
                        const badge = getStockBadge(p, isSiteAr);
                        return (
                          <div className="mt-1 mb-3 flex flex-wrap items-center gap-2">
                            <p className="text-sm font-mono tabular-nums opacity-85">
                              {formatMarketPrice(p.price, p.currency)}
                            </p>
                            {badge.show && (
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  badge.tone === 'amber'
                                    ? 'bg-amber-100 text-amber-800'
                                    : badge.tone === 'rose'
                                      ? 'bg-rose-100 text-rose-800'
                                      : 'bg-[#EEF2FF] text-[#4F46E5]'
                                }`}
                              >
                                {badge.text}
                              </span>
                            )}
                          </div>
                        );
                      })()}
                      {isWebsite ? (
                        <button
                          type="button"
                          onClick={() => openProduct(p)}
                          className="mt-auto py-2.5 text-xs font-semibold border border-black/20 rounded-md hover:bg-black/5"
                        >
                          {isSiteAr ? 'شوف التفاصيل' : 'View Details'}
                        </button>
                      ) : (
                        <div className="mt-auto flex gap-2">
                          <button
                            type="button"
                            onClick={() => addToBag(p, p.variations[0] || '')}
                            className="flex-1 py-2.5 text-xs font-semibold border border-black/20 rounded-md hover:bg-black/5"
                          >
                            {isSiteAr ? 'أضف للسلة' : 'Add to bag'}
                          </button>
                          <button
                            type="button"
                            onClick={() => openProduct(p, true)}
                            style={{ backgroundColor: colors.primary }}
                            className="px-3.5 py-2.5 text-xs font-bold text-white rounded-md hover:opacity-90 inline-flex items-center gap-1"
                          >
                            <Zap className="w-3.5 h-3.5" />
                            {isSiteAr ? 'صفحة بيع' : 'Quick Buy'}
                          </button>
                        </div>
                      )}
                    </article>
                    );
                  })}
                </div>
              </section>
            )}

            {/* SINGLE PRODUCT LANDING PAGE FUNNEL (Built for FB/TikTok Ads!) */}
            {storePage === 'funnel' && selectedProduct && !isWebsite && (
              <section className="max-w-5xl mx-auto px-6 py-10 space-y-6">
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStorePage('shop')}
                    className="text-xs font-medium opacity-70 hover:opacity-100 inline-flex items-center gap-1"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                    {isSiteAr ? 'رجوع لكل المنتجات' : 'Back to shop'}
                  </button>
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-900">
                    {isSiteAr ? 'عرض شراء مباشر · دفع عند الاستلام' : 'Direct Offer · Cash on Delivery'}
                  </span>
                </div>

                <div className={`grid ${viewport === 'mobile' ? 'grid-cols-1 gap-6' : 'grid-cols-1 lg:grid-cols-12 gap-8 items-start'}`}>
                  <div className="lg:col-span-6 space-y-4">
                    <div className="aspect-[4/3] relative rounded-2xl overflow-hidden bg-black/5 border border-black/10">
                      <SafeImage
                        src={selectedProduct.images[0]}
                        alt={selectedProduct.name}
                        className="w-full h-full object-cover"
                        fallbackTitle={selectedProduct.name}
                      />
                      {verticalMode === 'custom_gift' && customEngravingText.trim() && (
                        <div className="absolute inset-x-6 bottom-5 px-4 py-2.5 rounded-xl bg-[#0B1120]/85 backdrop-blur text-center border border-amber-300/60 shadow-xl">
                          <p className="text-[10px] text-amber-200 font-semibold">
                            {isSiteAr ? 'معاينة الحفر / الاسم المطبوع' : 'Live Engraving Preview'}
                          </p>
                          <p dir="auto" className="text-base font-extrabold text-amber-100 mt-0.5">
                            {customEngravingText}
                          </p>
                        </div>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                      <div className="p-3 rounded-xl bg-white/80 border border-black/10">
                        <Truck className="w-4 h-4 mx-auto mb-1 text-emerald-700" />
                        {isSiteAr ? 'شحن لجميع المحافظات' : 'All Egypt delivery'}
                      </div>
                      <div className="p-3 rounded-xl bg-white/80 border border-black/10">
                        <ShieldCheck className="w-4 h-4 mx-auto mb-1 text-emerald-700" />
                        {isSiteAr ? 'معاينة قبل الاستلام' : 'Inspect on delivery'}
                      </div>
                      <div className="p-3 rounded-xl bg-white/80 border border-black/10">
                        <MessageCircle className="w-4 h-4 mx-auto mb-1 text-emerald-700" />
                        {isSiteAr ? 'دعم واتساب سريع' : 'Fast WhatsApp help'}
                      </div>
                    </div>
                    <div className="p-4 rounded-xl bg-white/75 border border-black/10 space-y-1.5">
                      <p className="text-xs font-bold">{isSiteAr ? 'وصف المنتج' : 'Product details'}</p>
                      <p dir="auto" className="text-xs opacity-80 leading-relaxed">{selectedProduct.description}</p>
                    </div>
                  </div>

                  <div className="lg:col-span-6 p-6 rounded-2xl bg-white border border-black/10 shadow-sm space-y-4">
                    <div>
                      <p className="text-xs opacity-60">{selectedProduct.category}</p>
                      <h1 dir="auto" className={`text-2xl font-extrabold mt-0.5 ${headingFont}`}>{selectedProduct.name}</h1>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <p className={`text-2xl font-black tabular-nums ${isSiteAr ? '' : 'font-mono'}`} style={{ color: colors.primary }}>
                          {formatMarketPrice(selectedProduct.price, selectedProduct.currency)}
                        </p>
                        {(() => {
                          const badge = getStockBadge(selectedProduct, isSiteAr);
                          if (!badge.show) return null;
                          return (
                            <span
                              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                                badge.tone === 'amber'
                                  ? 'bg-amber-100 text-amber-800'
                                  : badge.tone === 'rose'
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-[#EEF2FF] text-[#4F46E5]'
                              }`}
                            >
                              {badge.text}
                            </span>
                          );
                        })()}
                      </div>
                      {commerce.bnplEnabled !== false && (selectedProduct.price || 0) > 0 && (() => {
                        const split = calculateInstallmentSplit(selectedProduct.price, commerce.bnplInstallments);
                        return (
                          <p className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EEF2FF] text-[#312E81] text-[11px] font-bold">
                            <span>
                              {isSiteAr
                                ? `أو قسّمها على ${split.count} دفعات × ${formatMarketPrice(split.monthlyAmount)} بدون فوائد (ValU / Sympl / Tabby)`
                                : `Or split in ${split.count} × ${formatMarketPrice(split.monthlyAmount)} interest-free`}
                            </span>
                          </p>
                        );
                      })()}
                    </div>

                    {/* Back-in-Stock WhatsApp Alert (shown for out_of_stock or preorder) */}
                    {commerce.backInStockEnabled !== false &&
                      (selectedProduct.availability === 'out_of_stock' || selectedProduct.availability === 'preorder') && (
                        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
                          <p className="text-xs font-bold text-amber-900">
                            {isSiteAr
                              ? 'نبّهني على واتساب أول ما يرجع متاح في المخزون'
                              : 'Notify me on WhatsApp when back in stock'}
                          </p>
                          {stockAlertSaved ? (
                            <p className="text-xs font-bold text-emerald-700">
                              {isSiteAr ? 'تم تسجيل رقمك! هنبعتلك رسالة فور التوفر.' : 'Saved! We will ping you on WhatsApp.'}
                            </p>
                          ) : (
                            <div className="flex gap-2">
                              <input
                                type="tel"
                                dir="ltr"
                                value={stockAlertPhone}
                                onChange={(e) => setStockAlertPhone(e.target.value)}
                                placeholder="01012345678"
                                className="flex-1 px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-xs text-slate-900 text-start"
                              />
                              <button
                                type="button"
                                onClick={async () => {
                                  if (stockAlertPhone.trim().length < 8) return;
                                  const r = await fetch(`/api/projects/${encodeURIComponent(project.id)}/stock-alerts`, {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({
                                      productId: selectedProduct.id,
                                      productName: selectedProduct.name,
                                      customerPhone: stockAlertPhone.trim(),
                                    }),
                                  });
                                  if (r.ok) {
                                    setStockAlertSaved(true);
                                    setStockAlertPhone('');
                                  }
                                }}
                                className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-bold shrink-0"
                              >
                                {isSiteAr ? 'سجّلني' : 'Alert Me'}
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                    {activeMarket !== 'EG' && (
                      <div className="p-2.5 rounded-xl bg-[#EEF2FF] border border-[#C7D2FE] space-y-1">
                        <p className="text-[10.5px] font-bold text-[#312E81]">
                          {isSiteAr
                            ? `طرق الدفع المتاحة في ${MARKET_REGIONS[activeMarket].ar}:`
                            : `Available payments in ${MARKET_REGIONS[activeMarket].en}:`}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {(isSiteAr
                            ? MARKET_REGIONS[activeMarket].paymentsAr
                            : MARKET_REGIONS[activeMarket].paymentsEn
                          ).map((pm) => (
                            <span key={pm} className="px-2 py-0.5 rounded bg-white text-[10px] font-bold text-[#0B1120] border border-[#CBD5E1]">
                              {pm}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {selectedProduct.variations.length > 0 && (
                      <div>
                        <p className="text-xs font-bold mb-1.5">{isSiteAr ? 'اختار المقاس / اللون' : 'Choose option'}</p>
                        <div className="flex flex-wrap gap-2">
                          {selectedProduct.variations.map((v) => (
                            <button
                              key={v}
                              type="button"
                              onClick={() => setSelectedVariant(v)}
                              className={`px-3.5 py-2 text-xs font-bold rounded-lg border ${
                                selectedVariant === v
                                  ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5]'
                                  : 'border-black/15 opacity-75'
                              }`}
                            >
                              <span dir="auto">{v}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Smart Size Finder Calculator */}
                    {commerce.sizeFinderEnabled !== false && (() => {
                      const rec = recommendClothingSize(sizeHeight, sizeWeight, sizeFit);
                      const matchingVariant = selectedProduct.variations.find(
                        (v) => v.toUpperCase().includes(rec.size)
                      );
                      return (
                        <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-[#0B1120] inline-flex items-center gap-1.5">
                              <Ruler className="w-3.5 h-3.5 text-[#4F46E5]" />
                              {isSiteAr ? 'اعرف مقاسك المثالي في ثواني' : 'Smart Size Finder'}
                            </span>
                            <button
                              type="button"
                              onClick={() => setSizeFinderOpen((o) => !o)}
                              className="text-[11px] font-bold text-[#4F46E5] hover:underline"
                            >
                              {sizeFinderOpen ? (isSiteAr ? 'إخفاء' : 'Hide') : (isSiteAr ? 'احسب مقاسي' : 'Find size')}
                            </button>
                          </div>
                          {sizeFinderOpen && (
                            <div className="space-y-2.5 pt-1">
                              <div className="grid grid-cols-3 gap-2">
                                <label className="text-[10.5px] font-bold text-[#475569]">
                                  {isSiteAr ? 'الطول (سم)' : 'Height (cm)'}
                                  <input
                                    type="number"
                                    min={135}
                                    max={215}
                                    value={sizeHeight}
                                    onChange={(e) => setSizeHeight(Number(e.target.value) || 170)}
                                    className="mt-1 w-full px-2 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-xs text-[#0B1120]"
                                  />
                                </label>
                                <label className="text-[10.5px] font-bold text-[#475569]">
                                  {isSiteAr ? 'الوزن (كجم)' : 'Weight (kg)'}
                                  <input
                                    type="number"
                                    min={35}
                                    max={180}
                                    value={sizeWeight}
                                    onChange={(e) => setSizeWeight(Number(e.target.value) || 70)}
                                    className="mt-1 w-full px-2 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-xs text-[#0B1120]"
                                  />
                                </label>
                                <label className="text-[10.5px] font-bold text-[#475569]">
                                  {isSiteAr ? 'الستايل' : 'Fit'}
                                  <select
                                    value={sizeFit}
                                    onChange={(e) => setSizeFit(e.target.value as FitPreference)}
                                    className="mt-1 w-full px-2 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-xs text-[#0B1120]"
                                  >
                                    <option value="slim">{isSiteAr ? 'مظبوط' : 'Slim'}</option>
                                    <option value="regular">{isSiteAr ? 'كلاسيك' : 'Regular'}</option>
                                    <option value="oversized">{isSiteAr ? 'واسع' : 'Oversized'}</option>
                                  </select>
                                </label>
                              </div>
                              <div className="p-2.5 rounded-lg bg-[#EEF2FF] border border-[#C7D2FE] flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[11px] font-bold text-[#312E81]">
                                  {isSiteAr ? rec.noteAr : rec.noteEn}
                                </span>
                                {matchingVariant && (
                                  <button
                                    type="button"
                                    onClick={() => setSelectedVariant(matchingVariant)}
                                    className="px-2.5 py-1 rounded-md bg-[#4F46E5] text-white text-[10.5px] font-bold"
                                  >
                                    {isSiteAr ? `اختار ${matchingVariant}` : `Apply ${matchingVariant}`}
                                  </button>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Tiered Quantity Bundles */}
                    {commerce.bundlesEnabled !== false && (selectedProduct.price || 0) > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-bold">
                          {isSiteAr ? 'عروض التوفير (اختار الباقة)' : 'Bundle & Save'}
                        </p>
                        <div className="space-y-1.5">
                          {activeBundles.map((b) => {
                            const priceInfo = calculateTieredBundlePrice(funnelUnitPrice, b);
                            const active = selectedBundleQty === b.qty;
                            return (
                              <button
                                key={b.qty}
                                type="button"
                                onClick={() => {
                                  setSelectedBundleQty(b.qty);
                                  setFunnelQty(b.qty);
                                }}
                                className={`w-full p-3 rounded-xl border text-start flex items-center justify-between gap-2 transition-all ${
                                  active
                                    ? 'border-[#4F46E5] bg-[#EEF2FF] ring-2 ring-[#4F46E5]/20'
                                    : 'border-black/15 bg-white hover:border-[#4F46E5]/40'
                                }`}
                              >
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                                      active ? 'border-[#4F46E5]' : 'border-slate-300'
                                    }`}
                                  >
                                    {active && <span className="w-2 h-2 rounded-full bg-[#4F46E5]" />}
                                  </span>
                                  <div>
                                    <p className="text-xs font-bold text-[#0B1120]">
                                      {isSiteAr ? b.labelAr : b.labelEn}
                                    </p>
                                    {priceInfo.savings > 0 && (
                                      <p className="text-[10.5px] font-semibold text-emerald-700">
                                        {isSiteAr
                                          ? `توفير ${formatMarketPrice(priceInfo.savings)}`
                                          : `Save ${formatMarketPrice(priceInfo.savings)}`}
                                      </p>
                                    )}
                                  </div>
                                </div>
                                <div className="text-end">
                                  <p className="text-xs font-extrabold text-[#0B1120]">
                                    {formatMarketPrice(priceInfo.finalTotal)}
                                  </p>
                                  {priceInfo.savings > 0 && (
                                    <p className="text-[10px] line-through text-slate-400">
                                      {formatMarketPrice(priceInfo.regularTotal)}
                                    </p>
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Digital Courses Instant Delivery Zero-Shipping Badge */}
                    {verticalMode === 'digital_courses' && (
                      <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center gap-2">
                        <Zap className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>
                          {isSiteAr
                            ? 'منتج رقمي فوري — الشحن مجاني (0 ج.م) ويصلك رابط الوصول فوراً بعد التأكيد.'
                            : 'Instant digital access — zero shipping fee, delivered immediately after confirmation.'}
                        </span>
                      </div>
                    )}

                    {/* Custom Name / Engraving Input (when verticalMode === 'custom_gift') */}
                    {verticalMode === 'custom_gift' && (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5">
                        <label className="text-xs font-bold text-amber-900 block">
                          {isSiteAr ? 'اكتب الاسم أو الجملة للحفر المباشر على الهدية' : 'Custom Name / Engraving Text'}
                        </label>
                        <input
                          type="text"
                          value={customEngravingText}
                          onChange={(e) => setCustomEngravingText(e.target.value.slice(0, 40))}
                          placeholder={isSiteAr ? 'مثال: سارة ❤️ أو 2026' : 'e.g. Sara or 2026'}
                          className="w-full px-3 py-2 text-xs border border-amber-300 rounded-lg bg-white text-slate-900"
                        />
                      </div>
                    )}

                    {/* Group Buy Toggle (اشترِ مع صاحبك ووفّر) */}
                    {commerce.groupBuyEnabled !== false && (selectedProduct.price || 0) > 0 && (
                      <div className="p-3 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF]/60 space-y-2">
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => setIsGroupBuy(false)}
                            className={`py-2 px-2 rounded-lg text-[11px] font-bold border transition-colors ${
                              !isGroupBuy
                                ? 'bg-white border-[#4F46E5] text-[#4F46E5]'
                                : 'bg-transparent border-transparent text-slate-600'
                            }`}
                          >
                            {isSiteAr ? 'شراء فردي' : 'Buy Alone'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setIsGroupBuy(true);
                              setAcceptedOfferPrice(null);
                            }}
                            className={`py-2 px-2 rounded-lg text-[11px] font-bold border inline-flex items-center justify-center gap-1 transition-colors ${
                              isGroupBuy
                                ? 'bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-white border-transparent'
                                : 'bg-white border-[#C7D2FE] text-[#312E81]'
                            }`}
                          >
                            <Users className="w-3.5 h-3.5" />
                            {isSiteAr
                              ? `مع صاحبك (-${commerce.groupBuyDiscountPercent ?? 20}%)`
                              : `Group Buy (-${commerce.groupBuyDiscountPercent ?? 20}%)`}
                          </button>
                        </div>
                        {isGroupBuy && (
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#312E81]">
                            <span>
                              {isSiteAr
                                ? `وفّرت ${formatMarketPrice(groupBuyCalc.savings)}! شارك الرابط مع صديق:`
                                : `Save ${formatMarketPrice(groupBuyCalc.savings)}! Invite a friend:`}
                            </span>
                            <a
                              href={`https://wa.me/?text=${encodeURIComponent(
                                `${isSiteAr ? 'تعالى نطلب سوا بخصم جماعي' : 'Join my group buy deal'}: ${window.location.origin}/?preview=${encodeURIComponent(project.preview.slug)}&group=${encodeURIComponent(selectedProduct.id)}`
                              )}`}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2.5 py-1 rounded-lg bg-[#16A34A] text-white font-bold inline-flex items-center gap-1"
                            >
                              <MessageCircle className="w-3 h-3" />
                              {isSiteAr ? 'دعوة واتساب' : 'Invite on WhatsApp'}
                            </a>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Smart Bargaining (Make an Offer) */}
                    {commerce.makeOfferEnabled !== false && !isGroupBuy && (selectedProduct.price || 0) > 0 && (
                      <div className="rounded-xl border border-black/15 bg-[#F8FAFC] p-3 space-y-2">
                        <button
                          type="button"
                          onClick={() => setOfferOpen((v) => !v)}
                          className="w-full flex items-center justify-between text-xs font-bold text-[#0B1120]"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Handshake className="w-4 h-4 text-[#4F46E5]" />
                            {isSiteAr ? 'فصال ذكي — قدّم عرض سعر بنفسك' : 'Make an Offer (Smart Bargaining)'}
                          </span>
                          <ChevronDown className={`w-4 h-4 transition-transform ${offerOpen ? 'rotate-180' : ''}`} />
                        </button>
                        {offerOpen && (
                          <div className="space-y-2 pt-1">
                            <div className="flex gap-2">
                              <input
                                type="number"
                                min={1}
                                value={offerInput}
                                onChange={(e) => setOfferInput(e.target.value)}
                                placeholder={isSiteAr ? 'اكتب السعر اللي يناسبك' : 'Your price offer'}
                                className="flex-1 px-3 py-1.5 text-xs border border-[#CBD5E1] rounded-lg bg-white text-slate-900"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const res = evaluateOffer(
                                    rawFunnelSubtotal,
                                    Number(offerInput),
                                    commerce.makeOfferMinPercent ?? 75
                                  );
                                  setOfferResult(res);
                                  if (res.status === 'accepted') {
                                    setAcceptedOfferPrice(res.finalPrice);
                                  }
                                }}
                                className="px-3 py-1.5 rounded-lg bg-[#0B1120] text-white text-xs font-bold shrink-0"
                              >
                                {isSiteAr ? 'أرسل العرض' : 'Send Offer'}
                              </button>
                            </div>
                            {offerResult && (
                              <div
                                className={`p-2.5 rounded-lg text-[11px] font-semibold flex flex-wrap items-center justify-between gap-2 ${
                                  offerResult.status === 'accepted'
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                    : 'bg-amber-50 text-amber-900 border border-amber-200'
                                }`}
                              >
                                <span>{isSiteAr ? offerResult.messageAr : offerResult.messageEn}</span>
                                {offerResult.status === 'counter' && offerResult.counterPrice && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAcceptedOfferPrice(offerResult.counterPrice!);
                                      setOfferResult({
                                        status: 'accepted',
                                        finalPrice: offerResult.counterPrice!,
                                        messageAr: `تم تثبيت السعر على ${offerResult.counterPrice}!`,
                                        messageEn: `Price locked at ${offerResult.counterPrice}!`,
                                      });
                                    }}
                                    className="px-2.5 py-1 rounded bg-[#4F46E5] text-white text-[10.5px] font-bold"
                                  >
                                    {isSiteAr ? 'اقبل العرض الوسط' : 'Accept Counter'}
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {confirmedOrder
                      ? renderOrderConfirmationCard(confirmedOrder, () => setConfirmedOrder(null))
                      : renderCheckoutFormFields(
                          funnelSubtotal,
                          funnelTotals,
                          selectedProduct.availability === 'preorder'
                            ? isSiteAr
                              ? `حجز مسبق الآن — ${formatMarketPrice(funnelTotals.total)}`
                              : `Pre-order Now — ${formatMarketPrice(funnelTotals.total)}`
                            : isSiteAr
                              ? `أكد طلبك الآن — ${formatMarketPrice(funnelTotals.total)}`
                              : `Confirm Order — ${formatMarketPrice(funnelTotals.total)}`,
                          () =>
                            void submitOrder(
                              [
                                {
                                  productId: selectedProduct.id,
                                  name: selectedProduct.name,
                                  variant: selectedVariant,
                                  qty: funnelQty,
                                  unitPrice:
                                    commerce.bundlesEnabled !== false
                                      ? bundleCalc.effectiveUnitPrice
                                      : selectedProduct.price || 0,
                                },
                              ],
                              'funnel'
                            )
                        )}
                  </div>
                </div>
              </section>
            )}

            {/* ORDER TRACKING BY PHONE NUMBER */}
            {storePage === 'track' && !isWebsite && (
              <section className="max-w-2xl mx-auto px-6 py-12 space-y-6">
                <div className="text-center space-y-2">
                  <Package className="w-10 h-10 mx-auto opacity-75" />
                  <h1 className={`text-3xl font-bold ${headingFont}`}>
                    {isSiteAr ? 'تتبع حالة طلبك' : 'Track Your Order'}
                  </h1>
                  <p className="text-xs opacity-75">
                    {isSiteAr
                      ? 'اكتب رقم الموبايل اللي طلبت بيه وشوف حالة الأوردر فوراً من غير تسجيل دخول.'
                      : 'Enter the phone number used at checkout to check your live order status.'}
                  </p>
                </div>

                <form onSubmit={handleTrackSubmit} className="flex gap-2 p-2 rounded-2xl bg-white border border-black/15">
                  <input
                    type="tel"
                    dir="ltr"
                    required
                    value={trackPhone}
                    onChange={(e) => setTrackPhone(e.target.value)}
                    placeholder="01001234567"
                    className={`flex-1 px-3 py-2 text-sm focus:outline-none text-slate-900 ${isSiteAr ? 'text-right' : ''}`}
                  />
                  <button
                    type="submit"
                    disabled={trackBusy}
                    style={{ backgroundColor: colors.primary }}
                    className="px-5 py-2.5 text-xs font-bold text-white rounded-xl inline-flex items-center gap-1.5"
                  >
                    <Search className="w-3.5 h-3.5" />
                    {isSiteAr ? (trackBusy ? 'جاري البحث...' : 'ابحث') : trackBusy ? 'Searching...' : 'Track'}
                  </button>
                </form>

                {trackError && (
                  <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3 text-center">
                    {trackError}
                  </p>
                )}

                {trackResults !== null && trackResults.length === 0 && (
                  <p className="text-sm text-center opacity-70 py-8">
                    {isSiteAr ? 'مفيش طلبات مسجلة بالرقم ده لسه.' : 'No orders found for this phone number yet.'}
                  </p>
                )}

                {trackResults && trackResults.length > 0 && (
                  <div className="space-y-4">
                    {commerce.loyaltyEnabled !== false && loyaltyInfo && loyaltyInfo.pointsEarned > 0 && (
                      <div className="p-4 rounded-2xl bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-white flex items-center justify-between gap-3">
                        <div>
                          <p className="text-[11px] font-semibold opacity-90">
                            {isSiteAr ? 'رصيد نقاط الولاء الخاص بك' : 'Your Loyalty Points Balance'}
                          </p>
                          <p className="text-lg font-extrabold">
                            {isSiteAr
                              ? `${loyaltyInfo.pointsEarned} نقطة = ${loyaltyInfo.creditValue} ج.م خصم`
                              : `${loyaltyInfo.pointsEarned} pts = ${loyaltyInfo.creditValue} EGP credit`}
                          </p>
                        </div>
                        <Gift className="w-7 h-7 opacity-90 shrink-0" />
                      </div>
                    )}
                    {trackResults.map((ord) => {
                      const steps = ['new', 'confirmed', 'shipped', 'delivered'] as const;
                      const currentIdx = steps.indexOf(ord.status as (typeof steps)[number]);
                      const meta = ORDER_STATUS_META[ord.status];
                      return (
                        <div key={ord.id} className="p-5 rounded-2xl bg-white border border-black/10 space-y-4 text-slate-900">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <p dir="ltr" className="font-mono text-sm font-black">#{ord.orderCode}</p>
                              <p className="text-[11px] text-slate-500">{ord.governorate} · {ord.address}</p>
                            </div>
                            <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${meta.colorClass}`}>
                              {meta[isSiteAr ? 'ar' : 'en']}
                            </span>
                          </div>

                          {ord.status !== 'cancelled' && (
                            <div className="grid grid-cols-4 gap-1.5 text-[10px] text-center">
                              {steps.map((s, idx) => (
                                <div key={s} className="space-y-1">
                                  <div className={`h-1.5 rounded-full ${idx <= currentIdx ? 'bg-emerald-500' : 'bg-slate-200'}`} />
                                  <span className={idx <= currentIdx ? 'font-bold text-slate-900' : 'text-slate-400'}>
                                    {ORDER_STATUS_META[s][isSiteAr ? 'ar' : 'en']}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}

                          <div className="text-xs border-t border-slate-100 pt-3 space-y-1">
                            {ord.items.map((it, i) => (
                              <div key={i} className="flex justify-between">
                                <span>{it.name}{it.variant ? ` (${it.variant})` : ''} × {it.qty}</span>
                                <span className="font-mono">{formatCurrencyPriceLocalized(it.unitPrice * it.qty, ord.currency, isSiteAr)}</span>
                              </div>
                            ))}
                            <div className="flex justify-between font-bold pt-2 border-t border-slate-100">
                              <span>{isSiteAr ? 'الإجمالي' : 'Total'}</span>
                              <span className="font-mono">{formatCurrencyPriceLocalized(ord.total, ord.currency, isSiteAr)}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {storePage === 'product' && selectedProduct && (
              <section className="max-w-6xl mx-auto px-6 py-12">
                <button
                  type="button"
                  onClick={() => setStorePage('shop')}
                  className="text-xs font-medium opacity-70 hover:opacity-100 mb-6 inline-flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                  {isSiteAr ? (isWebsite ? 'رجوع للأعمال والخدمات' : 'رجوع للمتجر') : 'Back to Shop'}
                </button>
                <div
                  className={
                    viewport === 'mobile'
                      ? 'grid grid-cols-1 gap-6 items-start'
                      : 'grid grid-cols-1 md:grid-cols-2 gap-10 items-start'
                  }
                >
                  <div className="aspect-[4/3] rounded-lg overflow-hidden bg-black/5">
                    <SafeImage
                      src={selectedProduct.images[0]}
                      alt={selectedProduct.name}
                      className="w-full h-full object-cover"
                      fallbackTitle={selectedProduct.name}
                    />
                  </div>
                  <div className="space-y-5">
                    <p className="text-xs opacity-60">
                      {selectedProduct.category}
                      {!isWebsite && (
                        <> · <span dir="ltr" className="font-mono inline-block">{selectedProduct.sku}</span></>
                      )}
                    </p>
                    <h1 className={`text-3xl font-bold ${headingFont}`}>{selectedProduct.name}</h1>
                    {!isWebsite && (
                      <p className="text-2xl font-mono tabular-nums font-semibold">
                        {formatCurrencyPriceLocalized(selectedProduct.price, selectedProduct.currency, isSiteAr)}
                      </p>
                    )}
                    <p className="text-sm leading-relaxed opacity-80">{selectedProduct.description}</p>

                    {!isWebsite && selectedProduct.variations.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold mb-2">{isSiteAr ? 'الاختيار' : 'Option'}</p>
                        <div className="flex flex-wrap gap-2">
                          {selectedProduct.variations.map((v) => (
                            <button
                              key={v}
                              type="button"
                              onClick={() => setSelectedVariant(v)}
                              className={`px-3.5 py-2 text-xs font-medium rounded-md border ${
                                selectedVariant === v
                                  ? 'border-black bg-black/5 font-semibold'
                                  : 'border-black/15 opacity-75'
                              }`}
                            >
                              <span dir="auto">{v}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-3 pt-2">
                      {isWebsite ? (
                        <button
                          type="button"
                          onClick={() => setStorePage('contact')}
                          style={{ backgroundColor: colors.primary }}
                          className="flex-1 min-w-[180px] py-3 px-6 text-sm font-semibold text-white rounded-md hover:opacity-90"
                        >
                          {isSiteAr ? 'اطلب استشارة / عرض سعر' : 'Request Quote'}
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => openProduct(selectedProduct, true)}
                            style={{ backgroundColor: colors.primary }}
                            className="flex-1 min-w-[170px] py-3 px-6 text-sm font-bold text-white rounded-md hover:opacity-90 inline-flex items-center justify-center gap-1.5"
                          >
                            <Zap className="w-4 h-4" />
                            {isSiteAr ? 'اطلب الآن (دفع عند الاستلام)' : 'Buy Now (COD)'}
                          </button>
                          <button
                            type="button"
                            onClick={() => addToBag(selectedProduct, selectedVariant)}
                            className="py-3 px-5 text-sm font-semibold border border-black/20 rounded-md hover:bg-black/5"
                          >
                            {isSiteAr ? 'أضف للسلة' : 'Add to Bag'}
                          </button>
                        </>
                      )}
                      {whatsAppHref && (
                        <a
                          href={whatsAppHref}
                          target="_blank"
                          rel="noreferrer"
                          className="py-3 px-5 text-sm font-medium border border-black/20 rounded-md hover:bg-black/5 inline-flex items-center gap-1.5"
                        >
                          <MessageCircle className="w-4 h-4" />
                          {isSiteAr ? 'اسأل على واتساب' : 'Ask on WhatsApp'}
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {storePage === 'about' && (
              <section className="max-w-4xl mx-auto px-6 py-16 space-y-6">
                <p className="text-xs opacity-60">
                  {isSiteAr ? `عن ${project.analysis.brandName}` : `About ${project.analysis.brandName}`}
                </p>
                <h1 className={`text-4xl font-bold ${headingFont}`}>{project.pages.aboutTitle}</h1>
                <p className="text-base leading-relaxed opacity-85">{resolvedPreview.aboutStory}</p>
                <div className="aspect-[16/9] rounded-lg overflow-hidden bg-black/5 mt-8">
                  <SafeImage src={resolvedPreview.aboutImage} alt={project.pages.aboutTitle} className="w-full h-full object-cover" fallbackTitle={project.analysis.brandName} />
                </div>
              </section>
            )}

            {storePage === 'contact' && (
              <section
                className={`max-w-4xl mx-auto px-6 py-12 ${
                  viewport === 'mobile' ? 'grid grid-cols-1 gap-8' : 'grid grid-cols-1 md:grid-cols-2 gap-10'
                }`}
              >
                <div className="space-y-4">
                  <h1 className={`text-3xl font-bold ${headingFont}`}>
                    {isSiteAr ? 'تواصل معنا' : 'Contact Us'}
                  </h1>
                  <p className="text-sm opacity-80 leading-relaxed">
                    {isSiteAr
                      ? `تواصل مع ${project.analysis.brandName} مباشرة لأي استفسار أو طلب عرض سعر.`
                      : `Reach ${project.analysis.brandName} directly for product questions, bulk inquiries, or order assistance.`}
                  </p>
                  <div className="space-y-2 text-sm pt-2">
                    <p><strong>{isSiteAr ? 'المكان: ' : 'Location: '}</strong>{displayLocation}</p>
                    {project.pages.contactEmail && (
                      <p><strong>{isSiteAr ? 'الإيميل: ' : 'Email: '}</strong><span dir="ltr" className="inline-block">{project.pages.contactEmail}</span></p>
                    )}
                    {project.pages.contactPhone && (
                      <p><strong>{isSiteAr ? 'التليفون: ' : 'Phone: '}</strong><span dir="ltr" className="inline-block">{project.pages.contactPhone}</span></p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-3 pt-2">
                    {whatsAppHref && (
                      <a href={whatsAppHref} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4">
                        <MessageCircle className="w-4 h-4" /> {isSiteAr ? 'واتساب' : 'WhatsApp'}
                      </a>
                    )}
                    {instagramHref && (
                      <a href={instagramHref} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4">
                        <Instagram className="w-4 h-4" /> {isSiteAr ? 'إنستجرام' : 'Instagram'} <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
                <form onSubmit={handleContactSubmit} className="space-y-3 border border-black/10 p-6 rounded-lg bg-white/70">
                  {contactSent ? (
                    <div className="py-8 text-center">
                      <Check className="w-8 h-8 text-emerald-700 mx-auto mb-2" />
                      <p className="text-sm font-semibold">
                        {isSiteAr ? 'تم تسجيل رسالتك (وضع المعاينة).' : 'Message noted (preview mode).'}
                      </p>
                    </div>
                  ) : (
                    <>
                      <input type="text" required placeholder={isSiteAr ? 'اسمك' : 'Your Name'} className="w-full px-3 py-2 text-sm border border-black/15 rounded-md bg-white" />
                      <input type="email" dir="ltr" required placeholder={isSiteAr ? 'بريدك الإلكتروني' : 'Your Email'} className="w-full px-3 py-2 text-sm border border-black/15 rounded-md bg-white text-start" />
                      {commerce.bookingEnabled !== false && (
                        <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
                          <p className="text-[11px] font-bold text-[#0B1120] inline-flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-[#4F46E5]" />
                            {isSiteAr ? 'احجز ميعاد استشارة أو معاينة' : 'Pick a Consultation Slot'}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {getDefaultBookingDays().map((d) => (
                              <button
                                key={d}
                                type="button"
                                onClick={() => {
                                  setContactBookingDay(d);
                                  setBookingSlot(`${d} ${contactBookingTime}`);
                                }}
                                className={`px-2 py-1 rounded-md text-[10.5px] font-bold border ${
                                  contactBookingDay === d
                                    ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                                    : 'bg-white text-[#334155] border-[#CBD5E1]'
                                }`}
                              >
                                {d}
                              </button>
                            ))}
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {getDefaultBookingSlots().map((t) => (
                              <button
                                key={t}
                                type="button"
                                onClick={() => {
                                  setContactBookingTime(t);
                                  setBookingSlot(`${contactBookingDay} ${t}`);
                                }}
                                className={`px-2 py-1 rounded-md text-[10.5px] font-bold border ${
                                  contactBookingTime === t
                                    ? 'bg-[#0B1120] text-white border-[#0B1120]'
                                    : 'bg-white text-[#334155] border-[#CBD5E1]'
                                }`}
                              >
                                {t}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                      <textarea rows={3} required placeholder={isSiteAr ? 'نقدر نساعدك إزاي؟' : 'How can we help?'} className="w-full px-3 py-2 text-sm border border-black/15 rounded-md bg-white resize-none" />
                      <button type="submit" style={{ backgroundColor: colors.primary }} className="w-full py-2.5 text-sm font-semibold text-white rounded-md">
                        {commerce.bookingEnabled !== false
                          ? (isSiteAr ? `تأكيد الحجز (${contactBookingDay} · ${contactBookingTime})` : `Book Slot (${contactBookingDay} · ${contactBookingTime})`)
                          : (isSiteAr ? 'ابعت الرسالة' : 'Send Message')}
                      </button>
                    </>
                  )}
                </form>
              </section>
            )}

            {storePage === 'faq' && (
              <section className="max-w-3xl mx-auto px-6 py-16">
                <h1 className={`text-3xl font-bold mb-8 ${headingFont}`}>
                  {isSiteAr ? 'الأسئلة الشائعة' : 'Frequently Asked Questions'}
                </h1>
                <div className="divide-y divide-black/10 border-y border-black/10">
                  {project.pages.faq.map((item, idx) => (
                    <div key={item.id}>
                      <button
                        type="button"
                        onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                        className="w-full py-4 flex items-center justify-between text-start text-sm font-semibold"
                      >
                        {item.question}
                        <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`} />
                      </button>
                      {openFaq === idx && <p className="pb-4 text-sm opacity-75 leading-relaxed">{item.answer}</p>}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Storefront Footer */}
          <footer className="border-t border-black/10 mt-12">
            <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs opacity-75">
              <span>© {new Date().getFullYear()} {project.analysis.brandName} · {displayLocation}</span>
              <div className="flex items-center gap-4">
                {instagramHref && (
                  <a href={instagramHref} target="_blank" rel="noreferrer" className="hover:underline">
                    {isSiteAr ? 'إنستجرام' : 'Instagram'}
                  </a>
                )}
                {!isWebsite && (
                  <button type="button" onClick={() => setStorePage('track')} className="hover:underline">
                    {isSiteAr ? 'تتبع طلبك' : 'Track Order'}
                  </button>
                )}
                <button type="button" onClick={() => setStorePage('faq')} className="hover:underline">
                  {isSiteAr ? 'الأسئلة الشائعة' : 'FAQ'}
                </button>
                <button type="button" onClick={() => setPolicyModalTab('return')} className="hover:underline">
                  {isSiteAr ? 'سياسة الاسترجاع' : 'Returns'}
                </button>
                <button type="button" onClick={() => setPolicyModalTab('shipping')} className="hover:underline">
                  {isSiteAr ? 'سياسة الشحن' : 'Shipping'}
                </button>
                <button type="button" onClick={() => setPolicyModalTab('privacy')} className="hover:underline">
                  {isSiteAr ? 'الخصوصية' : 'Privacy'}
                </button>
                <button type="button" onClick={() => setStorePage('contact')} className="hover:underline">
                  {isSiteAr ? 'تواصل معنا' : 'Contact'}
                </button>
              </div>
            </div>
            {!commerce.removeBranding && (
              <div className="bg-[#0B1120] text-white px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                <span>
                  {commerce.whiteLabelEnabled && commerce.whiteLabelBrandName
                    ? isUiAr
                      ? `تم التصميم والتطوير بواسطة ${commerce.whiteLabelBrandName}.`
                      : `Designed & built by ${commerce.whiteLabelBrandName}.`
                    : isUiAr
                      ? `تم إنشاء هذا ${isWebsite ? 'الموقع' : 'المتجر'} عبر Swift Store — اصنع متجرك مجانًا في دقائق.`
                      : `Built with Swift Store — create your free ${isWebsite ? 'website' : 'online store'} in minutes.`}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  {!commerce.whiteLabelEnabled && (
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'create-store' })}
                      className="px-4 py-1.5 font-bold text-white bg-gradient-to-l from-[#2563EB] to-[#6D28D9] hover:opacity-95 rounded-md whitespace-nowrap"
                    >
                      {isUiAr ? 'اصنع متجرك مجانًا' : 'Create Free Store'}
                    </button>
                  )}
                  {commerce.whiteLabelEnabled && (
                    <button
                      type="button"
                      onClick={() => onOpenLeadModal(project.analysis.brandName, project.id)}
                      className="px-4 py-1.5 font-semibold text-white bg-gradient-to-l from-[#2563EB] to-[#6D28D9] rounded-md whitespace-nowrap"
                    >
                      {ctaBtnLabel}
                    </button>
                  )}
                </div>
              </div>
            )}
          </footer>
        </div>
      </div>

      {/* Floating WhatsApp Quick-Chat Button */}
      {whatsAppHref && !bagOpen && (
        <a
          href={whatsAppHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={isSiteAr ? 'تواصل عبر واتساب' : 'Chat on WhatsApp'}
          className="fixed bottom-20 end-5 z-30 w-12 h-12 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white shadow-xl flex items-center justify-center transition-transform hover:scale-105"
        >
          <MessageCircle className="w-6 h-6" />
        </a>
      )}

      {/* Floating Scratch-Card Discount Pill & Reveal Modal */}
      {!isWebsite && commerce.scratchCardEnabled !== false && !bioMode && !liveMode && (
        <>
          <button
            type="button"
            onClick={() => setScratchOpen(true)}
            className="fixed bottom-20 start-5 z-30 px-3.5 py-2.5 rounded-full bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-white text-xs font-extrabold shadow-xl hover:scale-105 transition-transform inline-flex items-center gap-1.5"
          >
            <Gift className="w-4 h-4" />
            {isSiteAr ? 'اكشط خصمك' : 'Scratch Gift'}
          </button>

          {scratchOpen && (
            <div className="fixed inset-0 z-50 bg-[#0B1120]/65 flex items-center justify-center p-4" onClick={() => setScratchOpen(false)}>
              <div
                dir={isSiteAr ? 'rtl' : 'ltr'}
                className="w-full max-w-sm rounded-3xl bg-white p-6 text-center space-y-4 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-[#4F46E5]">{isSiteAr ? 'مفاجأة سريعة قبل ما تمشي' : 'Wait — grab your gift'}</span>
                  <button type="button" onClick={() => setScratchOpen(false)} className="p-1 text-slate-400 hover:text-slate-800">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <h3 className="text-xl font-extrabold text-[#0B1120]">
                  {isSiteAr ? 'اكشط الكارت واكسب خصم فوري' : 'Reveal your instant coupon'}
                </h3>
                {scratchRevealed ? (
                  <div className="p-5 rounded-2xl bg-[#EEF2FF] border-2 border-dashed border-[#4F46E5] space-y-2">
                    <p className="text-sm font-bold text-[#312E81]">
                      {isSiteAr
                        ? `مبروك! خصم ${commerce.scratchCardDiscountPercent ?? 15}% على طلبك`
                        : `You won ${commerce.scratchCardDiscountPercent ?? 15}% off!`}
                    </p>
                    <p className="text-2xl font-black text-[#4F46E5] tracking-wider">
                      {commerce.coupons[0]?.code || 'WELCOME10'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setCouponInput(commerce.coupons[0]?.code || 'WELCOME10');
                        setScratchOpen(false);
                      }}
                      className="mt-2 px-4 py-2 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-white text-xs font-bold"
                    >
                      {isSiteAr ? 'طبّق الكود الآن' : 'Apply Code Now'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setScratchRevealed(true)}
                    className="w-full py-10 rounded-2xl bg-gradient-to-br from-[#0B1120] via-[#4F46E5] to-[#6D28D9] text-white font-extrabold text-base shadow-inner hover:opacity-95 transition-opacity"
                  >
                    {isSiteAr ? 'اضغط هنا لكشط كارت الخصم' : 'Tap to Reveal Discount'}
                  </button>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* Shopping Bag + Real Egypt Checkout Slide-Over */}
      {!isWebsite && bagOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50">
          <div dir={isSiteAr ? 'rtl' : 'ltr'} className="bg-white w-full max-w-md h-full flex flex-col text-slate-900 shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold">
                {bagStep === 'checkout'
                  ? isSiteAr
                    ? 'إتمام الطلب'
                    : 'Egypt Checkout'
                  : bagStep === 'done'
                    ? isSiteAr
                      ? 'تم الطلب بنجاح'
                      : 'Order Confirmed'
                    : isSiteAr
                      ? `سلة التسوق (${bagCount})`
                      : `Shopping Bag (${bagCount})`}
              </h2>
              <button
                type="button"
                aria-label={isSiteAr ? 'اقفل السلة' : 'Close shopping bag'}
                onClick={() => setBagOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {bagStep === 'done' && confirmedOrder ? (
                renderOrderConfirmationCard(confirmedOrder, () => {
                  setConfirmedOrder(null);
                  setBagStep('bag');
                  setBagOpen(false);
                })
              ) : bagStep === 'checkout' ? (
                <>
                  <button
                    type="button"
                    onClick={() => setBagStep('bag')}
                    className="text-xs font-semibold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                    {isSiteAr ? 'رجوع لمراجعة السلة' : 'Back to bag'}
                  </button>
                  {renderCheckoutFormFields(
                    bagSubtotal,
                    bagTotals,
                    isSiteAr
                      ? `تأكيد الطلب — ${formatCurrencyPriceLocalized(bagTotals.total, project.currency, true)}`
                      : `Place Order — ${formatCurrencyPriceLocalized(bagTotals.total, project.currency, false)}`,
                    () =>
                      void submitOrder(
                        bag.map((it) => ({
                          productId: it.product.id,
                          name: it.product.name,
                          variant: it.variant,
                          qty: it.qty,
                          unitPrice: it.product.price || 0,
                        })),
                        'bag'
                      )
                  )}
                </>
              ) : bag.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-10">
                  {isSiteAr ? 'السلة فاضية دلوقتي.' : 'Your bag is empty.'}
                </p>
              ) : (
                bag.map((item, idx) => (
                  <div key={`${item.product.id}-${item.variant}`} className="flex gap-3 border-b border-slate-100 pb-4">
                    <div className="w-16 h-16 rounded-md overflow-hidden bg-slate-100 shrink-0">
                      <SafeImage src={item.product.images[0]} alt={item.product.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">{item.product.name}</p>
                      {item.variant && <p className="text-xs text-slate-500">{item.variant}</p>}
                      <p className="text-xs font-mono mt-1 tabular-nums">
                        {formatCurrencyPriceLocalized(item.product.price, item.product.currency, isSiteAr)}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <button type="button" onClick={() => updateBagQty(idx, -1)} className="w-6 h-6 border border-slate-300 rounded text-xs">−</button>
                        <span className="text-xs font-mono tabular-nums">{item.qty}</span>
                        <button type="button" onClick={() => updateBagQty(idx, 1)} className="w-6 h-6 border border-slate-300 rounded text-xs">+</button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {bagStep === 'bag' && bag.length > 0 && (
              <div className="p-5 border-t border-slate-200 space-y-3">
                <div className="flex justify-between text-sm font-semibold">
                  <span>{isSiteAr ? 'إجمالي المنتجات' : 'Subtotal'}</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrencyPriceLocalized(bagSubtotal, project.currency, isSiteAr)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmedOrder(null);
                    setOrderError('');
                    setBagStep('checkout');
                  }}
                  style={{ backgroundColor: colors.primary }}
                  className="w-full py-3 text-sm font-bold text-white rounded-xl hover:opacity-90"
                >
                  {isSiteAr ? 'كمّل لإتمام الطلب (واتساب / عند الاستلام)' : 'Proceed to Checkout'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Floating Wishlist / Compare compact trigger */}
      {!isWebsite && commerce.wishlistCompareEnabled !== false && !bioMode && !liveMode && (wishlistIds.length > 0 || compareIds.length > 0) && (
        <div className="fixed bottom-32 start-5 z-30 flex flex-col gap-2">
          {wishlistIds.length > 0 && (
            <button
              type="button"
              onClick={() => setWishlistOpen(true)}
              className="px-3 py-2 rounded-full bg-white text-rose-600 border border-rose-200 shadow-lg text-xs font-extrabold inline-flex items-center gap-1.5"
            >
              <Heart className="w-3.5 h-3.5 fill-current" />
              {isSiteAr ? `المفضلة (${wishlistIds.length})` : `Wishlist (${wishlistIds.length})`}
            </button>
          )}
          {compareIds.length > 0 && (
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="px-3 py-2 rounded-full bg-[#0B1120] text-white shadow-lg text-xs font-extrabold inline-flex items-center gap-1.5"
            >
              <Scale className="w-3.5 h-3.5" />
              {isSiteAr ? `قارن (${compareIds.length}/2)` : `Compare (${compareIds.length}/2)`}
            </button>
          )}
        </div>
      )}

      {/* Wishlist Modal */}
      {wishlistOpen && (
        <div className="fixed inset-0 z-50 bg-[#0B1120]/60 flex items-center justify-center p-4" onClick={() => setWishlistOpen(false)}>
          <div dir={isSiteAr ? 'rtl' : 'ltr'} className="w-full max-w-md rounded-2xl bg-white p-5 space-y-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#0B1120]">{isSiteAr ? 'المنتجات المفضلة' : 'Saved Wishlist'}</h3>
              <button type="button" onClick={() => setWishlistOpen(false)} className="p-1 text-slate-400 hover:text-slate-800"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-2.5 max-h-80 overflow-y-auto">
              {project.products.filter((p) => wishlistIds.includes(p.id)).map((p) => (
                <div key={p.id} className="flex items-center gap-3 p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <SafeImage src={p.images[0]} alt={p.name} className="w-12 h-12 rounded-lg object-cover shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p dir="auto" className="text-xs font-bold text-[#0B1120] truncate">{p.name}</p>
                    <p className="text-[11px] font-bold text-[#4F46E5]">{formatCurrencyPriceLocalized(p.price, p.currency, isSiteAr)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      addToBag(p, p.variations[0] || '');
                      setWishlistOpen(false);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#2563EB] text-white text-[10.5px] font-bold shrink-0"
                  >
                    {isSiteAr ? 'أضف' : 'Add'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Side-by-Side Compare 2 Products Modal */}
      {compareOpen && (() => {
        const pair = pickComparePair(project.products, compareIds);
        return (
          <div className="fixed inset-0 z-50 bg-[#0B1120]/60 flex items-center justify-center p-4" onClick={() => setCompareOpen(false)}>
            <div dir={isSiteAr ? 'rtl' : 'ltr'} className="w-full max-w-2xl rounded-2xl bg-white p-5 space-y-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-[#0B1120]">{isSiteAr ? 'مقارنة المنتجات جنباً إلى جنب' : 'Compare Products Side-by-Side'}</h3>
                <button type="button" onClick={() => setCompareOpen(false)} className="p-1 text-slate-400 hover:text-slate-800"><X className="w-4 h-4" /></button>
              </div>
              {pair.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">{isSiteAr ? 'اختار منتجين بأيقونة الميزان للمقارنة.' : 'Select up to 2 products to compare.'}</p>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  {pair.map((p) => (
                    <div key={p.id} className="rounded-xl border border-[#E2E8F0] p-3 space-y-2">
                      <SafeImage src={p.images[0]} alt={p.name} className="w-full aspect-[4/3] object-cover rounded-lg" />
                      <p dir="auto" className="text-xs font-extrabold text-[#0B1120]">{p.name}</p>
                      <p className="text-sm font-black text-[#4F46E5]">{formatCurrencyPriceLocalized(p.price, p.currency, isSiteAr)}</p>
                      <p className="text-[11px] text-[#475569]">{p.category}</p>
                      <p dir="auto" className="text-[11px] text-[#64748B] line-clamp-3">{p.description}</p>
                      <button
                        type="button"
                        onClick={() => {
                          setCompareOpen(false);
                          openProduct(p, true);
                        }}
                        className="w-full py-2 rounded-lg bg-[#0B1120] text-white text-[11px] font-bold"
                      >
                        {isSiteAr ? 'اطلب هذا المنتج' : 'Order this'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex justify-end">
                <button type="button" onClick={() => { setCompareIds([]); setCompareOpen(false); }} className="text-xs font-bold text-slate-500 hover:text-slate-800">
                  {isSiteAr ? 'مسح المقارنة' : 'Clear'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Store Policies Modal (Return / Shipping / Privacy) */}
      {policyModalTab && (() => {
        const policies = generateStorePolicies({
          brandName: project.analysis.brandName,
          phone: project.pages.whatsappNumber || project.pages.contactPhone,
          email: project.pages.contactEmail,
          location: project.pages.location,
          returnDays: commerce.returnPolicyDays ?? 14,
        });
        const title =
          policyModalTab === 'return'
            ? (isSiteAr ? 'سياسة الاستبدال والاسترجاع' : 'Return Policy')
            : policyModalTab === 'shipping'
              ? (isSiteAr ? 'سياسة الشحن والتوصيل' : 'Shipping Policy')
              : (isSiteAr ? 'سياسة الخصوصية' : 'Privacy Policy');
        const body =
          policyModalTab === 'return'
            ? (isSiteAr ? policies.returnPolicyAr : policies.returnPolicyEn)
            : policyModalTab === 'shipping'
              ? (isSiteAr ? policies.shippingPolicyAr : policies.shippingPolicyEn)
              : (isSiteAr ? policies.privacyPolicyAr : policies.privacyPolicyEn);
        return (
          <div className="fixed inset-0 z-50 bg-[#0B1120]/60 flex items-center justify-center p-4" onClick={() => setPolicyModalTab(null)}>
            <div dir={isSiteAr ? 'rtl' : 'ltr'} className="w-full max-w-lg rounded-2xl bg-white p-6 space-y-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-extrabold text-[#0B1120]">{title}</h3>
                <button type="button" onClick={() => setPolicyModalTab(null)} className="p-1 text-slate-400 hover:text-slate-800"><X className="w-4 h-4" /></button>
              </div>
              <div className="flex gap-2">
                {(['return', 'shipping', 'privacy'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setPolicyModalTab(k)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold ${
                      policyModalTab === k ? 'bg-[#4F46E5] text-white' : 'bg-[#F1F5F9] text-[#475569]'
                    }`}
                  >
                    {k === 'return' ? (isSiteAr ? 'الاسترجاع' : 'Returns') : k === 'shipping' ? (isSiteAr ? 'الشحن' : 'Shipping') : (isSiteAr ? 'الخصوصية' : 'Privacy')}
                  </button>
                ))}
              </div>
              <p dir="auto" className="text-xs sm:text-sm text-[#334155] leading-relaxed bg-[#F8FAFC] p-4 rounded-xl border border-[#E2E8F0]">
                {body}
              </p>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
