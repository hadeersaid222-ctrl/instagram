export type SocialPlatform = 'instagram' | 'tiktok' | 'linktree';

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
  packageTier: PackageTier | 'Free Preview';
  paymentPreference: PaymentPreference;
  billingModel?: 'one_time' | 'monthly';
  notes?: string;
  leadId?: string;
  submittedAt?: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number | null;
  currency: CurrencyCode;
  category: string;
  sku: string;
  availability: ProductAvailability;
  images: string[];
  variations: string[];
  aiGeneratedDescription?: boolean;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface WebsiteSeo {
  title: string;
  metaDescription: string;
  keywords: string[];
  heroAltText: string;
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
  role: 'admin' | 'client';
  company: string;
  createdAt: string;
}

export interface PublicAppState {
  projects: StoreProject[];
  settings: AgencySettings;
}

export interface AdminAppState {
  projects: StoreProject[];
  leads: Lead[];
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
  | { page: 'create-store'; prefillUrl?: string; prefillPlatform?: SocialPlatform; prefillTemplate?: TemplateId }
  | { page: 'design-gallery'; projectId?: string }
  | { page: 'brand-analysis'; projectId?: string }
  | { page: 'products'; projectId?: string }
  | { page: 'website-builder'; projectId?: string }
  | { page: 'preview'; slug: string }
  | { page: 'admin'; tab?: 'overview' | 'clients' | 'projects' | 'leads' | 'analytics' | 'settings' }
  | { page: 'settings' };
