export type SocialPlatform = 'instagram' | 'tiktok' | 'linktree' | 'facebook';

export type TemplateId =
  | 'fashion'
  | 'beauty'
  | 'accessories'
  | 'home'
  | 'retail';

export type SiteType = 'ecommerce' | 'business_website';

export type AppLanguage = 'en' | 'ar';

export type CurrencyCode = 'USD' | 'EGP' | 'SAR' | 'AED' | 'EUR';

export type ProjectStatus = 'draft' | 'generated' | 'published';

export type LeadStatus =
  | 'new'
  | 'contacted'
  | 'interested'
  | 'meeting_scheduled'
  | 'proposal_sent'
  | 'won'
  | 'lost';

export type PackageTier =
  | 'Starter Store'
  | 'Growth WooCommerce'
  | 'Agency Custom';

export type ProductAvailability = 'in_stock' | 'low_stock' | 'preorder' | 'out_of_stock';

export interface BrandColors {
  primary: string;
  secondary: string;
  accent: string;
  surface: string;
  text: string;
}

export interface BrandAnalysis {
  brandName: string;
  businessCategory: string;
  description: string;
  visualIdentity: string;
  colors: BrandColors;
  logoText: string;
  logoUrl?: string;
  typography: 'modern_sans' | 'luxury_serif' | 'editorial_clean';
  targetAudience: string;
  brandTone: string;
  productCategories: string[];
  recommendedTemplate: TemplateId;
  siteType?: SiteType;
  siteTypeReason?: string;
  sourceMode: 'ai_live' | 'public_import' | 'manual' | 'sample_demo';
  analyzedAt: string;
}

export type DesignHeaderStyle = 'light' | 'dark' | 'tinted';

export interface DesignDirection {
  id: string;
  code: string;
  name: string;
  tagline: string;
  colors: BrandColors;
  typography: BrandAnalysis['typography'];
  headerStyle: DesignHeaderStyle;
  announcementText?: string;
  heroCtaText?: string;
  editHistory?: string[];
  showTestimonials?: boolean;
  showPricing?: boolean;
  showHours?: boolean;
}

export type PaymentPreference =
  | 'instapay_bank'
  | 'vodafone_cash'
  | 'deposit_kickoff'
  | 'card_link';

export interface SitePlan {
  selectedPages: string[];
  selectedFeatures: string[];
  selectedAddons?: string[];
  packageTier: PackageTier | 'Free Preview';
  paymentPreference: PaymentPreference;
  billingModel?: 'one_time' | 'monthly';
  notes?: string;
  leadId?: string;
  submittedAt?: string;
}

export type OrderStatus = 'new' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';

export type OrderPaymentMethod = 'cod' | 'partial_cod' | 'instapay' | 'vodafone_cash';

export type OrderRiskLevel = 'low' | 'medium' | 'high';

export type VerticalMode =
  | 'general_store'
  | 'restaurant_qr'
  | 'clinic_booking'
  | 'fashion_sizing'
  | 'gift_store'
  | 'custom_gift'
  | 'digital_courses'
  | 'wholesale_b2b'
  | 'vintage_drop'
  | 'subscription_club';

export interface AffiliateStore {
  id: string;
  name: string;
  code: string;
  commissionPercent: number;
  ordersCount: number;
  totalSales: number;
  totalCommission: number;
  active: boolean;
  createdAt: string;
}

export interface CommentAutomationRule {
  id: string;
  keyword: string;
  productId: string;
  replyTemplate: string;
  active: boolean;
}

export interface SocialSyncDraft {
  id: string;
  caption: string;
  suggestedName: string;
  suggestedPrice: number | null;
  category: string;
  imageUrl?: string;
  approved?: boolean;
  createdAt: string;
}

export interface AbandonedCart {
  id: string;
  projectId: string;
  storeSlug: string;
  customerName: string;
  customerPhone: string;
  itemsSummary: string;
  estimatedTotal: number;
  currency: CurrencyCode;
  recovered?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type EgyptShippingZone = 'cairo_giza' | 'alexandria' | 'delta_canal' | 'upper_sinai';

export interface CouponCode {
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  active: boolean;
  minOrder?: number;
}

export type SeasonalPackId =
  | 'none'
  | 'ramadan'
  | 'black_friday'
  | 'mothers_day'
  | 'summer_sale';

export type MarketRegion = 'EG' | 'SA' | 'AE';

export interface TieredBundleOption {
  qty: number;
  discountPercent: number;
  labelAr: string;
  labelEn: string;
  freeShipping?: boolean;
}

export interface CustomerReview {
  id: string;
  authorName: string;
  city: string;
  rating: number;
  comment: string;
  imageUrl?: string;
  createdAt: string;
}

export interface PushCampaign {
  id: string;
  title: string;
  body: string;
  sentAt: string;
}

export type TeamRole = 'owner' | 'orders_agent' | 'catalog_manager';

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  addedAt: string;
}

