export type SubscriptionPlanTier = 'starter' | 'growth' | 'business';

export type ThemeFolder =
  | 'layout'
  | 'templates'
  | 'sections'
  | 'snippets'
  | 'assets'
  | 'config'
  | 'locales';

export type ThemeLanguage = 'html' | 'css' | 'javascript' | 'json';

export type ThemePreviewPage = 'home' | 'product' | 'category' | 'cart';

export type MarketplaceCategory =
  | 'fashion'
  | 'electronics'
  | 'cosmetics'
  | 'perfumes'
  | 'furniture'
  | 'home_accessories'
  | 'general_business';

export type ReviewStatus = 'draft' | 'pending_review' | 'approved' | 'rejected' | 'disabled';

export interface ThemeFileRecord {
  path: string;
  folder: ThemeFolder;
  name: string;
  language: ThemeLanguage;
  content: string;
  updatedAt: string;
}

export interface ThemeVersionSnapshot {
  id: string;
  label: string;
  versionNumber: number;
  kind: 'draft' | 'published' | 'backup' | 'uploaded' | 'marketplace';
  author: string;
  createdAt: string;
  files: Record<string, string>;
  note?: string;
}

export interface ThemeAuditLogEntry {
  id: string;
  projectId: string;
  action:
    | 'save_draft'
    | 'publish'
    | 'duplicate'
    | 'restore'
    | 'upload_zip'
    | 'install_theme'
    | 'install_app'
    | 'remove_app'
    | 'plan_change'
    | 'security_block';
  actor: string;
  summary: string;
  createdAt: string;
}

export interface InstalledMarketplaceApp {
  appId: string;
  name: string;
  version: string;
  permissions: string[];
  enabled: boolean;
  config: Record<string, string>;
  installedAt: string;
}

export interface StoreThemeWorkspace {
  projectId: string;
  planTier: SubscriptionPlanTier;
  activeThemeName: string;
  activeThemeSourceId?: string;
  draftFiles: Record<string, string>;
  publishedFiles: Record<string, string>;
  publishedVersion: number;
  hasUnpublishedChanges: boolean;
  versions: ThemeVersionSnapshot[];
  auditLogs: ThemeAuditLogEntry[];
  installedApps: InstalledMarketplaceApp[];
  updatedAt: string;
}

export interface SecurityIssue {
  severity: 'error' | 'warning';
  file: string;
  rule: string;
  messageAr: string;
  messageEn: string;
}

export interface ThemeValidationResult {
  valid: boolean;
  errors: SecurityIssue[];
  warnings: SecurityIssue[];
  missingRequiredFiles: string[];
  fileCount: number;
  totalBytes: number;
}

export interface ThemePlanCapabilities {
  plan: SubscriptionPlanTier;
  labelAr: string;
  labelEn: string;
  colorsAndFonts: 'full';
  sectionCustomization: 'limited' | 'full';
  codeEditorMode: 'none' | 'readonly' | 'full';
  canUploadZip: boolean;
  canInstallMarketplaceThemes: boolean;
  developerHubAccess: 'independent';
}

export interface ThemeChangelogEntry {
  version: string;
  date: string;
  noteAr: string;
  noteEn: string;
}

export interface MarketplaceTheme {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  category: MarketplaceCategory;
  developerId: string;
  developerName: string;
  descriptionAr: string;
  descriptionEn: string;
  featuresAr: string[];
  featuresEn: string[];
  priceEgp: number;
  rating: number;
  reviewsCount: number;
  downloadsCount: number;
  previewImage: string;
  demoSlug: string;
  version: string;
  changelog: ThemeChangelogEntry[];
  status: ReviewStatus;
  rejectionReason?: string;
  files: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export interface MarketplaceApp {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  developerId: string;
  developerName: string;
  summaryAr: string;
  summaryEn: string;
  descriptionAr: string;
  descriptionEn: string;
  featuresAr: string[];
  featuresEn: string[];
  priceEgp: number;
  billingCycle: 'one_time' | 'monthly' | 'free';
  permissions: string[];
  rating: number;
  reviewsCount: number;
  installsCount: number;
  version: string;
  categoryLabelAr: string;
  categoryLabelEn: string;
  status: ReviewStatus;
  rejectionReason?: string;
  configFields: Array<{ key: string; labelAr: string; labelEn: string; placeholder: string }>;
  createdAt: string;
  updatedAt: string;
}

export interface DeveloperAccount {
  id: string;
  name: string;
  email: string;
  studioName: string;
  bio: string;
  status: 'active' | 'suspended';
  verified: boolean;
  pendingBalanceEgp: number;
  availableBalanceEgp: number;
  totalEarnedEgp: number;
  totalSalesCount: number;
  createdAt: string;
}

export interface MarketplaceSale {
  id: string;
  itemKind: 'theme' | 'app';
  itemId: string;
  itemName: string;
  developerId: string;
  developerName: string;
  projectId: string;
  storeName: string;
  grossAmountEgp: number;
  platformCommissionPercent: number;
  platformFeeEgp: number;
  developerShareEgp: number;
  status: 'completed' | 'refunded' | 'disputed';
  disputeNote?: string;
  createdAt: string;
}

export interface DeveloperPayoutRequest {
  id: string;
  developerId: string;
  developerName: string;
  amountEgp: number;
  method: 'instapay' | 'vodafone_cash' | 'bank_transfer';
  accountRef: string;
  status: 'pending' | 'approved' | 'paid' | 'rejected';
  note?: string;
  createdAt: string;
  processedAt?: string;
}

export interface MarketplaceSettings {
  platformCommissionPercent: number;
  payoutHoldDays: number;
  autoBackupBeforeInstall: boolean;
}
