import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectSectorKey,
  getSectorFallbackBundle,
  isGenericSignaturePlaceholder,
  isLegacyEcommerceAsset,
  isRepetitiveHeadline,
  resolveWebsitePreviewData,
} from './sectorContent';
import type { StoreProject } from '../types/store';

test('detectSectorKey maps Arabic and English marketing agency categories accurately', () => {
  assert.equal(detectSectorKey('Digital Agency & Services', 'business_website'), 'marketing_agency');
  assert.equal(detectSectorKey('وكالة رقمية وخدمات تسويق', 'business_website'), 'marketing_agency');
  assert.equal(detectSectorKey('Clinic & Healthcare', 'business_website'), 'clinic');
  assert.equal(detectSectorKey('Real Estate & Property', 'business_website'), 'real_estate');
  assert.equal(detectSectorKey('Beauty & Skincare', 'ecommerce'), 'beauty');
});

test('getSectorFallbackBundle returns 4 cohesive marketing services with zero ecommerce images', () => {
  const bundle = getSectorFallbackBundle({
    brandName: 'Swiftmynd',
    category: 'Digital Agency & Services',
    description: '',
    country: 'Egypt',
    language: 'ar',
    siteType: 'business_website',
  });
  assert.equal(bundle.items.length, 4);
  assert.equal(bundle.galleryImages.length, 4);
  assert.equal(isLegacyEcommerceAsset(bundle.heroImage), false);
  assert.equal(isLegacyEcommerceAsset(bundle.aboutImage), false);
  for (const item of bundle.items) {
    assert.equal(isLegacyEcommerceAsset(item.image), false);
    assert.doesNotMatch(item.title, /signature item/i);
  }
  assert.equal(isRepetitiveHeadline(bundle.heroHeadline, 'Swiftmynd', 'Digital Agency & Services'), false);
  assert.match(bundle.heroHeadline, /[\u0600-\u06FF]/);
  assert.equal(bundle.highlights.length, 3);
});

test('resolveWebsitePreviewData upgrades legacy polluted agency projects cleanly', () => {
  const polluted = {
    id: 'proj-swiftmynd-bad',
    ownerName: 'Swiftmynd',
    ownerEmail: '',
    platform: 'instagram',
    socialUrl: 'https://www.instagram.com/swiftmynd',
    metaConnected: false,
    country: 'Egypt',
    language: 'ar',
    currency: 'EGP',
    templateId: 'retail',
    siteType: 'business_website',
    status: 'generated',
    createdAt: '2026-12-28T00:00:00Z',
    updatedAt: '2026-12-28T00:00:00Z',
    analysis: {
      brandName: 'Swiftmynd',
      businessCategory: 'Digital Agency & Services',
      description: 'تقدّم Swiftmynd خدمات وحلول وكالة رقمية وخدمات تسويق احترافية للعملاء في مصر.',
      visualIdentity: '',
      colors: { primary: '#1B1023', secondary: '#F1F5F9', accent: '#6D28D9', surface: '#FFFFFF', text: '#0F172A' },
      logoText: 'SWIFTMYND',
      typography: 'luxury_serif',
      targetAudience: '',
      brandTone: '',
      productCategories: ['الخدمات'],
      recommendedTemplate: 'retail',
      sourceMode: 'manual',
      analyzedAt: '2026-12-28T00:00:00Z',
    },
    products: [
      {
        id: 'prod-1',
        name: 'Swiftmynd Signature Item',
        description: 'Add your real product photo, verified price, and variants inside the Products manager.',
        price: null,
        currency: 'EGP',
        category: 'الخدمات',
        sku: 'SKU-101',
        availability: 'in_stock',
        images: ['/src/assets/images/store_retail_sneaker_1798451130013.jpg'],
        variations: [],
      },
    ],
    pages: {
      heroHeadline: 'Swiftmynd — وكالة رقمية وخدمات تسويق',
      heroSubheadline: 'تقدّم Swiftmynd خدمات وحلول وكالة رقمية وخدمات تسويق احترافية للعملاء في مصر.',
      heroCtaText: 'احجز استشارة',
      heroImage: '/src/assets/images/hero_store_studio_1798451126208.jpg',
      announcementText: '',
      aboutTitle: 'عن Swiftmynd',
      aboutStory: '',
      aboutImage: '/src/assets/images/hero_store_studio_1798451126208.jpg',
      contactEmail: '',
      contactPhone: '',
      whatsappNumber: '',
      instagramHandle: 'swiftmynd',
      location: 'Egypt',
      faq: [],
    },
    seo: { title: '', metaDescription: '', keywords: [], heroAltText: '' },
    preview: { slug: 'swiftmynd', enabled: true, expiresAt: null, viewsCount: 0 },
  } as unknown as StoreProject;

  assert.equal(isGenericSignaturePlaceholder(polluted.products), true);
  const resolved = resolveWebsitePreviewData(polluted, 'business_website', true);
  assert.equal(resolved.usedSectorFallback, true);
  assert.equal(resolved.items.length, 4);
  assert.equal(isLegacyEcommerceAsset(resolved.heroImage), false);
  for (const it of resolved.items) {
    assert.equal(isLegacyEcommerceAsset(it.images[0]), false);
    assert.doesNotMatch(it.name, /Signature Item/i);
  }
  assert.notEqual(resolved.headline, 'Swiftmynd — وكالة رقمية وخدمات تسويق');
  assert.doesNotMatch(resolved.subheadline, /خدمات وحلول .* احترافية للعملاء في/);
});

test('resolveWebsitePreviewData keeps genuine uploaded or scraped photos untouched', () => {
  const realProject = {
    id: 'proj-real',
    country: 'Egypt',
    language: 'ar',
    currency: 'EGP',
    siteType: 'business_website',
    analysis: {
      brandName: 'RealAgency',
      businessCategory: 'Digital Agency & Services',
      description: 'وكالة متخصصة في إدارة حملات إنستجرام ومحتوى الريلز في القاهرة.',
    },
    products: [
      {
        id: 'p1',
        name: 'حملة إطلاق براند قهوة',
        description: 'إدارة كاملة للسوشيال ميديا والإعلانات',
        price: null,
        currency: 'EGP',
        category: 'أعمالنا',
        sku: 'IG-1',
        availability: 'in_stock',
        images: ['/api/media/real-post-1.jpg'],
        variations: [],
      },
    ],
    pages: {
      heroHeadline: 'نحوّل صفحتك لمصدر عملاء مستمر',
      heroSubheadline: 'إدارة كاملة للسوشيال ميديا والإعلانات الممولة.',
      heroImage: '/api/media/real-hero.jpg',
      aboutImage: '/api/media/real-about.jpg',
      location: 'القاهرة',
    },
  } as unknown as StoreProject;

  const resolved = resolveWebsitePreviewData(realProject, 'business_website', true);
  assert.equal(resolved.heroImage, '/api/media/real-hero.jpg');
  assert.equal(resolved.items.length, 1);
  assert.equal(resolved.items[0].images[0], '/api/media/real-post-1.jpg');
  assert.equal(resolved.headline, 'نحوّل صفحتك لمصدر عملاء مستمر');
});