export interface StoreCommerceConfig {
  shippingRates: Record<EgyptShippingZone, number>;
  freeShippingThreshold: number;
  coupons: CouponCode[];
  metaPixelId?: string;
  tiktokPixelId?: string;
  ga4MeasurementId?: string;
  removeBranding?: boolean;
  customDomain?: string;
  referralCode?: string;
  referralCount?: number;
  // Growth & Competitive Suite settings
  verticalMode?: VerticalMode;
  partialCodEnabled?: boolean;
  upsellEnabled?: boolean;
  upsellDiscountPercent?: number;
  giftWrapEnabled?: boolean;
  abandonedRecoveryMessage?: string;
  commentRules?: CommentAutomationRule[];
  socialSyncDrafts?: SocialSyncDraft[];
  adSpend?: number;
  returnCostPerOrder?: number;
  whiteLabelEnabled?: boolean;
  whiteLabelBrandName?: string;
  // Sales Boosters, Seasons, Loyalty, Markets & Team Roles
  seasonalPack?: SeasonalPackId;
  bundlesEnabled?: boolean;
  tieredBundles?: TieredBundleOption[];
  loyaltyEnabled?: boolean;
  pointsPer100Egp?: number;
  pointValueEgp?: number;
  reviews?: CustomerReview[];
  socialProofToastEnabled?: boolean;
  enabledMarkets?: MarketRegion[];
  pwaEnabled?: boolean;
  pushCampaigns?: PushCampaign[];
  teamMembers?: TeamMember[];
  // Social-to-Brand OS (EasyOrders-Killer Features)
  liveModeEnabled?: boolean;
  groupBuyEnabled?: boolean;
  groupBuyDiscountPercent?: number;
  outfitBuilderEnabled?: boolean;
  outfitDiscountPercent?: number;
  makeOfferEnabled?: boolean;
  makeOfferMinPercent?: number;
  voiceCheckoutEnabled?: boolean;
  buyerTrustShieldEnabled?: boolean;
  affiliates?: AffiliateStore[];
  // Complete Platform Suite: DIY Builder + 8 Sales Boosters
  diySections?: DiySectionConfig[];
  diyFontFamily?: 'IBM Plex Sans Arabic' | 'Cairo' | 'Tajawal';
  diyHeaderStyle?: DesignHeaderStyle;
  bnplEnabled?: boolean;
  bnplInstallments?: number;
  scratchCardEnabled?: boolean;
  scratchCardDiscountPercent?: number;
  freeGiftEnabled?: boolean;
  freeGiftThreshold?: number;
  freeGiftLabel?: string;
  byobEnabled?: boolean;
  byobSize?: number;
  byobDiscountPercent?: number;
  finderQuizEnabled?: boolean;
  giftCardsEnabled?: boolean;
  giftCards?: DigitalGiftCard[];
  backInStockEnabled?: boolean;
  backInStockAlerts?: BackInStockAlert[];
  reorderDays?: number;
  // Zero-payment Growth Toolkit fields
  stylePresetId?: 'minimal' | 'swift' | 'luxury_dark' | 'soft_pastel' | 'bold_street';
  cardRadius?: '8px' | '16px' | '24px';
  beforeAfterEnabled?: boolean;
  beforeImage?: string;
  afterImage?: string;
  beforeLabelAr?: string;
  afterLabelAr?: string;
  sizeFinderEnabled?: boolean;
  wishlistCompareEnabled?: boolean;
  flashDropEnabled?: boolean;
  flashDropTitle?: string;
  flashDropDiscountPercent?: number;
  flashDropEndsAt?: string | null;
  returnPolicyDays?: number;
  bookingEnabled?: boolean;
  // Store Add-ons Marketplace (state + preserved config per add-on)
  enabledAddons?: string[];
  addonsConfig?: Record<string, Record<string, string | boolean>>;
  // Custom Single-Product Landing Pages Builder
  landingPages?: LandingPageDesign[];
  // Full Store Design Studio configuration
  storeDesign?: StoreDesignConfig;
  // Store Policy / Info Pages & Footer Link Groups
  storePages?: StorePageItem[];
  footerLinkGroups?: FooterLinkGroup[];
  // Reusable Product Variant Options (Sizes, Colors, Materials, etc.)
  variantOptions?: ProductVariantOption[];
  // Automatic Offers (discounts without coupon codes)
  automaticOffers?: AutomaticOffer[];
  // Modular Storefront Home Sections Builder
  storefrontSections?: StorefrontSection[];
  // Catalog Brands (with logos, slugs, and visibility)
  brands?: BrandItem[];
  // Storefront Categories (with covers, slugs, order, and visibility)
  categories?: CategoryItem[];
  // Settings Hub fields
  currencyFormat?: CurrencyFormat;
  showWhatsappButton?: boolean;
  shopHours?: string;
  shopAddress?: string;
  shopMapUrl?: string;
  shopPhotoUrl?: string;
  codEnabled?: boolean;
  instapayEnabled?: boolean;
  instapayHandle?: string;
  vodafoneCashEnabled?: boolean;
  vodafoneCashNumber?: string;
  orderConfirmMessage?: string;
  orderNotifyEmail?: string;
}

