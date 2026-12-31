import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import { GoogleGenAI } from '@google/genai';
import {
  INITIAL_AI_LOGS,
  INITIAL_LEADS,
  INITIAL_PROJECTS,
  INITIAL_SETTINGS,
  INITIAL_USERS,
} from './src/utils/seedData.ts';
import {
  detectSiteTypeFromProfile,
  extractContactDetailsFromText,
  inferCategoryFromProfileText,
  isValidEmail,
  recommendTemplateForCategory,
  slugifyBrandName,
  validateSocialProfileUrl,
} from './src/utils/storeLogic.ts';
import {
  calculateOrderTotals,
  getEffectiveCommerceConfig,
  normalizePhoneForMatch,
  resolveShippingZone,
  sanitizePixelId,
} from './src/utils/commerce.ts';
import {
  assessOrderRisk,
  calculatePartialCod,
} from './src/utils/growthSuite.ts';
import {
  calculateAffiliateCommission,
  calculateGroupBuyPrice,
  evaluateBuyerTrustScore,
  evaluateOffer,
  sanitizeAffiliateCode,
} from './src/utils/brandOs.ts';
import { generateGiftCardCode } from './src/utils/platformSuite.ts';
import { sanitizeLandingPage } from './src/utils/landingPages.ts';
import {
  buildRobotsTxt,
  buildSitemapXml,
  sanitizeWebsiteSeo,
} from './src/utils/seoToolkit.ts';
import { sanitizeStoreDesign } from './src/utils/storeDesign.ts';
import {
  sanitizeFooterLinkGroups,
  sanitizeStorePages,
} from './src/utils/storePages.ts';
import { sanitizeVariantOptions } from './src/utils/variantOptions.ts';
import {
  sanitizeAutomaticOffers,
  syncFreeShippingThresholdFromOffers,
} from './src/utils/automaticOffers.ts';
import { sanitizeStorefrontSections } from './src/utils/storefrontSections.ts';
import { sanitizeBrands } from './src/utils/brandsManager.ts';
import { sanitizeCategories } from './src/utils/categoriesManager.ts';
import {
  isValidHttpUrl,
  sanitizeTeamMembers,
} from './src/utils/settingsHub.ts';
import {
  extractRootDomain,
  resolveSubdomainFromHost,
} from './src/utils/merchantPortal.ts';
import {
  isPrivateOrReservedIpv4,
  normalizeProductKey,
  parseShopifyJsonCatalog,
  parseWooCommerceStoreApiCatalog,
  validateImportStoreUrl,
} from './src/utils/productImport.ts';
import {
  generatePartnerCode,
  PARTNER_COMMISSION_PERCENT,
  sanitizeReferralCode,
} from './src/utils/marketingGrowth.ts';
import {
  hydrateThemeMarketplaceSlice,
  registerThemeMarketplaceRoutes,
  type ThemeMarketplaceDbSlice,
} from './src/server/themeMarketplaceRoutes.ts';
import type {
  AbandonedCart,
  AffiliateStore,
  AgencySettings,
  AiGenerationLog,
  BackInStockAlert,
  CommentAutomationRule,
  CouponCode,
  DigitalGiftCard,
  DiySectionConfig,
  Lead,
  LeadStatus,
  OrderPaymentMethod,
  OrderStatus,
  ReferralPartner,
  SocialPlatform,
  SocialSyncDraft,
  StoreOrder,
  StoreOrderItem,
  StoreProject,
  TemplateId,
  VerticalMode,
  WorkspaceUser,
} from './src/types/store.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const MEDIA_DIR = path.resolve(DATA_DIR, 'media');
const STORE_FILE = path.resolve(DATA_DIR, 'swift-store.json');

interface PasswordRecord {
  salt: string;
  hash: string;
}

interface PersistedDatabase extends ThemeMarketplaceDbSlice {
  projects: StoreProject[];
  leads: Lead[];
  orders: StoreOrder[];
  abandonedCarts: AbandonedCart[];
  referrals: ReferralPartner[];
  aiLogs: AiGenerationLog[];
  users: WorkspaceUser[];
  settings: AgencySettings;
  adminPasswordHash: PasswordRecord | null;
  userPasswords: Record<string, PasswordRecord>;
}

interface SessionRecord {
  token: string;
  userId: string;
  email: string;
  name: string;
  role: 'admin' | 'client';
  createdAt: number;
}

const sessions = new Map<string, SessionRecord>();

function hashPassword(password: string, salt?: string): PasswordRecord {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash: derived };
}

function verifyPassword(password: string, record: PasswordRecord): boolean {
  const derived = crypto.scryptSync(password, record.salt, 64);
  const stored = Buffer.from(record.hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function safeWriteJson(targetPath: string, data: PersistedDatabase) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const resolvedTarget = path.resolve(targetPath);
  if (!resolvedTarget.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Unsafe storage path rejected');
  }
  const tmpPath = path.resolve(DATA_DIR, `swift-store.${process.pid}.${Date.now()}.tmp`);
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, resolvedTarget);
}

function loadDatabase(): PersistedDatabase {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<PersistedDatabase>;
      if (Array.isArray(parsed.projects) && Array.isArray(parsed.leads)) {
        return {
          projects: parsed.projects,
          leads: parsed.leads,
          orders: Array.isArray(parsed.orders) ? parsed.orders : [],
          abandonedCarts: Array.isArray(parsed.abandonedCarts) ? parsed.abandonedCarts : [],
          referrals: Array.isArray(parsed.referrals) ? parsed.referrals : [],
          aiLogs: Array.isArray(parsed.aiLogs) ? parsed.aiLogs : INITIAL_AI_LOGS,
          users: Array.isArray(parsed.users) ? parsed.users : INITIAL_USERS,
          settings: {
            ...INITIAL_SETTINGS,
            ...(parsed.settings ?? {}),
          },
          adminPasswordHash: parsed.adminPasswordHash ?? null,
          userPasswords: parsed.userPasswords ?? {},
          ...hydrateThemeMarketplaceSlice(parsed),
        };
      }
    }
  } catch (err) {
    console.error('Failed to load persisted store, initializing fresh seed:', err);
  }
  const seeded: PersistedDatabase = {
    projects: structuredClone(INITIAL_PROJECTS),
    leads: structuredClone(INITIAL_LEADS),
    orders: [],
    abandonedCarts: [],
    referrals: [],
    aiLogs: structuredClone(INITIAL_AI_LOGS),
    users: structuredClone(INITIAL_USERS),
    settings: { ...INITIAL_SETTINGS },
    adminPasswordHash: null,
    userPasswords: {},
    ...hydrateThemeMarketplaceSlice({}),
  };
  safeWriteJson(STORE_FILE, seeded);
  return seeded;
}

const db: PersistedDatabase = loadDatabase();

function persist() {
  safeWriteJson(STORE_FILE, db);
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getBearerSession(req: express.Request): SessionRecord | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const token = auth.slice('Bearer '.length).trim();
  return sessions.get(token) ?? null;
}

function issueSession(user: { userId: string; email: string; name: string; role: 'admin' | 'client' }): SessionRecord {
  const token = crypto.randomBytes(24).toString('hex');
  const session: SessionRecord = {
    token,
    ...user,
    createdAt: Date.now(),
  };
  sessions.set(token, session);
  return session;
}

function sanitizeImageDataUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/src/assets/images/')) return trimmed;
  if (/^\/api\/media\/[a-f0-9]{16}\.(jpg|png|webp)$/.test(trimmed)) return trimmed;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=]+$/.test(trimmed)) {
    return trimmed.length <= 3_500_000 ? trimmed : null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.toString();
  } catch {
    return null;
  }
  return null;
}

function makeUniqueSlug(baseName: string, excludeId?: string): string {
  const base = slugifyBrandName(baseName);
  const existing = new Set(
    db.projects.filter((p) => p.id !== excludeId).map((p) => p.preview.slug)
  );
  if (!existing.has(base)) return base;
  let counter = 2;
  while (existing.has(`${base}-${counter}`)) counter += 1;
  return `${base}-${counter}`;
}

function logAiCall(entry: Omit<AiGenerationLog, 'id' | 'createdAt'>) {
  db.aiLogs.unshift({
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
    ...entry,
  });
  if (db.aiLogs.length > 200) db.aiLogs.length = 200;
  persist();
}

function hasEnvAdminPasscode(): boolean {
  return Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
}

function isAdminConfigured(): boolean {
  return hasEnvAdminPasscode() || db.adminPasswordHash !== null;
}

