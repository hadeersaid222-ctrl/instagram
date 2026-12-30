import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWhatsAppHref,
  computeAgencyKpis,
  computePilotMetrics,
  detectSiteTypeFromProfile,
  extractContactDetailsFromText,
  formatCurrencyPrice,
  isPreviewAccessible,
  isValidEmail,
  recommendTemplateForCategory,
  resolveProjectSiteType,
  sanitizeExternalHref,
  slugifyBrandName,
  validateSocialProfileUrl,
} from './storeLogic';
import type { Lead, StoreProject } from '../types/store';

test('validateSocialProfileUrl accepts valid Instagram, Facebook, TikTok, and Linktree URLs', () => {
  const ig = validateSocialProfileUrl('https://www.instagram.com/swiftmynd', 'instagram');
  assert.equal(ig.valid, true);
  assert.equal(ig.handle, 'swiftmynd');
  assert.equal(ig.normalizedUrl, 'https://www.instagram.com/swiftmynd');

  const fb = validateSocialProfileUrl('https://www.facebook.com/yourbrand', 'facebook');
  assert.equal(fb.valid, true);
  assert.equal(fb.handle, 'yourbrand');
  assert.equal(fb.normalizedUrl, 'https://www.facebook.com/yourbrand');

  const fbShort = validateSocialProfileUrl('fb.com/yourbrand.eg', 'facebook');
  assert.equal(fbShort.valid, true);
  assert.equal(fbShort.handle, 'yourbrand.eg');
  assert.equal(fbShort.normalizedUrl, 'https://www.facebook.com/yourbrand.eg');

  const fbMobile = validateSocialProfileUrl('https://m.facebook.com/profile.php?id=1000123456789', 'facebook');
  assert.equal(fbMobile.valid, true);
  assert.equal(fbMobile.normalizedUrl, 'https://www.facebook.com/profile.php?id=1000123456789');

  const fbHandle = validateSocialProfileUrl('@yourbrand', 'facebook');
  assert.equal(fbHandle.valid, true);
  assert.equal(fbHandle.normalizedUrl, 'https://www.facebook.com/yourbrand');

  const tt = validateSocialProfileUrl('@ateliermarwan', 'tiktok');
  assert.equal(tt.valid, true);
  assert.equal(tt.handle, 'ateliermarwan');
  assert.equal(tt.normalizedUrl, 'https://www.tiktok.com/@ateliermarwan');

  const lt = validateSocialProfileUrl('linktr.ee/kayanhome', 'linktree');
  assert.equal(lt.valid, true);
  assert.equal(lt.handle, 'kayanhome');

  const mobileIg = validateSocialProfileUrl('https://m.instagram.com/swiftmynd/?igsh=xyz', 'instagram');
  assert.equal(mobileIg.valid, true);
  assert.equal(mobileIg.handle, 'swiftmynd');
});

test('validateSocialProfileUrl rejects wrong platform hosts, post links, and javascript schemes', () => {
  const wrongHost = validateSocialProfileUrl('https://example.com/brand', 'instagram');
  assert.equal(wrongHost.valid, false);

  const singlePost = validateSocialProfileUrl('https://www.instagram.com/p/C12345', 'instagram');
  assert.equal(singlePost.valid, false);

  const fbWatch = validateSocialProfileUrl('https://www.facebook.com/watch/?v=12345', 'facebook');
  assert.equal(fbWatch.valid, false);
  assert.match(fbWatch.error || '', /facebook\.com\/yourbrand/);

  const fbPost = validateSocialProfileUrl('https://www.facebook.com/posts/12345', 'facebook');
  assert.equal(fbPost.valid, false);

  const fbBadProfilePhp = validateSocialProfileUrl('https://www.facebook.com/profile.php', 'facebook');
  assert.equal(fbBadProfilePhp.valid, false);

  const reelLink = validateSocialProfileUrl('instagram.com/reels/DhIwC96RpQN/', 'instagram');
  assert.equal(reelLink.valid, false);
  assert.match(reelLink.error || '', /instagram\.com\/yourbrand/);

  const unsafe = validateSocialProfileUrl('javascript:alert(1)', 'instagram');
  assert.equal(unsafe.valid, false);
});

