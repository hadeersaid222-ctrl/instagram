import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFullSeoMetaHtml,
  buildRobotsTxt,
  buildSitemapXml,
  buildStoreStructuredDataJsonLd,
  computeSeoAudit,
  extractGoogleVerificationToken,
  sanitizeWebsiteSeo,
  suggestProductSeo,
} from './seoToolkit';
import type { StoreProject } from '../types/store';

function makeFixture(): StoreProject {
  return {
    id: 'p1',
    ownerId: 'u1',
    ownerName: 'Owner',
    ownerEmail: 'owner@test.com',
    platform: 'instagram',
    socialUrl: 'https://instagram.com/noura',
    metaConnected: false,
    country: 'Egypt',
    language: 'ar',
    currency: 'EGP',
    templateId: 'beauty',
    status: 'published',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-12-30T00:00:00.000Z',
    assignedSalesRep: '',
    assignedDeveloper: '',
    internalNotes: '',
    analysis: {
      brandName: 'Noura Care',
      businessCategory: 'عناية بالبشرة',
      description: 'منتجات طبيعية للبشرة في مصر',
      visualIdentity: 'Minimal',
      colors: { primary: '#111111', secondary: '#ffffff', accent: '#2563EB', surface: '#f8fafc', text: '#0b1120' },
      logoText: 'NC',
      typography: 'modern_sans',
      targetAudience: 'Women in Egypt',
      brandTone: 'Warm',
      productCategories: ['سيروم', 'مرطبات'],
      recommendedTemplate: 'beauty',
      sourceMode: 'manual',
      analyzedAt: '2026-01-01T00:00:00.000Z',
    },
    products: [
      {
        id: 'prod-1',
        name: 'سيروم فيتامين سي',
        description: 'سيروم نضارة طبيعي للوجه يومي',
        price: 450,
        currency: 'EGP',
        category: 'سيروم',
        sku: 'NC-1',
        availability: 'in_stock',
        images: ['https://example.com/serum.jpg'],
        variations: [],
      },
    ],
    pages: {
      heroHeadline: 'نضارة طبيعية',
      heroSubheadline: 'تسوق منتجات العناية بالبشرة الطبيعية من Noura Care مع شحن لجميع محافظات مصر.',
      heroCtaText: 'اطلب الآن',
      heroImage: 'https://example.com/hero.jpg',
      announcementText: '',
      aboutTitle: 'عن البراند',
      aboutStory: 'قصة البراند',
      aboutImage: '',
      contactEmail: 'hi@noura.com',
      contactPhone: '01000000000',
      whatsappNumber: '201000000000',
      instagramHandle: 'nouracare',
      location: 'القاهرة',
      faq: [{ id: 'f1', question: 'هل الشحن لكل المحافظات؟', answer: 'أيوه، خلال 2-4 أيام عمل.' }],
    },
    seo: {
      title: 'Noura Care — عناية طبيعية بالبشرة في القاهرة',
      metaDescription: 'اكتشف منتجات Noura Care الطبيعية للعناية بالبشرة مع شحن سريع لجميع محافظات مصر ودفع عند الاستلام.',
      keywords: ['سيروم فيتامين سي', 'عناية بالبشرة', 'القاهرة'],
      heroAltText: 'منتجات Noura Care للعناية بالبشرة',
      ogImage: 'https://example.com/og.jpg',
      googleVerificationCode: 'abc_123-XYZ',
      allowIndexing: true,
      enableItemSeoFields: true,
      includeProductSchema: true,
      includeFaqSchema: true,
    },
    preview: {
      slug: 'noura-care',
      enabled: true,
      expiresAt: null,
      viewsCount: 10,
    },
  };
}

describe('seoToolkit', () => {
  it('extracts verification token from full meta tag or raw code', () => {
    assert.equal(
      extractGoogleVerificationToken('<meta name="google-site-verification" content="Token_ABC-123" />'),
      'Token_ABC-123'
    );
    assert.equal(extractGoogleVerificationToken('  raw-code.99  '), 'raw-code.99');
    assert.equal(extractGoogleVerificationToken(''), '');
  });

  it('sanitizes website SEO safely and drops unsafe image URLs', () => {
    const clean = sanitizeWebsiteSeo({
      title: '  متجر رائع  ',
      ogImage: 'javascript:alert(1)',
      googleVerificationCode: '<meta name="google-site-verification" content="verifyMe42">',
      keywords: ['شنط', 'شنط', '  جلد  ', ''],
      allowIndexing: false,
      categorySeo: { 'شنط': { title: 'شنط جلد طبيعي', description: 'تشكيلة شنط' } },
    });
    assert.equal(clean.title, 'متجر رائع');
    assert.equal(clean.ogImage, '');
    assert.equal(clean.googleVerificationCode, 'verifyMe42');
    assert.deepEqual(clean.keywords, ['شنط', 'جلد']);
    assert.equal(clean.allowIndexing, false);
    assert.equal(clean.categorySeo?.['شنط']?.title, 'شنط جلد طبيعي');
  });

  it('computes strong audit score when core SEO fields are configured', () => {
    const project = makeFixture();
    const audit = computeSeoAudit(project, project.seo);
    assert.equal(audit.score, 100);
    assert.equal(audit.grade, 'excellent');
  });

  it('generates Store, Product, and FAQPage JSON-LD schemas', () => {
    const project = makeFixture();
    const schemas = buildStoreStructuredDataJsonLd(project, 'https://swiftstore.site/?preview=noura-care');
    const types = schemas.map((s) => s['@type']);
    assert.ok(types.includes('Store'));
    assert.ok(types.includes('Product'));
    assert.ok(types.includes('FAQPage'));
  });

  it('generates valid HTML meta tags, sitemap.xml, and robots.txt', () => {
    const project = makeFixture();
    const html = buildFullSeoMetaHtml(project, 'https://swiftstore.site/?preview=noura-care');
    assert.ok(html.includes('google-site-verification'));
    assert.ok(html.includes('og:image'));
    assert.ok(html.includes('canonical'));

    const xml = buildSitemapXml(project, 'https://swiftstore.site');
    assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
    assert.ok(xml.includes('prod-1'));

    const robots = buildRobotsTxt(project, 'https://swiftstore.site/api/seo/noura-care/sitemap.xml');
    assert.ok(robots.includes('Allow: /'));
    assert.ok(robots.includes('Sitemap:'));

    const robotsBlocked = buildRobotsTxt(
      { ...project, seo: { ...project.seo, allowIndexing: false } },
      'https://swiftstore.site/api/seo/noura-care/sitemap.xml'
    );
    assert.ok(robotsBlocked.includes('Disallow: /'));
  });

  it('suggests concise Arabic product SEO metadata', () => {
    const project = makeFixture();
    const suggested = suggestProductSeo(project.products[0], project.analysis.brandName, 'EGP', true);
    assert.ok(suggested.seoTitle.length <= 60);
    assert.ok(suggested.seoDescription.length <= 160);
    assert.ok(suggested.seoDescription.includes('450'));
    assert.ok(suggested.imageAlt.includes('سيروم'));
  });
});