function verifyAdminSecret(passcode: string): boolean {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass && envPass.length > 0) {
    const a = Buffer.from(passcode);
    const b = Buffer.from(envPass);
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }
  if (!db.adminPasswordHash) return false;
  return verifyPassword(passcode, db.adminPasswordHash);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  app.get('/api/media/:filename', (req, res) => {
    const filename = String(req.params.filename || '');
    if (!/^[a-f0-9]{16}\.(jpg|png|webp)$/.test(filename)) {
      return res.status(400).json({ error: 'Invalid media filename.' });
    }
    const targetPath = path.resolve(MEDIA_DIR, filename);
    if (!targetPath.startsWith(MEDIA_DIR + path.sep) || !fs.existsSync(targetPath)) {
      return res.status(404).json({ error: 'Media not found.' });
    }
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.sendFile(targetPath);
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
      adminConfigured: isAdminConfigured(),
      metaAppConfigured: db.settings.metaAppConfigured,
    });
  });

  app.get('/api/auth/status', (req, res) => {
    const session = getBearerSession(req);
    res.json({
      adminConfigured: isAdminConfigured(),
      usesEnvPasscode: hasEnvAdminPasscode(),
      session: session
        ? { userId: session.userId, email: session.email, name: session.name, role: session.role }
        : null,
    });
  });

  app.post('/api/auth/claim-admin', (req, res) => {
    if (hasEnvAdminPasscode()) {
      return res.status(409).json({ error: 'Agency admin passcode is already configured via environment secret.' });
    }
    if (db.adminPasswordHash !== null) {
      return res.status(409).json({ error: 'Agency admin account has already been claimed. Please sign in.' });
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : 'admin@swiftmynd.com';
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : 'Swift Mynd Admin';
    if (password.length < 6) {
      return res.status(400).json({ error: 'Admin password must be at least 6 characters.' });
    }
    db.adminPasswordHash = hashPassword(password);
    persist();
    const session = issueSession({ userId: 'usr-admin', email: email || 'admin@swiftmynd.com', name: name || 'Swift Mynd Admin', role: 'admin' });
    return res.json({
      token: session.token,
      user: { userId: session.userId, email: session.email, name: session.name, role: session.role },
    });
  });

  app.post('/api/auth/admin-login', (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!isAdminConfigured()) {
      return res.status(400).json({ error: 'Admin passcode is not configured yet. Complete first-run setup first.' });
    }
    if (!verifyAdminSecret(password)) {
      return res.status(401).json({ error: 'Invalid admin password.' });
    }
    const session = issueSession({
      userId: 'usr-admin',
      email: 'admin@swiftmynd.com',
      name: 'Swift Mynd Admin',
      role: 'admin',
    });
    return res.json({
      token: session.token,
      user: { userId: session.userId, email: session.email, name: session.name, role: session.role },
    });
  });

  app.post('/api/auth/register', (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 120) : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase().slice(0, 160) : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim().slice(0, 40) : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const company = typeof req.body?.company === 'string' ? req.body.company.trim().slice(0, 120) : name;
    if (!name || !isValidEmail(email) || password.length < 6) {
      return res.status(400).json({ error: 'Provide a valid name, email address, and password (min 6 characters).' });
    }
    if (phone && normalizePhoneForMatch(phone).length < 8) {
      return res.status(400).json({ error: 'Please provide a valid phone or WhatsApp number.' });
    }
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    const newUser: WorkspaceUser = {
      id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      email,
      ...(phone ? { phone } : {}),
      company: company || name,
      role: 'client',
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    db.userPasswords[email] = hashPassword(password);
    persist();
    const session = issueSession({
      userId: newUser.id,
      email: newUser.email,
      name: newUser.name,
      role: 'client',
    });
    return res.status(201).json({
      token: session.token,
      user: { userId: session.userId, email: session.email, name: session.name, role: session.role },
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    const pwRecord = db.userPasswords[email];
    if (!user || !pwRecord || !verifyPassword(password, pwRecord)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const session = issueSession({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });
    return res.json({
      token: session.token,
      user: { userId: session.userId, email: session.email, name: session.name, role: session.role },
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    const session = getBearerSession(req);
    if (session) sessions.delete(session.token);
    res.json({ ok: true });
  });

  app.get('/api/state', (_req, res) => {
    res.json({
      projects: db.projects,
      settings: db.settings,
      adminConfigured: isAdminConfigured(),
    });
  });

  app.get('/api/preview/:slug', (req, res) => {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const project = db.projects.find((p) => p.preview.slug === slug);
    if (!project) {
      return res.status(404).json({ error: 'Store preview not found.' });
    }
    project.preview.viewsCount = (project.preview.viewsCount || 0) + 1;
    project.preview.lastViewedAt = new Date().toISOString();
    persist();
    return res.json({ project });
  });

  function decodeHtmlEntities(input: string): string {
    return input
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&#x27;/g, "'")
      .replace(/&#x2022;/g, '·')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .trim();
  }

  function safeHttpsUrl(raw: unknown): string | undefined {
    if (typeof raw !== 'string' || !raw.trim()) return undefined;
    try {
      const parsed = new URL(raw.trim());
      if (parsed.protocol !== 'https:') return undefined;
      return parsed.toString();
    } catch {
      return undefined;
    }
  }

  function extractJsonBlock(rawText: string): Record<string, unknown> | null {
    const cleaned = rawText
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    try {
      const parsed = JSON.parse(cleaned);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
    } catch {
      const match = cleaned.match(/\{[\s\S]*\}/);
      if (!match) return null;
      try {
        const parsed = JSON.parse(match[0]);
        return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
      } catch {
        return null;
      }
    }
  }

  const ALLOWED_MEDIA_HOST_RE =
    /(?:^|\.)(?:cdninstagram\.com|fbcdn\.net|linktr\.ee|tiktokcdn\.com|tiktokcdn-us\.com|tiktokcdn-eu\.com)$/i;

  function isAllowedRemoteMediaUrl(raw: string): boolean {
    try {
      const parsed = new URL(raw);
      return parsed.protocol === 'https:' && ALLOWED_MEDIA_HOST_RE.test(parsed.hostname);
    } catch {
      return false;
    }
  }

  async function cacheRemoteImage(remoteUrl?: string): Promise<string | undefined> {
    if (!remoteUrl || !isAllowedRemoteMediaUrl(remoteUrl)) return undefined;
    try {
      const resp = await fetch(remoteUrl, {
        redirect: 'follow',
        signal: AbortSignal.timeout(6000),
        headers: {
          'User-Agent': 'curl/8.0.0',
          Accept: 'image/webp,image/png,image/jpeg,image/*;q=0.8',
        },
      });
      if (!resp.ok) return undefined;
      const contentType = (resp.headers.get('content-type') || '').toLowerCase();
      if (!contentType.startsWith('image/')) return undefined;
      const ext = contentType.includes('png') ? 'png' : contentType.includes('webp') ? 'webp' : 'jpg';
      const buf = Buffer.from(await resp.arrayBuffer());
      if (buf.byteLength === 0 || buf.byteLength > 3_000_000) return undefined;

      const hash = crypto.createHash('sha256').update(remoteUrl).digest('hex').slice(0, 16);
      fs.mkdirSync(MEDIA_DIR, { recursive: true });
      const filename = `${hash}.${ext}`;
      const targetPath = path.resolve(MEDIA_DIR, filename);
      if (!targetPath.startsWith(MEDIA_DIR + path.sep)) return undefined;
      fs.writeFileSync(targetPath, buf);
      return `/api/media/${filename}`;
    } catch {
      return undefined;
    }
  }

  interface ImportedSocialPost {
    id: string;
    shortcode: string;
    imageUrl: string;
    caption: string;
    likes: number | null;
    isVideo: boolean;
    postUrl: string;
  }

  function cleanPostCaption(raw: string): string {
    return raw.replace(/\s+/g, ' ').trim().slice(0, 280);
  }

  function buildProductTitleFromCaption(caption: string, fallbackIndex: number, brandLabel: string): string {
    const firstLine = caption
      .split(/[\n.!|•]+/)[0]
      ?.replace(/@[\w.]+/g, '')
      .replace(/#[\w\u0600-\u06FF]+/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (firstLine && firstLine.length >= 4) {
      return firstLine.length > 52 ? `${firstLine.slice(0, 49).trim()}...` : firstLine;
    }
    return `${brandLabel} Feature ${fallbackIndex + 1}`;
  }

  function inferCategoryFromText(text: string): string {
    const lower = text.toLowerCase();
    if (/(serum|skincare|skin|beauty|makeup|cosmetic|brow|lip|perfume|fragrance|glow|hair|عطور|بشرة|مكياج|عناية)/i.test(lower)) {
      return 'Beauty & Skincare';
    }
    if (/(dress|shirt|hoodie|jacket|linen|abaya|hijab|fashion|wear|kit|jersey|outfit|apparel|ملابس|حجاب|أزياء|عباية|فستان)/i.test(lower)) {
      return 'Fashion & Apparel';
    }
    if (/(bag|leather|watch|jewelry|bracelet|ring|necklace|wallet|accessory|accessories|شنط|ساعات|إكسسوارات|مجوهرات)/i.test(lower)) {
      return 'Accessories & Leather Goods';
    }
    if (/(ceramic|vase|decor|furniture|candle|home|living|linen|lamp|interior|ديكور|منزل|شموع|أثاث)/i.test(lower)) {
      return 'Home & Lifestyle';
    }
    return '';
  }

  async function fetchInstagramPublicEmbed(handle: string): Promise<{
    found: boolean;
    emptyProfile: boolean;
    brandName: string;
    isVerified: boolean;
    followersCount: number;
    postsCount: number;
    avatarUrl?: string;
    location: string;
    contactEmail: string;
    whatsappNumber: string;
    websiteUrl: string;
    description: string;
    businessCategory: string;
    posts: ImportedSocialPost[];
    productHints: string[];
  } | null> {
    try {
      const embedUrl = `https://www.instagram.com/${encodeURIComponent(handle)}/embed/`;
      const resp = await fetch(embedUrl, {
        redirect: 'follow',
        signal: AbortSignal.timeout(8000),
        headers: {
          'User-Agent': 'curl/8.0.0',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });
      if (!resp.ok) return null;
      const html = await resp.text();
      const match = html.match(/"contextJSON":"((?:\\.|[^"\\])*)"/);
      if (!match) return null;

      const parsed = JSON.parse(JSON.parse(`"${match[1]}"`)) as {
        context?: Record<string, unknown>;
      };
      const ctx = (parsed.context || parsed) as {
        username?: string;
        full_name?: string | null;
        is_verified?: boolean;
        followers_count?: number;
        posts_count?: number;
        profile_pic_url?: string;
        graphql_media?: Array<{
          shortcode_media?: {
            id?: string;
            shortcode?: string;
            is_video?: boolean;
            display_url?: string;
            edge_media_to_caption?: { edges?: Array<{ node?: { text?: string } }> };
            edge_liked_by?: { count?: number };
            edge_media_preview_like?: { count?: number };
            location?: { name?: string } | null;
          };
        }>;
      };

      const fullName = typeof ctx.full_name === 'string' ? ctx.full_name.trim() : '';
      const followersCount = typeof ctx.followers_count === 'number' ? ctx.followers_count : 0;
      const postsCount = typeof ctx.posts_count === 'number' ? ctx.posts_count : 0;
      const isVerified = Boolean(ctx.is_verified);
      const rawMedia = Array.isArray(ctx.graphql_media) ? ctx.graphql_media.slice(0, 6) : [];

      if (!fullName && postsCount === 0 && rawMedia.length === 0) {
        return {
          found: false,
          emptyProfile: true,
          brandName: '',
          isVerified: false,
          followersCount,
          postsCount,
          location: '',
          contactEmail: '',
          whatsappNumber: '',
          websiteUrl: '',
          description: '',
          businessCategory: '',
          posts: [],
          productHints: [],
        };
      }

      const brandLabel =
        fullName ||
        handle.replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

      // Avoid caching Instagram's default silhouette placeholder image
      const picRaw =
        typeof ctx.profile_pic_url === 'string' && !ctx.profile_pic_url.includes('115870214_694925034696967')
          ? ctx.profile_pic_url
          : undefined;

      const [cachedAvatar, cachedPosts] = await Promise.all([
        cacheRemoteImage(picRaw),
        Promise.all(
          rawMedia.map(async (entry, idx): Promise<ImportedSocialPost | null> => {
            const sm = entry.shortcode_media;
            if (!sm?.display_url) return null;
            const localImg = await cacheRemoteImage(sm.display_url);
            if (!localImg) return null;
            const rawCaption = sm.edge_media_to_caption?.edges?.[0]?.node?.text || '';
            const shortcode = String(sm.shortcode || `post-${idx + 1}`);
            return {
              id: String(sm.id || shortcode),
              shortcode,
              imageUrl: localImg,
              caption: cleanPostCaption(rawCaption),
              likes:
                typeof sm.edge_liked_by?.count === 'number'
                  ? sm.edge_liked_by.count
                  : typeof sm.edge_media_preview_like?.count === 'number'
                    ? sm.edge_media_preview_like.count
                    : null,
              isVideo: Boolean(sm.is_video),
              postUrl: `https://www.instagram.com/p/${shortcode}/`,
            };
          })
        ),
      ]);

      const posts = cachedPosts.filter((p): p is ImportedSocialPost => p !== null);
      const rawCaptionsAll = rawMedia
        .map((m) => m.shortcode_media?.edge_media_to_caption?.edges?.[0]?.node?.text || '')
        .filter(Boolean)
        .join('\n');
      const extracted = extractContactDetailsFromText(rawCaptionsAll);
      const location =
        rawMedia.map((m) => m.shortcode_media?.location?.name).find((n): n is string => Boolean(n && n.trim())) ||
        extracted.location ||
        '';
      const combinedCaptions = posts
        .map((p) => p.caption)
        .filter(Boolean)
        .slice(0, 3)
        .join(' · ');
      const description = combinedCaptions ? combinedCaptions.slice(0, 380) : '';
      const businessCategory = inferCategoryFromProfileText(`${brandLabel} ${rawCaptionsAll}`);
      const productHints = posts
        .slice(0, 6)
        .map((p, idx) => buildProductTitleFromCaption(p.caption, idx, brandLabel));

      return {
        found: true,
        emptyProfile: false,
        brandName: brandLabel,
        isVerified,
        followersCount,
        postsCount,
        avatarUrl: cachedAvatar,
        location,
        contactEmail: extracted.email,
        whatsappNumber: extracted.whatsapp || extracted.phone,
        websiteUrl: extracted.website,
        description,
        businessCategory,
        posts,
        productHints,
      };
    } catch {
      return null;
    }
  }

  app.post('/api/social/check-profile', async (req, res) => {
    const platformRaw = req.body?.platform;
    const platform: SocialPlatform =
      platformRaw === 'tiktok' || platformRaw === 'linktree' || platformRaw === 'facebook'
        ? platformRaw
        : 'instagram';
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url : '';
    const check = validateSocialProfileUrl(rawUrl, platform);
    if (!check.valid) {
      return res.status(400).json({
        valid: false,
        error: check.error,
      });
    }

    const handle = check.handle;
    const normalizedUrl = check.normalizedUrl;
    const providerLabel =
      platform === 'instagram'
        ? 'Instagram'
        : platform === 'facebook'
          ? 'Facebook'
          : platform === 'tiktok'
            ? 'TikTok'
            : 'Linktree';

    let imported = false;
    let emptyProfile = false;
    let importSource: 'instagram_embed' | 'google_search' | 'opengraph' | 'oembed' | 'none' = 'none';
    let brandName = '';
    let businessCategory = '';
    let description = '';
    let country = '';
    let location = '';
    let contactEmail = '';
    let whatsappNumber = '';
    let imageUrl: string | undefined;
    let isVerified = false;
    let followersCount: number | null = null;
    let postsCount: number | null = null;
    let productHints: string[] = [];
    let posts: ImportedSocialPost[] = [];
    const sources: Array<{ url: string; title?: string }> = [];

    // 1. Free direct Instagram public /embed/ reader (exact Mondovo-style avatar, stats, captions & recent photos — zero API key!)
    if (platform === 'instagram') {
      const ig = await fetchInstagramPublicEmbed(handle);
      if (ig) {
        followersCount = ig.followersCount;
        postsCount = ig.postsCount;
        if (ig.found) {
          imported = true;
          importSource = 'instagram_embed';
          brandName = ig.brandName;
          isVerified = ig.isVerified;
          imageUrl = ig.avatarUrl;
          location = ig.location;
          contactEmail = ig.contactEmail;
          whatsappNumber = ig.whatsappNumber;
          description = ig.description;
          businessCategory = ig.businessCategory;
          posts = ig.posts;
          productHints = ig.productHints;
          sources.push({
            url: normalizedUrl,
            title: `${ig.brandName} (@${handle})`,
          });
        } else if (ig.emptyProfile) {
          emptyProfile = true;
          importSource = 'instagram_embed';
        }
      }
    }

    // 2. Free direct OpenGraph preview fetch for Linktree & Facebook
    if (platform === 'linktree' || platform === 'facebook') {
      try {
        const resp = await fetch(normalizedUrl, {
          redirect: 'follow',
          signal: AbortSignal.timeout(7000),
          headers: {
            'User-Agent': 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
            Accept: 'text/html,application/xhtml+xml',
          },
        });
        if (resp.ok) {
          const html = await resp.text();
          const ogTitle = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']*)["']/i)?.[1];
          const ogDesc = html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']*)["']/i)?.[1];
          const ogImg = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']*)["']/i)?.[1];
          if (ogTitle) {
            const cleanedTitle = decodeHtmlEntities(ogTitle)
              .replace(/\s*\|\s*Linktree\s*$/i, '')
              .replace(/\s*\|\s*Facebook\s*$/i, '')
              .replace(/\s*-\s*Facebook\s*$/i, '')
              .trim();
            if (cleanedTitle && !/^(Facebook|Log in|Sign up)/i.test(cleanedTitle)) {
              brandName = cleanedTitle.slice(0, 100);
            }
          }
          if (
            ogDesc &&
            !/^Linktree\.\s*Make your link do more\.?$/i.test(ogDesc.trim()) &&
            !/^(See posts, photos and more on Facebook|Create an account or log in to Facebook)/i.test(ogDesc.trim())
          ) {
            description = decodeHtmlEntities(ogDesc).slice(0, 600);
          }
          const safeOgImg = safeHttpsUrl(ogImg);
          imageUrl = (await cacheRemoteImage(safeOgImg)) || safeOgImg;
          // Extract real email, phone, WhatsApp, and website directly from HTML/bio
          const mailtoMatch = html.match(/mailto:([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i)?.[1];
          const telMatch = html.match(/tel:(\+?[\d\s\-().]{8,18})/i)?.[1];
          const waHrefMatch = html.match(/(?:wa\.me\/|api\.whatsapp\.com\/send\?[^"']*phone=)\+?(\d{9,15})/i)?.[1];
          const ltExtracted = extractContactDetailsFromText(
            `${description} ${mailtoMatch || ''} ${telMatch || ''} ${waHrefMatch ? `https://wa.me/${waHrefMatch}` : ''}`
          );
          if (mailtoMatch && isValidEmail(mailtoMatch)) contactEmail = mailtoMatch;
          else if (ltExtracted.email) contactEmail = ltExtracted.email;
          if (waHrefMatch) whatsappNumber = `+${waHrefMatch}`;
          else if (ltExtracted.whatsapp || ltExtracted.phone) whatsappNumber = ltExtracted.whatsapp || ltExtracted.phone;
          if (!location && ltExtracted.location) location = ltExtracted.location;
          if (!businessCategory) {
            businessCategory = inferCategoryFromProfileText(`${brandName} ${description}`);
          }
          if (brandName || description || imageUrl) {
            imported = true;
            importSource = 'opengraph';
            sources.push({
              url: normalizedUrl,
              title: brandName || `${providerLabel} @${handle}`,
            });
          }
        }
      } catch {
        // Fall through to Google Search grounding
      }
    }

    // 3. Free official TikTok oEmbed API
    if (platform === 'tiktok') {
      try {
        const oembedUrl = `https://www.tiktok.com/oembed?url=${encodeURIComponent(normalizedUrl)}`;
        const resp = await fetch(oembedUrl, { signal: AbortSignal.timeout(6000) });
        if (resp.ok) {
          const data = (await resp.json()) as { author_name?: string; title?: string; thumbnail_url?: string };
          if (data.author_name) brandName = String(data.author_name).trim().slice(0, 100);
          if (data.title && data.title !== `${data.author_name}'s Creator Profile`) {
            description = String(data.title).trim().slice(0, 400);
          }
          if (!imageUrl) {
            const safeThumb = safeHttpsUrl(data.thumbnail_url);
            imageUrl = (await cacheRemoteImage(safeThumb)) || safeThumb;
          }
          if (brandName || description) {
            imported = true;
            importSource = 'oembed';
            sources.push({ url: normalizedUrl, title: brandName || `TikTok @${handle}` });
          }
        }
      } catch {
        // Fall through to Google Search grounding
      }
    }

    // 4. Optional fallback: Gemini Google Search Grounding (only when direct free reader returned nothing AND profile wasn't confirmed empty)
    let searchRateLimited = false;
    const ai = getAiClient();
    if (ai && !imported && !emptyProfile && importSource === 'none') {
      const start = Date.now();
      try {
        const lookupPromise = ai.interactions.create({
          model: 'gemini-helium',
          store: false,
          tools: [{ type: 'google_search' }],
          system_instruction:
            'You are a careful brand lookup assistant. Use Google Search to find verified PUBLIC information about the requested social media business profile. NEVER fabricate bios, contact info, prices, categories, or products that are not supported by search results. Reply ONLY with a single raw JSON object (no markdown fences) matching this shape: {"found": boolean, "brandName": string, "businessCategory": string, "description": string, "country": string, "location": string, "contactEmail": string, "whatsappNumber": string, "productHints": string[]}. If no verified public information exists for this exact handle, set "found": false and leave uncertain strings empty.',
          input: `Search Google for the public ${providerLabel} page "${normalizedUrl}" (handle @${handle}) and return verified brand details in JSON. Focus on: official brand display name, exact real business category/industry (e.g. Digital Agency & Services, Technology & B2B Services, Clinic & Healthcare, Consulting & Professional Services, Coaching & Education, Real Estate & Property, Hospitality & Local Business, Fashion & Apparel, Beauty & Skincare, Accessories & Leather Goods, Home & Lifestyle, General Retail & Footwear — or leave "" if unknown), bio/description, country/city, public email/WhatsApp if listed, and up to 4 real product or service names mentioned publicly (no prices).`,
        });

        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('LOOKUP_TIMEOUT')), 7500)
        );
        const interaction = await Promise.race([lookupPromise, timeoutPromise]);

        const seenUrls = new Set(sources.map((s) => s.url));
        for (const step of interaction.steps ?? []) {
          if (step.type === 'model_output') {
            for (const block of step.content ?? []) {
              if (block.type === 'text') {
                for (const ann of block.annotations ?? []) {
                  if (ann.type === 'url_citation' && ann.url && !seenUrls.has(ann.url)) {
                    const safeUrl = safeHttpsUrl(ann.url);
                    if (safeUrl) {
                      seenUrls.add(safeUrl);
                      sources.push({ url: safeUrl, title: ann.title });
                    }
                  }
                }
              }
            }
          }
        }

        const parsed = extractJsonBlock(interaction.output_text ?? '');
        if (parsed && parsed.found === true) {
          const gName = typeof parsed.brandName === 'string' ? parsed.brandName.trim() : '';
          const gDesc = typeof parsed.description === 'string' ? parsed.description.trim() : '';
          const gCat = typeof parsed.businessCategory === 'string' ? parsed.businessCategory.trim() : '';
          const gCountry = typeof parsed.country === 'string' ? parsed.country.trim() : '';
          const gLocation = typeof parsed.location === 'string' ? parsed.location.trim() : '';
          const gEmail = typeof parsed.contactEmail === 'string' ? parsed.contactEmail.trim() : '';
          const gWa = typeof parsed.whatsappNumber === 'string' ? parsed.whatsappNumber.trim() : '';
          const gHints = Array.isArray(parsed.productHints)
            ? parsed.productHints
                .map((x: unknown) => (typeof x === 'string' ? x.trim().slice(0, 80) : ''))
                .filter(Boolean)
                .slice(0, 4)
            : [];

          if (gName && !brandName) brandName = gName.slice(0, 100);
          else if (gName && gName.length > brandName.length && gName.length < 80) brandName = gName;
          if (gDesc && gDesc.length > description.length) description = gDesc.slice(0, 600);
          if (gCat) businessCategory = gCat.slice(0, 80);
          if (gCountry) country = gCountry.slice(0, 60);
          if (gLocation) location = gLocation.slice(0, 80);
          if (gEmail && isValidEmail(gEmail)) contactEmail = gEmail;
          if (gWa) whatsappNumber = gWa.slice(0, 40);
          if (gHints.length > 0) productHints = gHints;

          if (gName || gDesc || gHints.length > 0) {
            imported = true;
            if (importSource === 'none') importSource = 'google_search';
          }
        }

        logAiCall({
          projectId: 'import',
          brandName: brandName || `@${handle}`,
          workflow: 'analyzeBrand',
          model: 'gemini-helium',
          status: 'success',
          durationMs: Date.now() - start,
          note: `Public ${providerLabel} lookup (found=${imported}, sources=${sources.length})`,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Public lookup failed';
        if (msg.includes('429') || msg.toLowerCase().includes('quota') || msg === 'LOOKUP_TIMEOUT') {
          searchRateLimited = true;
        }
        logAiCall({
          projectId: 'import',
          brandName: `@${handle}`,
          workflow: 'analyzeBrand',
          model: 'gemini-helium',
          status: 'error',
          durationMs: Date.now() - start,
          note: msg,
        });
      }
    }

    const postContacts = extractContactDetailsFromText(
      [description, ...posts.map((p) => p.caption)].filter(Boolean).join('\n')
    );
    if (!contactEmail && postContacts.email) contactEmail = postContacts.email;
    if (!whatsappNumber && (postContacts.whatsapp || postContacts.phone)) {
      whatsappNumber = postContacts.whatsapp || postContacts.phone;
    }
    if (!location && postContacts.location) location = postContacts.location;

    const detection = detectSiteTypeFromProfile({
      brandName,
      businessCategory,
      description,
      handle,
      captions: posts.map((p) => p.caption),
    });
    if (!businessCategory && detection.detectedCategory) {
      businessCategory = detection.detectedCategory;
    }

    const pageKindLabel = detection.siteType === 'business_website' ? 'business website' : 'online store';

    const message = imported
      ? importSource === 'instagram_embed'
        ? `Imported @${handle} live from public Instagram preview — ${posts.length} recent photo${posts.length === 1 ? '' : 's'} detected as a ${pageKindLabel}.`
        : `Imported verified public details for @${handle} from ${
            importSource === 'google_search'
              ? 'Google Search web results'
              : importSource === 'oembed'
                ? 'official TikTok oEmbed'
                : 'public Linktree preview'
          } — detected as a ${pageKindLabel}.`
      : emptyProfile
        ? `@${handle} has no public bio or posts yet (0 followers · 0 posts), so there is nothing to build from. Upload photos or describe the business instead.`
        : searchRateLimited
          ? `@${handle} is valid, but Instagram did not return public embed data for this handle right now — upload photos or add a 1-line description to generate your 3 designs immediately.`
          : `@${handle} was validated, but no public posts or indexed bio were found for this account. Add a short description or photos to generate your 3 designs immediately.`;

    return res.json({
      valid: true,
      platform: check.platform,
      normalizedUrl,
      handle,
      publicDataAccessible: imported,
      imported,
      emptyProfile,
      importSource,
      siteType: detection.siteType,
      siteTypeConfidence: detection.confidence,
      siteTypeReason: detection.reason,
      profile: imported
        ? {
            brandName,
            businessCategory,
            description,
            country,
            location,
            contactEmail,
            whatsappNumber,
            imageUrl,
            isVerified,
            followersCount,
            postsCount,
            productHints,
            posts,
            siteType: detection.siteType,
            siteTypeReason: detection.reason,
          }
        : null,
      sources: sources.slice(0, 5),
      message,
    });
  });

  app.post('/api/projects', (req, res) => {
    const body = req.body as Partial<StoreProject>;
    const brandName = String(body.analysis?.brandName || '').trim();
    if (!brandName) {
      return res.status(400).json({ error: 'Brand name is required to create a store project.' });
    }
    const id = `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const slug = makeUniqueSlug(body.preview?.slug || brandName);
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + (db.settings.defaultPreviewDays || 14));

    const project: StoreProject = {
      id,
      ownerId: body.ownerId || 'usr-workspace',
      ownerName: String(body.ownerName || brandName).slice(0, 120),
      ownerEmail: String(body.ownerEmail || '').slice(0, 160),
      platform:
        body.platform === 'tiktok' || body.platform === 'linktree' || body.platform === 'facebook'
          ? body.platform
          : 'instagram',
      socialUrl: String(body.socialUrl || '').slice(0, 300),
      metaConnected: false,
      country: String(body.country || 'Egypt').slice(0, 80),
      language: body.language === 'ar' ? 'ar' : 'en',
      currency: body.currency || 'USD',
      templateId: body.templateId || recommendTemplateForCategory(body.analysis?.businessCategory || ''),
      selectedDirectionId: typeof body.selectedDirectionId === 'string' && body.selectedDirectionId.trim()
        ? body.selectedDirectionId.trim().slice(0, 40)
        : undefined,
      commerce:
        body.commerce?.verticalMode &&
        ['general_store', 'restaurant_qr', 'clinic_booking', 'fashion_sizing', 'gift_store'].includes(body.commerce.verticalMode)
          ? {
              ...getEffectiveCommerceConfig(),
              verticalMode: body.commerce.verticalMode,
            }
          : undefined,
      siteType:
        body.siteType === 'business_website' || body.siteType === 'ecommerce'
          ? body.siteType
          : body.analysis?.siteType === 'business_website' || body.analysis?.siteType === 'ecommerce'
            ? body.analysis.siteType
            : detectSiteTypeFromProfile({
                brandName: body.analysis?.brandName,
                businessCategory: body.analysis?.businessCategory,
                description: body.analysis?.description,
              }).siteType,
      status: body.status || 'generated',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      assignedSalesRep: body.assignedSalesRep || 'Unassigned',
      assignedDeveloper: body.assignedDeveloper || 'Unassigned',
      internalNotes: String(body.internalNotes || '').slice(0, 1000),
      isSampleShowcase: false,
      analysis: body.analysis!,
      products: Array.isArray(body.products) ? body.products : [],
      pages: body.pages!,
      seo: body.seo!,
      preview: {
        slug,
        enabled: true,
        expiresAt: body.preview?.expiresAt ?? expiryDate.toISOString(),
        viewsCount: 0,
        lastViewedAt: null,
      },
    };

    db.projects.unshift(project);
    persist();
    return res.status(201).json({ project });
  });

  app.put('/api/projects/:id', (req, res) => {
    const id = req.params.id;
    const idx = db.projects.findIndex((p) => p.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Project not found.' });
    const existing = db.projects[idx];
    const updates = req.body as Partial<StoreProject>;
    const updated: StoreProject = {
      ...existing,
      ...updates,
      id: existing.id,
      updatedAt: new Date().toISOString(),
      analysis: updates.analysis ? { ...existing.analysis, ...updates.analysis } : existing.analysis,
      pages: updates.pages ? { ...existing.pages, ...updates.pages } : existing.pages,
      seo: updates.seo ? sanitizeWebsiteSeo(updates.seo, existing.seo) : existing.seo,
      preview: updates.preview
        ? {
            ...existing.preview,
            ...updates.preview,
            slug: updates.preview.slug
              ? makeUniqueSlug(updates.preview.slug, existing.id)
              : existing.preview.slug,
          }
        : existing.preview,
    };
    db.projects[idx] = updated;
    persist();
    return res.json({ project: updated });
  });

  app.delete('/api/projects/:id', (req, res) => {
    const id = req.params.id;
    const idx = db.projects.findIndex((p) => p.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Project not found.' });
    db.projects.splice(idx, 1);
    persist();
    return res.json({ ok: true });
  });

  app.post('/api/projects/:id/products', (req, res) => {
    const project = db.projects.find((p) => p.id === req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    const p = req.body;
    const name = String(p?.name || '').trim();
    if (!name) return res.status(400).json({ error: 'Product name is required.' });
    const images = Array.isArray(p?.images)
      ? p.images.map((item: unknown) => sanitizeImageDataUrl(item)).filter((x: string | null): x is string => Boolean(x))
      : [];
    const newProduct = {
      id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: name.slice(0, 140),
      description: String(p?.description || '').slice(0, 1000),
      price:
        p?.price === null || p?.price === '' || p?.price === undefined || Number.isNaN(Number(p.price))
          ? null
          : Math.max(0, Number(p.price)),
      currency: project.currency,
      category: String(p?.category || 'General').slice(0, 80),
      sku: String(p?.sku || `SKU-${project.products.length + 101}`).slice(0, 40),
      availability: p?.availability || 'in_stock',
      images,
      variations: Array.isArray(p?.variations)
        ? p.variations.map((v: unknown) => String(v).trim()).filter(Boolean).slice(0, 10)
        : [],
      aiGeneratedDescription: Boolean(p?.aiGeneratedDescription),
      seoTitle: String(p?.seoTitle || '').trim().slice(0, 70),
      seoDescription: String(p?.seoDescription || '').trim().slice(0, 170),
      imageAlt: String(p?.imageAlt || '').trim().slice(0, 130),
      brand: String(p?.brand || '').trim().slice(0, 60),
    };
    project.products.push(newProduct);
    project.updatedAt = new Date().toISOString();
    persist();
    return res.status(201).json({ product: newProduct, project });
  });

  app.put('/api/projects/:id/products/:productId', (req, res) => {
    const project = db.projects.find((p) => p.id === req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    const idx = project.products.findIndex((item) => item.id === req.params.productId);
    if (idx === -1) return res.status(404).json({ error: 'Product not found.' });
    const updates = req.body;
    const prev = project.products[idx];
    const images = Array.isArray(updates?.images)
      ? updates.images.map((item: unknown) => sanitizeImageDataUrl(item)).filter((x: string | null): x is string => Boolean(x))
      : prev.images;
    project.products[idx] = {
      ...prev,
      ...updates,
      id: prev.id,
      name: String(updates?.name ?? prev.name).slice(0, 140),
      description: String(updates?.description ?? prev.description).slice(0, 1000),
      price:
        updates?.price === null || updates?.price === ''
          ? null
          : updates?.price !== undefined && !Number.isNaN(Number(updates.price))
            ? Math.max(0, Number(updates.price))
            : prev.price,
      costPrice:
        updates?.costPrice === null || updates?.costPrice === ''
          ? null
          : updates?.costPrice !== undefined && !Number.isNaN(Number(updates.costPrice))
            ? Math.max(0, Number(updates.costPrice))
            : prev.costPrice,
      stockQty:
        updates?.stockQty === null || updates?.stockQty === ''
          ? null
          : updates?.stockQty !== undefined && !Number.isNaN(Number(updates.stockQty))
            ? Math.max(0, Math.round(Number(updates.stockQty)))
            : prev.stockQty,
      images,
      seoTitle:
        updates?.seoTitle !== undefined
          ? String(updates.seoTitle || '').trim().slice(0, 70)
          : prev.seoTitle,
      seoDescription:
        updates?.seoDescription !== undefined
          ? String(updates.seoDescription || '').trim().slice(0, 170)
          : prev.seoDescription,
      imageAlt:
        updates?.imageAlt !== undefined
          ? String(updates.imageAlt || '').trim().slice(0, 130)
          : prev.imageAlt,
      brand:
        updates?.brand !== undefined
          ? String(updates.brand || '').trim().slice(0, 60)
          : prev.brand,
    };
    project.updatedAt = new Date().toISOString();
    persist();
    return res.json({ product: project.products[idx], project });
  });

  app.delete('/api/projects/:id/products/:productId', (req, res) => {
    const project = db.projects.find((p) => p.id === req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    const idx = project.products.findIndex((item) => item.id === req.params.productId);
    if (idx === -1) return res.status(404).json({ error: 'Product not found.' });
    project.products.splice(idx, 1);
    project.updatedAt = new Date().toISOString();
    persist();
    return res.json({ ok: true, project });
  });

  // Bulk CSV / Excel / Platform migration import endpoint
  app.post('/api/projects/:id/products/bulk', (req, res) => {
    const project = db.projects.find((p) => p.id === req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    const rawItems = Array.isArray(req.body?.products) ? req.body.products : [];
    if (rawItems.length === 0) {
      return res.status(400).json({ error: 'No valid products provided for import.' });
    }
    const rawMode = String(req.body?.duplicateMode || 'create');
    const duplicateMode: 'skip' | 'update' | 'create' =
      rawMode === 'skip' || rawMode === 'update' ? rawMode : 'create';

    const byName = new Map<string, StoreProject['products'][number]>();
    const bySku = new Map<string, StoreProject['products'][number]>();
    for (const existing of project.products) {
      const k = normalizeProductKey(existing.name);
      if (k) byName.set(k, existing);
      const skuKey = existing.sku.trim().toLowerCase();
      if (skuKey) bySku.set(skuKey, existing);
    }

    const created: StoreProject['products'] = [];
    let updatedCount = 0;
    let skippedCount = 0;

    for (const p of rawItems.slice(0, 250)) {
      const name = String(p?.name || '').trim();
      if (!name) continue;
      const skuInput = String(p?.sku || '').trim().slice(0, 40);
      const images = Array.isArray(p?.images)
        ? p.images
            .map((item: unknown) => sanitizeImageDataUrl(item))
            .filter((x: string | null): x is string => Boolean(x))
            .slice(0, 6)
        : [];
      const parsedPrice =
        p?.price === null || p?.price === '' || p?.price === undefined || Number.isNaN(Number(p.price))
          ? null
          : Math.max(0, Math.min(10_000_000, Math.round(Number(p.price) * 100) / 100));
      const parsedCost =
        p?.costPrice === null || p?.costPrice === '' || p?.costPrice === undefined || Number.isNaN(Number(p.costPrice))
          ? undefined
          : Math.max(0, Math.min(10_000_000, Math.round(Number(p.costPrice) * 100) / 100));
      const parsedStock =
        p?.stockQty === null || p?.stockQty === '' || p?.stockQty === undefined || Number.isNaN(Number(p.stockQty))
          ? undefined
          : Math.max(0, Math.min(1_000_000, Math.round(Number(p.stockQty))));
      const availability =
        p?.availability === 'out_of_stock' ||
        p?.availability === 'low_stock' ||
        p?.availability === 'preorder'
          ? p.availability
          : parsedStock === 0
            ? ('out_of_stock' as const)
            : parsedStock !== undefined && parsedStock <= 5
              ? ('low_stock' as const)
              : ('in_stock' as const);

      const existingMatch =
        (skuInput && bySku.get(skuInput.toLowerCase())) ||
        byName.get(normalizeProductKey(name));

      if (existingMatch && duplicateMode === 'skip') {
        skippedCount += 1;
        continue;
      }

      if (existingMatch && duplicateMode === 'update') {
        if (parsedPrice !== null) existingMatch.price = parsedPrice;
        if (parsedCost !== undefined) existingMatch.costPrice = parsedCost;
        if (parsedStock !== undefined) existingMatch.stockQty = parsedStock;
        existingMatch.availability = availability;
        const nextDesc = String(p?.description || '').trim();
        if (nextDesc) existingMatch.description = nextDesc.slice(0, 900);
        const nextCat = String(p?.category || '').trim();
        if (nextCat && nextCat !== 'عام' && nextCat !== 'General') {
          existingMatch.category = nextCat.slice(0, 80);
        }
        if (images.length > 0) existingMatch.images = images;
        if (Array.isArray(p?.variations) && p.variations.length > 0) {
          existingMatch.variations = p.variations
            .map((v: unknown) => String(v).trim())
            .filter(Boolean)
            .slice(0, 12);
        }
        updatedCount += 1;
        continue;
      }

      const newProduct: StoreProject['products'][number] = {
        id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: name.slice(0, 140),
        description: String(p?.description || '').slice(0, 900),
        price: parsedPrice,
        ...(parsedCost !== undefined ? { costPrice: parsedCost } : {}),
        ...(parsedStock !== undefined ? { stockQty: parsedStock } : {}),
        currency: project.currency,
        category: String(p?.category || 'عام').slice(0, 80),
        sku: skuInput || `IMP-${project.products.length + created.length + 101}`,
        availability,
        images: images.length > 0 ? images : project.pages.heroImage ? [project.pages.heroImage] : [],
        variations: Array.isArray(p?.variations)
          ? p.variations.map((v: unknown) => String(v).trim()).filter(Boolean).slice(0, 12)
          : [],
      };
      project.products.push(newProduct);
      created.push(newProduct);
      byName.set(normalizeProductKey(newProduct.name), newProduct);
      if (newProduct.sku) bySku.set(newProduct.sku.toLowerCase(), newProduct);
    }

    if (created.length === 0 && updatedCount === 0 && skippedCount === 0) {
      return res.status(400).json({ error: 'Could not import any products — check product names.' });
    }
    project.updatedAt = new Date().toISOString();
    persist();
    return res.status(created.length > 0 ? 201 : 200).json({
      addedCount: created.length,
      updatedCount,
      skippedCount,
      products: created,
      project,
    });
  });

  // Safe SSRF-guarded live catalog preview import from public Shopify / WooCommerce URLs
  app.post('/api/projects/:id/import-from-url', async (req, res) => {
    const project = db.projects.find((p) => p.id === req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found.' });

    const platform = req.body?.platform === 'woocommerce' ? 'woocommerce' : 'shopify';
    const check = validateImportStoreUrl(String(req.body?.storeUrl || ''));
    if (!check.ok) {
      return res.status(400).json({ error: check.errorAr, errorEn: check.errorEn });
    }

    const hostname = new URL(check.origin).hostname;
    try {
      const addresses = await dns.lookup(hostname, { all: true });
      if (!addresses.length) {
        return res.status(400).json({
          error: 'تعذّر الوصول إلى نطاق المتجر. تأكد من الرابط أو ارفع ملف CSV/Excel.',
        });
      }
      for (const addr of addresses) {
        if (addr.family === 4 && isPrivateOrReservedIpv4(addr.address)) {
          return res.status(400).json({ error: 'هذا الرابط غير مسموح بالاتصال به لأسباب أمنية.' });
        }
        if (addr.family === 6) {
          const low = addr.address.toLowerCase();
          if (low === '::1' || low.startsWith('fc') || low.startsWith('fd') || low.startsWith('fe80:')) {
            return res.status(400).json({ error: 'هذا الرابط غير مسموح بالاتصال به لأسباب أمنية.' });
          }
        }
      }
    } catch {
      return res.status(400).json({
        error: 'تعذّر التحقق من رابط المتجر. تأكد من كتابته بشكل صحيح أو ارفع ملف CSV/Excel.',
      });
    }

    const endpoint =
      platform === 'shopify'
        ? `${check.origin}/products.json?limit=100`
        : `${check.origin}/wp-json/wc/store/v1/products?per_page=100`;

    try {
      const response = await fetch(endpoint, {
        method: 'GET',
        redirect: 'manual',
        headers: {
          Accept: 'application/json',
          'User-Agent': 'SwiftStoreCatalogImporter/1.0',
        },
        signal: AbortSignal.timeout(8000),
      });

      if (!response.ok) {
        return res.status(422).json({
          error:
            platform === 'shopify'
              ? 'تعذّر قراءة المنتجات تلقائيًا (قد يكون المتجر مغلق بكلمة مرور). صدّر ملف CSV من Shopify وارفعه هنا.'
              : 'تعذّر قراءة واجهة WooCommerce العامة لهذا المتجر. صدّر ملف CSV من لوحة ووردبريس وارفعه هنا.',
        });
      }

      const contentLen = Number(response.headers.get('content-length') || 0);
      if (contentLen > 5_000_000) {
        return res.status(413).json({ error: 'حجم الكتالوج كبير جدًا. استخدم ملف CSV/Excel للاستيراد.' });
      }
      const rawText = await response.text();
      if (rawText.length > 5_000_000) {
        return res.status(413).json({ error: 'حجم الكتالوج كبير جدًا. استخدم ملف CSV/Excel للاستيراد.' });
      }

      let jsonPayload: unknown;
      try {
        jsonPayload = JSON.parse(rawText);
      } catch {
        return res.status(422).json({
          error: 'الرابط لم يُرجع بيانات منتجات بصيغة JSON صالحة. صدّر ملف CSV وارفعه مباشرة.',
        });
      }

      const drafts =
        platform === 'shopify'
          ? parseShopifyJsonCatalog(jsonPayload, project.products)
          : parseWooCommerceStoreApiCatalog(jsonPayload, project.products);

      if (drafts.length === 0) {
        return res.status(404).json({
          error: 'لم يتم العثور على منتجات متاحة للعامة على هذا الرابط. جرب رفع ملف CSV/Excel.',
        });
      }

      return res.json({ platform, count: drafts.length, products: drafts });
    } catch {
      return res.status(502).json({
        error: 'تعذّر الاتصال بالمتجر حاليًا (انتهت المهلة أو الاتصال محجوب). يمكنك رفع ملف CSV/Excel بدلًا من ذلك.',
      });
    }
  });

  // Update store commerce configuration (shipping, coupons, pixels, domain, branding)
  app.patch('/api/projects/:id/commerce', (req, res) => {
    const project = db.projects.find((p) => p.id === req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    const current = getEffectiveCommerceConfig(project);
    const body = req.body || {};

    const nextShipping = { ...current.shippingRates };
    if (body.shippingRates && typeof body.shippingRates === 'object') {
      for (const zone of ['cairo_giza', 'alexandria', 'delta_canal', 'upper_sinai'] as const) {
        const val = Number(body.shippingRates[zone]);
        if (Number.isFinite(val) && val >= 0 && val <= 2000) {
          nextShipping[zone] = Math.round(val);
        }
      }
    }

    let nextCoupons: CouponCode[] = current.coupons;
    if (Array.isArray(body.coupons)) {
      nextCoupons = body.coupons
        .slice(0, 20)
        .map((c: Partial<CouponCode>) => {
          const code = String(c?.code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24);
          if (!code) return null;
          const type = c?.type === 'fixed' ? 'fixed' : 'percent';
          const value = Number(c?.value);
          if (!Number.isFinite(value) || value <= 0) return null;
          const minOrder = Number(c?.minOrder);
          return {
            code,
            type,
            value: type === 'percent' ? Math.min(90, value) : Math.min(10000, value),
            active: c?.active !== false,
            minOrder: Number.isFinite(minOrder) && minOrder > 0 ? Math.round(minOrder) : undefined,
          };
        })
        .filter((x: CouponCode | null): x is CouponCode => Boolean(x));
    }

    const freeThreshold =
      body.freeShippingThreshold !== undefined && Number.isFinite(Number(body.freeShippingThreshold))
        ? Math.max(0, Math.min(100000, Math.round(Number(body.freeShippingThreshold))))
        : current.freeShippingThreshold;

    const customDomain =
      typeof body.customDomain === 'string'
        ? body.customDomain.trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '').replace(/[^a-zA-Z0-9.-]/g, '').slice(0, 120)
        : current.customDomain;

    const allowedVerticals: VerticalMode[] = [
      'general_store',
      'restaurant_qr',
      'clinic_booking',
      'fashion_sizing',
      'gift_store',
      'custom_gift',
      'digital_courses',
      'wholesale_b2b',
      'vintage_drop',
      'subscription_club',
    ];
    const nextVertical: VerticalMode | undefined = allowedVerticals.includes(body.verticalMode)
      ? body.verticalMode
      : current.verticalMode;

    const nextRules: CommentAutomationRule[] = Array.isArray(body.commentRules)
      ? body.commentRules
          .slice(0, 20)
          .map((r: Partial<CommentAutomationRule>, idx: number) => {
            const keyword = String(r?.keyword || '').trim().slice(0, 50);
            if (!keyword) return null;
            return {
              id: String(r?.id || `rule-${Date.now()}-${idx}`).slice(0, 60),
              keyword,
              productId: String(r?.productId || '').slice(0, 80),
              replyTemplate: String(r?.replyTemplate || '').trim().slice(0, 400),
              active: r?.active !== false,
            };
          })
          .filter((x: CommentAutomationRule | null): x is CommentAutomationRule => Boolean(x))
      : current.commentRules || [];

    const nextDrafts: SocialSyncDraft[] = Array.isArray(body.socialSyncDrafts)
      ? body.socialSyncDrafts.slice(0, 25).map((d: Partial<SocialSyncDraft>, idx: number) => ({
          id: String(d?.id || `sync-${Date.now()}-${idx}`).slice(0, 60),
          caption: String(d?.caption || '').slice(0, 300),
          suggestedName: String(d?.suggestedName || '').slice(0, 120),
          suggestedPrice:
            d?.suggestedPrice === null || d?.suggestedPrice === undefined || Number.isNaN(Number(d.suggestedPrice))
              ? null
              : Math.max(0, Number(d.suggestedPrice)),
          category: String(d?.category || 'Instagram Sync').slice(0, 80),
          imageUrl: typeof d?.imageUrl === 'string' ? d.imageUrl.slice(0, 400) : undefined,
          approved: Boolean(d?.approved),
          createdAt: String(d?.createdAt || new Date().toISOString()),
        }))
      : current.socialSyncDrafts || [];

    project.commerce = {
      shippingRates: nextShipping,
      freeShippingThreshold: freeThreshold,
      coupons: nextCoupons,
      metaPixelId:
        typeof body.metaPixelId === 'string' ? sanitizePixelId(body.metaPixelId) : current.metaPixelId,
      tiktokPixelId:
        typeof body.tiktokPixelId === 'string' ? sanitizePixelId(body.tiktokPixelId) : current.tiktokPixelId,
      ga4MeasurementId:
        typeof body.ga4MeasurementId === 'string'
          ? body.ga4MeasurementId.trim().replace(/[^A-Za-z0-9-]/g, '').slice(0, 32)
          : current.ga4MeasurementId,
      removeBranding:
        typeof body.removeBranding === 'boolean' ? body.removeBranding : current.removeBranding,
      customDomain,
      referralCode: current.referralCode,
      referralCount: current.referralCount,
      verticalMode: nextVertical,
      partialCodEnabled:
        typeof body.partialCodEnabled === 'boolean' ? body.partialCodEnabled : current.partialCodEnabled,
      upsellEnabled:
        typeof body.upsellEnabled === 'boolean' ? body.upsellEnabled : current.upsellEnabled,
      upsellDiscountPercent:
        body.upsellDiscountPercent !== undefined && Number.isFinite(Number(body.upsellDiscountPercent))
          ? Math.min(50, Math.max(5, Math.round(Number(body.upsellDiscountPercent))))
          : current.upsellDiscountPercent,
      giftWrapEnabled:
        typeof body.giftWrapEnabled === 'boolean' ? body.giftWrapEnabled : current.giftWrapEnabled,
      abandonedRecoveryMessage:
        typeof body.abandonedRecoveryMessage === 'string'
          ? body.abandonedRecoveryMessage.slice(0, 400)
          : current.abandonedRecoveryMessage,
      commentRules: nextRules,
      socialSyncDrafts: nextDrafts,
      adSpend:
        body.adSpend !== undefined && Number.isFinite(Number(body.adSpend))
          ? Math.max(0, Math.round(Number(body.adSpend)))
          : current.adSpend,
      returnCostPerOrder:
        body.returnCostPerOrder !== undefined && Number.isFinite(Number(body.returnCostPerOrder))
          ? Math.max(0, Math.round(Number(body.returnCostPerOrder)))
          : current.returnCostPerOrder,
      whiteLabelEnabled:
        typeof body.whiteLabelEnabled === 'boolean' ? body.whiteLabelEnabled : current.whiteLabelEnabled,
      whiteLabelBrandName:
        typeof body.whiteLabelBrandName === 'string'
          ? body.whiteLabelBrandName.trim().slice(0, 60)
          : current.whiteLabelBrandName,
      seasonalPack:
        ['none', 'ramadan', 'black_friday', 'mothers_day', 'summer_sale'].includes(body.seasonalPack)
          ? body.seasonalPack
          : current.seasonalPack,
      bundlesEnabled:
        typeof body.bundlesEnabled === 'boolean' ? body.bundlesEnabled : current.bundlesEnabled,
      tieredBundles: Array.isArray(body.tieredBundles) ? body.tieredBundles.slice(0, 5) : current.tieredBundles,
      loyaltyEnabled:
        typeof body.loyaltyEnabled === 'boolean' ? body.loyaltyEnabled : current.loyaltyEnabled,
      pointsPer100Egp:
        body.pointsPer100Egp !== undefined && Number.isFinite(Number(body.pointsPer100Egp))
          ? Math.min(100, Math.max(1, Math.round(Number(body.pointsPer100Egp))))
          : current.pointsPer100Egp,
      pointValueEgp:
        body.pointValueEgp !== undefined && Number.isFinite(Number(body.pointValueEgp))
          ? Math.min(20, Math.max(0.1, Number(body.pointValueEgp)))
          : current.pointValueEgp,
      reviews: Array.isArray(body.reviews) ? body.reviews.slice(0, 30) : current.reviews,
      socialProofToastEnabled:
        typeof body.socialProofToastEnabled === 'boolean'
          ? body.socialProofToastEnabled
          : current.socialProofToastEnabled,
      enabledMarkets: Array.isArray(body.enabledMarkets)
        ? body.enabledMarkets.filter((m: string) => ['EG', 'SA', 'AE'].includes(m))
        : current.enabledMarkets,
      pwaEnabled:
        typeof body.pwaEnabled === 'boolean' ? body.pwaEnabled : current.pwaEnabled,
      pushCampaigns: Array.isArray(body.pushCampaigns) ? body.pushCampaigns.slice(0, 20) : current.pushCampaigns,
      teamMembers: Array.isArray(body.teamMembers)
        ? sanitizeTeamMembers(body.teamMembers)
        : current.teamMembers,
      liveModeEnabled:
        typeof body.liveModeEnabled === 'boolean' ? body.liveModeEnabled : current.liveModeEnabled,
      groupBuyEnabled:
        typeof body.groupBuyEnabled === 'boolean' ? body.groupBuyEnabled : current.groupBuyEnabled,
      groupBuyDiscountPercent:
        body.groupBuyDiscountPercent !== undefined && Number.isFinite(Number(body.groupBuyDiscountPercent))
          ? Math.min(50, Math.max(5, Math.round(Number(body.groupBuyDiscountPercent))))
          : current.groupBuyDiscountPercent,
      outfitBuilderEnabled:
        typeof body.outfitBuilderEnabled === 'boolean' ? body.outfitBuilderEnabled : current.outfitBuilderEnabled,
      outfitDiscountPercent:
        body.outfitDiscountPercent !== undefined && Number.isFinite(Number(body.outfitDiscountPercent))
          ? Math.min(45, Math.max(5, Math.round(Number(body.outfitDiscountPercent))))
          : current.outfitDiscountPercent,
      makeOfferEnabled:
        typeof body.makeOfferEnabled === 'boolean' ? body.makeOfferEnabled : current.makeOfferEnabled,
      makeOfferMinPercent:
        body.makeOfferMinPercent !== undefined && Number.isFinite(Number(body.makeOfferMinPercent))
          ? Math.min(98, Math.max(50, Math.round(Number(body.makeOfferMinPercent))))
          : current.makeOfferMinPercent,
      voiceCheckoutEnabled:
        typeof body.voiceCheckoutEnabled === 'boolean' ? body.voiceCheckoutEnabled : current.voiceCheckoutEnabled,
      buyerTrustShieldEnabled:
        typeof body.buyerTrustShieldEnabled === 'boolean'
          ? body.buyerTrustShieldEnabled
          : current.buyerTrustShieldEnabled,
      affiliates: Array.isArray(body.affiliates)
        ? body.affiliates
            .slice(0, 30)
            .map((a: Partial<AffiliateStore>, idx: number) => {
              const code = sanitizeAffiliateCode(a?.code);
              const name = String(a?.name || '').trim().slice(0, 80);
              if (!code || !name) return null;
              const existing = (current.affiliates || []).find((x) => x.code === code || x.id === a?.id);
              return {
                id: String(existing?.id || a?.id || `aff-${Date.now()}-${idx}`).slice(0, 60),
                name,
                code,
                commissionPercent: Math.min(50, Math.max(1, Number(a?.commissionPercent) || 10)),
                ordersCount: existing ? existing.ordersCount : Math.max(0, Number(a?.ordersCount) || 0),
                totalSales: existing ? existing.totalSales : Math.max(0, Number(a?.totalSales) || 0),
                totalCommission: existing
                  ? existing.totalCommission
                  : Math.max(0, Number(a?.totalCommission) || 0),
                active: a?.active !== false,
                createdAt: String(existing?.createdAt || a?.createdAt || new Date().toISOString()),
              };
            })
            .filter((x: AffiliateStore | null): x is AffiliateStore => Boolean(x))
        : current.affiliates || [],
      diySections: Array.isArray(body.diySections)
        ? body.diySections
            .slice(0, 16)
            .map((s: Partial<DiySectionConfig>, idx: number) => ({
              id: String(s?.id || `sec-${idx}`).slice(0, 40),
              type: [
                'hero',
                'trust_bar',
                'products',
                'outfit_builder',
                'finder_quiz',
                'byob_box',
                'gift_cards',
                'story',
                'reviews',
              ].includes(String(s?.type))
                ? (s!.type as DiySectionConfig['type'])
                : 'products',
              labelAr: String(s?.labelAr || 'قسم').slice(0, 60),
              labelEn: String(s?.labelEn || 'Section').slice(0, 60),
              visible: s?.visible !== false,
            }))
        : current.diySections,
      diyFontFamily:
        body.diyFontFamily === 'Cairo' ||
        body.diyFontFamily === 'Tajawal' ||
        body.diyFontFamily === 'IBM Plex Sans Arabic'
          ? body.diyFontFamily
          : current.diyFontFamily,
      diyHeaderStyle:
        body.diyHeaderStyle === 'light' ||
        body.diyHeaderStyle === 'dark' ||
        body.diyHeaderStyle === 'tinted'
          ? body.diyHeaderStyle
          : current.diyHeaderStyle,
      bnplEnabled: typeof body.bnplEnabled === 'boolean' ? body.bnplEnabled : current.bnplEnabled,
      bnplInstallments:
        body.bnplInstallments === 3 || body.bnplInstallments === 4
          ? body.bnplInstallments
          : current.bnplInstallments,
      scratchCardEnabled:
        typeof body.scratchCardEnabled === 'boolean' ? body.scratchCardEnabled : current.scratchCardEnabled,
      scratchCardDiscountPercent:
        body.scratchCardDiscountPercent !== undefined && Number.isFinite(Number(body.scratchCardDiscountPercent))
          ? Math.min(40, Math.max(5, Math.round(Number(body.scratchCardDiscountPercent))))
          : current.scratchCardDiscountPercent,
      freeGiftEnabled:
        typeof body.freeGiftEnabled === 'boolean' ? body.freeGiftEnabled : current.freeGiftEnabled,
      freeGiftThreshold:
        body.freeGiftThreshold !== undefined && Number.isFinite(Number(body.freeGiftThreshold))
          ? Math.max(100, Math.min(100000, Math.round(Number(body.freeGiftThreshold))))
          : current.freeGiftThreshold,
      freeGiftLabel:
        typeof body.freeGiftLabel === 'string' && body.freeGiftLabel.trim()
          ? body.freeGiftLabel.trim().slice(0, 80)
          : current.freeGiftLabel,
      byobEnabled: typeof body.byobEnabled === 'boolean' ? body.byobEnabled : current.byobEnabled,
      byobSize:
        body.byobSize !== undefined && Number.isFinite(Number(body.byobSize))
          ? Math.min(5, Math.max(2, Math.round(Number(body.byobSize))))
          : current.byobSize,
      byobDiscountPercent:
        body.byobDiscountPercent !== undefined && Number.isFinite(Number(body.byobDiscountPercent))
          ? Math.min(50, Math.max(5, Math.round(Number(body.byobDiscountPercent))))
          : current.byobDiscountPercent,
      finderQuizEnabled:
        typeof body.finderQuizEnabled === 'boolean' ? body.finderQuizEnabled : current.finderQuizEnabled,
      giftCardsEnabled:
        typeof body.giftCardsEnabled === 'boolean' ? body.giftCardsEnabled : current.giftCardsEnabled,
      giftCards: Array.isArray(body.giftCards) ? body.giftCards.slice(0, 50) : current.giftCards || [],
      backInStockEnabled:
        typeof body.backInStockEnabled === 'boolean' ? body.backInStockEnabled : current.backInStockEnabled,
      backInStockAlerts: Array.isArray(body.backInStockAlerts)
        ? body.backInStockAlerts.slice(0, 100)
        : current.backInStockAlerts || [],
      reorderDays:
        body.reorderDays !== undefined && Number.isFinite(Number(body.reorderDays))
          ? Math.max(0, Math.min(365, Math.round(Number(body.reorderDays))))
          : current.reorderDays,
      stylePresetId:
        ['minimal', 'swift', 'luxury_dark', 'soft_pastel', 'bold_street'].includes(body.stylePresetId)
          ? body.stylePresetId
          : current.stylePresetId,
      cardRadius:
        ['8px', '16px', '24px'].includes(body.cardRadius)
          ? body.cardRadius
          : current.cardRadius,
      beforeAfterEnabled:
        typeof body.beforeAfterEnabled === 'boolean' ? body.beforeAfterEnabled : current.beforeAfterEnabled,
      beforeImage:
        typeof body.beforeImage === 'string'
          ? (sanitizeImageDataUrl(body.beforeImage) || current.beforeImage)
          : current.beforeImage,
      afterImage:
        typeof body.afterImage === 'string'
          ? (sanitizeImageDataUrl(body.afterImage) || current.afterImage)
          : current.afterImage,
      beforeLabelAr:
        typeof body.beforeLabelAr === 'string' && body.beforeLabelAr.trim()
          ? body.beforeLabelAr.trim().slice(0, 40)
          : current.beforeLabelAr,
      afterLabelAr:
        typeof body.afterLabelAr === 'string' && body.afterLabelAr.trim()
          ? body.afterLabelAr.trim().slice(0, 40)
          : current.afterLabelAr,
      sizeFinderEnabled:
        typeof body.sizeFinderEnabled === 'boolean' ? body.sizeFinderEnabled : current.sizeFinderEnabled,
      wishlistCompareEnabled:
        typeof body.wishlistCompareEnabled === 'boolean' ? body.wishlistCompareEnabled : current.wishlistCompareEnabled,
      flashDropEnabled:
        typeof body.flashDropEnabled === 'boolean' ? body.flashDropEnabled : current.flashDropEnabled,
      flashDropTitle:
        typeof body.flashDropTitle === 'string' && body.flashDropTitle.trim()
          ? body.flashDropTitle.trim().slice(0, 80)
          : current.flashDropTitle,
      flashDropDiscountPercent:
        body.flashDropDiscountPercent !== undefined && Number.isFinite(Number(body.flashDropDiscountPercent))
          ? Math.min(60, Math.max(5, Math.round(Number(body.flashDropDiscountPercent))))
          : current.flashDropDiscountPercent,
      flashDropEndsAt:
        body.flashDropEndsAt === null
          ? null
          : typeof body.flashDropEndsAt === 'string' && body.flashDropEndsAt.trim()
            ? body.flashDropEndsAt.trim().slice(0, 40)
            : current.flashDropEndsAt,
      returnPolicyDays:
        body.returnPolicyDays !== undefined && Number.isFinite(Number(body.returnPolicyDays))
          ? Math.min(60, Math.max(1, Math.round(Number(body.returnPolicyDays))))
          : current.returnPolicyDays,
      bookingEnabled:
        typeof body.bookingEnabled === 'boolean' ? body.bookingEnabled : current.bookingEnabled,
      enabledAddons: Array.isArray(body.enabledAddons)
        ? Array.from(
            new Set<string>(
              body.enabledAddons
                .map((item: unknown) => String(item || '').trim().slice(0, 48))
                .filter((id: string) => /^[a-z0-9_]+$/.test(id))
            )
          ).slice(0, 30)
        : current.enabledAddons,
      addonsConfig:
        body.addonsConfig && typeof body.addonsConfig === 'object' && !Array.isArray(body.addonsConfig)
          ? Object.fromEntries(
              Object.entries(body.addonsConfig as Record<string, unknown>)
                .filter(([k, v]) => /^[a-z0-9_]+$/.test(k) && v && typeof v === 'object' && !Array.isArray(v))
                .slice(0, 30)
                .map(([addonId, rawCfg]) => [
                  addonId,
                  Object.fromEntries(
                    Object.entries(rawCfg as Record<string, unknown>)
                      .filter(([fk]) => /^[a-zA-Z0-9_]{1,40}$/.test(fk))
                      .slice(0, 12)
                      .map(([fk, fv]) => [
                        fk,
                        typeof fv === 'boolean' ? fv : String(fv ?? '').trim().slice(0, 160),
                      ])
                  ),
                ])
            )
          : current.addonsConfig,
      landingPages: Array.isArray(body.landingPages)
        ? body.landingPages
            .slice(0, 30)
            .map((item: unknown) => sanitizeLandingPage(item))
            .filter((item: ReturnType<typeof sanitizeLandingPage>): item is NonNullable<ReturnType<typeof sanitizeLandingPage>> => Boolean(item))
        : current.landingPages,
      storeDesign:
        body.storeDesign && typeof body.storeDesign === 'object' && !Array.isArray(body.storeDesign)
          ? sanitizeStoreDesign(body.storeDesign, current.storeDesign)
          : current.storeDesign,
      storePages: Array.isArray(body.storePages)
        ? sanitizeStorePages(body.storePages)
        : current.storePages,
      footerLinkGroups: Array.isArray(body.footerLinkGroups)
        ? sanitizeFooterLinkGroups(body.footerLinkGroups)
        : current.footerLinkGroups,
      variantOptions: Array.isArray(body.variantOptions)
        ? sanitizeVariantOptions(body.variantOptions)
        : current.variantOptions,
      automaticOffers: Array.isArray(body.automaticOffers)
        ? sanitizeAutomaticOffers(body.automaticOffers)
        : current.automaticOffers,
      storefrontSections: Array.isArray(body.storefrontSections)
        ? sanitizeStorefrontSections(body.storefrontSections)
        : current.storefrontSections,
      brands: Array.isArray(body.brands)
        ? sanitizeBrands(body.brands)
        : current.brands,
      categories: Array.isArray(body.categories)
        ? sanitizeCategories(body.categories)
        : current.categories,
      currencyFormat:
        body.currencyFormat === 'symbol_after' ||
        body.currencyFormat === 'symbol_before' ||
        body.currencyFormat === 'code'
          ? body.currencyFormat
          : current.currencyFormat,
      showWhatsappButton:
        typeof body.showWhatsappButton === 'boolean'
          ? body.showWhatsappButton
          : current.showWhatsappButton,
      shopHours:
        typeof body.shopHours === 'string'
          ? body.shopHours.trim().slice(0, 160)
          : current.shopHours,
      shopAddress:
        typeof body.shopAddress === 'string'
          ? body.shopAddress.trim().slice(0, 240)
          : current.shopAddress,
      shopMapUrl:
        typeof body.shopMapUrl === 'string'
          ? (isValidHttpUrl(body.shopMapUrl) ? body.shopMapUrl.trim().slice(0, 400) : current.shopMapUrl)
          : current.shopMapUrl,
      shopPhotoUrl:
        typeof body.shopPhotoUrl === 'string'
          ? (body.shopPhotoUrl.trim() ? (sanitizeImageDataUrl(body.shopPhotoUrl) ?? current.shopPhotoUrl) : '')
          : current.shopPhotoUrl,
      codEnabled:
        typeof body.codEnabled === 'boolean' ? body.codEnabled : current.codEnabled,
      instapayEnabled:
        typeof body.instapayEnabled === 'boolean'
          ? body.instapayEnabled
          : current.instapayEnabled,
      instapayHandle:
        typeof body.instapayHandle === 'string'
          ? body.instapayHandle.trim().slice(0, 80)
          : current.instapayHandle,
      vodafoneCashEnabled:
        typeof body.vodafoneCashEnabled === 'boolean'
          ? body.vodafoneCashEnabled
          : current.vodafoneCashEnabled,
      vodafoneCashNumber:
        typeof body.vodafoneCashNumber === 'string'
          ? body.vodafoneCashNumber.trim().replace(/[^0-9+ -]/g, '').slice(0, 32)
          : current.vodafoneCashNumber,
      orderConfirmMessage:
        typeof body.orderConfirmMessage === 'string'
          ? body.orderConfirmMessage.trim().slice(0, 320)
          : current.orderConfirmMessage,
      orderNotifyEmail:
        typeof body.orderNotifyEmail === 'string'
          ? (isValidEmail(body.orderNotifyEmail) ? body.orderNotifyEmail.trim().slice(0, 120) : current.orderNotifyEmail)
          : current.orderNotifyEmail,
    };
    if (Array.isArray(body.automaticOffers)) {
      project.commerce.freeShippingThreshold = syncFreeShippingThresholdFromOffers(
        project.commerce.automaticOffers || [],
        project.commerce.freeShippingThreshold
      );
    }
    project.updatedAt = new Date().toISOString();
    persist();
    return res.json({ project, commerce: project.commerce });
  });

  // Back-in-Stock WhatsApp alert subscription
  app.post('/api/projects/:id/stock-alerts', (req, res) => {
    const project = db.projects.find((p) => p.id === req.params.id || p.preview.slug === req.params.id);
    if (!project) return res.status(404).json({ error: 'Store not found.' });
    const phone = String(req.body?.customerPhone || '').trim().slice(0, 32);
    const productName = String(req.body?.productName || '').trim().slice(0, 120);
    const productId = String(req.body?.productId || '').trim().slice(0, 80);
    if (normalizePhoneForMatch(phone).length < 8 || !productName) {
      return res.status(400).json({ error: 'Please provide a valid phone number and product.' });
    }
    const alert: BackInStockAlert = {
      id: `bis-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      productId,
      productName,
      customerPhone: phone,
      notified: false,
      createdAt: new Date().toISOString(),
    };
    project.commerce = getEffectiveCommerceConfig(project);
    project.commerce.backInStockAlerts = [alert, ...(project.commerce.backInStockAlerts || [])].slice(0, 100);
    project.updatedAt = new Date().toISOString();
    persist();
    return res.status(201).json({ alert, project });
  });

  // Digital Gift Card issuance (also adds an active fixed coupon code automatically!)
  app.post('/api/projects/:id/gift-cards', (req, res) => {
    const project = db.projects.find((p) => p.id === req.params.id || p.preview.slug === req.params.id);
    if (!project) return res.status(404).json({ error: 'Store not found.' });
    const value = Math.round(Number(req.body?.value) || 0);
    const recipientName = String(req.body?.recipientName || '').trim().slice(0, 80);
    const senderName = String(req.body?.senderName || '').trim().slice(0, 80);
    const message = String(req.body?.message || '').trim().slice(0, 200);
    if (value < 50 || value > 50000 || !recipientName) {
      return res.status(400).json({ error: 'Enter recipient name and gift value (50–50,000).' });
    }
    const code = generateGiftCardCode(project.analysis.brandName);
    const card: DigitalGiftCard = {
      id: `gc-${Date.now()}`,
      code,
      value,
      currency: project.currency,
      recipientName,
      senderName: senderName || project.analysis.brandName,
      message: message || undefined,
      redeemed: false,
      createdAt: new Date().toISOString(),
    };
    project.commerce = getEffectiveCommerceConfig(project);
    project.commerce.giftCards = [card, ...(project.commerce.giftCards || [])].slice(0, 50);
    project.commerce.coupons = [
      { code, type: 'fixed' as const, value, active: true },
      ...(project.commerce.coupons || []),
    ].slice(0, 40);
    project.updatedAt = new Date().toISOString();
    persist();
    return res.status(201).json({ card, project });
  });

  // Public customer checkout & single-product funnel order creation (server-authoritative totals!)
  app.post('/api/orders', (req, res) => {
    const body = req.body || {};
    const storeSlug = String(body.storeSlug || '').trim().toLowerCase();
    const project = db.projects.find((p) => p.preview.slug === storeSlug || p.id === body.projectId);
    if (!project) return res.status(404).json({ error: 'Store not found.' });

    const customerName = String(body.customerName || '').trim().slice(0, 120);
    const customerPhone = String(body.customerPhone || '').trim().slice(0, 40);
    const governorate = String(body.governorate || '').trim().slice(0, 80);
    const address = String(body.address || '').trim().slice(0, 300);
    const notes = String(body.notes || '').trim().slice(0, 400);
    const rawCoupon = String(body.couponCode || '').trim();

    if (!customerName || normalizePhoneForMatch(customerPhone).length < 8 || !governorate || !address) {
      return res.status(400).json({
        error: 'Please enter your name, valid phone number, governorate, and delivery address.',
      });
    }

    const rawItems = Array.isArray(body.items) ? body.items : [];
    if (rawItems.length === 0) {
      return res.status(400).json({ error: 'Order must contain at least one item.' });
    }

    const verifiedItems: StoreOrderItem[] = [];
    for (const item of rawItems.slice(0, 20)) {
      const qty = Math.min(99, Math.max(1, Math.round(Number(item?.qty) || 1)));
      const matched = project.products.find((prod) => prod.id === item?.productId);
      const name = String(matched?.name || item?.name || '').trim().slice(0, 140);
      if (!name) continue;
      // Authoritatively look up product price from catalog when available
      const unitPrice =
        matched && matched.price !== null
          ? matched.price
          : Number.isFinite(Number(item?.unitPrice)) && Number(item?.unitPrice) >= 0
            ? Number(item.unitPrice)
            : 0;
      verifiedItems.push({
        productId: matched?.id || String(item?.productId || `item-${verifiedItems.length + 1}`),
        name,
        variant: String(item?.variant || '').trim().slice(0, 60),
        qty,
        unitPrice,
      });
    }

    if (verifiedItems.length === 0) {
      return res.status(400).json({ error: 'No valid products found in order.' });
    }

    const commerce = getEffectiveCommerceConfig(project);
    const shippingZone = resolveShippingZone(governorate);
    const isGroupBuy = Boolean(body.groupBuy) && commerce.groupBuyEnabled !== false;
    const rawSubtotal = verifiedItems.reduce((sum, it) => sum + it.unitPrice * it.qty, 0);

    // Server-authoritative bargaining offer / group buy discount validation
    let effectiveSubtotal = rawSubtotal;
    let verifiedOfferPrice: number | undefined;
    if (isGroupBuy && rawSubtotal > 0) {
      effectiveSubtotal = verifiedItems.reduce((sum, it) => {
        const g = calculateGroupBuyPrice(it.unitPrice, commerce.groupBuyDiscountPercent || 20);
        return sum + g.groupPrice * it.qty;
      }, 0);
    } else if (
      commerce.makeOfferEnabled !== false &&
      body.offerPrice !== undefined &&
      body.offerPrice !== null &&
      Number.isFinite(Number(body.offerPrice)) &&
      Number(body.offerPrice) > 0 &&
      rawSubtotal > 0
    ) {
      const check = evaluateOffer(
        rawSubtotal,
        Number(body.offerPrice),
        commerce.makeOfferMinPercent || 75
      );
      if (check.status === 'accepted') {
        effectiveSubtotal = check.finalPrice;
        verifiedOfferPrice = check.finalPrice;
      }
    }

    const baseTotals = calculateOrderTotals({
      config: commerce,
      zone: shippingZone,
      subtotal: effectiveSubtotal,
      couponCode: rawCoupon,
    });

    // Zero shipping automatically for instant digital products / courses
    const shippingFee = commerce.verticalMode === 'digital_courses' ? 0 : baseTotals.shippingFee;
    const totals = {
      ...baseTotals,
      shippingFee,
      total: Math.round((Math.max(0, baseTotals.subtotal - baseTotals.discountAmount) + shippingFee) * 100) / 100,
    };

    const paymentMethod: OrderPaymentMethod =
      body.paymentMethod === 'instapay' ||
      body.paymentMethod === 'vodafone_cash' ||
      body.paymentMethod === 'partial_cod'
        ? body.paymentMethod
        : 'cod';

    const partialSplit =
      paymentMethod === 'partial_cod'
        ? calculatePartialCod(totals.total, totals.shippingFee)
        : undefined;

    const risk = assessOrderRisk(
      {
        customerPhone,
        address,
        total: totals.total,
        paymentMethod,
      },
      db.orders
    );
    const trustEvaluation = evaluateBuyerTrustScore(customerPhone, db.orders);

    // Server-validated affiliate attribution & commission update
    const reqAffCode = sanitizeAffiliateCode(body.affiliateCode);
    let matchedAffiliate: AffiliateStore | undefined;
    let affiliateCommission: number | undefined;
    if (reqAffCode && Array.isArray(project.commerce?.affiliates)) {
      matchedAffiliate = project.commerce!.affiliates!.find(
        (a) => a.active && sanitizeAffiliateCode(a.code) === reqAffCode
      );
      if (matchedAffiliate) {
        const netOrderValue = Math.max(0, totals.subtotal - totals.discountAmount);
        affiliateCommission = calculateAffiliateCommission(
          netOrderValue,
          matchedAffiliate.commissionPercent
        );
        matchedAffiliate.ordersCount += 1;
        matchedAffiliate.totalSales = Math.round((matchedAffiliate.totalSales + netOrderValue) * 100) / 100;
        matchedAffiliate.totalCommission =
          Math.round((matchedAffiliate.totalCommission + affiliateCommission) * 100) / 100;
      }
    }

    const safeVoiceDataUrl =
      typeof body.voiceNoteDataUrl === 'string' &&
      body.voiceNoteDataUrl.startsWith('data:audio/') &&
      body.voiceNoteDataUrl.length <= 350000
        ? body.voiceNoteDataUrl
        : undefined;

    const orderNum = 1001 + db.orders.length + Math.floor(Math.random() * 9);
    const now = new Date().toISOString();
    const order: StoreOrder = {
      id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      orderCode: `SW-${orderNum}`,
      projectId: project.id,
      storeSlug: project.preview.slug,
      customerName,
      customerPhone,
      governorate,
      shippingZone,
      address,
      paymentMethod,
      items: verifiedItems,
      subtotal: totals.subtotal,
      shippingFee: totals.shippingFee,
      discountAmount: totals.discountAmount,
      couponCode: totals.appliedCoupon,
      total: totals.total,
      currency: project.currency,
      notes: notes || undefined,
      status: 'new',
      depositPaid: partialSplit?.depositNow,
      remainingOnDelivery: partialSplit?.remainingOnDelivery,
      giftMessage: typeof body.giftMessage === 'string' && body.giftMessage.trim()
        ? body.giftMessage.trim().slice(0, 240)
        : undefined,
      bookingSlot: typeof body.bookingSlot === 'string' && body.bookingSlot.trim()
        ? body.bookingSlot.trim().slice(0, 80)
        : undefined,
      upsellAdded: Boolean(body.upsellAdded),
      riskLevel: trustEvaluation.requireDeposit ? 'high' : risk.level,
      riskScore: risk.score,
      whatsappConfirmed: false,
      affiliateCode: matchedAffiliate?.code,
      affiliateCommission,
      groupBuy: isGroupBuy || undefined,
      offerPrice: verifiedOfferPrice,
      customEngravingText:
        typeof body.customEngravingText === 'string' && body.customEngravingText.trim()
          ? body.customEngravingText.trim().slice(0, 60)
          : undefined,
      voiceNoteSummary:
        typeof body.voiceNoteSummary === 'string' && body.voiceNoteSummary.trim()
          ? body.voiceNoteSummary.trim().slice(0, 280)
          : undefined,
      voiceNoteDurationSec:
        Number.isFinite(Number(body.voiceNoteDurationSec)) && Number(body.voiceNoteDurationSec) > 0
          ? Math.min(180, Math.round(Number(body.voiceNoteDurationSec)))
          : undefined,
      voiceNoteDataUrl: safeVoiceDataUrl,
      createdAt: now,
      updatedAt: now,
    };

    db.orders.unshift(order);
    if (db.orders.length > 500) db.orders.length = 500;
    // Mark matching abandoned cart as recovered if any
    const phoneKey = normalizePhoneForMatch(customerPhone);
    for (const ac of db.abandonedCarts) {
      if (ac.projectId === project.id && normalizePhoneForMatch(ac.customerPhone) === phoneKey) {
        ac.recovered = true;
        ac.updatedAt = now;
      }
    }
    persist();
    return res.status(201).json({ order, trustEvaluation });
  });

  // Cross-store anonymous buyer trust score check (scans orders across all workspace stores)
  app.get('/api/trust-score', (req, res) => {
    const phone = String(req.query.phone || '').trim();
    const evaluation = evaluateBuyerTrustScore(phone, db.orders);
    return res.json(evaluation);
  });

  // Public customer order tracking (strictly scoped by store slug + normalized phone)
  app.get('/api/orders/track', (req, res) => {
    const slug = String(req.query.slug || '').trim().toLowerCase();
    const phoneKey = normalizePhoneForMatch(String(req.query.phone || ''));
    if (!slug || phoneKey.length < 8) {
      return res.status(400).json({ error: 'Enter a valid phone number to track your orders.' });
    }
    const matches = db.orders
      .filter((o) => o.storeSlug === slug && normalizePhoneForMatch(o.customerPhone) === phoneKey)
      .slice(0, 10);
    const project = db.projects.find((p) => p.preview.slug === slug);
    const cfg = getEffectiveCommerceConfig(project);
    const spent = matches.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0);
    const pointsEarned = Math.floor((spent / 100) * (cfg.pointsPer100Egp || 10));
    const creditValue = Math.round(pointsEarned * (cfg.pointValueEgp || 1));
    return res.json({ orders: matches, loyalty: { pointsEarned, creditValue } });
  });

  // Merchant orders list for a specific project
  app.get('/api/projects/:id/orders', (req, res) => {
    const project = db.projects.find((p) => p.id === req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    const orders = db.orders.filter((o) => o.projectId === project.id);
    return res.json({ orders });
  });

  // Update order status or WhatsApp confirmation
  app.patch('/api/orders/:id', (req, res) => {
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    const allowed: OrderStatus[] = ['new', 'confirmed', 'shipped', 'delivered', 'cancelled'];
    let changed = false;
    if (req.body?.status && allowed.includes(req.body.status)) {
      order.status = req.body.status;
      changed = true;
    }
    if (typeof req.body?.whatsappConfirmed === 'boolean') {
      order.whatsappConfirmed = req.body.whatsappConfirmed;
      if (req.body.whatsappConfirmed && order.status === 'new') {
        order.status = 'confirmed';
      }
      changed = true;
    }
    if (changed) {
      order.updatedAt = new Date().toISOString();
      persist();
    }
    return res.json({ order });
  });

  // Capture abandoned checkout draft for 1-click WhatsApp recovery
  app.post('/api/orders/abandoned', (req, res) => {
    const body = req.body || {};
    const storeSlug = String(body.storeSlug || '').trim().toLowerCase();
    const project = db.projects.find((p) => p.preview.slug === storeSlug || p.id === body.projectId);
    if (!project) return res.status(404).json({ error: 'Store not found.' });
    const customerPhone = String(body.customerPhone || '').trim().slice(0, 40);
    const phoneKey = normalizePhoneForMatch(customerPhone);
    if (phoneKey.length < 8) {
      return res.status(400).json({ error: 'Phone number incomplete.' });
    }
    const itemsSummary = String(body.itemsSummary || '').trim().slice(0, 220) || 'سلة تسوق';
    const estimatedTotal = Math.max(0, Math.round(Number(body.estimatedTotal) || 0));
    const customerName = String(body.customerName || '').trim().slice(0, 120);
    const now = new Date().toISOString();

    const existing = db.abandonedCarts.find(
      (c) => c.projectId === project.id && normalizePhoneForMatch(c.customerPhone) === phoneKey && !c.recovered
    );
    if (existing) {
      existing.customerName = customerName || existing.customerName;
      existing.itemsSummary = itemsSummary;
      existing.estimatedTotal = estimatedTotal;
      existing.updatedAt = now;
      persist();
      return res.json({ cart: existing });
    }

    const cart: AbandonedCart = {
      id: `abn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      projectId: project.id,
      storeSlug: project.preview.slug,
      customerName,
      customerPhone,
      itemsSummary,
      estimatedTotal,
      currency: project.currency,
      recovered: false,
      createdAt: now,
      updatedAt: now,
    };
    db.abandonedCarts.unshift(cart);
    if (db.abandonedCarts.length > 200) db.abandonedCarts.length = 200;
    persist();
    return res.status(201).json({ cart });
  });

  app.get('/api/projects/:id/abandoned', (req, res) => {
    const project = db.projects.find((p) => p.id === req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    const carts = db.abandonedCarts.filter((c) => c.projectId === project.id && !c.recovered);
    return res.json({ carts });
  });

  app.post('/api/leads', (req, res) => {
    const name = String(req.body?.name || '').trim();
    const brandName = String(req.body?.brandName || '').trim();
    const email = String(req.body?.email || '').trim();
    const phone = String(req.body?.phone || '').trim();
    if (!name || !brandName || !isValidEmail(email) || phone.length < 6) {
      return res.status(400).json({
        error: 'Please enter your name, brand name, a valid email address, and phone or WhatsApp number.',
      });
    }
    const now = new Date().toISOString();
    const lead: Lead = {
      id: `lead-${Date.now()}`,
      projectId: typeof req.body?.projectId === 'string' ? req.body.projectId : undefined,
      name: name.slice(0, 120),
      brandName: brandName.slice(0, 140),
      email: email.slice(0, 160),
      phone: phone.slice(0, 60),
      productCount: String(req.body?.productCount || '10–25 products').slice(0, 60),
      requirements: String(req.body?.requirements || '').slice(0, 1200),
      preferredPackage:
        req.body?.preferredPackage === 'Growth WooCommerce' || req.body?.preferredPackage === 'Agency Custom'
          ? req.body.preferredPackage
          : 'Starter Store',
      status: 'new',
      assignedRep: 'Unassigned',
      internalNotes: '',
      createdAt: now,
      updatedAt: now,
      activities: [
        {
          id: `act-${Date.now()}`,
          timestamp: now,
          note: `New store inquiry submitted (${req.body?.preferredPackage || 'Starter Store'}).`,
          author: 'System',
        },
      ],
    };
    db.leads.unshift(lead);
    persist();
    return res.status(201).json({ lead });
  });

  function requireAdmin(req: express.Request, res: express.Response): SessionRecord | null {
    const session = getBearerSession(req);
    if (!session || session.role !== 'admin') {
      res.status(401).json({ error: 'Agency admin sign-in required.' });
      return null;
    }
    return session;
  }

  // Partner / Media Buyer Referral Program (public signup + click tracking)
  app.post('/api/referrals', (req, res) => {
    const name = String(req.body?.name || '').trim().slice(0, 100);
    const phone = String(req.body?.phone || '').trim().slice(0, 40);
    const pageUrl = String(req.body?.pageUrl || '').trim().slice(0, 200);
    if (name.length < 2) {
      return res.status(400).json({ error: 'من فضلك اكتب اسمك أو اسم الوكالة.' });
    }
    if (normalizePhoneForMatch(phone).length < 8) {
      return res.status(400).json({ error: 'من فضلك اكتب رقم واتساب صحيح.' });
    }

    const normPhone = normalizePhoneForMatch(phone);
    const existing = db.referrals.find((r) => normalizePhoneForMatch(r.phone) === normPhone);
    if (existing) {
      return res.json({ partner: existing, existing: true });
    }

    let code = generatePartnerCode(name);
    let guard = 0;
    while (db.referrals.some((r) => r.code === code) && guard < 10) {
      code = generatePartnerCode(name);
      guard += 1;
    }

    const partner: ReferralPartner = {
      id: `ref-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      phone,
      ...(pageUrl ? { pageUrl } : {}),
      code,
      commissionPercent: PARTNER_COMMISSION_PERCENT,
      clicks: 0,
      signups: 0,
      createdAt: new Date().toISOString(),
    };
    db.referrals.unshift(partner);
    persist();
    return res.status(201).json({ partner });
  });

  app.post('/api/referrals/:code/click', (req, res) => {
    const code = sanitizeReferralCode(req.params.code);
    const partner = db.referrals.find((r) => r.code === code);
    if (!partner) return res.status(404).json({ ok: false });
    partner.clicks += 1;
    persist();
    return res.json({ ok: true, code: partner.code });
  });

  app.get('/api/admin/state', (req, res) => {
    if (!requireAdmin(req, res)) return;
    res.json({
      projects: db.projects,
      leads: db.leads,
      orders: db.orders,
      referrals: db.referrals,
      aiLogs: db.aiLogs,
      users: db.users,
      settings: db.settings,
      adminConfigured: isAdminConfigured(),
    });
  });

  app.post('/api/admin/customers', (req, res) => {
    if (!requireAdmin(req, res)) return;
    const name = String(req.body?.name || '').trim().slice(0, 120);
    const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 160);
    const phone = String(req.body?.phone || '').trim().slice(0, 40);
    const company = String(req.body?.company || '').trim().slice(0, 120);
    if (!name || !isValidEmail(email) || normalizePhoneForMatch(phone).length < 8) {
      return res.status(400).json({
        error: 'Please enter name, valid email address, and phone number.',
      });
    }
    const existing = db.users.find((u) => u.email.toLowerCase() === email);
    if (existing) {
      existing.name = name;
      existing.phone = phone;
      if (company) existing.company = company;
      persist();
      return res.json({ user: existing, updated: true });
    }
    const newUser: WorkspaceUser = {
      id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      email,
      phone,
      company: company || name,
      role: 'client',
      createdAt: new Date().toISOString(),
    };
    db.users.unshift(newUser);
    persist();
    return res.status(201).json({ user: newUser, updated: false });
  });

  app.patch('/api/admin/leads/:id', (req, res) => {
    const session = requireAdmin(req, res);
    if (!session) return;
    const lead = db.leads.find((l) => l.id === req.params.id);
    if (!lead) return res.status(404).json({ error: 'Lead not found.' });
    const allowedStatuses: LeadStatus[] = [
      'new',
      'contacted',
      'interested',
      'meeting_scheduled',
      'proposal_sent',
      'won',
      'lost',
    ];
    if (req.body?.status && allowedStatuses.includes(req.body.status)) {
      if (lead.status !== req.body.status) {
        lead.activities.unshift({
          id: `act-${Date.now()}`,
          timestamp: new Date().toISOString(),
          note: `Status updated from ${lead.status.replace('_', ' ')} to ${String(req.body.status).replace('_', ' ')}.`,
          author: session.name,
        });
      }
      lead.status = req.body.status;
    }
    if (typeof req.body?.assignedRep === 'string') {
      lead.assignedRep = req.body.assignedRep.trim().slice(0, 80) || 'Unassigned';
    }
    if (typeof req.body?.internalNotes === 'string') {
      lead.internalNotes = req.body.internalNotes.slice(0, 1500);
    }
    if (typeof req.body?.activityNote === 'string' && req.body.activityNote.trim()) {
      lead.activities.unshift({
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        timestamp: new Date().toISOString(),
        note: req.body.activityNote.trim().slice(0, 500),
        author: session.name,
      });
    }
    lead.updatedAt = new Date().toISOString();
    persist();
    return res.json({ lead });
  });

  app.patch('/api/admin/projects/:id', (req, res) => {
    if (!requireAdmin(req, res)) return;
    const project = db.projects.find((p) => p.id === req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found.' });
    if (typeof req.body?.enabled === 'boolean') project.preview.enabled = req.body.enabled;
    if (req.body?.expiresAt !== undefined) project.preview.expiresAt = req.body.expiresAt || null;
    if (typeof req.body?.assignedSalesRep === 'string') project.assignedSalesRep = req.body.assignedSalesRep.slice(0, 80);
    if (typeof req.body?.assignedDeveloper === 'string') project.assignedDeveloper = req.body.assignedDeveloper.slice(0, 80);
    if (typeof req.body?.internalNotes === 'string') project.internalNotes = req.body.internalNotes.slice(0, 1200);
    if (req.body?.status === 'draft' || req.body?.status === 'generated' || req.body?.status === 'published') {
      project.status = req.body.status;
    }
    project.updatedAt = new Date().toISOString();
    persist();
    return res.json({ project });
  });

  app.patch('/api/admin/settings', (req, res) => {
    if (!requireAdmin(req, res)) return;
    if (typeof req.body?.agencyName === 'string') {
      const cleaned = req.body.agencyName.trim().slice(0, 80);
      if (cleaned) db.settings.agencyName = cleaned;
    }
    if (typeof req.body?.previewDomain === 'string') {
      const cleaned = req.body.previewDomain
        .trim()
        .replace(/^https?:\/\//i, '')
        .replace(/\/+$/, '')
        .replace(/[^a-zA-Z0-9.-]/g, '')
        .slice(0, 120);
      if (cleaned) db.settings.previewDomain = cleaned;
    }
    if (typeof req.body?.defaultPreviewDays === 'number') {
      db.settings.defaultPreviewDays = Math.min(365, Math.max(1, Math.round(req.body.defaultPreviewDays)));
    }
    if (typeof req.body?.agencyEmail === 'string' && isValidEmail(req.body.agencyEmail)) {
      db.settings.agencyEmail = req.body.agencyEmail.trim();
    }
    if (typeof req.body?.agencyWhatsApp === 'string') {
      db.settings.agencyWhatsApp = req.body.agencyWhatsApp.trim().slice(0, 40);
    }
    if (typeof req.body?.partnerModeEnabled === 'boolean') {
      db.settings.partnerModeEnabled = req.body.partnerModeEnabled;
    }
    if (typeof req.body?.partnerTagline === 'string') {
      db.settings.partnerTagline = req.body.partnerTagline.trim().slice(0, 120);
    }
    persist();
    return res.json({ settings: db.settings });
  });

  // --- REAL GEMINI AI ENGINE (SERVER-SIDE ONLY) ---
  app.post('/api/ai/analyze-brand', async (req, res) => {
    const start = Date.now();
    const { brandName, businessCategory, description, handle, platform, country, language } = req.body || {};
    const safeBrandName = String(brandName || handle || 'New Brand').trim().slice(0, 120);
    const safeDescription = String(description || '').trim().slice(0, 2000);
    const ai = getAiClient();
    if (!ai) {
      logAiCall({
        projectId: 'pending',
        brandName: safeBrandName,
        workflow: 'analyzeBrand',
        model: 'gemini-helium',
        status: 'error',
        durationMs: Date.now() - start,
        note: 'GEMINI_API_KEY not configured on server',
      });
      return res.status(503).json({
        error: 'Gemini AI is not configured yet on the server. Add GEMINI_API_KEY in Settings > Secrets, or continue with manual brand setup.',
      });
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are a senior e-commerce brand strategist for Swift Store AI (Swift Mynd). Analyze the provided brand information and return structured JSON matching the requested schema. Do NOT invent fake prices or unverified claims. Use refined, domain-appropriate hex colors with strong contrast.',
        input: `Analyze this brand for an online storefront:
Brand Name: ${safeBrandName}
Social Platform: ${String(platform || 'instagram')} (@${String(handle || safeBrandName)})
Business Activity / Category Hint: ${String(businessCategory || 'Infer accurately from brand name and description — do NOT default to retail or beauty')}
Country: ${String(country || 'Egypt')}
Store Language: ${language === 'ar' ? 'Arabic' : 'English'}
Brand Description: ${safeDescription || 'Not provided — infer concise neutral positioning from the brand name and category.'}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              brandName: { type: 'string' },
              businessCategory: { type: 'string' },
              description: { type: 'string' },
              visualIdentity: { type: 'string' },
              primaryColor: { type: 'string' },
              secondaryColor: { type: 'string' },
              accentColor: { type: 'string' },
              surfaceColor: { type: 'string' },
              textColor: { type: 'string' },
              typography: { type: 'string', enum: ['modern_sans', 'luxury_serif', 'editorial_clean'] },
              targetAudience: { type: 'string' },
              brandTone: { type: 'string' },
              productCategories: { type: 'array', items: { type: 'string' } },
              recommendedTemplate: {
                type: 'string',
                enum: ['fashion', 'beauty', 'accessories', 'home', 'retail'],
              },
            },
            required: [
              'brandName',
              'businessCategory',
              'description',
              'visualIdentity',
              'primaryColor',
              'secondaryColor',
              'accentColor',
              'surfaceColor',
              'textColor',
              'typography',
              'targetAudience',
              'brandTone',
              'productCategories',
              'recommendedTemplate',
            ],
          },
        },
      });

      const parsed = JSON.parse((interaction.output_text || '{}').trim());
      logAiCall({
        projectId: 'wizard',
        brandName: parsed.brandName || safeBrandName,
        workflow: 'analyzeBrand',
        model: 'gemini-helium',
        status: 'success',
        durationMs: Date.now() - start,
      });

      return res.json({
        analysis: {
          brandName: String(parsed.brandName || safeBrandName),
          businessCategory: String(parsed.businessCategory || businessCategory || 'General Retail'),
          description: String(parsed.description || safeDescription),
          visualIdentity: String(parsed.visualIdentity || ''),
          colors: {
            primary: /^#[0-9a-fA-F]{6}$/.test(parsed.primaryColor) ? parsed.primaryColor : '#0B1220',
            secondary: /^#[0-9a-fA-F]{6}$/.test(parsed.secondaryColor) ? parsed.secondaryColor : '#F1F5F9',
            accent: /^#[0-9a-fA-F]{6}$/.test(parsed.accentColor) ? parsed.accentColor : '#2563EB',
            surface: /^#[0-9a-fA-F]{6}$/.test(parsed.surfaceColor) ? parsed.surfaceColor : '#FFFFFF',
            text: /^#[0-9a-fA-F]{6}$/.test(parsed.textColor) ? parsed.textColor : '#0F172A',
          },
          logoText: String(parsed.brandName || safeBrandName).toUpperCase().slice(0, 20),
          typography: parsed.typography || 'modern_sans',
          targetAudience: String(parsed.targetAudience || ''),
          brandTone: String(parsed.brandTone || ''),
          productCategories: Array.isArray(parsed.productCategories) && parsed.productCategories.length > 0
            ? parsed.productCategories.slice(0, 6).map(String)
            : ['Featured'],
          recommendedTemplate: (['fashion', 'beauty', 'accessories', 'home', 'retail'].includes(parsed.recommendedTemplate)
            ? parsed.recommendedTemplate
            : recommendTemplateForCategory(parsed.businessCategory || '')) as TemplateId,
          sourceMode: 'ai_live',
          analyzedAt: new Date().toISOString(),
        },
      });
    } catch (err) {
      console.error('Gemini analyze-brand error:', err);
      logAiCall({
        projectId: 'wizard',
        brandName: safeBrandName,
        workflow: 'analyzeBrand',
        model: 'gemini-helium',
        status: 'error',
        durationMs: Date.now() - start,
        note: err instanceof Error ? err.message.slice(0, 120) : 'Upstream AI error',
      });
      return res.status(502).json({
        error: 'Failed to analyze brand with Gemini AI. Please retry or edit details manually.',
      });
    }
  });

  app.post('/api/ai/generate-product-description', async (req, res) => {
    const start = Date.now();
    const { productName, brandName, brandTone, category, notes, language } = req.body || {};
    const safeName = String(productName || '').trim().slice(0, 140);
    if (!safeName) {
      return res.status(400).json({ error: 'Product name is required.' });
    }
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini AI is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
      });
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'Write concise, credible e-commerce product copy (2-3 sentences max) in the requested language. Never invent unverified prices, certifications, or fake discounts.',
        input: `Product: ${safeName}
Brand: ${String(brandName || '')}
Category: ${String(category || '')}
Brand Tone: ${String(brandTone || 'clean, modern')}
Extra Notes: ${String(notes || '')}
Language: ${language === 'ar' ? 'Arabic' : 'English'}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              description: { type: 'string' },
              suggestedCategory: { type: 'string' },
            },
            required: ['description', 'suggestedCategory'],
          },
        },
      });
      const parsed = JSON.parse((interaction.output_text || '{}').trim());
      logAiCall({
        projectId: String(req.body?.projectId || 'catalog'),
        brandName: String(brandName || safeName),
        workflow: 'generateProductDescription',
        model: 'gemini-helium',
        status: 'success',
        durationMs: Date.now() - start,
      });
      return res.json({
        description: String(parsed.description || '').slice(0, 900),
        suggestedCategory: String(parsed.suggestedCategory || category || 'Featured').slice(0, 80),
      });
    } catch (err) {
      console.error('Gemini product description error:', err);
      return res.status(502).json({ error: 'Failed to generate product description with Gemini AI.' });
    }
  });

  app.post('/api/ai/generate-website', async (req, res) => {
    const start = Date.now();
    const { brandName, category, description, tone, location, language, products, siteType } = req.body || {};
    const isWebsite = siteType === 'business_website';
    const isAr = language === 'ar';
    const safeBrand = String(brandName || 'My Brand').trim().slice(0, 120);
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini AI is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
      });
    }
    const productNames = Array.isArray(products)
      ? products.slice(0, 12).map((p: { name?: string }) => String(p?.name || '')).filter(Boolean).join(', ')
      : '';

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction: isAr
          ? `Generate cohesive, natural, 100% Egyptian-friendly Arabic (RTL) website copy and SEO metadata for a ${isWebsite ? 'business website / agency portfolio (NO shopping cart, NO e-commerce checkout words; focus on real services, outcomes, portfolio, and consultations)' : 'online store'}. NEVER repeat "BrandName — CategoryName" verbatim as the headline — write a compelling value-proposition headline tailored to the exact business niche. Avoid cliché buzzwords. Output valid JSON matching the schema.`
          : `Generate cohesive, concrete ${isWebsite ? 'business website / portfolio (NO shopping cart, focus on services, work, and consultation CTAs)' : 'online storefront'} copy and SEO metadata. Never repeat "Brand — Category" verbatim as the headline. Avoid cliché buzzwords like "elevate", "unlock", or "supercharge". Output valid JSON matching the schema.`,
        input: `Brand: ${safeBrand}
Site Type: ${isWebsite ? 'Business Website / Portfolio' : 'Online Store'}
Category: ${String(category || '')}
Description: ${String(description || '')}
Tone: ${String(tone || 'modern, confident')}
Location: ${String(location || '')}
${isWebsite ? 'Services / Highlights' : 'Products'}: ${productNames || (isWebsite ? 'Core services' : 'Curated catalog')}
Language: ${isAr ? 'Arabic (ALL fields must be written in clear modern Arabic)' : 'English'}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              heroHeadline: { type: 'string' },
              heroSubheadline: { type: 'string' },
              heroCtaText: { type: 'string' },
              announcementText: { type: 'string' },
              aboutTitle: { type: 'string' },
              aboutStory: { type: 'string' },
              faq: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    question: { type: 'string' },
                    answer: { type: 'string' },
                  },
                  required: ['question', 'answer'],
                },
              },
              seoTitle: { type: 'string' },
              seoDescription: { type: 'string' },
              seoKeywords: { type: 'array', items: { type: 'string' } },
            },
            required: [
              'heroHeadline',
              'heroSubheadline',
              'heroCtaText',
              'announcementText',
              'aboutTitle',
              'aboutStory',
              'faq',
              'seoTitle',
              'seoDescription',
              'seoKeywords',
            ],
          },
        },
      });
      const parsed = JSON.parse((interaction.output_text || '{}').trim());
      logAiCall({
        projectId: String(req.body?.projectId || 'builder'),
        brandName: safeBrand,
        workflow: 'generateWebsiteDesign',
        model: 'gemini-helium',
        status: 'success',
        durationMs: Date.now() - start,
      });
      return res.json({
        content: {
          heroHeadline: String(parsed.heroHeadline || safeBrand),
          heroSubheadline: String(parsed.heroSubheadline || ''),
          heroCtaText: String(parsed.heroCtaText || 'Shop Collection'),
          announcementText: String(parsed.announcementText || ''),
          aboutTitle: String(parsed.aboutTitle || `About ${safeBrand}`),
          aboutStory: String(parsed.aboutStory || ''),
          faq: Array.isArray(parsed.faq)
            ? parsed.faq.slice(0, 5).map((item: { question: string; answer: string }, idx: number) => ({
                id: `faq-${Date.now()}-${idx}`,
                question: String(item.question || ''),
                answer: String(item.answer || ''),
              }))
            : [],
          seo: {
            title: String(parsed.seoTitle || safeBrand),
            metaDescription: String(parsed.seoDescription || ''),
            keywords: Array.isArray(parsed.seoKeywords) ? parsed.seoKeywords.slice(0, 8).map(String) : [],
            heroAltText: `${safeBrand} featured collection showcase`,
          },
        },
      });
    } catch (err) {
      console.error('Gemini generate-website error:', err);
      return res.status(502).json({ error: 'Failed to generate website content with Gemini AI.' });
    }
  });

  app.post('/api/ai/analyze-screenshot', async (req, res) => {
    const start = Date.now();
    const { imageDataUrl, language } = req.body || {};
    const raw = typeof imageDataUrl === 'string' ? imageDataUrl.trim() : '';
    const match = raw.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      return res.status(400).json({
        error:
          language === 'ar'
            ? 'من فضلك ارفع صورة سكرين شوت بصيغة PNG أو JPG أو WebP.'
            : 'Please upload a valid PNG, JPG, or WebP screenshot.',
      });
    }
    const mimeType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
    const base64Data = match[2];
    const approxBytes = Math.ceil((base64Data.length * 3) / 4);
    if (approxBytes > 4 * 1024 * 1024) {
      return res.status(413).json({
        error:
          language === 'ar'
            ? 'حجم الصورة كبير شوية (الحد الأقصى 4 ميجابايت). جرّب سكرين شوت أصغر.'
            : 'Screenshot exceeds the 4 MB limit. Please upload a smaller image.',
      });
    }

    const ai = getAiClient();
    if (!ai) {
      logAiCall({
        projectId: 'screenshot-import',
        brandName: 'Screenshot',
        workflow: 'analyzeScreenshot',
        model: 'gemini-helium',
        status: 'error',
        durationMs: Date.now() - start,
        note: 'GEMINI_API_KEY not configured on server',
      });
      return res.status(503).json({
        error:
          language === 'ar'
            ? 'ميزة قراءة السكرين شوت بالذكاء الاصطناعي مش متفعلة حالياً على السيرفر. تقدر تكمّل البيانات والصور يدوياً بسهولة.'
            : 'AI screenshot reading is not configured on the server right now. You can enter your details manually below.',
      });
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You inspect social media profile screenshots (Instagram, Facebook, TikTok, or Linktree) and extract ONLY factual details clearly visible in the image. Never invent fake emails, phones, handles, or products. Return valid JSON matching the schema. If a field is not visible, return an empty string or empty array.',
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: base64Data,
          },
          {
            type: 'text',
            text: `Extract the visible profile details from this screenshot. Write any short summary/category suggestions matching ${
              language === 'ar' ? 'Arabic (with natural Egyptian tone if needed)' : 'English'
            }. Choose siteType as "business_website" for agencies/services/clinics/consultants/portfolios or "ecommerce" for product stores.`,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              brandName: { type: 'string' },
              handle: { type: 'string' },
              platform: { type: 'string' },
              businessCategory: { type: 'string' },
              siteType: { type: 'string' },
              description: { type: 'string' },
              contactEmail: { type: 'string' },
              whatsappNumber: { type: 'string' },
              location: { type: 'string' },
              primaryColor: { type: 'string' },
              accentColor: { type: 'string' },
              itemHints: {
                type: 'array',
                items: { type: 'string' },
              },
              notes: { type: 'string' },
            },
            required: ['brandName', 'siteType'],
          },
        },
      });

      const parsed = JSON.parse((interaction.output_text || '{}').trim());
      const safeHex = (val: unknown) =>
        typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim()) ? val.trim() : undefined;
      const platform =
        parsed.platform === 'tiktok' || parsed.platform === 'linktree' || parsed.platform === 'facebook'
          ? parsed.platform
          : 'instagram';
      const siteType = parsed.siteType === 'business_website' ? 'business_website' : 'ecommerce';

      logAiCall({
        projectId: 'screenshot-import',
        brandName: String(parsed.brandName || 'Screenshot').slice(0, 80),
        workflow: 'analyzeScreenshot',
        model: 'gemini-helium',
        status: 'success',
        durationMs: Date.now() - start,
        note: `Extracted ${siteType} profile from screenshot`,
      });

      return res.json({
        extracted: {
          brandName: String(parsed.brandName || '').trim().slice(0, 120),
          handle: String(parsed.handle || '').replace(/^@+/, '').trim().slice(0, 60),
          platform,
          businessCategory: String(parsed.businessCategory || '').trim().slice(0, 80),
          siteType,
          description: String(parsed.description || '').trim().slice(0, 600),
          contactEmail: isValidEmail(String(parsed.contactEmail || ''))
            ? String(parsed.contactEmail).trim()
            : '',
          whatsappNumber: String(parsed.whatsappNumber || '').trim().slice(0, 40),
          location: String(parsed.location || '').trim().slice(0, 120),
          primaryColor: safeHex(parsed.primaryColor),
          accentColor: safeHex(parsed.accentColor),
          itemHints: Array.isArray(parsed.itemHints)
            ? parsed.itemHints.map((s: unknown) => String(s || '').trim()).filter(Boolean).slice(0, 6)
            : [],
          notes: String(parsed.notes || '').trim().slice(0, 240),
        },
      });
    } catch (err) {
      console.error('Gemini analyze-screenshot error:', err);
      logAiCall({
        projectId: 'screenshot-import',
        brandName: 'Screenshot',
        workflow: 'analyzeScreenshot',
        model: 'gemini-helium',
        status: 'error',
        durationMs: Date.now() - start,
        note: 'Screenshot extraction failed',
      });
      return res.status(502).json({
        error:
          language === 'ar'
            ? 'ما قدرناش نقرا الصورة دلوقتي. جرّب سكرين شوت أوضح أو كمّل البيانات يدوياً.'
            : 'Could not read the screenshot right now. Please try a clearer image or enter your details manually.',
      });
    }
  });

  app.post('/api/ai/apply-design-edit', async (req, res) => {
    const start = Date.now();
    const { instruction, direction, announcementText, brandName, language } = req.body || {};
    const isAr = language === 'ar';
    const safeInstruction = String(instruction || '').trim().slice(0, 400);
    if (!safeInstruction || !direction?.colors) {
      return res.status(400).json({ error: 'Design edit instruction and direction are required.' });
    }
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini AI is not configured on the server. Using instant local design rule instead.',
      });
    }

    const safeHex = (val: unknown, fallback: string) =>
      typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim()) ? val.trim() : fallback;

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction: `You apply safe, structured visual theme edits to a homepage design direction. Return ONLY valid JSON matching the schema. Use 6-digit hex codes with WCAG AA readable contrast between surface and text. Set showTestimonials, showPricing, or showHours to true only when the user asks to add/show testimonials/reviews, pricing/packages, or opening hours. Write summary, announcementText, and heroCtaText in ${
          isAr ? 'clear natural Arabic' : 'concise English'
        }.`,
        input: `Brand: ${String(brandName || 'Store')}
