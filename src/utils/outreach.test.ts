import assert from 'node:assert/strict';
import test from 'node:test';
import type { StoreProject } from '../types/store';
import {
  buildWhatsAppOutreachUrl,
  formatLastViewed,
  generateOutreachMessage,
  normalizeWhatsAppDigits,
} from './outreach';

function makeProject(overrides: Partial<StoreProject> = {}): StoreProject {
  return {
    id: 'proj-1',
    ownerId: 'u-1',
    ownerName: 'Owner',
    ownerEmail: 'owner@example.com',
    platform: 'instagram',
    socialUrl: 'https://instagram.com/swiftmynd',
    metaConnected: false,
    country: 'Egypt',
    language: 'ar',
    currency: 'EGP',
    templateId: 'retail',
    siteType: 'business_website',
    status: 'generated',
    createdAt: '2026-12-28T10:00:00.000Z',
    updatedAt: '2026-12-28T10:00:00.000Z',
    assignedSalesRep: 'Rep',
    assignedDeveloper: 'Dev',
    internalNotes: '',
    analysis: {
      brandName: 'Swiftmynd',
      businessCategory: 'Digital Agency & Services',
      description: 'Agency',
      visualIdentity: 'Modern',
      colors: { primary: '#6D28D9', secondary: '#1B1023', accent: '#A78BFA', surface: '#FFFFFF', text: '#1B1023' },
      logoText: 'SM',
      typography: 'modern_sans',
      targetAudience: 'Founders',
      brandTone: 'Confident',
      productCategories: ['Services'],
      recommendedTemplate: 'retail',
      siteType: 'business_website',
      sourceMode: 'manual',
      analyzedAt: '2026-12-28T10:00:00.000Z',
    },
    products: [],
    pages: {
      heroHeadline: 'Hero',
      heroSubheadline: 'Sub',
      heroCtaText: 'CTA',
      heroImage: '',
      announcementText: '',
      aboutTitle: 'About',
      aboutStory: 'Story',
      aboutImage: '',
      contactEmail: 'hi@swiftmynd.com',
      contactPhone: '01012345678',
      whatsappNumber: '01012345678',
      instagramHandle: '@swiftmynd',
      location: 'Cairo, Egypt',
      faq: [],
    },
    seo: { title: 't', metaDescription: 'd', keywords: [], heroAltText: 'a' },
    preview: { slug: 'swiftmynd', enabled: true, expiresAt: null, viewsCount: 3, lastViewedAt: null },
    ...overrides,
  };
}

test('normalizeWhatsAppDigits handles Egyptian 01x local numbers', () => {
  assert.equal(normalizeWhatsAppDigits('01012345678'), '201012345678');
  assert.equal(normalizeWhatsAppDigits('+20 10 1234 5678'), '201012345678');
  assert.equal(normalizeWhatsAppDigits('00201012345678'), '201012345678');
  assert.equal(normalizeWhatsAppDigits(''), '');
});

test('buildWhatsAppOutreachUrl encodes Egyptian Arabic message safely', () => {
  const url = buildWhatsAppOutreachUrl('01012345678', 'أهلاً يا فندم');
  assert.ok(url);
  assert.ok(url.startsWith('https://wa.me/201012345678?text='));
  assert.ok(decodeURIComponent(url.split('text=')[1]).includes('أهلاً'));
  assert.equal(buildWhatsAppOutreachUrl('123', 'hi'), null);
});

test('formatLastViewed returns clear Arabic and English states', () => {
  assert.equal(formatLastViewed(null, 'ar'), 'لسه متفتحش');
  assert.equal(formatLastViewed(undefined, 'en'), 'Not viewed yet');
  const fiveMinAgo = new Date(Date.now() - 5 * 60000).toISOString();
  assert.equal(formatLastViewed(fiveMinAgo, 'ar'), 'من 5 دقيقة');
  assert.equal(formatLastViewed(fiveMinAgo, 'en'), '5m ago');
});

test('generateOutreachMessage tailors copy to business_website vs ecommerce', () => {
  const websiteMsg = generateOutreachMessage({
    project: makeProject({ siteType: 'business_website' }),
    previewUrl: 'https://preview.swiftmynd.com/?preview=swiftmynd',
    channel: 'whatsapp',
    lang: 'ar',
    agencyName: 'Swift Mynd',
  });
  assert.ok(websiteMsg.includes('موقع تعريفي احترافي'));
  assert.ok(websiteMsg.includes('https://preview.swiftmynd.com/?preview=swiftmynd'));

  const storeMsg = generateOutreachMessage({
    project: makeProject({ siteType: 'ecommerce', analysis: { ...makeProject().analysis, siteType: 'ecommerce' } }),
    previewUrl: 'https://preview.swiftmynd.com/?preview=veloura',
    channel: 'whatsapp',
    lang: 'ar',
    agencyName: 'Swift Mynd',
  });
  assert.ok(storeMsg.includes('متجر إلكتروني متكامل'));
  assert.ok(storeMsg.includes('إنستاباي'));

  const followupMsg = generateOutreachMessage({
    project: makeProject({ preview: { slug: 'swiftmynd', enabled: true, expiresAt: null, viewsCount: 4 } }),
    previewUrl: 'https://preview.swiftmynd.com/?preview=swiftmynd',
    channel: 'followup',
    lang: 'ar',
    agencyName: 'Swift Mynd',
  });
  assert.ok(followupMsg.includes('4 مرة'));
});
