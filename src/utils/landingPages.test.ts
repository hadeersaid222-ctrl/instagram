import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Product, StoreProject } from '../types/store';
import {
  cleanSocialCaptionTitle,
  createDefaultLandingPage,
  createUniqueLandingSlug,
  sanitizeLandingPage,
  sanitizeLandingSlug,
} from './landingPages';

const mockProject = {
  id: 'proj-1',
  analysis: {
    brandName: 'She Bags',
    colors: { primary: '#6D28D9' },
    logoUrl: '',
  },
  preview: { slug: 'she-bags' },
} as unknown as StoreProject;

const mockProduct: Product = {
  id: 'prod-1',
  name: '🔥 اشيك شنطه ممكن تمسكيها...',
  description: 'شنطة جلد طبيعي بتصميم عملي أنيق لكل يوم.',
  price: 1000,
  currency: 'EGP',
  category: 'شنط',
  images: ['https://example.com/bag.jpg'],
  availability: 'in_stock',
  sku: 'BAG-1',
  variations: [],
};

describe('landingPages helpers', () => {
  it('cleans noisy social captions and builds safe unique slugs', () => {
    assert.equal(cleanSocialCaptionTitle('🔥 اشيك شنطه ممكن تمسكيها...'), 'اشيك شنطه ممكن تمسكيها');
    assert.equal(sanitizeLandingSlug('Summer Bag Offer!! 2026'), 'summer-bag-offer-2026');
    assert.equal(createUniqueLandingSlug('bag-offer', ['bag-offer', 'bag-offer-2']), 'bag-offer-3');
  });

  it('creates a complete default landing page with 3 tiered bundle offers', () => {
    const lp = createDefaultLandingPage(mockProject, mockProduct, [], 'warm');
    assert.equal(lp.themeStyle, 'warm');
    assert.equal(lp.primaryColor, '#6D28D9');
    assert.equal(lp.offers.length, 3);
    assert.equal(lp.offers[0].price, 1000);
    assert.equal(lp.offers[1].price, 1800);
    assert.equal(lp.offers[2].price, 2550);
    assert.ok(lp.benefits.length >= 3);
    assert.ok(lp.faqs.length >= 2);
  });

  it('sanitizes untrusted landing page input and rejects unsafe image URLs', () => {
    const sanitized = sanitizeLandingPage({
      id: 'lp-test',
      slug: 'My Offer!',
      productId: 'prod-1',
      themeStyle: 'invalid' as never,
      primaryColor: 'javascript:alert(1)',
      headline: 'عرض خاص',
      heroImage: 'javascript:alert(1)',
      offers: [{ id: 'o1', qty: 2, label: 'قطعتين', price: 900, compareAtPrice: 1200 }],
    });
    assert.ok(sanitized);
    assert.equal(sanitized?.slug, 'my-offer');
    assert.equal(sanitized?.themeStyle, 'light');
    assert.equal(sanitized?.primaryColor, '#2563EB');
    assert.equal(sanitized?.heroImage, undefined);
    assert.equal(sanitized?.offers.length, 1);

    assert.equal(sanitizeLandingPage({ id: '', slug: '', productId: '' }), null);
  });
});
