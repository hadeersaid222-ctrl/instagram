import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  applyRefundToDeveloperBalances,
  buildThemeFileTree,
  calculateRevenueSplit,
  createDefaultThemeFiles,
  getThemePlanCapabilities,
  INITIAL_MARKETPLACE_APPS,
  INITIAL_MARKETPLACE_THEMES,
  renderThemePreviewHtml,
  scanCodeForSecurityIssues,
  validateThemeArchiveFiles,
  validateThemePath,
} from './themeSystem.ts';

describe('themeSystem utilities', () => {
  it('enforces Starter / Growth / Business subscription capability matrix', () => {
    const starter = getThemePlanCapabilities('starter');
    assert.equal(starter.codeEditorMode, 'none');
    assert.equal(starter.sectionCustomization, 'limited');
    assert.equal(starter.canUploadZip, false);

    const growth = getThemePlanCapabilities('growth');
    assert.equal(growth.codeEditorMode, 'readonly');
    assert.equal(growth.sectionCustomization, 'full');
    assert.equal(growth.canUploadZip, false);

    const business = getThemePlanCapabilities('business');
    assert.equal(business.codeEditorMode, 'full');
    assert.equal(business.canUploadZip, true);
    assert.equal(business.developerHubAccess, 'independent');
  });

  it('blocks path traversal, absolute paths, and disallowed extensions', () => {
    assert.equal(validateThemePath('../secret.js').ok, false);
    assert.equal(validateThemePath('/etc/passwd').ok, false);
    assert.equal(validateThemePath('sections/bad.exe').ok, false);
    assert.equal(validateThemePath('unknown/header.html').ok, false);
    assert.equal(validateThemePath('sections/header.html').ok, true);
    assert.equal(validateThemePath('assets/theme.css').ok, true);
  });

  it('detects dangerous JavaScript, storage access, sandbox escapes, and API keys', () => {
    const bad = scanCodeForSecurityIssues(
      'assets/theme.js',
      `const x = localStorage.getItem('token'); eval('1+1'); fetch('/api/admin/state'); window.parent.location='/';`
    );
    const rules = new Set(bad.map((i) => i.rule));
    assert.equal(rules.has('no_storage_or_cookie'), true);
    assert.equal(rules.has('no_eval'), true);
    assert.equal(rules.has('no_admin_api'), true);
    assert.equal(rules.has('no_parent_escape'), true);
  });

  it('validates complete default theme archive with zero errors and all 7 folders', () => {
    const files = createDefaultThemeFiles();
    const res = validateThemeArchiveFiles(files, true);
    assert.equal(res.valid, true);
    assert.equal(res.missingRequiredFiles.length, 0);

    const tree = buildThemeFileTree(files);
    const folders = new Set(tree.map((f) => f.folder));
    for (const f of ['layout', 'templates', 'sections', 'snippets', 'assets', 'config', 'locales']) {
      assert.equal(folders.has(f as any), true);
    }
  });

  it('rejects incomplete ZIP archives missing required core files', () => {
    const res = validateThemeArchiveFiles({ 'sections/header.html': '<header>Hi</header>' }, true);
    assert.equal(res.valid, false);
    assert.equal(res.missingRequiredFiles.length, 4);
  });

  it('calculates configurable 80/20 marketplace revenue split and refund reversal', () => {
    const split = calculateRevenueSplit(500, 20);
    assert.equal(split.platformFeeEgp, 100);
    assert.equal(split.developerShareEgp, 400);

    const refunded = applyRefundToDeveloperBalances(
      { pendingBalanceEgp: 300, availableBalanceEgp: 500, totalEarnedEgp: 800, totalSalesCount: 2 },
      400
    );
    assert.equal(refunded.pendingBalanceEgp, 0);
    assert.equal(refunded.availableBalanceEgp, 400);
    assert.equal(refunded.totalEarnedEgp, 400);
    assert.equal(refunded.totalSalesCount, 1);
  });

  it('escapes untrusted store data inside sandboxed theme preview HTML', () => {
    const files = createDefaultThemeFiles();
    const html = renderThemePreviewHtml(files, 'home', {
      analysis: {
        brandName: '<script>alert(1)</script>Brand',
        colors: { primary: '#0B1120', secondary: '#2563EB', accent: '#4F46E5', surface: '#F6F7FB', text: '#0B1120' },
        productCategories: ['Fashion'],
      } as any,
      pages: { announcementText: 'Test', heroHeadline: 'Hi', heroSubheadline: 'Sub' } as any,
      products: [],
      currency: 'EGP',
    });
    assert.equal(html.includes('<script>alert(1)</script>'), false);
    assert.equal(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'), true);
  });

  it('seeds all 7 theme categories and 9 requested apps', () => {
    const cats = new Set(INITIAL_MARKETPLACE_THEMES.map((t) => t.category));
    assert.equal(cats.size, 7);
    assert.equal(INITIAL_MARKETPLACE_APPS.length, 9);
  });
});