export type CurrencyFormat = 'symbol_after' | 'symbol_before' | 'code';

export interface BrandItem {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string;
  description?: string;
  visible: boolean;
  featuredOnHome?: boolean;
  updatedAt: string;
}

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  imageUrl?: string;
  description?: string;
  visible: boolean;
  featuredOnHome?: boolean;
  order: number;
  updatedAt: string;
}

export type StorefrontSectionType =
  | 'hero_slides'
  | 'categories'
  | 'products_auto'
  | 'how_to_order'
  | 'faq'
  | 'trust_badges'
  | 'promo_banner'
  | 'reviews'
  | 'brand_story'
  | 'countdown_offer'
  | 'instagram_gallery'
  | 'whatsapp_cta';

export type StorefrontSectionBg = 'white' | 'soft' | 'brand_tint' | 'brand' | 'dark';
export type StorefrontSectionSpacing = 'compact' | 'normal' | 'spacious';
export type StorefrontSectionAlign = 'start' | 'center';
export type StorefrontProductSource = 'newest' | 'bestsellers' | 'on_sale' | 'category';

export interface StorefrontStepItem {
  id: string;
  title: string;
  desc: string;
}

export interface StorefrontFaqEntry {
  id: string;
  question: string;
  answer: string;
}

export interface StorefrontReviewEntry {
  id: string;
  name: string;
  text: string;
  rating: number;
}

export interface StorefrontTrustEntry {
  id: string;
  title: string;
  desc: string;
}

export interface StorefrontSection {
  id: string;
  type: StorefrontSectionType;
  visible: boolean;
  title: string;
  subtitle?: string;
  ctaText?: string;
  ctaUrl?: string;
  badgeText?: string;
  imageUrl?: string;
  // Design controls per section
  bgTone: StorefrontSectionBg;
  spacing: StorefrontSectionSpacing;
  align: StorefrontSectionAlign;
  layoutVariant?: 'grid' | 'circles' | 'cards' | 'minimal' | 'split';
  columns?: 2 | 3 | 4;
  // Data-driven settings
  productSource?: StorefrontProductSource;
  productLimit?: number;
  targetCategory?: string;
  steps?: StorefrontStepItem[];
  faqs?: StorefrontFaqEntry[];
  reviews?: StorefrontReviewEntry[];
  trustItems?: StorefrontTrustEntry[];
  countdownHours?: number;
  updatedAt: string;
}

export type AutomaticOfferType =
  | 'bundle_qty'
  | 'cart_threshold'
  | 'free_shipping'
  | 'bogo';

export type AutomaticOfferRewardType = 'fixed_total' | 'percent' | 'fixed_off';
export type AutomaticOfferScope = 'all' | 'category' | 'product';

export interface AutomaticOffer {
  id: string;
  title: string;
  type: AutomaticOfferType;
  active: boolean;
  minQty?: number;
  minSubtotal?: number;
  rewardType: AutomaticOfferRewardType;
  rewardValue: number;
  scope?: AutomaticOfferScope;
  targetCategory?: string;
  targetProductId?: string;
  showInStoreBar?: boolean;
  updatedAt: string;
}

