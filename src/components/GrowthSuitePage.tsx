import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Check,
  Copy,
  Download,
  ExternalLink,
  Gift,
  Globe,
  Instagram,
  Layers,
  MessageCircle,
  Mic,
  Package,
  Palette,
  Plus,
  Printer,
  Radio,
  RefreshCw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Star,
  Store,
  Tag,
  Trash2,
  TrendingUp,
  UserPlus,
  Users,
} from 'lucide-react';
import type {
  AbandonedCart,
  AffiliateStore,
  AppLanguage,
  AppRoute,
  CommentAutomationRule,
  CustomerReview,
  MarketRegion,
  PushCampaign,
  SeasonalPackId,
  SocialSyncDraft,
  StoreOrder,
  StoreProject,
  TeamMember,
  TeamRole,
  TieredBundleOption,
  VerticalMode,
} from '../types/store';
import {
  getEffectiveCommerceConfig,
  STORE_ADDONS,
} from '../utils/commerce';
import {
  sanitizeAffiliateCode,
  type BuyerTrustEvaluation,
} from '../utils/brandOs';
import {
  buildBackInStockWhatsAppUrl,
  findReorderCandidates,
  formatGiftCardValue,
} from '../utils/platformSuite';
import {
  buildAbandonedRecoveryUrl,
  buildDraftProductsFromPosts,
  buildWaybillText,
  calculateNetProfitReport,
  detectVerticalMode,
  estimateReferralRewards,
  matchCommentAutomation,
  VERTICAL_MODE_META,
} from '../utils/growthSuite';
import {
  DEFAULT_TIERED_BUNDLES,
  MARKET_REGIONS,
  SEASONAL_PACKS,
  TEAM_ROLE_META,
} from '../utils/salesBoosters';
import { formatCurrencyPriceLocalized } from '../utils/arabicLocale';
import { SafeImage } from './SafeImage';
import { BrandToolkitPanel } from './BrandToolkitPanel';

interface GrowthSuitePageProps {
  project: StoreProject;
  lang: AppLanguage;
  onUpdateProject: (updated: StoreProject) => void;
  onNavigate: (route: AppRoute) => void;
}

type SuiteTab =
  | 'instagram'
  | 'brand_os'
  | 'retention_sales'
  | 'brand_toolkit'
  | 'bio'
  | 'protection'
  | 'sales'
  | 'team'
  | 'profit'
  | 'agency'
  | 'tools';