User edit request: ${safeInstruction}
Current direction: ${JSON.stringify({
  name: direction.name,
  colors: direction.colors,
  typography: direction.typography,
  headerStyle: direction.headerStyle,
  announcementText: announcementText || '',
  showTestimonials: Boolean(direction.showTestimonials),
  showPricing: Boolean(direction.showPricing),
  showHours: Boolean(direction.showHours),
})}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              primary: { type: 'string' },
              secondary: { type: 'string' },
              accent: { type: 'string' },
              surface: { type: 'string' },
              text: { type: 'string' },
              typography: { type: 'string' },
              headerStyle: { type: 'string' },
              announcementText: { type: 'string' },
              heroCtaText: { type: 'string' },
              showTestimonials: { type: 'boolean' },
              showPricing: { type: 'boolean' },
              showHours: { type: 'boolean' },
              summary: { type: 'string' },
            },
            required: ['summary'],
          },
        },
      });
      const parsed = JSON.parse((interaction.output_text || '{}').trim());
      const validTypo = ['modern_sans', 'luxury_serif', 'editorial_clean'].includes(parsed.typography)
        ? parsed.typography
        : direction.typography;
      const validHeader = ['light', 'dark', 'tinted'].includes(parsed.headerStyle)
        ? parsed.headerStyle
        : direction.headerStyle;

      logAiCall({
        projectId: 'design-gallery',
        brandName: String(brandName || 'Store'),
        workflow: 'generateWebsiteDesign',
        model: 'gemini-helium',
        status: 'success',
        durationMs: Date.now() - start,
        note: `Design edit: ${safeInstruction.slice(0, 80)}`,
      });

      return res.json({
        colors: {
          primary: safeHex(parsed.primary, direction.colors.primary),
          secondary: safeHex(parsed.secondary, direction.colors.secondary),
          accent: safeHex(parsed.accent, direction.colors.accent),
          surface: safeHex(parsed.surface, direction.colors.surface),
          text: safeHex(parsed.text, direction.colors.text),
        },
        typography: validTypo,
        headerStyle: validHeader,
        announcementText:
          typeof parsed.announcementText === 'string' && parsed.announcementText.trim()
            ? parsed.announcementText.trim().slice(0, 140)
            : announcementText,
        heroCtaText:
          typeof parsed.heroCtaText === 'string' && parsed.heroCtaText.trim()
            ? parsed.heroCtaText.trim().slice(0, 48)
            : direction.heroCtaText,
        showTestimonials:
          typeof parsed.showTestimonials === 'boolean'
            ? parsed.showTestimonials
            : Boolean(direction.showTestimonials),
        showPricing:
          typeof parsed.showPricing === 'boolean'
            ? parsed.showPricing
            : Boolean(direction.showPricing),
        showHours:
          typeof parsed.showHours === 'boolean'
            ? parsed.showHours
            : Boolean(direction.showHours),
        summary: String(
          parsed.summary || (isAr ? 'تم تطبيق التعديل المطلوب.' : 'Applied your requested design edit.')
        ).slice(0, 200),
      });
    } catch (err) {
      console.error('Gemini apply-design-edit error:', err);
      return res.status(502).json({ error: 'Failed to apply AI design edit.' });
    }
  });

  // Public wildcard subdomain resolver (supports <slug>.<rootDomain> and /admin/...)
  app.get('/api/resolve-host', (req, res) => {
    const db = loadDatabase();
    const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    const configuredRoot = process.env.ROOT_DOMAIN || db.settings.previewDomain || 'swiftmynd.com';
    const rootDomain = extractRootDomain(configuredRoot);
    const subSlug = resolveSubdomainFromHost(rawHost, configuredRoot);
    const matched = subSlug
      ? db.projects.find((p) => p.preview.slug.toLowerCase() === subSlug.toLowerCase())
      : undefined;
    return res.json({
      host: rawHost,
      rootDomain,
      subdomainSlug: subSlug,
      matchedProjectId: matched?.id || null,
      matchedSlug: matched?.preview.slug || null,
    });
  });

  // Live per-store Sitemap.xml & Robots.txt for Google Search Console
  app.get('/api/seo/:slug/sitemap.xml', (req, res) => {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const project = db.projects.find((p) => p.preview.slug.toLowerCase() === slug);
    if (!project) {
      return res.status(404).type('text/plain').send('Store not found');
    }
    const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
    const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    const baseUrl = host ? `${proto}://${host}` : (process.env.APP_URL || 'https://swiftstore.site');
    return res
      .status(200)
      .type('application/xml; charset=utf-8')
      .send(buildSitemapXml(project, baseUrl));
  });

  app.get('/api/seo/:slug/robots.txt', (req, res) => {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const project = db.projects.find((p) => p.preview.slug.toLowerCase() === slug);
    if (!project) {
      return res.status(404).type('text/plain').send('Store not found');
    }
    const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
    const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    const baseUrl = host ? `${proto}://${host}` : (process.env.APP_URL || 'https://swiftstore.site');
    const sitemapUrl = `${baseUrl.replace(/\/+$/, '')}/api/seo/${encodeURIComponent(project.preview.slug)}/sitemap.xml`;
    return res
      .status(200)
      .type('text/plain; charset=utf-8')
      .send(buildRobotsTxt(project, sitemapUrl));
  });

  registerThemeMarketplaceRoutes({
    app,
    getDb: () => db,
    persist,
    getAdminSession: (req) => getBearerSession(req),
    hashPassword: (pw) => hashPassword(pw),
    verifyPassword: (pw, rec) => verifyPassword(pw, rec),
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        return res.status(404).json({ error: 'API route not found' });
      }
      return res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Swift Store AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server boot failed:', err);
  process.exit(1);
});
