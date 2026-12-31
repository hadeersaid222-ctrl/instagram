import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrdersCsv,
  computeStoreAnalytics,
  simulateUnitEconomics,
} from './storeAnalytics.ts';
import type { StoreOrder, StoreProject } from '../types/store.ts';

const now = new Date('2026-12-31T12:00:00Z');

function makeProject(): StoreProject {
  return {
    id: 'p1',
    ownerId: 'u1',
    ownerName: 'Marwan',
    ownerEmail: 'm@example.com',
    platform: 'instagram',
    socialUrl: 'https://instagram.com/test',
    metaConnected: false,
    country: 'EG',
    language: 'ar',
    currency: 'EGP',
    templateId: 'fashion',
    status: 'published',
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    assignedSalesRep: '',
    assignedDeveloper: '',
    internalNotes: '',
    analysis: {
      brandName: 'Atelier Marwan',
      businessCategory: 'Fashion',
      description: '',
      visualIdentity: '',
      colors: { primary: '#0D2B27', secondary: '#111', accent: '#F59E0B', surface: '#FFF', text: '#111' },
      logoText: 'AM',
      typography: 'modern_sans',
      targetAudience: '',
      brandTone: '',
      productCategories: ['Apparel'],
      recommendedTemplate: 'fashion',
      sourceMode: 'manual',
      analyzedAt: now.toISOString(),
    },
    products: [
      { id: 'pr1', name: 'Jacket', description: '', price: 600, costPrice: 250, stockQty: 3, currency: 'EGP', category: 'Outerwear', sku: 'S1', availability: 'low_stock', images: ['img.jpg'], variations: [] },
      { id: 'pr2', name: 'Shirt', description: '', price: 300, stockQty: 0, currency: 'EGP', category: 'Tops', sku: 'S2', availability: 'out_of_stock', images: [], variations: [] },
    ],
    pages: {
      heroHeadline: '', heroSubheadline: '', heroCtaText: '', heroImage: '', announcementText: '',
      aboutTitle: '', aboutStory: '', aboutImage: '', contactEmail: '', contactPhone: '',
      whatsappNumber: '', instagramHandle: '', location: '', faq: [],
    },
    seo: { title: '', metaDescription: '', keywords: [], heroAltText: '' },
    preview: { slug: 'atelier-marwan', enabled: true, expiresAt: null, viewsCount: 80, lastViewedAt: '2026-12-30T10:00:00Z' },
  };
}

describe('storeAnalytics helpers', () => {
  it('computes real window metrics, exact COGS, breakdowns, and inventory health', () => {
    const project = makeProject();
    const orders: StoreOrder[] = [
      {
        id: 'o1', orderCode: 'ORD-1', projectId: 'p1', storeSlug: 'atelier-marwan',
        customerName: 'Ali', customerPhone: '010', governorate: 'Cairo', shippingZone: 'cairo_giza',
        address: 'Addr', paymentMethod: 'cod',
        items: [{ productId: 'pr1', name: 'Jacket', variant: 'L', qty: 2, unitPrice: 600 }],
        subtotal: 1200, shippingFee: 50, discountAmount: 0, total: 1250, currency: 'EGP',
        status: 'confirmed', createdAt: '2026-12-29T10:00:00Z', updatedAt: '2026-12-29T10:00:00Z',
      },
      {
        id: 'o2', orderCode: 'ORD-2', projectId: 'p1', storeSlug: 'atelier-marwan',
        customerName: 'Old', customerPhone: '011', governorate: 'Alex', shippingZone: 'alexandria',
        address: 'Addr', paymentMethod: 'instapay',
        items: [], subtotal: 400, shippingFee: 60, discountAmount: 0, total: 460, currency: 'EGP',
        status: 'delivered', createdAt: '2026-10-01T10:00:00Z', updatedAt: '2026-10-01T10:00:00Z',
      },
    ];
    const snap = computeStoreAnalytics(project, orders, '7d', now);
    assert.equal(snap.hasActivity, true);
    assert.equal(snap.ordersCount, 1);
    assert.equal(snap.grossRevenue, 1250);
    assert.equal(snap.hasExactCogs, true);
    assert.equal(snap.estimatedCogs, 500);
    assert.equal(snap.estimatedNetProfit, 700);
    assert.equal(snap.inventory.lowStock.length, 1);
    assert.equal(snap.inventory.outOfStock.length, 1);
    assert.equal(snap.inventory.missingCostPrice.length, 1);
    assert.equal(snap.inventory.missingPhotos.length, 1);
    assert.equal(snap.zoneBreakdown[0].zone, 'cairo_giza');
  });

  it('returns clean empty state when no visits or orders fall inside window', () => {
    const project = makeProject();
    project.preview.lastViewedAt = '2026-09-01T00:00:00Z';
    const snap = computeStoreAnalytics(project, [], '7d', now);
    assert.equal(snap.hasActivity, false);
    assert.equal(snap.viewsCount, 0);
  });

  it('simulates unit economics and break-even orders accurately', () => {
    const sim = simulateUnitEconomics({
      avgOrderPrice: 500,
      cogsPercent: 40,
      shippingAndReturnCost: 50,
      dailyAdBudget: 1000,
      expectedDailyOrders: 6,
    });
    assert.equal(sim.unitCogs, 200);
    assert.equal(sim.unitMarginBeforeAds, 250);
    assert.equal(sim.breakEvenDailyOrders, 4);
    assert.equal(sim.projectedDailyNet, 500);
    assert.equal(sim.projectedMonthlyNet, 15000);
    assert.equal(sim.roas, 3);
  });

  it('builds UTF-8 BOM CSV with escaped values', () => {
    const csv = buildOrdersCsv([]);
    assert.ok(csv.startsWith('\uFEFF'));
    assert.ok(csv.includes('"Order Code"'));
  });
});