export type ProductVariantDisplayType = 'buttons' | 'color' | 'dropdown';

export interface VariantOptionValue {
  id: string;
  label: string;
  colorHex?: string;
}

export interface ProductVariantOption {
  id: string;
  name: string;
  displayType: ProductVariantDisplayType;
  values: VariantOptionValue[];
  isSystem?: boolean;
  updatedAt: string;
}

export type FooterLinkGroupId = 'support' | 'about';

export interface StorePageItem {
  id: string;
  slug: string;
  title: string;
  content: string;
  visible: boolean;
  isSystem?: boolean;
  footerGroup: FooterLinkGroupId | 'none';
  seoTitle?: string;
  seoDescription?: string;
  updatedAt: string;
}

export interface FooterCustomLink {
  id: string;
  label: string;
  url: string;
  isExternal?: boolean;
}

export interface FooterLinkGroup {
  id: FooterLinkGroupId;
  title: string;
  subtitle: string;
  visible: boolean;
  orderedPageSlugs: string[];
  customLinks: FooterCustomLink[];
}

export type DesignHeaderLayout =
  | 'side'
  | 'centered'
  | 'overlay'
  | 'search_first'
  | 'category_row'
  | 'category_circles'
  | 'floating_pill'
  | 'minimal';

export type DesignTone = 'light' | 'brand' | 'dark';
export type DesignLogoMode = 'both' | 'logo_only' | 'name_only';

export type DesignCardStyle =
  | 'bordered'
  | 'soft'
  | 'minimal'
  | 'overlay_card'
  | 'horizontal'
  | 'with_variants'
  | 'with_qty'
  | 'with_brand';

export type DesignBadgeStyle = 'filled' | 'outlined' | 'soft';
export type DesignPageBg = 'white' | 'brand_tint';
export type DesignProductPageStyle = 'standard' | 'gallery';
export type DesignCoverStyle = 'text_on_image' | 'brand_card' | 'soft_card';

export type DesignStoreMood =
  | 'default'
  | 'vitrine'
  | 'playroom'
  | 'poster'
  | 'magazine'
  | 'night'
  | 'fresh'
  | 'routine'
  | 'maison'
  | 'dibaj'
  | 'hyper'
  | 'lab'
  | 'craft'
  | 'warraq'
  | 'stadium';

export type DesignBottomNavStyle = 'full_bar' | 'floating';

export type DesignFooterLayout =
  | 'columns'
  | 'centered'
  | 'big_name'
  | 'single_line'
  | 'accordion'
  | 'shop_card';

export type DesignBodyFont =
  | 'Cairo'
  | 'Tajawal'
  | 'Almarai'
  | 'IBM Plex Sans Arabic'
  | 'Rubik'
  | 'Readex Pro'
  | 'Noto Kufi Arabic'
  | 'Changa'
  | 'system';

export type DesignHeadingFont =
  | 'same'
  | 'Amiri'
  | 'El Messiri'
  | 'Reem Kufi'
  | 'Lalezar'
  | 'Marhey'
  | 'Aref Ruqaa';

export type DesignSectionHeadingStyle =
  | 'side'
  | 'centered'
  | 'lined'
  | 'accent_bar'
  | 'large_simple';

export type DesignRadiusPreset = 'none' | 'sm' | 'md' | 'lg' | 'xl' | 'full';
export type DesignButtonShape = 'match_radius' | 'pill';
export type DesignImageRatio = 'square' | 'portrait_3_4';

export interface StoreDesignConfig {
  primaryColor: string;
  paletteId?: string;
  headerLayout: DesignHeaderLayout;
  headerTone: DesignTone;
  logoMode: DesignLogoMode;
  cardStyle: DesignCardStyle;
  badgeStyle: DesignBadgeStyle;
  pageBg: DesignPageBg;
  productPageStyle: DesignProductPageStyle;
  coverStyle: DesignCoverStyle;
  storeMood: DesignStoreMood;
  bottomNavStyle: DesignBottomNavStyle;
  footerLayout: DesignFooterLayout;
  footerTone: DesignTone;
  bodyFont: DesignBodyFont;
  headingFont: DesignHeadingFont;
  sectionHeadingStyle: DesignSectionHeadingStyle;
  radiusPreset: DesignRadiusPreset;
  buttonShape: DesignButtonShape;
  imageRatio: DesignImageRatio;
  showAnnouncement: boolean;
  showFloatingWhatsapp: boolean;
  customCss?: string;
}

