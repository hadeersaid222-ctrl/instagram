import crypto from 'node:crypto';
import type express from 'express';
import type { StoreProject } from '../types/store.ts';
import type {
  DeveloperAccount,
  DeveloperPayoutRequest,
  MarketplaceApp,
  MarketplaceCategory,
  MarketplaceSale,
  MarketplaceSettings,
  MarketplaceTheme,
  ReviewStatus,
  StoreThemeWorkspace,
  SubscriptionPlanTier,
  ThemeAuditLogEntry,
} from '../types/themeSystem.ts';
import {
  applyRefundToDeveloperBalances,
  calculateRevenueSplit,
  createDefaultThemeFiles,
  getThemePlanCapabilities,
  INITIAL_DEVELOPERS,
  INITIAL_MARKETPLACE_APPS,
  INITIAL_MARKETPLACE_SETTINGS,
  INITIAL_MARKETPLACE_THEMES,
  normalizeThemePath,
  validateThemeArchiveFiles,
  validateThemePath,
} from '../utils/themeSystem.ts';

export interface ThemeMarketplaceDbSlice {
  themeWorkspaces: Record<string, StoreThemeWorkspace>;
  marketplaceThemes: MarketplaceTheme[];
  marketplaceApps: MarketplaceApp[];
  developers: DeveloperAccount[];
  developerPasswords: Record<string, { salt: string; hash: string }>;
  marketplaceSales: MarketplaceSale[];
  developerPayouts: DeveloperPayoutRequest[];
  marketplaceSettings: MarketplaceSettings;
}

interface DeveloperSession {
  token: string;
  developerId: string;
  email: string;
  createdAt: number;
}

const developerSessions = new Map<string, DeveloperSession>();

const VALID_CATEGORIES = new Set<MarketplaceCategory>([
  'fashion',
  'electronics',
  'cosmetics',
  'perfumes',
  'furniture',
  'home_accessories',
  'general_business',
]);

export function hydrateThemeMarketplaceSlice(raw: Partial<ThemeMarketplaceDbSlice>): ThemeMarketplaceDbSlice {
  return {
    themeWorkspaces: raw.themeWorkspaces && typeof raw.themeWorkspaces === 'object' ? raw.themeWorkspaces : {},
    marketplaceThemes:
      Array.isArray(raw.marketplaceThemes) && raw.marketplaceThemes.length > 0
        ? raw.marketplaceThemes
        : structuredClone(INITIAL_MARKETPLACE_THEMES),
    marketplaceApps:
      Array.isArray(raw.marketplaceApps) && raw.marketplaceApps.length > 0
        ? raw.marketplaceApps
        : structuredClone(INITIAL_MARKETPLACE_APPS),
    developers:
      Array.isArray(raw.developers) && raw.developers.length > 0
        ? raw.developers
        : structuredClone(INITIAL_DEVELOPERS),
    developerPasswords:
      raw.developerPasswords && typeof raw.developerPasswords === 'object' ? raw.developerPasswords : {},
    marketplaceSales: Array.isArray(raw.marketplaceSales) ? raw.marketplaceSales : [],
    developerPayouts: Array.isArray(raw.developerPayouts) ? raw.developerPayouts : [],
    marketplaceSettings: {
      ...INITIAL_MARKETPLACE_SETTINGS,
      ...(raw.marketplaceSettings || {}),
    },
  };
}

function getDeveloperSession(req: express.Request): DeveloperSession | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const token = auth.slice('Bearer '.length).trim();
  return developerSessions.get(token) ?? null;
}

function issueDeveloperSession(dev: DeveloperAccount): DeveloperSession {
  const token = crypto.randomBytes(24).toString('hex');
  const session: DeveloperSession = {
    token,
    developerId: dev.id,
    email: dev.email,
    createdAt: Date.now(),
  };
  developerSessions.set(token, session);
  return session;
}

