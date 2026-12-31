import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildStorePageShareUrl,
  createDefaultFooterGroups,
  createDefaultStorePages,
  createUniquePageSlug,
  resolveFooterGroupLinks,
  sanitizeFooterLinkGroups,
  sanitizePageSlug,
  sanitizeSafeLinkUrl,
  sanitizeStorePages,
} from './storePages';
import type { StoreProject } from '../types/store';

function makeProjectFixture(): StoreProject {
  return {
    id: 'p1',
    ownerId: 'u1',
    ownerName: 'Owner',
    ownerEmail: 'o@test.com',
    platform: 'instagram',
    socialUrl: 'https://instagram.com/test',
    metaConnected: false,
    country: 'Egypt',
    language: 'ar',
    currency: 'EGP',
    templateId: 'fashion',
    status: 'published',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    assignedSalesRep: '',
    assignedDeveloper: '',
    internalNotes: '',
    analysis: {
      brandName: 'Test Store',
      businessCategory: 'أزياء',
      description: 'براند مصري',
      visualIdentity: 'Clean',
      colors: { primary: '#111', secondary: '#fff', accent: '#2563EB', surface: '#fff', text: '#000' },
      logoText: 'TS',
      typography: 'modern_sans',
      targetAudience: 'Egypt',
      brandTone: 'Warm',
      productCategories: ['فساتين'],
      recommendedTemplate: 'fashion',
      sourceMode: 'manual',
      analyzedAt: '2026-01-01T00:00:00.000Z',
    },
    products: [],
    pages: {
      heroHeadline: '',
      heroSubheadline: '',
      heroCtaText: '',
      heroImage: '',
      announcementText: '',
      aboutTitle: '',
      aboutStory: '',
      aboutImage: '',
      contactEmail: 'hi@test.com',
      contactPhone: '01000000000',
      whatsappNumber: '201000000000',
      instagramHandle: 'teststore',
      location: 'القاهرة',
      faq: [],
    },
    seo: { title: '', metaDescription: '', keywords: [], heroAltText: '' },
    preview: { slug: 'test-store', enabled: true, expiresAt: null, viewsCount: 0 },
  };
}

describe('storePages', () => {
  it('seeds all 5 default Arabic store pages with store details', () => {
    const pages = createDefaultStorePages(makeProjectFixture());
    assert.equal(pages.length, 5);
    assert.deepEqual(
      pages.map((p) => p.slug),
      ['shipping-policy', 'returns-policy', 'privacy-policy', 'terms-and-conditions', 'about-us']
    );
    assert.ok(pages[0].content.includes('Test Store'));
    assert.ok(pages[1].content.includes('14'));
  });

  it('sanitizes slugs and ensures uniqueness', () => {
    assert.equal(sanitizePageSlug('/My Custom Page!'), 'my-custom-page');
    const pages = createDefaultStorePages(makeProjectFixture());
    assert.equal(createUniquePageSlug('about-us', pages), 'about-us-2');
  });

  it('rejects unsafe custom link URLs', () => {
    assert.equal(sanitizeSafeLinkUrl('javascript:alert(1)'), '');
    assert.equal(sanitizeSafeLinkUrl('//evil.com'), '');
    assert.equal(sanitizeSafeLinkUrl('https://instagram.com/brand'), 'https://instagram.com/brand');
    assert.equal(sanitizeSafeLinkUrl('/faq'), '/faq');
  });

  it('sanitizes store pages and footer groups safely', () => {
    const pages = sanitizeStorePages([
      { id: '1', slug: 'faq', title: 'الأسئلة الشائعة', content: 'أهلاً', footerGroup: 'support', visible: true },
      { id: '2', slug: 'faq', title: 'مكرر', content: 'نص', footerGroup: 'about', visible: false },
    ]);
    assert.equal(pages.length, 2);
    assert.notEqual(pages[0].slug, pages[1].slug);

    const groups = sanitizeFooterLinkGroups([
      {
        id: 'support',
        title: 'الدعم والمساعدة',
        subtitle: 'كل ما تحتاجه',
        visible: true,
        orderedPageSlugs: ['shipping-policy'],
        customLinks: [
          { id: 'c1', label: 'إنستجرام', url: 'https://instagram.com/test' },
          { id: 'c2', label: 'خطر', url: 'javascript:alert(1)' },
        ],
      },
    ]);
    assert.equal(groups.length, 2);
    assert.equal(groups[0].customLinks.length, 1);
    assert.equal(groups[0].title, 'الدعم والمساعدة');
  });

  it('resolves ordered visible footer group links accurately', () => {
    const pages = createDefaultStorePages(makeProjectFixture());
    pages[0].visible = false; // hide shipping-policy
    const groups = createDefaultFooterGroups();
    const supportLinks = resolveFooterGroupLinks(groups[0], pages);
    assert.equal(supportLinks.length, 1);
    assert.equal(supportLinks[0].slug, 'returns-policy');

    const share = buildStorePageShareUrl('test-store', 'about-us', 'https://swiftstore.site');
    assert.equal(share, 'https://swiftstore.site/?preview=test-store&sp=about-us');
  });
});