export type LandingPageThemeStyle = 'light' | 'dark' | 'editorial' | 'warm';

export interface LandingPageOffer {
  id: string;
  qty: number;
  label: string;
  price: number;
  compareAtPrice?: number;
  badge?: string;
}

export interface LandingPageReview {
  id: string;
  author: string;
  rating: number;
  comment: string;
}

export interface LandingPageFaq {
  id: string;
  q: string;
  a: string;
}

export interface LandingPageDesign {
  id: string;
  slug: string;
  productId: string;
  status: 'published' | 'draft';
  themeStyle: LandingPageThemeStyle;
  primaryColor: string;
  headline: string;
  subheadline: string;
  heroBadge: string;
  heroImage?: string;
  ctaText: string;
  urgencyText: string;
  showCountdown: boolean;
  countdownMinutes: number;
  benefits: string[];
  offers: LandingPageOffer[];
  reviews: LandingPageReview[];
  faqs: LandingPageFaq[];
  showReviews: boolean;
  showGuarantee: boolean;
  guaranteeText: string;
  showStickyMobileCta: boolean;
  updatedAt: string;
}

export type DiySectionType =
  | 'hero'
  | 'trust_bar'
  | 'products'
  | 'outfit_builder'
  | 'finder_quiz'
  | 'byob_box'
  | 'gift_cards'
  | 'story'
  | 'reviews';

export interface DiySectionConfig {
  id: string;
  type: DiySectionType;
  labelAr: string;
  labelEn: string;
  visible: boolean;
}

export interface BackInStockAlert {
  id: string;
  productId: string;
  productName: string;
  customerPhone: string;
  notified: boolean;
  createdAt: string;
}

export interface DigitalGiftCard {
  id: string;
  code: string;
  value: number;
  currency: CurrencyCode;
  recipientName: string;
  senderName: string;
  message?: string;
  redeemed: boolean;
  createdAt: string;
}

export interface StoreOrderItem {
  productId: string;
  name: string;
  variant: string;
  qty: number;
  unitPrice: number;
}

