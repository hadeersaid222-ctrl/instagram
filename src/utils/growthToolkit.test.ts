import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSeoMetaForStore,
  buildStructuredWhatsAppOrderText,
  computeFlashDropRemaining,
  generateStorePolicies,
  recommendClothingSize,
  STYLE_PRESETS,
  toggleCompareSelection,
  toggleWishlistId,
} from './growthToolkit';

describe('Growth Toolkit Pure Helpers', () => {
  it('provides 5 distinct style presets', () => {
    assert.equal(STYLE_PRESETS.length, 5);
    assert.ok(STYLE_PRESETS.every((p) => p.primary.startsWith('#') && p.accent.startsWith('#')));
  });

  it('recommends accurate clothing sizes across fit preferences', () => {
    const slim = recommendClothingSize(172, 65, 'slim');
    const reg = recommendClothingSize(175, 76, 'regular');
    const over = recommendClothingSize(185, 92, 'oversized');
    assert.ok(['XS', 'S', 'M'].includes(slim.size));
    assert.ok(['M', 'L'].includes(reg.size));
    assert.ok(['XL', 'XXL'].includes(over.size));
  });

  it('computes flash drop countdown cleanly and marks expiry', () => {
    const now = Date.parse('2026-12-30T10:00:00.000Z');
    const active = computeFlashDropRemaining('2026-12-30T12:05:09.000Z', now);
    assert.equal(active.active, true);
    assert.equal(active.label, '02:05:09');

    const expired = computeFlashDropRemaining('2026-12-30T09:59:00.000Z', now);
    assert.equal(expired.active, false);
    assert.equal(expired.expired, true);
    assert.equal(expired.label, '00:00:00');
  });

  it('generates branded Arabic & English policies', () => {
    const policies = generateStorePolicies({
      brandName: 'Noura Studio',
      phone: '01012345678',
      returnDays: 14,
    });
    assert.ok(policies.returnPolicyAr.includes('Noura Studio'));
    assert.ok(policies.returnPolicyAr.includes('14'));
    assert.ok(policies.privacyPolicyEn.includes('01012345678'));
  });

  it('builds structured SEO meta tags and JSON-LD', () => {
    const seo = buildSeoMetaForStore({
      analysis: {
        brandName: 'Kayan Home',
        businessCategory: 'Home Decor',
        description: 'Minimalist ceramics crafted in Cairo.',
        visualIdentity: 'Minimal editorial',
        colors: {
          primary: '#1E293B',
          secondary: '#F1F5F9',
          accent: '#9A7B56',
          surface: '#FAFAF8',
          text: '#0F172A',
        },
        logoText: 'KAYAN',
        typography: 'modern_sans',
        targetAudience: '',
        brandTone: '',
        productCategories: ['Home Decor'],
        recommendedTemplate: 'home',
        sourceMode: 'manual',
        analyzedAt: '2026-01-01T00:00:00.000Z',
      },
      pages: {
        heroHeadline: 'Modern Home',
        heroSubheadline: 'Minimalist ceramics crafted in Cairo.',
        heroCtaText: 'Shop',
        heroImage: 'https://example.com/hero.jpg',
        announcementText: '',
        aboutTitle: '',
        aboutStory: '',
        aboutImage: '',
        contactEmail: '',
        contactPhone: '',
        whatsappNumber: '01000000000',
        instagramHandle: '',
        location: 'Cairo',
        faq: [],
      },
      preview: { slug: 'kayan-home', enabled: true, expiresAt: null, viewsCount: 0 },
      products: [],
    });
    assert.ok(seo.htmlMetaTags.includes('og:title'));
    assert.equal(seo.jsonLd['@type'], 'Store');
    assert.ok(seo.canonicalUrl.includes('kayan-home'));
  });

  it('builds structured WhatsApp order message including maps link and booking slot', () => {
    const text = buildStructuredWhatsAppOrderText({
      brandName: 'Noura',
      orderCode: 'SW-1024',
      customerName: 'سارة علي',
      customerPhone: '01012345678',
      governorate: 'القاهرة',
      address: 'المعادي شارع 9',
      mapsLink: 'https://maps.google.com/?q=30,31',
      items: [{ name: 'سيروم', qty: 2, unitPrice: 300, variation: '50ml' }],
      subtotal: 600,
      shippingFee: 50,
      discountAmount: 60,
      total: 590,
      currency: 'EGP',
      bookingSlot: 'الثلاثاء 05:00 م',
    });
    assert.ok(text.includes('#SW-1024'));
    assert.ok(text.includes('590 EGP'));
    assert.ok(text.includes('maps.google.com'));
    assert.ok(text.includes('الثلاثاء 05:00 م'));
  });

  it('toggles wishlist and caps compare list at 2 products', () => {
    assert.deepEqual(toggleWishlistId([], 'p1'), ['p1']);
    assert.deepEqual(toggleWishlistId(['p1'], 'p1'), []);
    assert.deepEqual(toggleCompareSelection(['p1', 'p2'], 'p3'), ['p2', 'p3']);
  });
});