test('slugifyBrandName creates clean URL-safe slugs', () => {
  assert.equal(slugifyBrandName('Noura Botanicals Studio!'), 'noura-botanicals-studio');
  assert.equal(slugifyBrandName('  Sable & Steel  '), 'sable-steel');
  assert.equal(slugifyBrandName(''), 'my-brand-store');
});

test('recommendTemplateForCategory maps niches accurately', () => {
  assert.equal(recommendTemplateForCategory('Luxury Skincare & Cosmetics'), 'beauty');
  assert.equal(recommendTemplateForCategory('Contemporary Womenswear Fashion'), 'fashion');
  assert.equal(recommendTemplateForCategory('Leather Bags & Watches'), 'accessories');
  assert.equal(recommendTemplateForCategory('Handmade Ceramic Home Decor'), 'home');
  assert.equal(recommendTemplateForCategory('Specialty Footwear Retail'), 'retail');
});

test('formatCurrencyPrice preserves null as Price on request', () => {
  assert.equal(formatCurrencyPrice(null, 'USD'), 'Price on request');
  assert.equal(formatCurrencyPrice(48, 'USD'), '$48');
  assert.equal(formatCurrencyPrice(1250.5, 'EGP'), 'EGP 1,250.50');
});

test('isPreviewAccessible respects enabled flag and expiry date', () => {
  const now = new Date('2026-12-28T12:00:00Z');
  assert.equal(
    isPreviewAccessible({ slug: 'a', enabled: true, expiresAt: '2027-01-10T00:00:00Z', viewsCount: 0 }, now).accessible,
    true
  );
  assert.deepEqual(
    isPreviewAccessible({ slug: 'a', enabled: false, expiresAt: null, viewsCount: 0 }, now),
    { accessible: false, reason: 'disabled' }
  );
  assert.deepEqual(
    isPreviewAccessible({ slug: 'a', enabled: true, expiresAt: '2026-12-01T00:00:00Z', viewsCount: 0 }, now),
    { accessible: false, reason: 'expired' }
  );
});

test('computeAgencyKpis calculates totals and conversion accurately', () => {
  const projects = [
    { status: 'generated', preview: { slug: 'a', enabled: true, expiresAt: null, viewsCount: 40 } },
    { status: 'published', preview: { slug: 'b', enabled: true, expiresAt: null, viewsCount: 60 } },
    { status: 'draft', preview: { slug: 'c', enabled: false, expiresAt: null, viewsCount: 5 } },
  ] as StoreProject[];

  const leads = [
    { status: 'new' },
    { status: 'interested' },
    { status: 'won' },
    { status: 'won' },
  ] as Lead[];

  const kpis = computeAgencyKpis(projects, leads);
  assert.equal(kpis.totalBrands, 3);
  assert.equal(kpis.generatedWebsites, 2);
  assert.equal(kpis.publishedWebsites, 1);
  assert.equal(kpis.draftWebsites, 1);
  assert.equal(kpis.pendingPreviews, 1);
  assert.equal(kpis.interestedLeads, 1);
  assert.equal(kpis.convertedClients, 2);
  assert.equal(kpis.previewViews, 105);
  assert.equal(kpis.conversionRate, 50);
});

test('computePilotMetrics tracks only real non-sample brands and linked leads', () => {
  const projects = [
    { id: 'sample-1', isSampleShowcase: true },
    { id: 'real-1', isSampleShowcase: false },
    { id: 'real-2', isSampleShowcase: false },
    { id: 'real-3' },
  ] as StoreProject[];

  const leads = [
    { projectId: 'sample-1', status: 'won' },
    { projectId: 'real-1', status: 'interested' },
    { projectId: 'real-2', status: 'won' },
    { status: 'new' },
  ] as Lead[];

  const pilot = computePilotMetrics(projects, leads, 10);
  assert.equal(pilot.realBrandsTested, 3);
  assert.equal(pilot.sampleBrandsCount, 1);
  assert.equal(pilot.targetBrands, 10);
  assert.equal(pilot.progressPct, 30);
  assert.equal(pilot.pilotLeadsCount, 2);
  assert.equal(pilot.pilotWonCount, 1);
  assert.equal(pilot.pilotConversionPct, 50);
});