function appendAudit(ws: StoreThemeWorkspace, action: ThemeAuditLogEntry['action'], actor: string, summary: string) {
  ws.auditLogs.unshift({
    id: `ta-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    projectId: ws.projectId,
    action,
    actor: actor.slice(0, 80),
    summary: summary.slice(0, 240),
    createdAt: new Date().toISOString(),
  });
  if (ws.auditLogs.length > 80) ws.auditLogs.length = 80;
}

function getOrCreateWorkspace(
  db: ThemeMarketplaceDbSlice,
  project: StoreProject,
  persist: () => void
): StoreThemeWorkspace {
  let ws = db.themeWorkspaces[project.id];
  if (!ws) {
    const initialFiles = createDefaultThemeFiles(project);
    const now = new Date().toISOString();
    ws = {
      projectId: project.id,
      planTier: 'business',
      activeThemeName: `${project.analysis.brandName} Custom Theme`,
      draftFiles: structuredClone(initialFiles),
      publishedFiles: structuredClone(initialFiles),
      publishedVersion: 1,
      hasUnpublishedChanges: false,
      versions: [
        {
          id: `ver-${Date.now()}-init`,
          label: 'v1 — الإصدار الأساسي',
          versionNumber: 1,
          kind: 'published',
          author: 'Swift Store System',
          createdAt: now,
          files: structuredClone(initialFiles),
          note: 'Initial isolated theme generated for this store.',
        },
      ],
      auditLogs: [
        {
          id: `ta-${Date.now()}-init`,
          projectId: project.id,
          action: 'publish',
          actor: 'Swift Store System',
          summary: 'Initialized isolated store theme workspace (v1).',
          createdAt: now,
        },
      ],
      installedApps: [],
      updatedAt: now,
    };
    db.themeWorkspaces[project.id] = ws;
    persist();
  }
  return ws;
}

function normalizeFilesMap(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v !== 'string') continue;
    out[normalizeThemePath(k)] = v;
  }
  return out;
}

function publicDeveloper(dev: DeveloperAccount) {
  return {
    id: dev.id,
    name: dev.name,
    email: dev.email,
    studioName: dev.studioName,
    bio: dev.bio,
    status: dev.status,
    verified: dev.verified,
    pendingBalanceEgp: dev.pendingBalanceEgp,
    availableBalanceEgp: dev.availableBalanceEgp,
    totalEarnedEgp: dev.totalEarnedEgp,
    totalSalesCount: dev.totalSalesCount,
    createdAt: dev.createdAt,
  };
}

export function registerThemeMarketplaceRoutes(opts: {
  app: express.Express;
  getDb: () => ThemeMarketplaceDbSlice & { projects: StoreProject[] };
  persist: () => void;
  getAdminSession: (req: express.Request) => { role: 'admin' | 'client'; name: string; email: string } | null;
  hashPassword: (password: string) => { salt: string; hash: string };
  verifyPassword: (password: string, record: { salt: string; hash: string }) => boolean;
}) {
  const { app, getDb, persist, getAdminSession, hashPassword, verifyPassword } = opts;

  const findProject = (id: string) => getDb().projects.find((p) => p.id === id);

  // =================== STORE THEME WORKSPACE ===================
  app.get('/api/projects/:id/theme', (req, res) => {
    const db = getDb();
    const project = findProject(req.params.id);
    if (!project) return res.status(404).json({ error: 'Store project not found.' });
    const ws = getOrCreateWorkspace(db, project, persist);
    const capabilities = getThemePlanCapabilities(ws.planTier);
    return res.json({
      workspace: {
        ...ws,
        // Keep raw file payloads readable for Growth & Business; Starter sees safe summary counts
        draftFiles: capabilities.codeEditorMode === 'none' ? {} : ws.draftFiles,
      },
      fileCount: Object.keys(ws.draftFiles).length,
      capabilities,
      platformCommissionPercent: db.marketplaceSettings.platformCommissionPercent,
    });
  });

  app.patch('/api/projects/:id/theme/plan', (req, res) => {
    const db = getDb();
    const project = findProject(req.params.id);
    if (!project) return res.status(404).json({ error: 'Store project not found.' });
    const nextPlan = String(req.body?.planTier || '').toLowerCase() as SubscriptionPlanTier;
    if (!['starter', 'growth', 'business'].includes(nextPlan)) {
      return res.status(400).json({ error: 'Invalid plan tier.' });
    }
    const ws = getOrCreateWorkspace(db, project, persist);
    ws.planTier = nextPlan;
    ws.updatedAt = new Date().toISOString();
    appendAudit(ws, 'plan_change', String(req.body?.actor || 'Store Owner'), `Plan tier updated to ${nextPlan}`);
    persist();
    return res.json({ workspace: ws, capabilities: getThemePlanCapabilities(ws.planTier) });
  });

  app.put('/api/projects/:id/theme/draft', (req, res) => {
    const db = getDb();
    const project = findProject(req.params.id);
    if (!project) return res.status(404).json({ error: 'Store project not found.' });
    const ws = getOrCreateWorkspace(db, project, persist);
    const caps = getThemePlanCapabilities(ws.planTier);
    if (caps.codeEditorMode !== 'full') {
      return res.status(403).json({
        error: 'Code editing requires Business plan. Growth supports read-only preview.',
      });
    }

    const incoming = normalizeFilesMap(req.body?.files);
    const keys = Object.keys(incoming);
    if (keys.length === 0) {
      return res.status(400).json({ error: 'No theme files provided.' });
    }

    // Validate modified/added files strictly
    const nextFiles = { ...ws.draftFiles };
    for (const [rawPath, content] of Object.entries(incoming)) {
      const check = validateThemePath(rawPath);
      if (!check.ok) {
        appendAudit(ws, 'security_block', String(req.body?.actor || 'Store Editor'), `Blocked invalid path: ${rawPath}`);
        persist();
        return res.status(400).json({ error: check.reason || 'Invalid theme file path.' });
      }
      nextFiles[check.normalized] = content;
    }

    const validation = validateThemeArchiveFiles(nextFiles, true);
    if (!validation.valid) {
      appendAudit(
        ws,
        'security_block',
        String(req.body?.actor || 'Store Editor'),
        `Security scan blocked save: ${validation.errors[0]?.rule || 'validation_error'}`
      );
      persist();
      return res.status(400).json({
        error: validation.errors[0]?.messageAr || 'Security validation failed.',
        validation,
      });
    }

    const actor = String(req.body?.actor || project.analysis.brandName).slice(0, 60);
    ws.draftFiles = nextFiles;
    ws.hasUnpublishedChanges = true;
    ws.updatedAt = new Date().toISOString();
    if (req.body?.saveSnapshot !== false) {
      const nextVerNum = (ws.versions[0]?.versionNumber || ws.publishedVersion) + 1;
      ws.versions.unshift({
        id: `ver-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        label: String(req.body?.label || `مسودة v${nextVerNum}`).slice(0, 60),
        versionNumber: nextVerNum,
        kind: 'draft',
        author: actor,
        createdAt: ws.updatedAt,
        files: structuredClone(ws.draftFiles),
        note: `Updated ${keys.length} file(s)`,
      });
      if (ws.versions.length > 25) ws.versions.length = 25;
    }
    appendAudit(ws, 'save_draft', actor, `Saved draft (${keys.length} file(s): ${keys.slice(0, 3).join(', ')})`);
    persist();
    return res.json({ workspace: ws, validation });
  });

  app.post('/api/projects/:id/theme/publish', (req, res) => {
    const db = getDb();
    const project = findProject(req.params.id);
    if (!project) return res.status(404).json({ error: 'Store project not found.' });
    const ws = getOrCreateWorkspace(db, project, persist);
    const validation = validateThemeArchiveFiles(ws.draftFiles, true);
    if (!validation.valid) {
      return res.status(400).json({ error: 'Fix validation issues before publishing.', validation });
    }
    const actor = String(req.body?.actor || project.analysis.brandName).slice(0, 60);
    const now = new Date().toISOString();
    // Backup currently live version
    ws.versions.unshift({
      id: `ver-${Date.now()}-bak`,
      label: `نسخة احتياطية قبل v${ws.publishedVersion + 1}`,
      versionNumber: ws.publishedVersion,
      kind: 'backup',
      author: actor,
      createdAt: now,
      files: structuredClone(ws.publishedFiles),
    });
    ws.publishedFiles = structuredClone(ws.draftFiles);
    ws.publishedVersion += 1;
    ws.hasUnpublishedChanges = false;
    ws.updatedAt = now;
    ws.versions.unshift({
      id: `ver-${Date.now()}-pub`,
      label: `منشور v${ws.publishedVersion}`,
      versionNumber: ws.publishedVersion,
      kind: 'published',
      author: actor,
      createdAt: now,
      files: structuredClone(ws.publishedFiles),
      note: 'Published to live storefront',
    });
    if (ws.versions.length > 25) ws.versions.length = 25;
    appendAudit(ws, 'publish', actor, `Published theme version v${ws.publishedVersion} live.`);
    persist();
    return res.json({ workspace: ws });
  });

  app.post('/api/projects/:id/theme/duplicate', (req, res) => {
    const db = getDb();
    const project = findProject(req.params.id);
    if (!project) return res.status(404).json({ error: 'Store project not found.' });
    const ws = getOrCreateWorkspace(db, project, persist);
    const actor = String(req.body?.actor || project.analysis.brandName).slice(0, 60);
    const now = new Date().toISOString();
    const label = String(req.body?.label || `نسخة تجريبية من ${ws.activeThemeName}`).slice(0, 70);
    ws.versions.unshift({
      id: `ver-${Date.now()}-dup`,
      label,
      versionNumber: ws.publishedVersion,
      kind: 'draft',
      author: actor,
      createdAt: now,
      files: structuredClone(ws.draftFiles),
      note: 'Duplicated draft copy for safe testing',
    });
    if (ws.versions.length > 25) ws.versions.length = 25;
    appendAudit(ws, 'duplicate', actor, `Duplicated theme as "${label}"`);
    persist();
    return res.json({ workspace: ws });
  });

  app.post('/api/projects/:id/theme/restore', (req, res) => {
    const db = getDb();
    const project = findProject(req.params.id);
    if (!project) return res.status(404).json({ error: 'Store project not found.' });
    const ws = getOrCreateWorkspace(db, project, persist);
    const versionId = String(req.body?.versionId || '');
    const target = ws.versions.find((v) => v.id === versionId);
    if (!target) return res.status(404).json({ error: 'Version snapshot not found.' });
    const actor = String(req.body?.actor || project.analysis.brandName).slice(0, 60);
    const now = new Date().toISOString();
    ws.versions.unshift({
      id: `ver-${Date.now()}-pre-restore`,
      label: `نسخة احتياطية قبل الاسترجاع`,
      versionNumber: ws.publishedVersion,
      kind: 'backup',
      author: actor,
      createdAt: now,
      files: structuredClone(ws.draftFiles),
    });
    ws.draftFiles = structuredClone(target.files);
    ws.hasUnpublishedChanges = true;
    ws.updatedAt = now;
    appendAudit(ws, 'restore', actor, `Restored snapshot "${target.label}" into draft.`);
    persist();
    return res.json({ workspace: ws });
  });

  app.post('/api/projects/:id/theme/upload', (req, res) => {
    const db = getDb();
    const project = findProject(req.params.id);
    if (!project) return res.status(404).json({ error: 'Store project not found.' });
    const ws = getOrCreateWorkspace(db, project, persist);
    if (!getThemePlanCapabilities(ws.planTier).canUploadZip) {
      return res.status(403).json({ error: 'Custom ZIP theme upload requires Business plan.' });
    }
    const themeName = String(req.body?.themeName || 'Uploaded Custom Theme').trim().slice(0, 80);
    const files = normalizeFilesMap(req.body?.files);
    const validation = validateThemeArchiveFiles(files, true);
    if (!validation.valid) {
      appendAudit(ws, 'security_block', String(req.body?.actor || 'Store Owner'), `ZIP upload rejected: ${validation.errors[0]?.rule || 'invalid'}`);
      persist();
      return res.status(400).json({ error: 'Theme ZIP failed security or structure validation.', validation });
    }

    const applyNow = Boolean(req.body?.applyToDraft);
    if (applyNow) {
      const now = new Date().toISOString();
      const actor = String(req.body?.actor || project.analysis.brandName).slice(0, 60);
      ws.versions.unshift({
        id: `ver-${Date.now()}-bak-zip`,
        label: `نسخة احتياطية قبل رفع ${themeName}`,
        versionNumber: ws.publishedVersion,
        kind: 'backup',
        author: actor,
        createdAt: now,
        files: structuredClone(ws.draftFiles),
      });
      ws.draftFiles = structuredClone(files);
      ws.activeThemeName = themeName;
      ws.hasUnpublishedChanges = true;
      ws.updatedAt = now;
      ws.versions.unshift({
        id: `ver-${Date.now()}-zip`,
        label: `ZIP: ${themeName}`,
        versionNumber: ws.publishedVersion + 1,
        kind: 'uploaded',
        author: actor,
        createdAt: now,
        files: structuredClone(files),
        note: `Uploaded ZIP with ${validation.fileCount} files`,
      });
      appendAudit(ws, 'upload_zip', actor, `Validated & loaded ZIP theme "${themeName}" into draft.`);
      persist();
    }

    return res.json({ workspace: ws, validation });
  });

  // =================== PUBLIC MARKETPLACE (THEMES & APPS) ===================
  app.get('/api/marketplace/themes', (req, res) => {
    const db = getDb();
    const category = String(req.query.category || 'all').toLowerCase();
    const q = String(req.query.q || '').trim().toLowerCase();
    const list = db.marketplaceThemes.filter((t) => {
      if (t.status !== 'approved') return false;
      if (category !== 'all' && t.category !== category) return false;
      if (q && !`${t.nameAr} ${t.nameEn} ${t.descriptionAr} ${t.developerName}`.toLowerCase().includes(q)) return false;
      return true;
    });
    return res.json({ themes: list, commissionPercent: db.marketplaceSettings.platformCommissionPercent });
  });

  app.get('/api/marketplace/apps', (req, res) => {
    const db = getDb();
    const q = String(req.query.q || '').trim().toLowerCase();
    const list = db.marketplaceApps.filter((a) => {
      if (a.status !== 'approved') return false;
      if (q && !`${a.nameAr} ${a.nameEn} ${a.summaryAr} ${a.developerName}`.toLowerCase().includes(q)) return false;
      return true;
    });
    return res.json({ apps: list });
  });

  app.post('/api/marketplace/themes/:themeId/install', (req, res) => {
    const db = getDb();
    const theme = db.marketplaceThemes.find((t) => t.id === req.params.themeId && t.status === 'approved');
    if (!theme) return res.status(404).json({ error: 'Approved theme not found.' });
    const project = findProject(String(req.body?.projectId || ''));
    if (!project) return res.status(404).json({ error: 'Store project not found.' });

    const ws = getOrCreateWorkspace(db, project, persist);
    const now = new Date().toISOString();
    const actor = String(req.body?.actor || project.analysis.brandName).slice(0, 60);

    // Backup previous theme before replacing draft
    ws.versions.unshift({
      id: `ver-${Date.now()}-bak-mkt`,
      label: `نسخة احتياطية قبل تثبيت ${theme.nameEn}`,
      versionNumber: ws.publishedVersion,
      kind: 'backup',
      author: actor,
      createdAt: now,
      files: structuredClone(ws.draftFiles),
    });

    ws.draftFiles = structuredClone(theme.files);
    ws.activeThemeName = theme.nameAr;
    ws.activeThemeSourceId = theme.id;
    ws.hasUnpublishedChanges = true;
    ws.updatedAt = now;
    ws.versions.unshift({
      id: `ver-${Date.now()}-mkt`,
      label: `${theme.nameEn} v${theme.version}`,
      versionNumber: ws.publishedVersion + 1,
      kind: 'marketplace',
      author: theme.developerName,
      createdAt: now,
      files: structuredClone(theme.files),
      note: 'Installed from Swift Theme Marketplace (ready in draft for preview before publishing).',
    });
    theme.downloadsCount += 1;

    let sale: MarketplaceSale | null = null;
    if (theme.priceEgp > 0) {
      const split = calculateRevenueSplit(theme.priceEgp, db.marketplaceSettings.platformCommissionPercent);
      sale = {
        id: `sale-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        itemKind: 'theme',
        itemId: theme.id,
        itemName: theme.nameAr,
        developerId: theme.developerId,
        developerName: theme.developerName,
        projectId: project.id,
        storeName: project.analysis.brandName,
        ...split,
        status: 'completed',
        createdAt: now,
      };
      db.marketplaceSales.unshift(sale);
      const dev = db.developers.find((d) => d.id === theme.developerId);
      if (dev) {
        dev.pendingBalanceEgp = Math.round((dev.pendingBalanceEgp + split.developerShareEgp) * 100) / 100;
        dev.totalEarnedEgp = Math.round((dev.totalEarnedEgp + split.developerShareEgp) * 100) / 100;
        dev.totalSalesCount += 1;
      }
    }

    appendAudit(ws, 'install_theme', actor, `Installed marketplace theme "${theme.nameEn}" into draft (backup created).`);
    persist();
    return res.json({ workspace: ws, sale, theme });
  });

  app.post('/api/marketplace/apps/:appId/install', (req, res) => {
    const db = getDb();
    const mktApp = db.marketplaceApps.find((a) => a.id === req.params.appId && a.status === 'approved');
    if (!mktApp) return res.status(404).json({ error: 'Approved app not found.' });
    const project = findProject(String(req.body?.projectId || ''));
    if (!project) return res.status(404).json({ error: 'Store project not found.' });
    const ws = getOrCreateWorkspace(db, project, persist);
    const now = new Date().toISOString();

    const existing = ws.installedApps.find((a) => a.appId === mktApp.id);
    const config = req.body?.config && typeof req.body.config === 'object' ? req.body.config : {};
    if (existing) {
      existing.enabled = true;
      existing.config = { ...existing.config, ...config };
      existing.version = mktApp.version;
    } else {
      ws.installedApps.push({
        appId: mktApp.id,
        name: mktApp.nameAr,
        version: mktApp.version,
        permissions: mktApp.permissions,
        enabled: true,
        config,
        installedAt: now,
      });
      mktApp.installsCount += 1;

      if (mktApp.priceEgp > 0) {
        const split = calculateRevenueSplit(mktApp.priceEgp, db.marketplaceSettings.platformCommissionPercent);
        db.marketplaceSales.unshift({
          id: `sale-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          itemKind: 'app',
          itemId: mktApp.id,
          itemName: mktApp.nameAr,
          developerId: mktApp.developerId,
          developerName: mktApp.developerName,
          projectId: project.id,
          storeName: project.analysis.brandName,
          ...split,
          status: 'completed',
          createdAt: now,
        });
        const dev = db.developers.find((d) => d.id === mktApp.developerId);
        if (dev) {
          dev.pendingBalanceEgp = Math.round((dev.pendingBalanceEgp + split.developerShareEgp) * 100) / 100;
          dev.totalEarnedEgp = Math.round((dev.totalEarnedEgp + split.developerShareEgp) * 100) / 100;
          dev.totalSalesCount += 1;
        }
      }
    }

    appendAudit(ws, 'install_app', String(req.body?.actor || project.analysis.brandName), `Installed app "${mktApp.nameEn}" with permissions: ${mktApp.permissions.join(', ')}`);
    persist();
    return res.json({ workspace: ws });
  });

  app.delete('/api/marketplace/apps/:appId/install', (req, res) => {
    const db = getDb();
    const project = findProject(String(req.query.projectId || req.body?.projectId || ''));
    if (!project) return res.status(404).json({ error: 'Store project not found.' });
    const ws = getOrCreateWorkspace(db, project, persist);
    ws.installedApps = ws.installedApps.filter((a) => a.appId !== req.params.appId);
    appendAudit(ws, 'remove_app', project.analysis.brandName, `Removed app ${req.params.appId}`);
    persist();
    return res.json({ workspace: ws });
  });

  // =================== SWIFT DEVELOPER HUB (INDEPENDENT AUTH) ===================
  app.post('/api/developer/register', (req, res) => {
    const db = getDb();
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const studioName = String(req.body?.studioName || name).trim();
    const bio = String(req.body?.bio || '').trim().slice(0, 280);

    if (name.length < 2 || !email.includes('@') || password.length < 6) {
      return res.status(400).json({ error: 'Enter valid name, email, and password (6+ chars).' });
    }
    if (db.developers.some((d) => d.email.toLowerCase() === email)) {
      return res.status(409).json({ error: 'A developer account with this email already exists.' });
    }
    const dev: DeveloperAccount = {
      id: `dev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: name.slice(0, 60),
      email,
      studioName: studioName.slice(0, 60) || name.slice(0, 60),
      bio,
      status: 'active',
      verified: false,
      pendingBalanceEgp: 0,
      availableBalanceEgp: 0,
      totalEarnedEgp: 0,
      totalSalesCount: 0,
      createdAt: new Date().toISOString(),
    };
    db.developers.push(dev);
    db.developerPasswords[dev.id] = hashPassword(password);
    persist();
    const session = issueDeveloperSession(dev);
    return res.status(201).json({ token: session.token, developer: publicDeveloper(dev) });
  });

  app.post('/api/developer/login', (req, res) => {
    const db = getDb();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const dev = db.developers.find((d) => d.email.toLowerCase() === email);
    const pw = dev ? db.developerPasswords[dev.id] : null;
    if (!dev || !pw || !verifyPassword(password, pw)) {
      return res.status(401).json({ error: 'Invalid developer email or password.' });
    }
    if (dev.status === 'suspended') {
      return res.status(403).json({ error: 'Developer account is suspended.' });
    }
    const session = issueDeveloperSession(dev);
    return res.json({ token: session.token, developer: publicDeveloper(dev) });
  });

  app.post('/api/developer/logout', (req, res) => {
    const auth = req.headers.authorization;
    if (auth?.startsWith('Bearer ')) developerSessions.delete(auth.slice(7).trim());
    return res.json({ ok: true });
  });

  app.get('/api/developer/me', (req, res) => {
    const session = getDeveloperSession(req);
    if (!session) return res.status(401).json({ error: 'Developer sign-in required.' });
    const db = getDb();
    const dev = db.developers.find((d) => d.id === session.developerId);
    if (!dev) return res.status(404).json({ error: 'Developer account not found.' });
    return res.json({
      developer: publicDeveloper(dev),
      themes: db.marketplaceThemes.filter((t) => t.developerId === dev.id),
      apps: db.marketplaceApps.filter((a) => a.developerId === dev.id),
      sales: db.marketplaceSales.filter((s) => s.developerId === dev.id),
      payouts: db.developerPayouts.filter((p) => p.developerId === dev.id),
      commissionPercent: db.marketplaceSettings.platformCommissionPercent,
    });
  });

  app.post('/api/developer/themes', (req, res) => {
    const session = getDeveloperSession(req);
    if (!session) return res.status(401).json({ error: 'Developer sign-in required.' });
    const db = getDb();
    const dev = db.developers.find((d) => d.id === session.developerId);
    if (!dev || dev.status !== 'active') return res.status(403).json({ error: 'Developer account inactive.' });

    const nameAr = String(req.body?.nameAr || req.body?.nameEn || '').trim().slice(0, 80);
    const nameEn = String(req.body?.nameEn || nameAr).trim().slice(0, 80);
    const category = VALID_CATEGORIES.has(req.body?.category) ? (req.body.category as MarketplaceCategory) : 'general_business';
    const priceEgp = Math.max(0, Math.min(20000, Number(req.body?.priceEgp) || 0));
    const descriptionAr = String(req.body?.descriptionAr || '').trim().slice(0, 400);
    const filesInput = normalizeFilesMap(req.body?.files);
    const files = Object.keys(filesInput).length > 0 ? filesInput : createDefaultThemeFiles(undefined, { primary: '#0B1120', secondary: '#2563EB' });

    const validation = validateThemeArchiveFiles(files, true);
    if (!validation.valid) {
      return res.status(400).json({ error: 'Theme package failed security check.', validation });
    }
    const now = new Date().toISOString();
    const status: ReviewStatus = req.body?.submitForReview ? 'pending_review' : 'draft';
    const theme: MarketplaceTheme = {
      id: `theme-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      slug: nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `theme-${Date.now()}`,
      nameAr: nameAr || 'ثيم جديد',
      nameEn: nameEn || 'New Theme',
      category,
      developerId: dev.id,
      developerName: dev.studioName,
      descriptionAr: descriptionAr || 'ثيم مخصص مبني لمنظومة Swift Store AI.',
      descriptionEn: descriptionAr || 'Custom theme built for Swift Store AI.',
      featuresAr: Array.isArray(req.body?.features) ? req.body.features.slice(0, 6).map(String) : ['متجاوب مع جميع الشاشات', 'دعم العربية RTL', 'جاهز لمحرر الأكواد'],
      featuresEn: ['Responsive design', 'RTL ready', 'Theme editor compatible'],
      priceEgp,
      rating: 5,
      reviewsCount: 0,
      downloadsCount: 0,
      previewImage: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=900&q=80',
      demoSlug: 'noura-botanicals',
      version: String(req.body?.version || '1.0.0').slice(0, 20),
      changelog: [{ version: '1.0.0', date: now.slice(0, 10), noteAr: 'الإصدار الأولي.', noteEn: 'Initial release.' }],
      status,
      files,
      createdAt: now,
      updatedAt: now,
    };
    db.marketplaceThemes.unshift(theme);
    persist();
    return res.status(201).json({ theme, validation });
  });

  app.post('/api/developer/apps', (req, res) => {
    const session = getDeveloperSession(req);
    if (!session) return res.status(401).json({ error: 'Developer sign-in required.' });
    const db = getDb();
    const dev = db.developers.find((d) => d.id === session.developerId);
    if (!dev || dev.status !== 'active') return res.status(403).json({ error: 'Developer account inactive.' });

    const nameAr = String(req.body?.nameAr || req.body?.nameEn || '').trim().slice(0, 80);
    const nameEn = String(req.body?.nameEn || nameAr).trim().slice(0, 80);
    const summaryAr = String(req.body?.summaryAr || '').trim().slice(0, 240);
    const priceEgp = Math.max(0, Math.min(10000, Number(req.body?.priceEgp) || 0));
    const permissions = Array.isArray(req.body?.permissions)
      ? req.body.permissions.slice(0, 6).map((p: unknown) => String(p).replace(/[^a-z0-9:_]/gi, ''))
      : ['products:read'];
    const now = new Date().toISOString();

    const mktApp: MarketplaceApp = {
      id: `app-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      slug: nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `app-${Date.now()}`,
      nameAr: nameAr || 'تطبيق جديد',
      nameEn: nameEn || 'New App',
      developerId: dev.id,
      developerName: dev.studioName,
      summaryAr: summaryAr || 'إضافة جديدة لمتاجر Swift Store.',
      summaryEn: summaryAr || 'New extension for Swift Store.',
      descriptionAr: summaryAr || 'إضافة مخصصة تم إرسالها للمراجعة عبر مركز المطورين.',
      descriptionEn: summaryAr || 'Custom app submitted via Swift Developer Hub.',
      featuresAr: ['صلاحيات محددة وآمنة', 'تفعيل وإلغاء فوري'],
      featuresEn: ['Scoped permissions', 'Instant toggle'],
      priceEgp,
      billingCycle: priceEgp === 0 ? 'free' : req.body?.billingCycle === 'monthly' ? 'monthly' : 'one_time',
      permissions,
      rating: 5,
      reviewsCount: 0,
      installsCount: 0,
      version: '1.0.0',
      categoryLabelAr: 'إضافة مطور',
      categoryLabelEn: 'Developer App',
      status: req.body?.submitForReview ? 'pending_review' : 'draft',
      configFields: [],
      createdAt: now,
      updatedAt: now,
    };
    db.marketplaceApps.unshift(mktApp);
    persist();
    return res.status(201).json({ app: mktApp });
  });

  app.post('/api/developer/payouts', (req, res) => {
    const session = getDeveloperSession(req);
    if (!session) return res.status(401).json({ error: 'Developer sign-in required.' });
    const db = getDb();
    const dev = db.developers.find((d) => d.id === session.developerId);
    if (!dev) return res.status(404).json({ error: 'Developer account not found.' });

    const amount = Math.round((Number(req.body?.amountEgp) || 0) * 100) / 100;
    const method = ['instapay', 'vodafone_cash', 'bank_transfer'].includes(req.body?.method)
      ? req.body.method
      : 'instapay';
    const accountRef = String(req.body?.accountRef || '').trim().slice(0, 120);

    if (amount <= 0 || !accountRef) {
      return res.status(400).json({ error: 'Provide a valid payout amount and account reference.' });
    }
    if (amount > dev.availableBalanceEgp) {
      return res.status(400).json({ error: 'Requested amount exceeds available balance.' });
    }

    dev.availableBalanceEgp = Math.round((dev.availableBalanceEgp - amount) * 100) / 100;
    const payout: DeveloperPayoutRequest = {
      id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      developerId: dev.id,
      developerName: dev.studioName,
      amountEgp: amount,
      method,
      accountRef,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    db.developerPayouts.unshift(payout);
    persist();
    return res.status(201).json({ payout, developer: publicDeveloper(dev) });
  });

  // =================== ADMIN MARKETPLACE CONTROL PANEL ===================
  app.get('/api/admin/marketplace', (req, res) => {
    const session = getAdminSession(req);
    if (!session || session.role !== 'admin') return res.status(401).json({ error: 'Admin access required.' });
    const db = getDb();
    const auditLogs = Object.values(db.themeWorkspaces)
      .flatMap((w) => w.auditLogs)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 40);
    return res.json({
      themes: db.marketplaceThemes,
      apps: db.marketplaceApps,
      developers: db.developers.map(publicDeveloper),
      sales: db.marketplaceSales,
      payouts: db.developerPayouts,
      settings: db.marketplaceSettings,
      auditLogs,
    });
  });

  app.patch('/api/admin/marketplace/settings', (req, res) => {
    const session = getAdminSession(req);
    if (!session || session.role !== 'admin') return res.status(401).json({ error: 'Admin access required.' });
    const db = getDb();
    const pct = Number(req.body?.platformCommissionPercent);
    if (Number.isFinite(pct)) {
      db.marketplaceSettings.platformCommissionPercent = Math.min(50, Math.max(5, Math.round(pct)));
    }
    if (Number.isFinite(Number(req.body?.payoutHoldDays))) {
      db.marketplaceSettings.payoutHoldDays = Math.min(60, Math.max(0, Math.round(Number(req.body.payoutHoldDays))));
    }
    persist();
    return res.json({ settings: db.marketplaceSettings });
  });

  app.patch('/api/admin/marketplace/items/:kind/:id', (req, res) => {
    const session = getAdminSession(req);
    if (!session || session.role !== 'admin') return res.status(401).json({ error: 'Admin access required.' });
    const db = getDb();
    const { kind, id } = req.params;
    const status = String(req.body?.status || '') as ReviewStatus;
    if (!['approved', 'rejected', 'disabled', 'pending_review'].includes(status)) {
      return res.status(400).json({ error: 'Invalid review status.' });
    }
    const list = kind === 'theme' ? db.marketplaceThemes : db.marketplaceApps;
    const item = list.find((i) => i.id === id);
    if (!item) return res.status(404).json({ error: 'Item not found.' });
    item.status = status;
    item.updatedAt = new Date().toISOString();
    if (status === 'rejected' && typeof req.body?.reason === 'string') {
      item.rejectionReason = req.body.reason.trim().slice(0, 200);
    }
    if (Number.isFinite(Number(req.body?.priceEgp)) && Number(req.body.priceEgp) >= 0) {
      item.priceEgp = Math.round(Number(req.body.priceEgp));
    }
    persist();
    return res.json({ item });
  });

  app.patch('/api/admin/marketplace/payouts/:id', (req, res) => {
    const session = getAdminSession(req);
    if (!session || session.role !== 'admin') return res.status(401).json({ error: 'Admin access required.' });
    const db = getDb();
    const payout = db.developerPayouts.find((p) => p.id === req.params.id);
    if (!payout) return res.status(404).json({ error: 'Payout request not found.' });
    const status = String(req.body?.status || '');
    if (!['approved', 'paid', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid payout status.' });
    }
    if (payout.status !== 'rejected' && status === 'rejected') {
      const dev = db.developers.find((d) => d.id === payout.developerId);
      if (dev) {
        dev.availableBalanceEgp = Math.round((dev.availableBalanceEgp + payout.amountEgp) * 100) / 100;
      }
    }
    payout.status = status as DeveloperPayoutRequest['status'];
    payout.processedAt = new Date().toISOString();
    if (typeof req.body?.note === 'string') payout.note = req.body.note.slice(0, 160);
    persist();
    return res.json({ payout });
  });

  app.patch('/api/admin/marketplace/sales/:id/refund', (req, res) => {
    const session = getAdminSession(req);
    if (!session || session.role !== 'admin') return res.status(401).json({ error: 'Admin access required.' });
    const db = getDb();
    const sale = db.marketplaceSales.find((s) => s.id === req.params.id);
    if (!sale) return res.status(404).json({ error: 'Sale not found.' });
    if (sale.status === 'refunded') return res.json({ sale });
    sale.status = req.body?.disputed ? 'disputed' : 'refunded';
    sale.disputeNote = String(req.body?.note || '').slice(0, 200);
    if (sale.status === 'refunded') {
      const dev = db.developers.find((d) => d.id === sale.developerId);
      if (dev) {
        const updated = applyRefundToDeveloperBalances(dev, sale.developerShareEgp);
        dev.pendingBalanceEgp = updated.pendingBalanceEgp;
        dev.availableBalanceEgp = updated.availableBalanceEgp;
        dev.totalEarnedEgp = updated.totalEarnedEgp;
        dev.totalSalesCount = updated.totalSalesCount;
      }
    }
    persist();
    return res.json({ sale });
  });
}