export function GrowthSuitePage({
  project,
  lang,
  onUpdateProject,
  onNavigate,
}: GrowthSuitePageProps) {
  const isAr = lang === 'ar';
  const [tab, setTab] = useState<SuiteTab>('brand_os');

  const cfg = useMemo(() => getEffectiveCommerceConfig(project), [project]);
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [abandoned, setAbandoned] = useState<AbandonedCart[]>([]);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [copiedKey, setCopiedKey] = useState('');

  // Editable local settings backed by PATCH /api/projects/:id/commerce
  const [verticalMode, setVerticalMode] = useState<VerticalMode>(detectVerticalMode(project));
  const [partialCodEnabled, setPartialCodEnabled] = useState(Boolean(cfg.partialCodEnabled));
  const [upsellEnabled, setUpsellEnabled] = useState(Boolean(cfg.upsellEnabled));
  const [upsellDiscount, setUpsellDiscount] = useState(cfg.upsellDiscountPercent ?? 15);
  const [giftWrapEnabled, setGiftWrapEnabled] = useState(Boolean(cfg.giftWrapEnabled));
  const [recoveryTemplate, setRecoveryTemplate] = useState(
    cfg.abandonedRecoveryMessage ||
      'أهلاً {{name}}، لاحظنا إنك ما كملتش طلبك ({{items}}) من {{brand}}. تقدر ترجع تكمله من هنا في ثواني: {{link}}'
  );
  const [adSpend, setAdSpend] = useState(cfg.adSpend ?? 0);
  const [returnCost, setReturnCost] = useState(cfg.returnCostPerOrder ?? 65);
  const [whiteLabelEnabled, setWhiteLabelEnabled] = useState(Boolean(cfg.whiteLabelEnabled));
  const [whiteLabelName, setWhiteLabelName] = useState(cfg.whiteLabelBrandName || '');
  const [removeBranding, setRemoveBranding] = useState(Boolean(cfg.removeBranding));

  // Comment-to-Link DM rules
  const [rules, setRules] = useState<CommentAutomationRule[]>(
    cfg.commentRules && cfg.commentRules.length > 0
      ? cfg.commentRules
      : project.products[0]
        ? [
            {
              id: 'default-price',
              keyword: 'سعر',
              productId: project.products[0].id,
              replyTemplate: 'أهلاً بك! ده رابط {{product}} للطلب المباشر والسريع: {{link}}',
              active: true,
            },
          ]
        : []
  );
  const [newKeyword, setNewKeyword] = useState('');
  const [newRuleProductId, setNewRuleProductId] = useState(project.products[0]?.id || '');
  const [newRuleReply, setNewRuleReply] = useState(
    'أهلاً بك! ده رابط {{product}} للطلب المباشر والسريع: {{link}}'
  );
  const [simComment, setSimComment] = useState('ممكن اعرف سعر المنتج؟');

  // Instagram caption -> Draft product sync
  const [syncInput, setSyncInput] = useState(
    'سيروم فيتامين سي المركز 30 مل — 680 ج.م\n\nكريم ترطيب يومي للبشرة الحساسة 520 جنيه'
  );
  const [drafts, setDrafts] = useState<SocialSyncDraft[]>(cfg.socialSyncDrafts || []);
  const [approvingId, setApprovingId] = useState('');

  // Affiliate calculator
  const [estStores, setEstStores] = useState(12);

  // Story PNG generator
  const [storyProductId, setStoryProductId] = useState(project.products[0]?.id || '');
  const [storyBadge, setStoryBadge] = useState(isAr ? 'وصل حديثاً' : 'New Drop');
  const [storyCta, setStoryCta] = useState(isAr ? 'اطلب الآن من اللينك في البايو' : 'Order now via link in bio');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Sales Boosters, Seasons, Loyalty, Reviews, Markets, PWA & Push
  const [seasonalPack, setSeasonalPack] = useState<SeasonalPackId>(cfg.seasonalPack || 'none');
  const [bundlesEnabled, setBundlesEnabled] = useState<boolean>(cfg.bundlesEnabled !== false);
  const [tieredBundles, setTieredBundles] = useState<TieredBundleOption[]>(
    cfg.tieredBundles && cfg.tieredBundles.length > 0 ? cfg.tieredBundles : DEFAULT_TIERED_BUNDLES
  );
  const [loyaltyEnabled, setLoyaltyEnabled] = useState<boolean>(cfg.loyaltyEnabled !== false);
  const [pointsPer100Egp, setPointsPer100Egp] = useState<number>(cfg.pointsPer100Egp ?? 10);
  const [pointValueEgp, setPointValueEgp] = useState<number>(cfg.pointValueEgp ?? 1);
  const [reviews, setReviews] = useState<CustomerReview[]>(cfg.reviews || []);
  const [newRevAuthor, setNewRevAuthor] = useState('');
  const [newRevCity, setNewRevCity] = useState(isAr ? 'القاهرة' : 'Cairo');
  const [newRevRating, setNewRevRating] = useState(5);
  const [newRevComment, setNewRevComment] = useState('');
  const [socialProofToastEnabled, setSocialProofToastEnabled] = useState<boolean>(
    cfg.socialProofToastEnabled !== false
  );
  const [enabledMarkets, setEnabledMarkets] = useState<MarketRegion[]>(
    cfg.enabledMarkets && cfg.enabledMarkets.length > 0 ? cfg.enabledMarkets : ['EG', 'SA', 'AE']
  );
  const [pwaEnabled, setPwaEnabled] = useState<boolean>(cfg.pwaEnabled !== false);
  const [pushCampaigns, setPushCampaigns] = useState<PushCampaign[]>(cfg.pushCampaigns || []);
  const [pushTitle, setPushTitle] = useState('');
  const [pushBody, setPushBody] = useState('');

  // Team Roles & Permissions
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(cfg.teamMembers || []);
  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState<TeamRole>('orders_agent');

  // Brand OS settings & Affiliates CRUD
  const [liveModeEnabled, setLiveModeEnabled] = useState<boolean>(cfg.liveModeEnabled !== false);
  const [groupBuyEnabled, setGroupBuyEnabled] = useState<boolean>(cfg.groupBuyEnabled !== false);
  const [groupBuyDiscountPercent, setGroupBuyDiscountPercent] = useState<number>(cfg.groupBuyDiscountPercent ?? 20);
  const [outfitBuilderEnabled, setOutfitBuilderEnabled] = useState<boolean>(cfg.outfitBuilderEnabled !== false);
  const [outfitDiscountPercent, setOutfitDiscountPercent] = useState<number>(cfg.outfitDiscountPercent ?? 15);
  const [makeOfferEnabled, setMakeOfferEnabled] = useState<boolean>(cfg.makeOfferEnabled !== false);
  const [makeOfferMinPercent, setMakeOfferMinPercent] = useState<number>(cfg.makeOfferMinPercent ?? 75);
  const [voiceCheckoutEnabled, setVoiceCheckoutEnabled] = useState<boolean>(cfg.voiceCheckoutEnabled !== false);
  const [buyerTrustShieldEnabled, setBuyerTrustShieldEnabled] = useState<boolean>(
    cfg.buyerTrustShieldEnabled !== false
  );
  const [affiliates, setAffiliates] = useState<AffiliateStore[]>(cfg.affiliates || []);
  const [affName, setAffName] = useState('');
  const [affCode, setAffCode] = useState('');
  const [affCommission, setAffCommission] = useState(10);

  // Live Cross-Store Trust Score Checker
  const [trustPhone, setTrustPhone] = useState('');
  const [trustResult, setTrustResult] = useState<BuyerTrustEvaluation | null>(null);
  const [trustBusy, setTrustBusy] = useState(false);

  // Complete Platform 8 Sales Boosters state
  const [bnplEnabled, setBnplEnabled] = useState<boolean>(cfg.bnplEnabled !== false);
  const [bnplInstallments, setBnplInstallments] = useState<number>(cfg.bnplInstallments === 3 ? 3 : 4);
  const [scratchCardEnabled, setScratchCardEnabled] = useState<boolean>(cfg.scratchCardEnabled !== false);
  const [scratchCardDiscountPercent, setScratchCardDiscountPercent] = useState<number>(
    cfg.scratchCardDiscountPercent ?? 15
  );
  const [freeGiftEnabled, setFreeGiftEnabled] = useState<boolean>(cfg.freeGiftEnabled !== false);
  const [freeGiftThreshold, setFreeGiftThreshold] = useState<number>(cfg.freeGiftThreshold ?? 1200);
  const [freeGiftLabel, setFreeGiftLabel] = useState<string>(cfg.freeGiftLabel || 'عيّنة فاخرة هدية مجانية');
  const [byobEnabled, setByobEnabled] = useState<boolean>(cfg.byobEnabled !== false);
  const [byobSize, setByobSize] = useState<number>(cfg.byobSize ?? 3);
  const [byobDiscountPercent, setByobDiscountPercent] = useState<number>(cfg.byobDiscountPercent ?? 20);
  const [finderQuizEnabled, setFinderQuizEnabled] = useState<boolean>(cfg.finderQuizEnabled !== false);
  const [giftCardsEnabled, setGiftCardsEnabled] = useState<boolean>(cfg.giftCardsEnabled !== false);
  const [backInStockEnabled, setBackInStockEnabled] = useState<boolean>(cfg.backInStockEnabled !== false);
  const [reorderDays, setReorderDays] = useState<number>(cfg.reorderDays ?? 0);
  const [gcRecipient, setGcRecipient] = useState('');
  const [gcValue, setGcValue] = useState(500);
  const [gcMsg, setGcMsg] = useState('');
  const [gcBusy, setGcBusy] = useState(false);

  // Sync when switching active project
  useEffect(() => {
    const c = getEffectiveCommerceConfig(project);
    setVerticalMode(detectVerticalMode(project));
    setPartialCodEnabled(Boolean(c.partialCodEnabled));
    setUpsellEnabled(Boolean(c.upsellEnabled));
    setUpsellDiscount(c.upsellDiscountPercent ?? 15);
    setGiftWrapEnabled(Boolean(c.giftWrapEnabled));
    setRecoveryTemplate(
      c.abandonedRecoveryMessage ||
        'أهلاً {{name}}، لاحظنا إنك ما كملتش طلبك ({{items}}) من {{brand}}. تقدر ترجع تكمله من هنا في ثواني: {{link}}'
    );
    setAdSpend(c.adSpend ?? 0);
    setReturnCost(c.returnCostPerOrder ?? 65);
    setWhiteLabelEnabled(Boolean(c.whiteLabelEnabled));
    setWhiteLabelName(c.whiteLabelBrandName || '');
    setRemoveBranding(Boolean(c.removeBranding));
    setDrafts(c.socialSyncDrafts || []);
    setNewRuleProductId(project.products[0]?.id || '');
    setStoryProductId(project.products[0]?.id || '');
    setRules(
      c.commentRules && c.commentRules.length > 0
        ? c.commentRules
        : project.products[0]
          ? [
              {
                id: 'default-price',
                keyword: 'سعر',
                productId: project.products[0].id,
                replyTemplate: 'أهلاً بك! ده رابط {{product}} للطلب المباشر والسريع: {{link}}',
                active: true,
              },
            ]
          : []
    );
    setSeasonalPack(c.seasonalPack || 'none');
    setBundlesEnabled(c.bundlesEnabled !== false);
    setTieredBundles(
      c.tieredBundles && c.tieredBundles.length > 0 ? c.tieredBundles : DEFAULT_TIERED_BUNDLES
    );
    setLoyaltyEnabled(c.loyaltyEnabled !== false);
    setPointsPer100Egp(c.pointsPer100Egp ?? 10);
    setPointValueEgp(c.pointValueEgp ?? 1);
    setReviews(c.reviews || []);
    setSocialProofToastEnabled(c.socialProofToastEnabled !== false);
    setEnabledMarkets(c.enabledMarkets && c.enabledMarkets.length > 0 ? c.enabledMarkets : ['EG', 'SA', 'AE']);
    setPwaEnabled(c.pwaEnabled !== false);
    setPushCampaigns(c.pushCampaigns || []);
    setTeamMembers(c.teamMembers || []);
    setLiveModeEnabled(c.liveModeEnabled !== false);
    setGroupBuyEnabled(c.groupBuyEnabled !== false);
    setGroupBuyDiscountPercent(c.groupBuyDiscountPercent ?? 20);
    setOutfitBuilderEnabled(c.outfitBuilderEnabled !== false);
    setOutfitDiscountPercent(c.outfitDiscountPercent ?? 15);
    setMakeOfferEnabled(c.makeOfferEnabled !== false);
    setMakeOfferMinPercent(c.makeOfferMinPercent ?? 75);
    setVoiceCheckoutEnabled(c.voiceCheckoutEnabled !== false);
    setBuyerTrustShieldEnabled(c.buyerTrustShieldEnabled !== false);
    setAffiliates(c.affiliates || []);
    setBnplEnabled(c.bnplEnabled !== false);
    setBnplInstallments(c.bnplInstallments === 3 ? 3 : 4);
    setScratchCardEnabled(c.scratchCardEnabled !== false);
    setScratchCardDiscountPercent(c.scratchCardDiscountPercent ?? 15);
    setFreeGiftEnabled(c.freeGiftEnabled !== false);
    setFreeGiftThreshold(c.freeGiftThreshold ?? 1200);
    setFreeGiftLabel(c.freeGiftLabel || 'عيّنة فاخرة هدية مجانية');
    setByobEnabled(c.byobEnabled !== false);
    setByobSize(c.byobSize ?? 3);
    setByobDiscountPercent(c.byobDiscountPercent ?? 20);
    setFinderQuizEnabled(c.finderQuizEnabled !== false);
    setGiftCardsEnabled(c.giftCardsEnabled !== false);
    setBackInStockEnabled(c.backInStockEnabled !== false);
    setReorderDays(c.reorderDays ?? 0);
    setSavedMsg('');

    fetch(`/api/projects/${encodeURIComponent(project.id)}/orders`)
      .then((r) => r.json())
      .then((d) => setOrders(Array.isArray(d.orders) ? d.orders : []))
      .catch(() => setOrders([]));

    fetch(`/api/projects/${encodeURIComponent(project.id)}/abandoned`)
      .then((r) => r.json())
      .then((d) => setAbandoned(Array.isArray(d.carts) ? d.carts : []))
      .catch(() => setAbandoned([]));
  }, [project.id]);

  const storeBaseUrl = `${window.location.origin}/?preview=${encodeURIComponent(project.preview.slug)}`;
  const bioUrl = `${storeBaseUrl}&bio=1`;
  const liveUrl = `${storeBaseUrl}&live=1`;
  const referralUrl = `${window.location.origin}/?ref=${encodeURIComponent(cfg.referralCode || 'SWIFT-REF')}`;

  const flashSaved = (msg: string) => {
    setSavedMsg(msg);
    setTimeout(() => setSavedMsg(''), 3000);
  };

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      setCopiedKey('');
    }
  };

  const saveCommerce = async (override: Record<string, unknown> = {}) => {
    setSaving(true);
    try {
      const resp = await fetch(`/api/projects/${encodeURIComponent(project.id)}/commerce`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          verticalMode,
          partialCodEnabled,
          upsellEnabled,
          upsellDiscountPercent: upsellDiscount,
          giftWrapEnabled,
          abandonedRecoveryMessage: recoveryTemplate,
          commentRules: rules,
          socialSyncDrafts: drafts,
          adSpend,
          returnCostPerOrder: returnCost,
          whiteLabelEnabled,
          whiteLabelBrandName: whiteLabelName,
          removeBranding,
          seasonalPack,
          bundlesEnabled,
          tieredBundles,
          loyaltyEnabled,
          pointsPer100Egp,
          pointValueEgp,
          reviews,
          socialProofToastEnabled,
          enabledMarkets,
          pwaEnabled,
          pushCampaigns,
          teamMembers,
          liveModeEnabled,
          groupBuyEnabled,
          groupBuyDiscountPercent,
          outfitBuilderEnabled,
          outfitDiscountPercent,
          makeOfferEnabled,
          makeOfferMinPercent,
          voiceCheckoutEnabled,
          buyerTrustShieldEnabled,
          affiliates,
          bnplEnabled,
          bnplInstallments,
          scratchCardEnabled,
          scratchCardDiscountPercent,
          freeGiftEnabled,
          freeGiftThreshold,
          freeGiftLabel,
          byobEnabled,
          byobSize,
          byobDiscountPercent,
          finderQuizEnabled,
          giftCardsEnabled,
          backInStockEnabled,
          reorderDays,
          ...override,
        }),
      });
      const data = await resp.json();
      if (resp.ok && data.project) {
        onUpdateProject(data.project);
        flashSaved(isAr ? 'تم حفظ الإعدادات بنجاح' : 'Settings saved');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleAddRule = () => {
    const kw = newKeyword.trim();
    if (!kw) return;
    const next: CommentAutomationRule[] = [
      ...rules,
      {
        id: `rule-${Date.now()}`,
        keyword: kw,
        productId: newRuleProductId || project.products[0]?.id || '',
        replyTemplate: newRuleReply.trim() || 'أهلاً! لينك الطلب المباشر: {{link}}',
        active: true,
      },
    ];
    setRules(next);
    setNewKeyword('');
    void saveCommerce({ commentRules: next });
  };

  const handleParseInstagramPosts = () => {
    const parsed = buildDraftProductsFromPosts(
      syncInput,
      project.analysis.productCategories[0] || 'Instagram',
      project.pages.heroImage
    );
    const next = [...parsed, ...drafts].slice(0, 25);
    setDrafts(next);
    void saveCommerce({ socialSyncDrafts: next });
  };

  const handleApproveDraft = async (draft: SocialSyncDraft) => {
    setApprovingId(draft.id);
    try {
      const resp = await fetch(`/api/projects/${encodeURIComponent(project.id)}/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: draft.suggestedName,
          description: draft.caption,
          price: draft.suggestedPrice,
          currency: project.currency,
          category: draft.category,
          availability: 'in_stock',
          images: draft.imageUrl ? [draft.imageUrl] : project.pages.heroImage ? [project.pages.heroImage] : [],
          variations: [],
        }),
      });
      const data = await resp.json();
      if (resp.ok && data.project) {
        const nextDrafts = drafts.map((d) => (d.id === draft.id ? { ...d, approved: true } : d));
        setDrafts(nextDrafts);
        onUpdateProject(data.project);
        void saveCommerce({ socialSyncDrafts: nextDrafts });
        flashSaved(isAr ? 'اتضاف المنتج لمتجرك بنجاح!' : 'Draft approved and added to catalog!');
      }
    } finally {
      setApprovingId('');
    }
  };

  const handleUpdateProductCost = async (productId: string, rawCost: string) => {
    const val = rawCost === '' ? null : Math.max(0, Number(rawCost));
    const resp = await fetch(
      `/api/projects/${encodeURIComponent(project.id)}/products/${encodeURIComponent(productId)}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ costPrice: val }),
      }
    );
    const data = await resp.json();
    if (resp.ok && data.project) {
      onUpdateProject(data.project);
    }
  };

  const simMatch = useMemo(
    () => matchCommentAutomation(simComment, rules, project.products, storeBaseUrl),
    [simComment, rules, project.products, storeBaseUrl]
  );

  const profitReport = useMemo(
    () =>
      calculateNetProfitReport({
        orders,
        products: project.products,
        adSpend,
        returnCostPerOrder: returnCost,
      }),
    [orders, project.products, adSpend, returnCost]
  );

  const rewardEst = useMemo(() => estimateReferralRewards(estStores, 150), [estStores]);
  const selectedStoryProduct =
    project.products.find((p) => p.id === storyProductId) || project.products[0];

  const handleDownloadStoryPng = () => {
    const canvas = canvasRef.current;
    if (!canvas || !selectedStoryProduct) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 1080;
    const h = 1920;
    canvas.width = w;
    canvas.height = h;

    // Swift signature Midnight Navy + Blue + Violet background gradient
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#0B1120');
    grad.addColorStop(0.5, '#1E1B4B');
    grad.addColorStop(1, '#2563EB');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle decorative circles
    ctx.fillStyle = 'rgba(109, 40, 217, 0.35)';
    ctx.beginPath();
    ctx.arc(920, 240, 320, 0, Math.PI * 2);
    ctx.fill();

    // Card frame
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(90, 240, 900, 1320, 56);
    ctx.fill();

    // Badge
    ctx.fillStyle = '#4F46E5';
    ctx.beginPath();
    ctx.roundRect(360, 150, 360, 74, 37);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(storyBadge, w / 2, 198);

    // Brand name
    ctx.fillStyle = '#64748B';
    ctx.font = '600 34px sans-serif';
    ctx.fillText(project.analysis.brandName, w / 2, 340);

    // Placeholder hero block inside card
    ctx.fillStyle = '#EEF2FF';
    ctx.beginPath();
    ctx.roundRect(150, 400, 780, 680, 36);
    ctx.fill();

    const finishRender = () => {
      // Product Title
      ctx.fillStyle = '#0B1120';
      ctx.font = 'bold 54px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(selectedStoryProduct.name.slice(0, 32), w / 2, 1185);

      // Price pill
      const priceText = formatCurrencyPriceLocalized(
        selectedStoryProduct.price,
        project.currency,
        isAr
      );
      ctx.fillStyle = '#2563EB';
      ctx.beginPath();
      ctx.roundRect(290, 1245, 500, 110, 55);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 52px sans-serif';
      ctx.fillText(priceText, w / 2, 1318);

      // CTA line
      ctx.fillStyle = '#334155';
      ctx.font = '600 34px sans-serif';
      ctx.fillText(storyCta, w / 2, 1455);

      // Footer handle
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '500 32px sans-serif';
      ctx.fillText(`@${project.pages.instagramHandle || project.preview.slug}`, w / 2, 1700);

      const link = document.createElement('a');
      link.download = `${project.preview.slug}-story.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };

    const imgUrl = selectedStoryProduct.images[0] || project.pages.heroImage;
    if (imgUrl) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(150, 400, 780, 680, 36);
        ctx.clip();
        const scale = Math.max(780 / img.width, 680 / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, 150 + (780 - dw) / 2, 400 + (680 - dh) / 2, dw, dh);
        ctx.restore();
        finishRender();
      };
      img.onerror = finishRender;
      img.src = imgUrl;
    } else {
      finishRender();
    }
  };

  const handlePrintWaybill = (order: StoreOrder) => {
    const text = buildWaybillText(order, project.analysis.brandName);
    const win = window.open('', '_blank', 'width=520,height=640');
    if (!win) {
      void copyText(`wb-${order.id}`, text);
      flashSaved(isAr ? 'اتنسخت بيانات البوليصة للحافظة' : 'Waybill copied to clipboard');
      return;
    }
    win.document.write(
      `<html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>Waybill ${order.orderCode}</title><style>body{font-family:sans-serif;padding:24px;color:#0f172a}pre{white-space:pre-wrap;font-size:15px;line-height:1.8;border:2px dashed #4f46e5;padding:20px;border-radius:12px}</style></head><body><h2>${project.analysis.brandName}</h2><pre>${text}</pre><script>window.print();</script></body></html>`
    );
    win.document.close();
  };

  const tabs: Array<{ id: SuiteTab; label: string; icon: typeof Instagram }> = [
    { id: 'brand_os', label: isAr ? 'نظام التشغيل (Brand OS)' : 'Brand OS', icon: Radio },
    { id: 'retention_sales', label: isAr ? 'أدوات البيع والإعادة (+8)' : 'Sales & Retention', icon: Gift },
    { id: 'brand_toolkit', label: isAr ? 'استوديو البراند والأدوات (+12)' : 'Brand & Toolkit', icon: Palette },
    { id: 'instagram', label: isAr ? 'إنستجرام والأوتوميشن' : 'IG & Automation', icon: Instagram },
    { id: 'sales', label: isAr ? 'المبيعات والمواسم والولاء' : 'Seasons & Loyalty', icon: Tag },
    { id: 'bio', label: isAr ? 'صفحة Bio والقطاعات' : 'Bio & Verticals', icon: Smartphone },
    { id: 'protection', label: isAr ? 'الحماية والسلات المتروكة' : 'RTO & Carts', icon: ShieldCheck },
    { id: 'team', label: isAr ? 'فريق العمل والصلاحيات' : 'Team Roles', icon: UserPlus },
    { id: 'profit', label: isAr ? 'حاسبة صافي الربح' : 'Net Profit', icon: TrendingUp },
    { id: 'agency', label: isAr ? 'الوكالات والإحالة' : 'Agency & Referral', icon: Users },
    { id: 'tools', label: isAr ? 'البوالص والاستوري' : 'Waybill & Studio', icon: Layers },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl bg-[#0B1120] text-white p-6 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -end-24 w-72 h-72 rounded-full bg-[#2563EB]/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -start-24 w-72 h-72 rounded-full bg-[#6D28D9]/30 blur-3xl"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#93C5FD]">
              {isAr ? `أدوات النمو والمنافسة · ${project.analysis.brandName}` : `Growth & Competitive Suite · ${project.analysis.brandName}`}
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold">
              {isAr ? 'حوّل متجرك لماكينة بيع وحماية من المرتجعات' : 'Turn your store into a high-converting growth engine'}
            </h2>
            <p className="text-xs sm:text-sm text-[#CBD5E1] max-w-2xl">
              {isAr
                ? 'كل أدوات المنافسة في مكان واحد: رد تلقائي على الكومنتات، مزامنة بوستات إنستجرام، صفحة Bio ذكية، عربون الشحن، صافي الربح الحقيقي، بوالص الشحن، وبوابة الوكالات.'
                : 'Comment-to-Link DM rules, Instagram post sync, Shoppable Bio, Partial COD deposit, real Net Profit, printable waybills, and White-Label partner mode.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'preview', slug: project.preview.slug })}
              className="px-4 py-2 text-xs font-bold text-white bg-gradient-to-l from-[#2563EB] to-[#6D28D9] rounded-xl inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              {isAr ? 'فتح المعاينة' : 'Open Preview'}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void saveCommerce()}
              className="px-4 py-2 text-xs font-bold text-[#0B1120] bg-white hover:bg-[#EEF2FF] rounded-xl inline-flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? (isAr ? 'جاري الحفظ...' : 'Saving...') : isAr ? 'حفظ التغييرات' : 'Save Changes'}
            </button>
          </div>
        </div>
        {savedMsg && (
          <p className="relative mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-xs font-semibold text-emerald-200">
            <Check className="w-3.5 h-3.5" />
            {savedMsg}
          </p>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 pb-1">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3.5 py-2 text-xs font-bold rounded-xl border inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
              tab === id
                ? 'bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-white border-transparent shadow-[0_8px_20px_-8px_rgba(79,70,229,0.5)]'
                : 'bg-white text-[#334155] border-[#E2E8F0] hover:border-[#4F46E5]/50'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'brand_toolkit' && (
        <BrandToolkitPanel project={project} lang={lang} onUpdateProject={onUpdateProject} />
      )}

      {/* TAB 0: Social-to-Brand OS (7 EasyOrders-Killer Engines) */}
      {tab === 'retention_sales' && (
        <div className="space-y-6">
          {/* Quick link to DIY Builder */}
          <div className="rounded-2xl bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-white p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-bold text-[#DBEAFE]">
                {isAr ? 'ابني موقعك بنفسك + 8 أدوات بيع متقدمة' : 'DIY Builder + 8 Sales Boosters'}
              </p>
              <h3 className="text-base sm:text-lg font-extrabold">
                {isAr
                  ? 'فعّل التقسيط، كروت الهدايا، البوكس المخصص، الاختبار الذكي، وتنبيهات إعادة الشراء'
                  : 'Control BNPL, Gift Cards, Custom Box, Finder Quiz, Stock Alerts & Reorder Reminders'}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'diy-builder', projectId: project.id })}
              className="px-4 py-2 text-xs font-bold text-[#0B1120] bg-white hover:bg-[#EEF2FF] rounded-xl inline-flex items-center gap-1.5 shrink-0"
            >
              <Layers className="w-3.5 h-3.5" />
              {isAr ? 'فتح «ابني موقعي بنفسي»' : 'Open DIY Builder'}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Engine Toggles & Thresholds */}
            <div className="lg:col-span-6 bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[#0B1120]">
                  {isAr ? 'إعدادات التحويل ورفع قيمة الطلب' : 'Conversion & AOV Settings'}
                </h3>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void saveCommerce()}
                  className="px-3.5 py-2 text-xs font-bold text-white bg-[#4F46E5] hover:bg-[#3730A3] rounded-xl inline-flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  {isAr ? 'حفظ' : 'Save'}
                </button>
              </div>

              <div className="space-y-2.5">
                {[
                  { checked: bnplEnabled, onChange: setBnplEnabled, label: isAr ? 'معاينة التقسيط الشهري (ValU / Sympl / Tabby)' : 'Monthly Installment Split Badge (BNPL)' },
                  { checked: scratchCardEnabled, onChange: setScratchCardEnabled, label: isAr ? 'كارت خصم فوري قبل خروج الزائر (Scratch Card)' : 'Exit-Intent Scratch Card Discount' },
                  { checked: freeGiftEnabled, onChange: setFreeGiftEnabled, label: isAr ? 'شريط الهدية المجانية جوه السلة' : 'Free Gift Progress Bar in Bag' },
                  { checked: byobEnabled, onChange: setByobEnabled, label: isAr ? 'اصنع بوكسك بنفسك (Build Your Own Box)' : 'Build Your Own Box Bundle' },
                  { checked: finderQuizEnabled, onChange: setFinderQuizEnabled, label: isAr ? 'اختبار ترشيح المنتج الذكي (Quick Quiz)' : 'Quick Product Finder Quiz' },
                  { checked: giftCardsEnabled, onChange: setGiftCardsEnabled, label: isAr ? 'كروت الهدايا الرقمية الفورية' : 'Digital Gift Cards' },
                  { checked: backInStockEnabled, onChange: setBackInStockEnabled, label: isAr ? 'تنبيه "رجع متاح تاني" عبر واتساب' : 'Back-in-Stock WhatsApp Alerts' },
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    role="switch"
                    aria-checked={item.checked}
                    onClick={() => item.onChange(!item.checked)}
                    className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-xs font-bold text-start transition-colors ${
                      item.checked
                        ? 'bg-[#EEF2FF]/65 border-[#C7D2FE] text-[#0B1120]'
                        : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#475569]'
                    }`}
                  >
                    <span dir="auto">{item.label}</span>
                    <span
                      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                        item.checked ? 'bg-gradient-to-l from-[#2563EB] to-[#6D28D9]' : 'bg-[#CBD5E1]'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform ${
                          item.checked ? (isAr ? '-translate-x-4.5' : 'translate-x-4.5') : (isAr ? '-translate-x-0.5' : 'translate-x-0.5')
                        }`}
                      />
                    </span>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-bold text-[#334155] mb-1">
                    {isAr ? 'عدد الأقساط' : 'Installments'}
                  </label>
                  <select
                    value={bnplInstallments}
                    onChange={(e) => setBnplInstallments(Number(e.target.value) === 3 ? 3 : 4)}
                    className="w-full px-2.5 py-2 text-xs border border-[#CBD5E1] rounded-lg bg-white"
                  >
                    <option value={3}>3 {isAr ? 'دفعات' : 'months'}</option>
                    <option value={4}>4 {isAr ? 'دفعات' : 'months'}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#334155] mb-1">
                    {isAr ? 'خصم كارت الحظ (%)' : 'Scratch %'}
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={40}
                    value={scratchCardDiscountPercent}
                    onChange={(e) => setScratchCardDiscountPercent(Math.min(40, Math.max(5, Number(e.target.value) || 15)))}
                    className="w-full px-2.5 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#334155] mb-1">
                    {isAr ? 'حد الهدية المجانية' : 'Free Gift Threshold'}
                  </label>
                  <input
                    type="number"
                    min={100}
                    value={freeGiftThreshold}
                    onChange={(e) => setFreeGiftThreshold(Math.max(100, Number(e.target.value) || 1200))}
                    className="w-full px-2.5 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#334155] mb-1">
                    {isAr ? 'عدد قطع البوكس' : 'Box Size'}
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={5}
                    value={byobSize}
                    onChange={(e) => setByobSize(Math.min(5, Math.max(2, Number(e.target.value) || 3)))}
                    className="w-full px-2.5 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#334155] mb-1">
                    {isAr ? 'خصم البوكس (%)' : 'Box Discount %'}
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={50}
                    value={byobDiscountPercent}
                    onChange={(e) => setByobDiscountPercent(Math.min(50, Math.max(5, Number(e.target.value) || 20)))}
                    className="w-full px-2.5 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#334155] mb-1">
                    {isAr ? 'أيام إعادة الشراء' : 'Reorder Days'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={reorderDays}
                    onChange={(e) => setReorderDays(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-2.5 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#334155] mb-1">
                  {isAr ? 'اسم الهدية المجانية داخل السلة' : 'Free Gift Label'}
                </label>
                <input
                  type="text"
                  value={freeGiftLabel}
                  onChange={(e) => setFreeGiftLabel(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                />
              </div>
            </div>

            {/* Right Column: Digital Gift Cards + Back-in-Stock Alerts + Reorder Reminders */}
            <div className="lg:col-span-6 space-y-5">
              {/* Digital Gift Cards Issuer */}
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3">
                <h3 className="text-base font-bold text-[#0B1120]">
                  {isAr ? 'إصدار كارت هدية رقمي فوري' : 'Issue Digital Gift Card'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={gcRecipient}
                    onChange={(e) => setGcRecipient(e.target.value)}
                    placeholder={isAr ? 'اسم المُهدى إليه' : 'Recipient name'}
                    className="px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                  />
                  <input
                    type="number"
                    min={50}
                    value={gcValue}
                    onChange={(e) => setGcValue(Math.max(50, Number(e.target.value) || 500))}
                    className="px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                  />
                  <button
                    type="button"
                    disabled={gcBusy || !gcRecipient.trim()}
                    onClick={async () => {
                      setGcBusy(true);
                      try {
                        const r = await fetch(`/api/projects/${encodeURIComponent(project.id)}/gift-cards`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ recipientName: gcRecipient.trim(), value: gcValue }),
                        });
                        const d = await r.json();
                        if (r.ok && d.project) {
                          onUpdateProject(d.project);
                          setGcMsg(`${isAr ? 'تم إصدار الكود:' : 'Issued:'} ${d.card.code}`);
                          setGcRecipient('');
                        }
                      } finally {
                        setGcBusy(false);
                      }
                    }}
                    className="px-3 py-2 rounded-lg text-xs font-bold text-white bg-gradient-to-l from-[#2563EB] to-[#6D28D9] disabled:opacity-50"
                  >
                    {isAr ? 'إصدار كارت' : 'Issue Card'}
                  </button>
                </div>
                {gcMsg && <p className="text-xs font-bold text-emerald-700">{gcMsg}</p>}
                <div className="space-y-2 max-h-36 overflow-y-auto">
                  {(cfg.giftCards || []).map((gc) => (
                    <div key={gc.id} className="p-2.5 rounded-xl bg-[#F6F7FB] border border-[#E2E8F0] flex items-center justify-between text-xs">
                      <div>
                        <span className="font-extrabold text-[#4F46E5]">{gc.code}</span>
                        <span className="text-[#64748B] ms-2">{gc.recipientName}</span>
                      </div>
                      <span className="font-bold text-[#0B1120]">{formatGiftCardValue(gc.value, gc.currency, isAr)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Back-in-Stock WhatsApp Alerts */}
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3">
                <h3 className="text-base font-bold text-[#0B1120]">
                  {isAr
                    ? `تنبيهات «رجع متاح تاني» (${(cfg.backInStockAlerts || []).length})`
                    : `Back-in-Stock Alerts (${(cfg.backInStockAlerts || []).length})`}
                </h3>
                {(cfg.backInStockAlerts || []).length === 0 ? (
                  <p className="text-[11px] text-[#64748B] py-3 text-center border border-dashed border-[#CBD5E1] rounded-xl">
                    {isAr ? 'أي عميل يسجل رقمه على منتج نفد مخزونه هيظهر هنا للتنبيه بضغطة واحدة.' : 'Shopper stock alerts will appear here.'}
                  </p>
                ) : (
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {(cfg.backInStockAlerts || []).map((al) => (
                      <div key={al.id} className="p-2.5 rounded-xl bg-[#F6F7FB] border border-[#E2E8F0] flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <p dir="auto" className="font-bold text-[#0B1120] truncate">{al.productName}</p>
                          <p dir="ltr" className="text-[11px] text-[#64748B] text-start">{al.customerPhone}</p>
                        </div>
                        <a
                          href={buildBackInStockWhatsAppUrl(al, storeBaseUrl, project.analysis.brandName, isAr)}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1.5 rounded-lg bg-[#16A34A] text-white text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0"
                        >
                          <MessageCircle className="w-3 h-3" />
                          {isAr ? 'بلّغه واتساب' : 'Notify'}
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Smart Reorder Reminders */}
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3">
                <h3 className="text-base font-bold text-[#0B1120]">
                  {isAr ? 'تذكير إعادة الشراء التلقائي' : 'Smart Reorder Reminders'}
                </h3>
                {(() => {
                  const candidates = findReorderCandidates(orders, storeBaseUrl, project.analysis.brandName, reorderDays, isAr);
                  if (candidates.length === 0) {
                    return (
                      <p className="text-[11px] text-[#64748B] py-3 text-center border border-dashed border-[#CBD5E1] rounded-xl">
                        {isAr ? 'مفيش طلبات مؤهلة لإعادة الشراء حالياً.' : 'No reorder reminders ready yet.'}
                      </p>
                    );
                  }
                  return (
                    <div className="space-y-2 max-h-44 overflow-y-auto">
                      {candidates.slice(0, 8).map((c) => (
                        <div key={c.orderId} className="p-2.5 rounded-xl bg-[#F6F7FB] border border-[#E2E8F0] flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <p className="font-bold text-[#0B1120] truncate">{c.customerName}</p>
                            <p className="text-[11px] text-[#64748B] truncate">{c.lastProductSummary}</p>
                          </div>
                          <a
                            href={c.whatsappUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2.5 py-1.5 rounded-lg bg-[#4F46E5] text-white text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0"
                          >
                            <MessageCircle className="w-3 h-3" />
                            {isAr ? 'ذكّره الآن' : 'Remind'}
                          </a>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 0: Social-to-Brand OS (7 EasyOrders-Killer Engines) */}
      {tab === 'brand_os' && (
        <div className="space-y-6">
          {/* Live Commerce Mode + Quick Share Bar */}
          <div className="rounded-2xl bg-[#0B1120] text-white p-5 flex flex-wrap items-center justify-between gap-4 border border-[#1E293B]">
            <div className="space-y-1 max-w-2xl">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#93C5FD]">
                <Radio className="w-4 h-4 text-rose-400" />
                {isAr ? 'وضع اللايف شوبينج المباشر (Live Commerce Mode)' : 'Live Commerce Mode'}
              </p>
              <h3 className="text-base sm:text-lg font-extrabold">
                {isAr
                  ? 'افتح بث تيك توك أو إنستجرام بأكواد (#1، #2، #3) وحجز تلقائي 5 دقائق'
                  : 'Run TikTok/IG live drops with #1, #2 codes & 5-minute checkout holds'}
              </h3>
              <p className="text-xs text-[#CBD5E1]">
                {isAr
                  ? 'بدل "احجزلي يا فندم"، العميل يضغط لينك اللايف ويكتب رقم القطعة ويأكد طلبه فوراً قبل انتهاء المؤقت.'
                  : 'Shoppers tap your live link, type a product code, and check out before the timer runs out.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void copyText('live-url', liveUrl)}
                className="px-3.5 py-2 text-xs font-bold bg-white/10 hover:bg-white/20 text-white rounded-xl inline-flex items-center gap-1.5"
              >
                {copiedKey === 'live-url' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === 'live-url' ? (isAr ? 'اتنسخ' : 'Copied') : isAr ? 'نسخ رابط اللايف' : 'Copy Live Link'}
              </button>
              <a
                href={`/?preview=${encodeURIComponent(project.preview.slug)}&live=1`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 text-xs font-bold text-white bg-gradient-to-l from-[#2563EB] to-[#6D28D9] rounded-xl inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                {isAr ? 'فتح شاشة اللايف' : 'Open Live Mode'}
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Engine Toggles & Rules */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#0B1120]">
                    {isAr ? 'محركات التحويل المختلفة عن أي منصة تانية' : 'Brand OS Conversion Engines'}
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    {isAr
                      ? 'شغّل أو أوقف كل ميزة حسب أسلوب بيعك وجمهورك.'
                      : 'Toggle each engine inside your storefront and checkout.'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void saveCommerce()}
                  className="px-3.5 py-2 text-xs font-bold text-white bg-[#4F46E5] hover:bg-[#3730A3] rounded-xl inline-flex items-center gap-1.5 shrink-0"
                >
                  <Save className="w-3.5 h-3.5" />
                  {isAr ? 'حفظ' : 'Save'}
                </button>
              </div>

              <div className="space-y-2.5">
                {[
                  {
                    checked: liveModeEnabled,
                    onChange: setLiveModeEnabled,
                    title: isAr ? 'وضع اللايف شوبينج بالأكواد (#1، #2...)' : 'Live Commerce Mode (#1, #2 codes)',
                    desc: isAr
                      ? 'شاشة بيع سريعة مخصصة لمتابعين اللايف مع مؤقت حجز 5 دقائق.'
                      : 'Fast live-shopping screen with 5-minute reservation countdown.',
                  },
                  {
                    checked: groupBuyEnabled,
                    onChange: setGroupBuyEnabled,
                    title: isAr ? 'الشراء الجماعي (اشترِ مع صاحبك ووفّر)' : 'Group Buy with a Friend',
                    desc: isAr
                      ? 'زر يشارك رابط واتساب لصديق لياخدوا نفس الخصم الجماعي مع بعض.'
                      : 'Let shoppers share a WhatsApp invite link to unlock group pricing.',
                  },
                  {
                    checked: outfitBuilderEnabled,
                    onChange: setOutfitBuilderEnabled,
                    title: isAr ? 'تنسيق اللوك الكامل (Complete the Look)' : 'Complete the Look / Outfit Builder',
                    desc: isAr
                      ? 'يجمع 3 قطع متكاملة أسفل المتجر مع زر "أضف اللوك كامل للسلة" بخصم.'
                      : 'Bundle 3 complementary products with 1-click add-all-to-bag.',
                  },
                  {
                    checked: makeOfferEnabled,
                    onChange: setMakeOfferEnabled,
                    title: isAr ? 'الفصال الذكي (قدّم عرض سعر)' : 'Smart Bargaining (Make an Offer)',
                    desc: isAr
                      ? 'المشتري يقدّم سعره والسيستم يوافق فوراً أو يقترح سعر وسط في حدود حدك الأدنى.'
                      : 'Accepts offers above your minimum % or sends a smart counter-offer.',
                  },
                  {
                    checked: voiceCheckoutEnabled,
                    onChange: setVoiceCheckoutEnabled,
                    title: isAr ? 'الطلب بالفويس نوت داخل الدفع' : 'Voice Note Checkout',
                    desc: isAr
                      ? 'ممتاز للعملاء اللي بيفضّلوا يشرحوا العنوان أو التفاصيل بصوتهم في ثواني.'
                      : 'Let buyers record a quick voice note directly inside checkout.',
                  },
                  {
                    checked: buyerTrustShieldEnabled,
                    onChange: setBuyerTrustShieldEnabled,
                    title: isAr ? 'درع تقييم المشتري ضد المرتجع' : 'Cross-Store Buyer Trust Shield',
                    desc: isAr
                      ? 'يفحص رقم الموبايل عبر كل متاجر الشبكة ويطلب عربون شحن تلقائياً للخطر العالي.'
                      : 'Checks delivery history across all stores and suggests deposit when risky.',
                  },
                ].map((item) => (
                  <label
                    key={item.title}
                    className="flex items-start gap-3 p-3 rounded-xl border border-[#E2E8F0] bg-[#F6F7FB] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={(e) => item.onChange(e.target.checked)}
                      className="mt-1 accent-[#4F46E5]"
                    />
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold text-[#0B1120]">{item.title}</p>
                      <p className="text-[11px] text-[#64748B] leading-relaxed">{item.desc}</p>
                    </div>
                  </label>
                ))}
              </div>

              {/* Numeric controls */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-bold text-[#334155] mb-1">
                    {isAr ? 'خصم الشراء الجماعي (%)' : 'Group Buy Discount (%)'}
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={50}
                    value={groupBuyDiscountPercent}
                    onChange={(e) => setGroupBuyDiscountPercent(Math.min(50, Math.max(5, Number(e.target.value) || 20)))}
                    className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#334155] mb-1">
                    {isAr ? 'خصم اللوك الكامل (%)' : 'Outfit Discount (%)'}
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={45}
                    value={outfitDiscountPercent}
                    onChange={(e) => setOutfitDiscountPercent(Math.min(45, Math.max(5, Number(e.target.value) || 15)))}
                    className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#334155] mb-1">
                    {isAr ? 'أدنى قبول للفصال (%)' : 'Min Offer Allowed (%)'}
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={98}
                    value={makeOfferMinPercent}
                    onChange={(e) => setMakeOfferMinPercent(Math.min(98, Math.max(50, Number(e.target.value) || 75)))}
                    className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                  />
                </div>
              </div>
            </div>

            {/* Right column: Cross-Store Buyer Trust Score Checker */}
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[#0B1120]">
                      {isAr ? 'فحص تقييم المشتري عبر الشبكة' : 'Cross-Store Buyer Trust Checker'}
                    </h3>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {isAr
                        ? 'اكتب أي رقم موبايل مصري قبل الشحن عشان تعرف سجله بدون كشف بيانات متاجر تانية.'
                        : 'Check anonymous delivery score across all stores before dispatching.'}
                    </p>
                  </div>
                  <ShieldAlert className="w-5 h-5 text-[#4F46E5] shrink-0" />
                </div>

                <div className="flex gap-2">
                  <input
                    type="tel"
                    dir="ltr"
                    value={trustPhone}
                    onChange={(e) => setTrustPhone(e.target.value)}
                    placeholder="01012345678"
                    className="flex-1 px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg text-start"
                  />
                  <button
                    type="button"
                    disabled={trustBusy || !trustPhone.trim()}
                    onClick={async () => {
                      setTrustBusy(true);
                      try {
                        const r = await fetch(`/api/trust-score?phone=${encodeURIComponent(trustPhone.trim())}`);
                        const d = await r.json();
                        if (r.ok) setTrustResult(d);
                      } finally {
                        setTrustBusy(false);
                      }
                    }}
                    className="px-4 py-2 text-xs font-bold text-white bg-[#0B1120] hover:bg-[#4F46E5] rounded-lg shrink-0 disabled:opacity-50"
                  >
                    {trustBusy ? (isAr ? 'جاري...' : '...') : isAr ? 'فحص الرقم' : 'Check'}
                  </button>
                </div>

                {trustResult ? (
                  <div
                    className={`p-4 rounded-xl border space-y-2 ${
                      trustResult.tier === 'high_risk'
                        ? 'bg-rose-50 border-rose-200 text-rose-900'
                        : trustResult.tier === 'trusted'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-[#EEF2FF] border-[#C7D2FE] text-[#0B1120]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold">
                        {trustResult.tier === 'high_risk'
                          ? isAr ? 'مخاطر مرتجع عالية' : 'High Return Risk'
                          : trustResult.tier === 'trusted'
                            ? isAr ? 'مشتري موثوق' : 'Trusted Buyer'
                            : isAr ? 'تقييم محايد' : 'Neutral Score'}
                      </span>
                      <span className="text-xl font-extrabold tabular-nums">
                        {trustResult.score}/100
                      </span>
                    </div>
                    <p className="text-[11px] leading-relaxed">
                      {isAr ? trustResult.messageAr : trustResult.messageEn}
                    </p>
                    <div className="flex items-center gap-4 text-[11px] font-semibold pt-1 border-t border-black/10">
                      <span>{isAr ? `طلبات: ${trustResult.totalOrders}` : `Orders: ${trustResult.totalOrders}`}</span>
                      <span>{isAr ? `مُسلّم: ${trustResult.delivered}` : `Delivered: ${trustResult.delivered}`}</span>
                      <span>{isAr ? `ملغي: ${trustResult.cancelled}` : `Cancelled: ${trustResult.cancelled}`}</span>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-[#F6F7FB] border border-dashed border-[#CBD5E1] text-[11px] text-[#64748B] flex items-center gap-2">
                    <Mic className="w-4 h-4 text-[#4F46E5] shrink-0" />
                    <span>
                      {isAr
                        ? 'كل طلب جديد في أي متجر على Swift Store يبني سجل الموثوقية تلقائياً لحماية التجار من الأوردرات الوهمية.'
                        : 'Every completed order across Swift Store updates the anonymous reliability score automatically.'}
                    </span>
                  </div>
                )}
              </div>

              {/* Micro-Influencer Affiliate Mini-Stores CRUD */}
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
                <div>
                  <h3 className="text-base font-bold text-[#0B1120]">
                    {isAr ? 'متاجر الميكرو-إنفلونسرز (Affiliate Links)' : 'Micro-Influencer Affiliate Stores'}
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {isAr
                      ? 'اعمل لكل صانع محتوى رابط باسمه وكوده — السيستم يحسب عمولته تلقائياً مع كل طلب.'
                      : 'Give every creator a personal store link with automatic commission tracking.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={affName}
                    onChange={(e) => setAffName(e.target.value)}
                    placeholder={isAr ? 'اسم المؤثر' : 'Creator name'}
                    className="px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={affCode}
                    onChange={(e) => setAffCode(e.target.value.toUpperCase())}
                    placeholder="SARA10"
                    className="px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg text-start"
                  />
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={affCommission}
                    onChange={(e) => setAffCommission(Math.min(50, Math.max(1, Number(e.target.value) || 10)))}
                    placeholder="%"
                    className="px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const cleanCode = sanitizeAffiliateCode(affCode);
                    if (!affName.trim() || !cleanCode) return;
                    if (affiliates.some((a) => a.code === cleanCode)) return;
                    const next: AffiliateStore[] = [
                      ...affiliates,
                      {
                        id: `aff-${Date.now()}`,
                        name: affName.trim(),
                        code: cleanCode,
                        commissionPercent: affCommission,
                        ordersCount: 0,
                        totalSales: 0,
                        totalCommission: 0,
                        active: true,
                        createdAt: new Date().toISOString(),
                      },
                    ];
                    setAffiliates(next);
                    setAffName('');
                    setAffCode('');
                    void saveCommerce({ affiliates: next });
                  }}
                  className="w-full py-2 text-xs font-bold text-white bg-gradient-to-l from-[#2563EB] to-[#6D28D9] rounded-xl inline-flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {isAr ? 'إنشاء رابط إنفلونسر جديد' : 'Create Creator Affiliate Link'}
                </button>

                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {affiliates.length === 0 ? (
                    <p className="text-[11px] text-[#64748B] text-center py-4 border border-dashed border-[#CBD5E1] rounded-xl">
                      {isAr ? 'لسه مفيش مؤثرين مضافين — جرّب إضافة أول كود فوق.' : 'No creator links yet.'}
                    </p>
                  ) : (
                    affiliates.map((aff) => {
                      const affUrl = `${storeBaseUrl}&aff=${encodeURIComponent(aff.code)}`;
                      return (
                        <div
                          key={aff.id}
                          className="p-3 rounded-xl border border-[#E2E8F0] bg-[#F6F7FB] flex flex-wrap items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#0B1120] flex items-center gap-1.5">
                              <span dir="auto">{aff.name}</span>
                              <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-[#EEF2FF] text-[#4F46E5]">
                                {aff.code} · {aff.commissionPercent}%
                              </span>
                            </p>
                            <p className="text-[11px] text-[#64748B] tabular-nums">
                              {isAr
                                ? `طلبات: ${aff.ordersCount} · المبيعات: ${aff.totalSales} · العمولة: ${aff.totalCommission}`
                                : `Orders: ${aff.ordersCount} · Sales: ${aff.totalSales} · Comm: ${aff.totalCommission}`}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => void copyText(`aff-${aff.id}`, affUrl)}
                              className="px-2.5 py-1 text-[11px] font-bold text-[#4F46E5] bg-white border border-[#C7D2FE] rounded-lg inline-flex items-center gap-1"
                            >
                              {copiedKey === `aff-${aff.id}` ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                              {isAr ? (copiedKey === `aff-${aff.id}` ? 'اتنسخ' : 'الرابط') : copiedKey === `aff-${aff.id}` ? 'Copied' : 'Link'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const next = affiliates.filter((x) => x.id !== aff.id);
                                setAffiliates(next);
                                void saveCommerce({ affiliates: next });
                              }}
                              className="p-1 text-[#94A3B8] hover:text-rose-600"
                              aria-label="Delete affiliate"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: Instagram Sync & Comment-to-Link DM */}
      {tab === 'instagram' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Comment-to-Link Automation */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[#0B1120]">
                  {isAr ? 'الرد التلقائي على الكومنتات (Comment-to-Link)' : 'Comment-to-Link DM Rules'}
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {isAr
                    ? 'أي عميل يكتب كلمة مفتاحية على بوست أو ريل، ياخد لينك المنتج فورًا في الدايركت.'
                    : 'Automatically send the direct product checkout link when someone comments a keyword.'}
                </p>
              </div>
              <MessageCircle className="w-5 h-5 text-[#4F46E5] shrink-0" />
            </div>

            <div className="space-y-2">
              {rules.map((rule) => {
                const prod = project.products.find((p) => p.id === rule.productId);
                return (
                  <div
                    key={rule.id}
                    className="p-3 rounded-xl border border-[#E2E8F0] bg-[#F6F7FB] flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 text-[11px] font-bold rounded-md bg-[#EEF2FF] text-[#4F46E5]">
                          {isAr ? `كلمة: ${rule.keyword}` : `Keyword: ${rule.keyword}`}
                        </span>
                        <span className="text-[11px] text-[#64748B] truncate">
                          → {prod?.name || (isAr ? 'أول منتج' : 'First product')}
                        </span>
                      </div>
                      <p className="text-xs text-[#334155] leading-relaxed">{rule.replyTemplate}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const next = rules.map((r) => (r.id === rule.id ? { ...r, active: !r.active } : r));
                          setRules(next);
                          void saveCommerce({ commentRules: next });
                        }}
                        className={`px-2 py-1 text-[11px] font-bold rounded-md border ${
                          rule.active
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}
                      >
                        {rule.active ? (isAr ? 'شغال' : 'On') : isAr ? 'متوقف' : 'Off'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const next = rules.filter((r) => r.id !== rule.id);
                          setRules(next);
                          void saveCommerce({ commentRules: next });
                        }}
                        className="p-1 text-[#94A3B8] hover:text-rose-600"
                        aria-label="Delete rule"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Add Rule Form */}
            <div className="p-3.5 rounded-xl border border-[#CBD5E1] bg-white space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={newKeyword}
                  onChange={(e) => setNewKeyword(e.target.value)}
                  placeholder={isAr ? 'كلمة مفتاحية (مثلاً: تفاصيل / مقاس)' : 'Keyword (e.g. price)'}
                  className="px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                />
                <select
                  value={newRuleProductId}
                  onChange={(e) => setNewRuleProductId(e.target.value)}
                  className="px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg bg-white"
                >
                  {project.products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                value={newRuleReply}
                onChange={(e) => setNewRuleReply(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
              />
              <button
                type="button"
                onClick={handleAddRule}
                className="px-4 py-2 text-xs font-bold text-white bg-[#4F46E5] hover:bg-[#3730A3] rounded-lg inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                {isAr ? 'أضف قاعدة رد' : 'Add rule'}
              </button>
            </div>

            {/* Live Comment Simulator */}
            <div className="p-4 rounded-xl bg-[#0B1120] text-white space-y-2.5">
              <p className="text-[11px] font-bold text-[#93C5FD]">
                {isAr ? 'جرّب رد الدايركت بنفسك دلوقتي' : 'Live DM Reply Simulator'}
              </p>
              <input
                type="text"
                value={simComment}
                onChange={(e) => setSimComment(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg bg-[#162033] border border-[#334155] text-white"
                placeholder={isAr ? 'اكتب تعليق عميل...' : 'Type a sample comment...'}
              />
              {simMatch.matched ? (
                <div className="p-3 rounded-lg bg-[#1E293B] border border-[#4F46E5]/50 text-xs leading-relaxed">
                  <p className="text-[#93C5FD] font-semibold mb-1">
                    {isAr ? 'الرسالة اللي هتتبعت تلقائيًا في الدايركت:' : 'Auto-sent DM reply:'}
                  </p>
                  <p dir="auto">{simMatch.dmReply}</p>
                </div>
              ) : (
                <p className="text-xs text-[#94A3B8]">
                  {isAr ? 'مفيش كلمة مفتاحية مطابقة في التعليق ده.' : 'No active keyword matched this comment.'}
                </p>
              )}
            </div>
          </div>

          {/* Instagram Post Sync -> Draft Products */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[#0B1120]">
                  {isAr ? 'مزامنة بوستات إنستجرام وتحويلها لمنتجات' : 'Instagram Post-to-Product Sync'}
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {isAr
                    ? 'الصق كابشن بوستاتك (كل بوست في سطر أو فقرة) وهنستخرج الاسم والسعر كمسودة توافق عليها بضغطة واحدة.'
                    : 'Paste post captions to extract product names & prices into 1-click approvable drafts.'}
                </p>
              </div>
              <RefreshCw className="w-5 h-5 text-[#6D28D9] shrink-0" />
            </div>

            <textarea
              rows={4}
              value={syncInput}
              onChange={(e) => setSyncInput(e.target.value)}
              dir="auto"
              className="w-full px-3.5 py-2.5 text-xs border border-[#CBD5E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
            />
            <button
              type="button"
              onClick={handleParseInstagramPosts}
              className="px-4 py-2 text-xs font-bold text-white bg-gradient-to-l from-[#2563EB] to-[#6D28D9] rounded-lg inline-flex items-center gap-1.5"
            >
              <Instagram className="w-3.5 h-3.5" />
              {isAr ? 'استخراج كمسودات منتجات' : 'Extract draft products'}
            </button>

            <div className="space-y-2.5 max-h-[360px] overflow-y-auto">
              {drafts.length === 0 ? (
                <p className="text-xs text-[#64748B] py-6 text-center border border-dashed border-[#CBD5E1] rounded-xl">
                  {isAr ? 'لسه مفيش مسودات مستخرجة.' : 'No post drafts yet.'}
                </p>
              ) : (
                drafts.map((d) => (
                  <div
                    key={d.id}
                    className="p-3.5 rounded-xl border border-[#E2E8F0] bg-[#F6F7FB] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0B1120] truncate">{d.suggestedName}</p>
                      <p className="text-[11px] text-[#64748B]">
                        {d.suggestedPrice !== null
                          ? formatCurrencyPriceLocalized(d.suggestedPrice, project.currency, isAr)
                          : isAr
                            ? 'السعر عند الطلب (تقدر تعدله)'
                            : 'Price on request'}
                        {' · '}
                        {d.category}
                      </p>
                    </div>
                    {d.approved ? (
                      <span className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                        {isAr ? 'اتضاف للمتجر' : 'Added'}
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={approvingId === d.id}
                        onClick={() => void handleApproveDraft(d)}
                        className="px-3 py-1.5 text-[11px] font-bold text-white bg-[#4F46E5] hover:bg-[#3730A3] rounded-lg shrink-0"
                      >
                        {approvingId === d.id
                          ? isAr ? 'جاري...' : '...'
                          : isAr ? 'موافقة وإضافة' : 'Approve'}
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Shoppable Link-in-Bio & Vertical Modes */}
      {tab === 'bio' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-[#0B1120]">
                    {isAr ? 'صفحة Bio الذكية لإنستجرام وتيك توك' : 'Shoppable Link-in-Bio'}
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {isAr
                      ? 'بديل أسرع وأشيك من Linktree يفتح جوه إنستجرام ويعرض المنتجات بأسعارها وزر "اطلب الآن" مباشر.'
                      : 'Fast mobile Link-in-Bio storefront with instant prices and direct checkout.'}
                  </p>
                </div>
                <Store className="w-5 h-5 text-[#4F46E5] shrink-0" />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  readOnly
                  dir="ltr"
                  value={bioUrl}
                  className="flex-1 min-w-[220px] px-3 py-2 text-xs font-mono bg-[#F6F7FB] border border-[#CBD5E1] rounded-lg text-[#0B1120]"
                />
                <button
                  type="button"
                  onClick={() => void copyText('bio', bioUrl)}
                  className="px-3.5 py-2 text-xs font-bold text-white bg-[#4F46E5] hover:bg-[#3730A3] rounded-lg inline-flex items-center gap-1.5"
                >
                  {copiedKey === 'bio' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {isAr ? (copiedKey === 'bio' ? 'اتنسخ' : 'نسخ اللينك') : copiedKey === 'bio' ? 'Copied' : 'Copy Link'}
                </button>
                <a
                  href={`/?preview=${encodeURIComponent(project.preview.slug)}&bio=1`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 text-xs font-bold text-[#0B1120] bg-[#EEF2FF] hover:bg-[#E0E7FF] rounded-lg inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {isAr ? 'فتح الصفحة' : 'Open Bio'}
                </a>
              </div>
            </div>

            {/* Vertical Modes */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
              <div>
                <h3 className="text-base font-bold text-[#0B1120]">
                  {isAr ? 'وضع القطاع المتخصص' : 'Specialized Vertical Mode'}
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {isAr
                    ? 'اختار نوع نشاطك عشان تظهر للعميل المميزات المناسبة تلقائيًا جوه المتجر وصفحة الطلب.'
                    : 'Activate sector-specific widgets directly inside your storefront and checkout.'}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(Object.keys(VERTICAL_MODE_META) as VerticalMode[]).map((mode) => {
                  const meta = VERTICAL_MODE_META[mode];
                  const active = verticalMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        setVerticalMode(mode);
                        void saveCommerce({ verticalMode: mode });
                      }}
                      className={`text-start p-4 rounded-xl border transition-all ${
                        active
                          ? 'border-[#4F46E5] bg-[#EEF2FF] ring-2 ring-[#4F46E5]/20'
                          : 'border-[#E2E8F0] bg-[#F6F7FB] hover:border-[#4F46E5]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-bold text-[#0B1120]">{meta[isAr ? 'ar' : 'en']}</span>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                            active ? 'bg-[#4F46E5] text-white' : 'bg-white text-[#64748B]'
                          }`}
                        >
                          {meta[isAr ? 'arBadge' : 'enBadge']}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#475569] leading-relaxed">
                        {meta[isAr ? 'arDesc' : 'enDesc']}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Live Mobile Bio Frame */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="w-[310px] rounded-[2.2rem] bg-[#0B1120] p-3 shadow-2xl border border-[#1E293B]">
              <div className="rounded-[1.6rem] bg-white overflow-hidden">
                <div className="h-5 bg-[#0B1120] flex items-center justify-center">
                  <span className="w-16 h-1.5 rounded-full bg-[#334155]" />
                </div>
                <div className="p-4 text-center space-y-2 border-b border-[#E2E8F0]">
                  <div className="w-14 h-14 mx-auto rounded-full bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-white font-extrabold flex items-center justify-center text-lg">
                    {project.analysis.brandName.slice(0, 2).toUpperCase()}
                  </div>
                  <p className="text-sm font-bold text-[#0B1120]">{project.analysis.brandName}</p>
                  <p className="text-[11px] text-[#64748B] line-clamp-2">
                    {project.analysis.businessCategory}
                  </p>
                  <span className="inline-block px-2 py-0.5 text-[10px] font-bold rounded bg-[#EEF2FF] text-[#4F46E5]">
                    {VERTICAL_MODE_META[verticalMode][isAr ? 'arBadge' : 'enBadge']}
                  </span>
                </div>
                <div className="p-3 grid grid-cols-2 gap-2 max-h-[340px] overflow-y-auto">
                  {project.products.slice(0, 6).map((prod) => (
                    <div key={prod.id} className="rounded-xl border border-[#E2E8F0] overflow-hidden bg-[#F6F7FB]">
                      <SafeImage
                        src={prod.images[0] || project.pages.heroImage}
                        alt={prod.name}
                        className="w-full h-24 object-cover"
                      />
                      <div className="p-2 space-y-1">
                        <p dir="auto" className="text-[10.5px] font-bold text-[#0B1120] truncate">{prod.name}</p>
                        <p className="text-[10px] font-bold text-[#4F46E5]">
                          {formatCurrencyPriceLocalized(prod.price, project.currency, isAr)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: RTO Protection, Partial COD, Upsell & Abandoned Carts */}
      {tab === 'protection' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
            <h3 className="text-base font-bold text-[#0B1120]">
              {isAr ? 'حماية التاجر من المرتجعات ورفع قيمة الطلب' : 'RTO Protection & Order Bump'}
            </h3>

            {[
              {
                checked: partialCodEnabled,
                onChange: setPartialCodEnabled,
                title: isAr ? 'تفعيل "عربون الشحن فقط" (Partial COD)' : 'Enable Shipping Deposit Only (Partial COD)',
                desc: isAr
                  ? 'المشتري يحوّل مبلغ الشحن بإنستاباي أو فودافون كاش ويدفع باقي الطلب عند الاستلام — بيقلل الأوردرات الوهمية جداً.'
                  : 'Buyers prepay shipping via InstaPay/Vodafone Cash and pay the balance on delivery.',
              },
              {
                checked: upsellEnabled,
                onChange: setUpsellEnabled,
                title: isAr ? 'عرض Upsell ذكي قبل تأكيد الطلب' : 'Smart Checkout Order Bump / Upsell',
                desc: isAr
                  ? 'يقترح قطعة مكملة بخصم خاص داخل صفحة الدفع لرفع متوسط قيمة الأوردر تلقائيًا.'
                  : 'Suggests a discounted complementary item right inside checkout.',
              },
              {
                checked: giftWrapEnabled,
                onChange: setGiftWrapEnabled,
                title: isAr ? 'إظهار خانة رسالة كارت الهدية والتغليف' : 'Show Gift Card Message Option',
                desc: isAr
                  ? 'مناسبة لبراندات العطور والهدايا والورد والعناية.'
                  : 'Ideal for perfumes, flowers, skincare, and gifting brands.',
              },
            ].map((item) => (
              <label
                key={item.title}
                className="flex items-start gap-3 p-3.5 rounded-xl border border-[#E2E8F0] bg-[#F6F7FB] cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={(e) => item.onChange(e.target.checked)}
                  className="mt-1 accent-[#4F46E5]"
                />
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-[#0B1120]">{item.title}</p>
                  <p className="text-[11px] text-[#64748B] leading-relaxed">{item.desc}</p>
                </div>
              </label>
            ))}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[#334155] mb-1">
                  {isAr ? 'نسبة خصم عرض Upsell (%)' : 'Upsell Discount (%)'}
                </label>
                <input
                  type="number"
                  min={5}
                  max={50}
                  value={upsellDiscount}
                  onChange={(e) => setUpsellDiscount(Math.min(50, Math.max(5, Number(e.target.value) || 15)))}
                  className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#334155] mb-1">
                  {isAr ? 'تكلفة المرتجع التقديرية (ج.م)' : 'Est. Return Loss / Order'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={returnCost}
                  onChange={(e) => setReturnCost(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#334155] mb-1">
                {isAr ? 'رسالة استرجاع السلة المتروكة على واتساب' : 'Abandoned Cart WhatsApp Template'}
              </label>
              <textarea
                rows={3}
                value={recoveryTemplate}
                onChange={(e) => setRecoveryTemplate(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
              />
            </div>

            <button
              type="button"
              disabled={saving}
              onClick={() => void saveCommerce()}
              className="px-5 py-2.5 text-xs font-bold text-white bg-gradient-to-l from-[#2563EB] to-[#6D28D9] rounded-xl inline-flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              {isAr ? 'حفظ إعدادات الحماية' : 'Save Protection Settings'}
            </button>
          </div>

          {/* Abandoned Carts List */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[#0B1120]">
                  {isAr ? `السلات المتروكة (${abandoned.length})` : `Abandoned Carts (${abandoned.length})`}
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {isAr
                    ? 'أي عميل كتب رقمه في صفحة الطلب وما كملش بيظهر هنا فوراً لاسترجاعه بواتساب.'
                    : 'Shoppers who entered their phone without finishing checkout appear here.'}
                </p>
              </div>
              <Package className="w-5 h-5 text-[#6D28D9]" />
            </div>

            {abandoned.length === 0 ? (
              <div className="p-8 text-center border border-dashed border-[#CBD5E1] rounded-xl space-y-1.5">
                <p className="text-xs font-bold text-[#0B1120]">
                  {isAr ? 'مفيش سلات متروكة حالياً' : 'No abandoned carts right now'}
                </p>
                <p className="text-[11px] text-[#64748B]">
                  {isAr
                    ? 'النظام بيحفظ رقم العميل تلقائيًا لو بدأ يملأ بيانات الطلب وما ضغطش تأكيد.'
                    : 'Carts are captured automatically when shoppers start entering checkout info.'}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {abandoned.map((cart) => {
                  const waUrl = buildAbandonedRecoveryUrl(
                    cart,
                    project.analysis.brandName,
                    storeBaseUrl,
                    recoveryTemplate
                  );
                  return (
                    <div
                      key={cart.id}
                      className="p-3.5 rounded-xl border border-[#E2E8F0] bg-[#F6F7FB] flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0B1120]">
                          {cart.customerName || (isAr ? 'عميل' : 'Shopper')} ·{' '}
                          <span dir="ltr" className="inline-block font-mono text-[#4F46E5]">
                            {cart.customerPhone}
                          </span>
                        </p>
                        <p className="text-[11px] text-[#64748B] truncate">{cart.itemsSummary}</p>
                      </div>
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 text-[11px] font-bold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg inline-flex items-center gap-1 shrink-0"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          {isAr ? 'استرجع واتساب' : 'Recover'}
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: Sales Boosters, Seasons, Bundles, Loyalty, Reviews, Markets & Push */}
      {tab === 'sales' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Seasonal Campaign Pack */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
              <div>
                <h3 className="text-base font-bold text-[#0B1120]">
                  {isAr ? 'الباقات الموسمية الجاهزة' : 'Seasonal Campaign Packs'}
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {isAr
                    ? 'شغّل بانر موسمي مع عدّاد تنازلي أعلى المتجر بضغطة واحدة.'
                    : 'Activate a seasonal promo banner and countdown right above your storefront.'}
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {(Object.keys(SEASONAL_PACKS) as SeasonalPackId[]).map((sid) => {
                  const meta = SEASONAL_PACKS[sid];
                  const active = seasonalPack === sid;
                  return (
                    <button
                      key={sid}
                      type="button"
                      onClick={() => {
                        setSeasonalPack(sid);
                        void saveCommerce({ seasonalPack: sid });
                      }}
                      className={`p-3 rounded-xl border text-start transition-all ${
                        active
                          ? 'border-[#4F46E5] bg-[#EEF2FF] ring-2 ring-[#4F46E5]/20'
                          : 'border-[#E2E8F0] bg-[#F6F7FB] hover:border-[#4F46E5]/40'
                      }`}
                    >
                      <span
                        className="inline-block w-3 h-3 rounded-full mb-1.5"
                        style={{ backgroundColor: meta.accentHex }}
                      />
                      <p className="text-xs font-bold text-[#0B1120]">{isAr ? meta.ar : meta.en}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* GCC / Multi-Country Markets */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#0B1120]">
                    {isAr ? 'دول البيع والعملات (مصر والخليج)' : 'Multi-Country & GCC Markets'}
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {isAr
                      ? 'اسمح للعملاء يبدلوا العملة وطرق الدفع المناسبة لبلدهم (مصر / السعودية / الإمارات).'
                      : 'Let shoppers switch currency and local payment options across EG, SA & AE.'}
                  </p>
                </div>
                <Globe className="w-5 h-5 text-[#4F46E5] shrink-0" />
              </div>
              <div className="space-y-2.5">
                {(Object.keys(MARKET_REGIONS) as MarketRegion[]).map((mId) => {
                  const m = MARKET_REGIONS[mId];
                  const checked = enabledMarkets.includes(mId);
                  return (
                    <label
                      key={mId}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[#E2E8F0] bg-[#F6F7FB] cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? Array.from(new Set([...enabledMarkets, mId]))
                              : enabledMarkets.filter((x) => x !== mId);
                            const safeNext: MarketRegion[] = next.length > 0 ? next : ['EG'];
                            setEnabledMarkets(safeNext);
                            void saveCommerce({ enabledMarkets: safeNext });
                          }}
                          className="accent-[#4F46E5]"
                        />
                        <span className="text-base">{m.flag}</span>
                        <div>
                          <p className="text-xs font-bold text-[#0B1120]">
                            {isAr ? `${m.ar} (${m.currency})` : `${m.en} (${m.currency})`}
                          </p>
                          <p className="text-[11px] text-[#64748B]">
                            {(isAr ? m.paymentsAr : m.paymentsEn).join(' · ')}
                          </p>
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Tiered Bundles */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#0B1120]">
                    {isAr ? 'عروض الكميات (Tiered Bundles)' : 'Tiered Quantity Bundles'}
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {isAr
                      ? 'خيارات خصم تلقائي داخل صفحة الشراء المباشر (قطعة / قطعتين / 3 قطع).'
                      : 'Automatic quantity discounts inside the direct-buy product funnel.'}
                  </p>
                </div>
                <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B1120]">
                  <input
                    type="checkbox"
                    checked={bundlesEnabled}
                    onChange={(e) => {
                      setBundlesEnabled(e.target.checked);
                      void saveCommerce({ bundlesEnabled: e.target.checked });
                    }}
                    className="accent-[#4F46E5]"
                  />
                  {isAr ? 'مفعّل' : 'Active'}
                </label>
              </div>
              <div className="space-y-2.5">
                {tieredBundles.map((b, idx) => (
                  <div
                    key={b.qty}
                    className="grid grid-cols-12 gap-2 items-center p-3 rounded-xl bg-[#F6F7FB] border border-[#E2E8F0]"
                  >
                    <div className="col-span-5 text-xs font-bold text-[#0B1120]">
                      {isAr ? b.labelAr : b.labelEn}
                    </div>
                    <div className="col-span-3 flex items-center gap-1">
                      <span className="text-[11px] text-[#64748B]">{isAr ? 'خصم %' : 'Off %'}</span>
                      <input
                        type="number"
                        min={0}
                        max={60}
                        value={b.discountPercent}
                        onChange={(e) => {
                          const val = Math.min(60, Math.max(0, Number(e.target.value) || 0));
                          setTieredBundles((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, discountPercent: val } : item))
                          );
                        }}
                        className="w-16 px-2 py-1 text-xs border border-[#CBD5E1] rounded-lg bg-white"
                      />
                    </div>
                    <label className="col-span-4 flex items-center justify-end gap-1.5 text-[11px] font-semibold text-[#334155]">
                      <input
                        type="checkbox"
                        checked={Boolean(b.freeShipping)}
                        onChange={(e) =>
                          setTieredBundles((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, freeShipping: e.target.checked } : item))
                          )
                        }
                        className="accent-[#4F46E5]"
                      />
                      {isAr ? 'شحن مجاني' : 'Free Ship'}
                    </label>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => void saveCommerce({ tieredBundles })}
                className="px-4 py-2 text-xs font-bold text-white bg-[#4F46E5] hover:bg-[#3730A3] rounded-lg inline-flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                {isAr ? 'حفظ العروض' : 'Save Bundles'}
              </button>
            </div>

            {/* Loyalty Points & Cashback */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#0B1120]">
                    {isAr ? 'نقاط الولاء والكاش باك' : 'Loyalty Points & Cashback'}
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {isAr
                      ? 'العميل بيشوف رصيد نقاطه وقيمتها بالجنيه داخل صفحة تتبع الطلب برقم موبايله.'
                      : 'Shoppers see earned loyalty points & credit value inside order tracking.'}
                  </p>
                </div>
                <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B1120]">
                  <input
                    type="checkbox"
                    checked={loyaltyEnabled}
                    onChange={(e) => {
                      setLoyaltyEnabled(e.target.checked);
                      void saveCommerce({ loyaltyEnabled: e.target.checked });
                    }}
                    className="accent-[#4F46E5]"
                  />
                  {isAr ? 'مفعّل' : 'Active'}
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#334155] mb-1">
                    {isAr ? 'نقاط لكل 100 ج.م شراء' : 'Points / 100 EGP'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={pointsPer100Egp}
                    onChange={(e) => setPointsPer100Egp(Math.max(1, Number(e.target.value) || 10))}
                    className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#334155] mb-1">
                    {isAr ? 'قيمة النقطة (ج.م)' : 'Point value (EGP)'}
                  </label>
                  <input
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={pointValueEgp}
                    onChange={(e) => setPointValueEgp(Math.max(0.1, Number(e.target.value) || 1))}
                    className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#F6F7FB] border border-[#E2E8F0] text-xs font-semibold text-[#334155] cursor-pointer">
                <input
                  type="checkbox"
                  checked={socialProofToastEnabled}
                  onChange={(e) => {
                    setSocialProofToastEnabled(e.target.checked);
                    void saveCommerce({ socialProofToastEnabled: e.target.checked });
                  }}
                  className="accent-[#4F46E5]"
                />
                {isAr ? 'إظهار تنبيهات الثقة من الطلبات الحقيقية' : 'Show real-order social proof toast'}
              </label>
              <button
                type="button"
                onClick={() => void saveCommerce({ pointsPer100Egp, pointValueEgp, loyaltyEnabled })}
                className="px-4 py-2 text-xs font-bold text-white bg-[#4F46E5] hover:bg-[#3730A3] rounded-lg inline-flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                {isAr ? 'حفظ قواعد الولاء' : 'Save Loyalty Rules'}
              </button>
            </div>

            {/* Customer Reviews CRUD */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#0B1120]">
                    {isAr ? `تقييمات العملاء (${reviews.length})` : `Customer Reviews (${reviews.length})`}
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {isAr
                      ? 'أضف آراء عملائك الحقيقيين لعرضها مباشرة في واجهة المتجر.'
                      : 'Add real customer testimonials to display inside your storefront.'}
                  </p>
                </div>
                <Star className="w-5 h-5 text-amber-500 shrink-0" />
              </div>

              <div className="p-3.5 rounded-xl border border-[#CBD5E1] bg-[#F6F7FB] space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={newRevAuthor}
                    onChange={(e) => setNewRevAuthor(e.target.value)}
                    placeholder={isAr ? 'اسم العميل' : 'Customer name'}
                    className="px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg bg-white"
                  />
                  <input
                    type="text"
                    value={newRevCity}
                    onChange={(e) => setNewRevCity(e.target.value)}
                    placeholder={isAr ? 'المدينة' : 'City'}
                    className="px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg bg-white"
                  />
                  <select
                    value={newRevRating}
                    onChange={(e) => setNewRevRating(Number(e.target.value))}
                    className="px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg bg-white"
                  >
                    {[5, 4, 3].map((r) => (
                      <option key={r} value={r}>
                        {r} ★
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  rows={2}
                  value={newRevComment}
                  onChange={(e) => setNewRevComment(e.target.value)}
                  placeholder={isAr ? 'اكتب رأي العميل الحقيقي...' : 'Enter verified customer feedback...'}
                  className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg bg-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newRevAuthor.trim() || !newRevComment.trim()) return;
                    const next: CustomerReview[] = [
                      {
                        id: `rev-${Date.now()}`,
                        authorName: newRevAuthor.trim(),
                        city: newRevCity.trim() || (isAr ? 'مصر' : 'Egypt'),
                        rating: newRevRating,
                        comment: newRevComment.trim(),
                        createdAt: new Date().toISOString(),
                      },
                      ...reviews,
                    ];
                    setReviews(next);
                    setNewRevAuthor('');
                    setNewRevComment('');
                    void saveCommerce({ reviews: next });
                  }}
                  className="px-4 py-2 text-xs font-bold text-white bg-gradient-to-l from-[#2563EB] to-[#6D28D9] rounded-lg inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {isAr ? 'إضافة التقييم' : 'Add Review'}
                </button>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-3 rounded-xl border border-[#E2E8F0] bg-white flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs font-bold text-[#0B1120]">
                        {rev.authorName} · <span className="font-normal text-[#64748B]">{rev.city}</span> ·{' '}
                        <span className="text-amber-500">{'★'.repeat(rev.rating)}</span>
                      </p>
                      <p className="text-[11px] text-[#334155]">{rev.comment}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const next = reviews.filter((r) => r.id !== rev.id);
                        setReviews(next);
                        void saveCommerce({ reviews: next });
                      }}
                      className="p-1 text-[#94A3B8] hover:text-rose-600 shrink-0"
                      aria-label="Delete review"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* PWA & Push Notification Campaign Composer */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#0B1120]">
                    {isAr ? 'تطبيق الموبايل (PWA) وحملات الإشعارات' : 'Installable App & Push Campaigns'}
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {isAr
                      ? 'اسمح للعملاء يثبتوا متجرك كتطبيق على الموبايل وأرسل إشعارات عروض فورية.'
                      : 'Let shoppers install your storefront as an app and queue offer notifications.'}
                  </p>
                </div>
                <Bell className="w-5 h-5 text-[#6D28D9] shrink-0" />
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#F6F7FB] border border-[#E2E8F0] text-xs font-bold text-[#0B1120] cursor-pointer">
                <input
                  type="checkbox"
                  checked={pwaEnabled}
                  onChange={(e) => {
                    setPwaEnabled(e.target.checked);
                    void saveCommerce({ pwaEnabled: e.target.checked });
                  }}
                  className="accent-[#4F46E5]"
                />
                {isAr ? 'إظهار زر «تثبيت التطبيق» داخل المعاينة' : 'Show Install App button in storefront'}
              </label>

              <div className="space-y-2">
                <input
                  type="text"
                  value={pushTitle}
                  onChange={(e) => setPushTitle(e.target.value)}
                  placeholder={isAr ? 'عنوان الإشعار (مثال: خصم 20% اليوم فقط)' : 'Campaign title'}
                  className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                />
                <input
                  type="text"
                  value={pushBody}
                  onChange={(e) => setPushBody(e.target.value)}
                  placeholder={isAr ? 'نص الرسالة للعملاء...' : 'Notification message...'}
                  className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!pushTitle.trim() || !pushBody.trim()) return;
                    const next: PushCampaign[] = [
                      {
                        id: `push-${Date.now()}`,
                        title: pushTitle.trim(),
                        body: pushBody.trim(),
                        sentAt: new Date().toISOString(),
                      },
                      ...pushCampaigns,
                    ].slice(0, 15);
                    setPushCampaigns(next);
                    setPushTitle('');
                    setPushBody('');
                    void saveCommerce({ pushCampaigns: next });
                  }}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#0B1120] hover:bg-[#4F46E5] rounded-lg inline-flex items-center gap-1.5"
                >
                  <Bell className="w-3.5 h-3.5" />
                  {isAr ? 'جدولة إشعار العرض' : 'Queue Push Campaign'}
                </button>
              </div>

              {pushCampaigns.length > 0 && (
                <div className="space-y-2 max-h-40 overflow-y-auto pt-2 border-t border-[#E2E8F0]">
                  {pushCampaigns.map((pc) => (
                    <div key={pc.id} className="p-2.5 rounded-lg bg-[#F6F7FB] text-xs">
                      <p className="font-bold text-[#0B1120]">{pc.title}</p>
                      <p className="text-[11px] text-[#64748B]">{pc.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB: Team Roles & Permissions CRUD */}
      {tab === 'team' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
            <div className="flex items-center gap-2 text-[#4F46E5]">
              <UserPlus className="w-5 h-5" />
              <h3 className="text-base font-bold text-[#0B1120]">
                {isAr ? 'إضافة عضو جديد لفريقك' : 'Invite Team Member'}
              </h3>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-[#334155] mb-1">
                  {isAr ? 'الاسم' : 'Name'}
                </label>
                <input
                  type="text"
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  placeholder={isAr ? 'سارة أحمد' : 'Sara Ahmed'}
                  className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#334155] mb-1">
                  {isAr ? 'البريد الإلكتروني' : 'Email'}
                </label>
                <input
                  type="email"
                  dir="ltr"
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  placeholder="team@yourbrand.com"
                  className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg text-start"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#334155] mb-1">
                  {isAr ? 'الدور والصلاحية' : 'Role & Permissions'}
                </label>
                <select
                  value={memberRole}
                  onChange={(e) => setMemberRole(e.target.value as TeamRole)}
                  className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg bg-white"
                >
                  {(Object.keys(TEAM_ROLE_META) as TeamRole[]).map((role) => (
                    <option key={role} value={role}>
                      {TEAM_ROLE_META[role][isAr ? 'ar' : 'en']}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-[11px] text-[#64748B]">
                  {TEAM_ROLE_META[memberRole][isAr ? 'permsAr' : 'permsEn']}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!memberName.trim() || !memberEmail.trim()) return;
                  const next: TeamMember[] = [
                    ...teamMembers,
                    {
                      id: `tm-${Date.now()}`,
                      name: memberName.trim(),
                      email: memberEmail.trim(),
                      role: memberRole,
                      addedAt: new Date().toISOString(),
                    },
                  ];
                  setTeamMembers(next);
                  setMemberName('');
                  setMemberEmail('');
                  void saveCommerce({ teamMembers: next });
                }}
                className="w-full py-2.5 text-xs font-bold text-white bg-gradient-to-l from-[#2563EB] to-[#6D28D9] rounded-xl inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                {isAr ? 'إضافة العضو وحفظ الصلاحية' : 'Add Member'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
            <h3 className="text-base font-bold text-[#0B1120]">
              {isAr ? `أعضاء الفريق (${teamMembers.length})` : `Active Team (${teamMembers.length})`}
            </h3>
            {teamMembers.length === 0 ? (
              <div className="p-8 text-center border border-dashed border-[#CBD5E1] rounded-xl space-y-1.5">
                <p className="text-xs font-bold text-[#0B1120]">
                  {isAr ? 'لسه مفيش أعضاء مضافين' : 'No team members added yet'}
                </p>
                <p className="text-[11px] text-[#64748B]">
                  {isAr
                    ? 'ضيف مسؤول أوردرات أو مدير منتجات بصلاحيات محددة بدون مشاركة صافي الأرباح.'
                    : 'Assign scoped roles for order fulfillment and catalog management.'}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {teamMembers.map((tm) => {
                  const meta = TEAM_ROLE_META[tm.role];
                  return (
                    <div
                      key={tm.id}
                      className="p-3.5 rounded-xl border border-[#E2E8F0] bg-[#F6F7FB] flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0B1120]">{tm.name}</p>
                        <p dir="ltr" className="text-[11px] text-[#64748B] truncate text-start">
                          {tm.email}
                        </p>
                        <p className="text-[11px] text-[#475569] mt-0.5">
                          {meta[isAr ? 'permsAr' : 'permsEn']}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`px-2.5 py-1 text-[11px] font-bold rounded-full border ${meta.colorClass}`}>
                          {meta[isAr ? 'ar' : 'en']}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const next = teamMembers.filter((m) => m.id !== tm.id);
                            setTeamMembers(next);
                            void saveCommerce({ teamMembers: next });
                          }}
                          className="p-1.5 text-[#94A3B8] hover:text-rose-600"
                          aria-label="Remove member"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: Real Net Profit & ROAS Calculator */}
      {tab === 'profit' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: isAr ? 'المبيعات المحققة' : 'Realized Sales',
                value: formatCurrencyPriceLocalized(profitReport.realizedSales, project.currency, isAr),
                accent: 'text-[#0B1120]',
              },
              {
                label: isAr ? 'صافي الربح الحقيقي' : 'Real Net Profit',
                value: formatCurrencyPriceLocalized(profitReport.netProfit, project.currency, isAr),
                accent: profitReport.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-600',
              },
              {
                label: isAr ? 'هامش الربح' : 'Profit Margin',
                value: `${profitReport.profitMarginPercent}%`,
                accent: 'text-[#4F46E5]',
              },
              {
                label: isAr ? 'العائد على الإعلان (ROAS)' : 'Ad ROAS',
                value: profitReport.roas > 0 ? `${profitReport.roas}x` : '—',
                accent: 'text-[#6D28D9]',
              },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-white rounded-2xl border border-[#E2E8F0] p-4">
                <p className="text-xs font-medium text-[#64748B]">{kpi.label}</p>
                <p className={`text-xl font-extrabold mt-1 ${kpi.accent}`}>{kpi.value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
              <h3 className="text-sm font-bold text-[#0B1120]">
                {isAr ? 'مدخلات التكاليف والإعلانات' : 'Costs & Ad Spend'}
              </h3>
              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  {isAr ? 'إجمالي ميزانية الإعلانات (ج.م)' : 'Total Ad Spend'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={adSpend}
                  onChange={(e) => setAdSpend(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  {isAr ? 'تكلفة كل مرتجع (شحن رايح جاي)' : 'Cost per Cancelled/Returned Order'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={returnCost}
                  onChange={(e) => setReturnCost(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                />
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => void saveCommerce()}
                className="px-4 py-2 text-xs font-bold text-white bg-[#4F46E5] hover:bg-[#3730A3] rounded-lg inline-flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                {isAr ? 'حفظ التكاليف' : 'Save costs'}
              </button>

              <div className="pt-3 border-t border-[#E2E8F0] space-y-2 text-xs">
                {[
                  { label: isAr ? 'تكلفة البضاعة المباعة' : 'COGS', value: profitReport.cogs, bar: 'bg-[#2563EB]' },
                  { label: isAr ? 'الشحن وخسارة المرتجعات' : 'Shipping & Returns', value: profitReport.shippingAndReturns, bar: 'bg-[#6D28D9]' },
                  { label: isAr ? 'ميزانية الإعلانات' : 'Ad Spend', value: profitReport.adSpend, bar: 'bg-[#0B1120]' },
                ].map((row) => {
                  const pct = profitReport.realizedSales > 0 ? Math.min(100, Math.round((row.value / profitReport.realizedSales) * 100)) : 0;
                  return (
                    <div key={row.label} className="space-y-1">
                      <div className="flex justify-between">
                        <span className="text-[#475569]">{row.label}</span>
                        <span className="font-bold text-[#0B1120]">
                          {formatCurrencyPriceLocalized(row.value, project.currency, isAr)}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#EEF2F7] overflow-hidden">
                        <div className={`h-full rounded-full ${row.bar}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-[#0B1120]">
                  {isAr ? 'تكلفة كل منتج وربحيته' : 'Unit Cost & Margin by Product'}
                </h3>
                <p className="text-[11px] text-[#64748B]">
                  {isAr
                    ? 'اكتب تكلفة القطعة عليك عشان الحساب يطلع لك صافي الربح بالملّيم (لو سبتها فاضية بنفترض 45% كقيمة مبدئية).'
                    : 'Enter your unit cost price for exact net margin calculations (defaults to 45% if blank).'}
                </p>
              </div>
              <div className="divide-y divide-[#E2E8F0]">
                {project.products.map((p) => {
                  const selling = p.price ?? 0;
                  const unitCost = typeof p.costPrice === 'number' ? p.costPrice : Math.round(selling * 0.45);
                  const margin = selling > 0 ? Math.round(((selling - unitCost) / selling) * 100) : 0;
                  return (
                    <div key={p.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0B1120] truncate">{p.name}</p>
                        <p className="text-[11px] text-[#64748B]">
                          {isAr ? 'سعر البيع:' : 'Price:'}{' '}
                          {formatCurrencyPriceLocalized(p.price, project.currency, isAr)} ·{' '}
                          {isAr ? `الهامش ${margin}%` : `${margin}% margin`}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <label className="text-[11px] text-[#475569]">
                          {isAr ? 'التكلفة:' : 'Cost:'}
                        </label>
                        <input
                          type="number"
                          min={0}
                          defaultValue={typeof p.costPrice === 'number' ? p.costPrice : ''}
                          placeholder={String(Math.round(selling * 0.45))}
                          onBlur={(e) => void handleUpdateProductCost(p.id, e.target.value)}
                          className="w-24 px-2.5 py-1.5 text-xs border border-[#CBD5E1] rounded-lg"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: White-Label Agency Mode & Referral Affiliate Loop */}
      {tab === 'agency' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
            <h3 className="text-base font-bold text-[#0B1120]">
              {isAr ? 'مود الوكالات والمصممين (White-Label)' : 'White-Label Agency Mode'}
            </h3>
            <p className="text-xs text-[#64748B] leading-relaxed">
              {isAr
                ? 'سلّم المتجر لعميلك باسم وكالتك أنت من غير ظهور شعار Swift Store في الفوتر.'
                : 'Deliver storefronts under your own agency brand with custom footer attribution.'}
            </p>
            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#F6F7FB] border border-[#E2E8F0] text-xs font-bold text-[#0B1120] cursor-pointer">
              <input
                type="checkbox"
                checked={whiteLabelEnabled}
                onChange={(e) => setWhiteLabelEnabled(e.target.checked)}
                className="accent-[#4F46E5]"
              />
              {isAr ? 'تفعيل اسم الوكالة المخصص في المتجر' : 'Enable custom agency footer brand'}
            </label>
            <input
              type="text"
              value={whiteLabelName}
              onChange={(e) => setWhiteLabelName(e.target.value)}
              placeholder={isAr ? 'اسم وكالتك أو الاستوديو بتاعك' : 'Your agency or studio name'}
              className="w-full px-3.5 py-2.5 text-xs border border-[#CBD5E1] rounded-xl"
            />
            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#F6F7FB] border border-[#E2E8F0] text-xs text-[#334155] cursor-pointer">
              <input
                type="checkbox"
                checked={removeBranding}
                onChange={(e) => setRemoveBranding(e.target.checked)}
                className="accent-[#4F46E5]"
              />
              {isAr ? 'إخفاء شريط التطوير تمامًا من أسفل المتجر' : 'Hide powered-by footer bar completely'}
            </label>
            <button
              type="button"
              disabled={saving}
              onClick={() => void saveCommerce()}
              className="px-5 py-2.5 text-xs font-bold text-white bg-[#4F46E5] hover:bg-[#3730A3] rounded-xl inline-flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              {isAr ? 'حفظ إعدادات الوكالة' : 'Save White-Label Settings'}
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
            <div className="flex items-center gap-2 text-[#4F46E5]">
              <Gift className="w-5 h-5" />
              <h3 className="text-base font-bold text-[#0B1120]">
                {isAr ? 'نظام الإحالة والعمولة الشهرية' : 'Affiliate & Referral Program'}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                dir="ltr"
                value={referralUrl}
                className="flex-1 px-3 py-2 text-xs font-mono bg-[#F6F7FB] border border-[#CBD5E1] rounded-lg"
              />
              <button
                type="button"
                onClick={() => void copyText('ref', referralUrl)}
                className="px-3.5 py-2 text-xs font-bold text-white bg-gradient-to-l from-[#2563EB] to-[#6D28D9] rounded-lg inline-flex items-center gap-1"
              >
                {copiedKey === 'ref' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {isAr ? (copiedKey === 'ref' ? 'اتنسخ' : 'نسخ') : copiedKey === 'ref' ? 'Copied' : 'Copy'}
              </button>
            </div>

            <div className="p-4 rounded-xl bg-[#0B1120] text-white space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#CBD5E1]">
                  {isAr ? 'عدد المتاجر اللي هترشّحها:' : 'Referred stores:'}
                </span>
                <span className="font-bold text-[#93C5FD]">
                  {estStores} {isAr ? 'متجر' : 'stores'}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={50}
                value={estStores}
                onChange={(e) => setEstStores(Number(e.target.value))}
                className="w-full accent-[#6D28D9]"
              />
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="p-3 rounded-lg bg-[#162033]">
                  <p className="text-[11px] text-[#94A3B8]">{isAr ? 'عمولة شهرية متوقعة' : 'Est. Monthly'}</p>
                  <p className="text-lg font-extrabold text-[#93C5FD]">
                    {rewardEst.monthlyEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-[#162033]">
                  <p className="text-[11px] text-[#94A3B8]">{isAr ? 'دخل سنوي متوقع' : 'Est. Yearly'}</p>
                  <p className="text-lg font-extrabold text-white">
                    {rewardEst.yearlyEgp.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: Printable Waybills, Story Studio & Add-ons Marketplace */}
      {tab === 'tools' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Story PNG Card Studio */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
              <h3 className="text-base font-bold text-[#0B1120]">
                {isAr ? 'مولّد ستوري إنستجرام جاهز من المتجر' : 'Instagram Story Card Studio'}
              </h3>
              <p className="text-xs text-[#64748B]">
                {isAr
                  ? 'اختار أي منتج ونزّل تصميم ستوري جاهز (1080×1920) بألوان براندك وسعر المنتج فورًا.'
                  : 'Generate and download a 1080×1920 Instagram Story PNG for any product.'}
              </p>
              <div className="space-y-2.5">
                <select
                  value={storyProductId}
                  onChange={(e) => setStoryProductId(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg bg-white"
                >
                  {project.products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={storyBadge}
                    onChange={(e) => setStoryBadge(e.target.value)}
                    placeholder={isAr ? 'بادج أعلى الصورة' : 'Top badge'}
                    className="px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                  />
                  <input
                    type="text"
                    value={storyCta}
                    onChange={(e) => setStoryCta(e.target.value)}
                    placeholder={isAr ? 'جملة الحث على الشراء' : 'CTA line'}
                    className="px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleDownloadStoryPng}
                  disabled={!selectedStoryProduct}
                  className="w-full py-2.5 text-xs font-bold text-white bg-gradient-to-l from-[#2563EB] to-[#6D28D9] rounded-xl inline-flex items-center justify-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  {isAr ? 'تحميل ستوري PNG جاهز للنشر' : 'Download 1080×1920 Story PNG'}
                </button>
              </div>
              <canvas ref={canvasRef} className="hidden" />
            </div>

            {/* Printable Shipping Waybills */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
              <h3 className="text-base font-bold text-[#0B1120]">
                {isAr ? 'طباعة بوالص الشحن بضغطة واحدة' : '1-Click Shipping Waybills'}
              </h3>
              <p className="text-xs text-[#64748B]">
                {isAr
                  ? 'اطبع بوليصة شحن منظمة لبوسطة أو أرامكس أو أي مندوب لأي طلب واصل لمتجرك.'
                  : 'Print Bosta/Aramex-ready shipping labels for any incoming store order.'}
              </p>
              {orders.length === 0 ? (
                <p className="text-xs text-[#64748B] py-6 text-center border border-dashed border-[#CBD5E1] rounded-xl">
                  {isAr ? 'جرّب تعمل طلب تجريبي من المعاينة وهتلاقي بوليصته جاهزة هنا.' : 'Place a test order from Preview to print its waybill.'}
                </p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {orders.slice(0, 8).map((o) => (
                    <div
                      key={o.id}
                      className="p-3 rounded-xl border border-[#E2E8F0] bg-[#F6F7FB] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0B1120] truncate">
                          #{o.orderCode} — {o.customerName}
                        </p>
                        <p className="text-[11px] text-[#64748B]">{o.governorate}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handlePrintWaybill(o)}
                        className="px-3 py-1.5 text-[11px] font-bold text-white bg-[#0B1120] hover:bg-[#4F46E5] rounded-lg inline-flex items-center gap-1 shrink-0"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        {isAr ? 'طباعة' : 'Print'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Add-ons Marketplace */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
            <h3 className="text-base font-bold text-[#0B1120]">
              {isAr ? 'سوق الإضافات الجاهزة' : 'Store Add-ons Marketplace'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {STORE_ADDONS.map((addon) => (
                <div
                  key={addon.id}
                  className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F6F7FB] flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-[#0B1120]">
                      {isAr ? addon.arTitle : addon.enTitle}
                    </p>
                    <p className="text-xs text-[#64748B] leading-relaxed">
                      {isAr ? addon.arDesc : addon.enDesc}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[#E2E8F0]">
                    <span className="text-sm font-extrabold text-[#4F46E5]">
                      +{project.currency === 'EGP' ? `${addon.egpPrice} ج.م` : `$${addon.usdPrice}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'design-gallery', projectId: project.id })}
                      className="px-3 py-1.5 text-[11px] font-bold text-[#0B1120] bg-white hover:bg-[#EEF2FF] border border-[#CBD5E1] rounded-lg"
                    >
                      {isAr ? 'اطلب الإضافة' : 'Request'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