test('email and external href guards block unsafe inputs', () => {
  assert.equal(isValidEmail('founder@brand.com'), true);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(sanitizeExternalHref('javascript:alert(1)'), null);
  assert.equal(sanitizeExternalHref('https://www.instagram.com/swiftmynd'), 'https://www.instagram.com/swiftmynd');
  assert.equal(
    buildWhatsAppHref('+20 100 555 0192', 'Hello'),
    'https://wa.me/201005550192?text=Hello'
  );
});

test('detectSiteTypeFromProfile classifies agencies, clinics, and coaching as business_website', () => {
  const arAgency = detectSiteTypeFromProfile({
    brandName: 'سويفت مايند',
    description: 'شركة تصميم مواقع وتسويق رقمي وحلول برمجية',
  });
  assert.equal(arAgency.siteType, 'business_website');

  const enAgency = detectSiteTypeFromProfile({
    brandName: 'Apex Digital',
    description: 'B2B web design agency & SEO services. Book a consultation.',
  });
  assert.equal(enAgency.siteType, 'business_website');

  const clinic = detectSiteTypeFromProfile({
    brandName: 'Nile Dental',
    description: 'عيادة أسنان متخصصة وتجميل الأسنان في القاهرة',
  });
  assert.equal(clinic.siteType, 'business_website');

  const coach = detectSiteTypeFromProfile({
    brandName: 'Sales Mentor',
    description: 'Sales coaching, corporate training & online courses.',
  });
  assert.equal(coach.siteType, 'business_website');
});

test('detectSiteTypeFromProfile classifies product brands as ecommerce', () => {
  const skincare = detectSiteTypeFromProfile({
    brandName: 'Glossier',
    description: 'Skincare, beauty & makeup essentials. Shop now · worldwide shipping.',
    captions: ['New lip balm available now, order via link in bio'],
  });
  assert.equal(skincare.siteType, 'ecommerce');

  const arFashion = detectSiteTypeFromProfile({
    brandName: 'Linen House',
    description: 'ملابس كتان وعبايات صيفي · السعر 850 جنيه · الدفع عند الاستلام',
  });
  assert.equal(arFashion.siteType, 'ecommerce');

  assert.equal(
    resolveProjectSiteType({
      siteType: 'business_website',
      analysis: {
        brandName: 'Test Co',
        businessCategory: 'Digital Agency',
        description: 'Agency website',
      },
    } as StoreProject),
    'business_website'
  );
});

test('detectSiteTypeFromProfile leaves detectedCategory empty when profile has zero signals', () => {
  const empty = detectSiteTypeFromProfile({
    brandName: 'swiftmynd',
    description: '',
    handle: 'swiftmynd',
  });
  assert.equal(empty.detectedCategory, '');
});

test('extractContactDetailsFromText pulls email, Egyptian phone/WhatsApp, website, and city from bio', () => {
  const bio = `
    شركة سويفت مايند - تصميم مواقع وتسويق رقمي في القاهرة
    للتواصل واتساب: 01012345678
    Email: hello@swiftmynd.com
    https://swiftmynd.com
  `;
  const extracted = extractContactDetailsFromText(bio);
  assert.equal(extracted.email, 'hello@swiftmynd.com');
  assert.equal(extracted.whatsapp, '+201012345678');
  assert.equal(extracted.website, 'https://swiftmynd.com/');
  assert.equal(extracted.location, 'القاهرة');

  const waLinkBio = 'Order now via https://wa.me/201155566677 · info@brand.eg · Dubai';
  const ext2 = extractContactDetailsFromText(waLinkBio);
  assert.equal(ext2.whatsapp, '+201155566677');
  assert.equal(ext2.email, 'info@brand.eg');
  assert.equal(ext2.location, 'Dubai');
});