export interface StoreOrder {
  id: string;
  orderCode: string;
  projectId: string;
  storeSlug: string;
  customerName: string;
  customerPhone: string;
  governorate: string;
  shippingZone: EgyptShippingZone;
  address: string;
  paymentMethod: OrderPaymentMethod;
  items: StoreOrderItem[];
  subtotal: number;
  shippingFee: number;
  discountAmount: number;
  couponCode?: string;
  total: number;
  currency: CurrencyCode;
  notes?: string;
  status: OrderStatus;
  depositPaid?: number;
  remainingOnDelivery?: number;
  giftMessage?: string;
  bookingSlot?: string;
  upsellAdded?: boolean;
  riskLevel?: OrderRiskLevel;
  riskScore?: number;
  whatsappConfirmed?: boolean;
  // Brand OS order metadata
  affiliateCode?: string;
  affiliateCommission?: number;
  groupBuy?: boolean;
  offerPrice?: number;
  customEngravingText?: string;
  voiceNoteSummary?: string;
  voiceNoteDurationSec?: number;
  voiceNoteDataUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number | null;
  costPrice?: number | null;
  stockQty?: number | null;
  currency: CurrencyCode;
  category: string;
  sku: string;
  availability: ProductAvailability;
  images: string[];
  variations: string[];
  aiGeneratedDescription?: boolean;
  seoTitle?: string;
  seoDescription?: string;
  imageAlt?: string;
  brand?: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface CategorySeoEntry {
  title?: string;
  description?: string;
}

export interface WebsiteSeo {
  title: string;
  metaDescription: string;
  keywords: string[];
  heroAltText: string;
  ogImage?: string;
  googleVerificationCode?: string;
  enableItemSeoFields?: boolean;
  allowIndexing?: boolean;
  includeProductSchema?: boolean;
  includeFaqSchema?: boolean;
  categorySeo?: Record<string, CategorySeoEntry>;
}

export interface WebsitePages {
  heroHeadline: string;
  heroSubheadline: string;
  heroCtaText: string;
  heroImage: string;
  announcementText: string;
  aboutTitle: string;
  aboutStory: string;
  aboutImage: string;
  contactEmail: string;
  contactPhone: string;
  whatsappNumber: string;
  instagramHandle: string;
  location: string;
  faq: FaqItem[];
}

export interface PreviewLinkConfig {
  slug: string;
  enabled: boolean;
  expiresAt: string | null;
  viewsCount: number;
  lastViewedAt?: string | null;
}

export interface StoreProject {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  platform: SocialPlatform;
  socialUrl: string;
  metaConnected: boolean;
  country: string;
  language: AppLanguage;
  currency: CurrencyCode;
  templateId: TemplateId;
  siteType?: SiteType;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
  assignedSalesRep: string;
  assignedDeveloper: string;
  internalNotes: string;
  isSampleShowcase?: boolean;
  analysis: BrandAnalysis;
  products: Product[];
  pages: WebsitePages;
  seo: WebsiteSeo;
  preview: PreviewLinkConfig;
  selectedDirectionId?: string;
  customDirections?: DesignDirection[];
  sitePlan?: SitePlan;
  commerce?: StoreCommerceConfig;
}

export interface LeadActivity {
  id: string;
  timestamp: string;
  note: string;
  author: string;
}

export interface Lead {
  id: string;
  projectId?: string;
  name: string;
  brandName: string;
  email: string;
  phone: string;
  productCount: string;
  requirements: string;
  preferredPackage: PackageTier;
  status: LeadStatus;
  assignedRep: string;
  internalNotes: string;
  createdAt: string;
  updatedAt: string;
  activities: LeadActivity[];
}

export interface AiGenerationLog {
  id: string;
  projectId: string;
  brandName: string;
  workflow:
    | 'analyzeBrand'
    | 'analyzeScreenshot'
    | 'generateProductDescription'
    | 'generateWebsiteDesign'
    | 'generateSEO';
  model: string;
  status: 'success' | 'error' | 'demo_sample';
  durationMs: number;
  createdAt: string;
  note?: string;
}

export interface AgencySettings {
  agencyName: string;
  previewDomain: string;
  defaultPreviewDays: number;
  agencyEmail: string;
  agencyWhatsApp: string;
  metaAppConfigured: boolean;
  wooCommerceReady: boolean;
  partnerModeEnabled?: boolean;
  partnerTagline?: string;
}

export interface WorkspaceUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'admin' | 'client';
  company: string;
  createdAt: string;
}

export interface PublicAppState {
  projects: StoreProject[];
  settings: AgencySettings;
}

export interface ReferralPartner {
  id: string;
  name: string;
  phone: string;
  pageUrl?: string;
  code: string;
  commissionPercent: number;
  clicks: number;
  signups: number;
  createdAt: string;
}

export interface AdminAppState {
  projects: StoreProject[];
  leads: Lead[];
  orders?: StoreOrder[];
  referrals?: ReferralPartner[];
  aiLogs: AiGenerationLog[];
  users: WorkspaceUser[];
  settings: AgencySettings;
  adminConfigured: boolean;
}

export type AppRoute =
  | { page: 'landing' }
  | { page: 'login' }
  | { page: 'register' }
  | { page: 'dashboard' }
  | {
      page: 'create-store';
      prefillUrl?: string;
      prefillPlatform?: SocialPlatform;
      prefillTemplate?: TemplateId;
      prefillSiteType?: SiteType;
      prefillVertical?: VerticalMode;
      prefillTemplateName?: string;
      prefillDirectionHint?: 'D1' | 'D2' | 'D3';
    }
  | { page: 'design-gallery'; projectId?: string }
  | { page: 'brand-analysis'; projectId?: string }
  | { page: 'products'; projectId?: string }
  | { page: 'website-builder'; projectId?: string }
  | { page: 'diy-builder'; projectId?: string }
  | { page: 'growth-suite'; projectId?: string }
  | { page: 'preview'; slug: string; landingSlug?: string; storePageSlug?: string }
  | { page: 'merchant-admin'; slug?: string; projectId?: string; tab?: string; welcome?: boolean }
  | { page: 'theme-marketplace'; projectId?: string; subtab?: 'themes' | 'apps' }
  | { page: 'developer-hub' }
  | { page: 'admin'; tab?: 'overview' | 'clients' | 'projects' | 'leads' | 'analytics' | 'marketplace' | 'settings' }
  | { page: 'settings' };
