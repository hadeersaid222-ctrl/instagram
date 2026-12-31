import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSalesGuideSections,
  calculateAdProfitability,
  computeSalesGuideDiagnostics,
} from './salesGuide';
import type { StoreOrder, StoreProject } from '../types/store';

function makeProject(overrides: Partial<StoreProject> = {}): StoreProject {
  return {
    id: 'p1',
    ownerId: 'u1',
    ownerName: 'Owner',
    ownerEmail: 'o@example.com',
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
      brandName: 'سويفت فاشون',
      businessCategory: 'أزياء',
      description: 'براند مصري',
      visualIdentity: 'Clean',
      colors: { primary: '#262626', secondary: '#fff', accent: '#f59e0b', surface: '#fff', text: '#000' },
      logoText: 'SF',
      typography: 'modern_sans',
      targetAudience: 'Egypt',
      brandTone: 'Warm',
      productCategories: ['ملابس'],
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
      contactEmail: 'hi@swift.eg',
      contactPhone: '01097649856',
      whatsappNumber: '201097649856',
      instagramHandle: 'swift',
      location: 'Cairo',
      faq: [],
    },
    seo: { title: 'سويفت فاشون', metaDescription: 'أزياء عصرية وشحن لكل محافظات مصر', keywords: [], heroAltText: '' },
    preview: { slug: 'swift-fashion', enabled: true, expiresAt: null, viewsCount: 0 },
    ...overrides,
  };
}

describe('salesGuide', () => {
  it('computes diagnostics accurately from live project and orders', () => {
    const project = makeProject({
      preview: { slug: 'swift-fashion', enabled: true, expiresAt: null, viewsCount: 42 },
      products: [
        {
          id: 'prod1',
          name: 'تيشيرت',
          description: '',
          price: 400,
          currency: 'EGP',
          category: 'ملابس',
          sku: 'T1',
          availability: 'in_stock',
          images: ['https://example.com/a.jpg'],
          variations: ['L'],
        },
      ],
    });
    const orders: StoreOrder[] = [
      {
        id: 'o1',
        orderCode: 'SW-1',
        projectId: 'p1',
        storeSlug: 'swift-fashion',
        customerName: 'Ahmed',
        customerPhone: '0100',
        governorate: 'Cairo',
        shippingZone: 'cairo_giza',
        address: 'Maadi',
        paymentMethod: 'cod',
        items: [],
        subtotal: 400,
        shippingFee: 50,
        discountAmount: 0,
        total: 450,
        currency: 'EGP',
        status: 'confirmed',
        createdAt: '',
        updatedAt: '',
      },
    ];

    const d = computeSalesGuideDiagnostics(project, orders);
    assert.equal(d.viewsCount, 42);
    assert.equal(d.ordersCount, 1);
    assert.equal(d.productsCount, 1);
    assert.equal(d.productsWithImagesCount, 1);
    assert.equal(d.hasSeoMeta, true);
    assert.equal(d.hasWhatsapp, true);
    assert.equal(d.hasVariants, true);
  });

  it('builds all 7 tailored sections with ready-to-copy templates containing store url', () => {
    const sections = buildSalesGuideSections(
      makeProject(),
      [],
      'https://swift-fashion.swiftmynd.com'
    );
    assert.equal(sections.length, 7);
    const organic = sections.find((s) => s.id === 'organic');
    assert.ok(organic?.readyCopyText?.includes('https://swift-fashion.swiftmynd.com'));
    const ads = sections.find((s) => s.id === 'ads');
    assert.ok(ads && ads.steps.length >= 10);
  });

  it('calculates ad profitability, break-even CPA, and ROAS needed', () => {
    const res = calculateAdProfitability({
      sellingPrice: 600,
      productCost: 250,
      shippingAndReturnBuffer: 50,
      cpa: 120,
    });
    assert.equal(res.grossMargin, 300);
    assert.equal(res.netProfitPerOrder, 180);
    assert.equal(res.breakEvenCpa, 300);
    assert.equal(res.profitable, true);
    assert.equal(res.roasNeeded, 2);

    const losing = calculateAdProfitability({
      sellingPrice: 300,
      productCost: 200,
      shippingAndReturnBuffer: 40,
      cpa: 100,
    });
    assert.equal(losing.profitable, false);
    assert.equal(losing.netProfitPerOrder, -40);
  });
});
